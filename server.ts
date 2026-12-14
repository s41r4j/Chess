import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {WebSocketServer,WebSocket} from 'ws'
import type {Color} from 'chess.js'
import {Match,GRACE,type TimeControl} from './src/match.ts'

const key=()=>randomBytes(18).toString('base64url')
// A room is a Match plus the sockets of whoever holds each seat's token.
class Room {
 match:Match
 sockets=new Map<string,WebSocket>()
 watchers=new Set<WebSocket>() // spectators: they receive the game and cannot act
 updated=Date.now()
 constructor(public id:string,time?:TimeControl){this.match=new Match(id,key,time)}
 socketOf(c:Color){return this.sockets.get(this.match.tokens[c])}
 sync(){
   this.updated=Date.now()
   this.match.watchers=this.watchers.size
   for(const seat of ['w','b'] as const)this.socketOf(seat)?.send(JSON.stringify(this.match.snapshot(seat)))
   if(this.watchers.size){
     const view=JSON.stringify(this.match.watch())
     for(const ws of this.watchers)ws.send(view)
   }
 }
}
function timeControl(t:any):TimeControl|undefined{
 const base=Number(t?.base),inc=Number(t?.inc)
 if(!(base>=60_000&&base<=3*3600_000&&inc>=0&&inc<=60_000))return
 return {base,inc}
}
const rooms=new Map<string,Room>()
// Empty rooms last a day once a guest has joined. A room nobody joined lasts 10 minutes,
// so opening and abandoning rooms cannot fill the server for a whole day.
setInterval(()=>{
 const now=Date.now()
 for(const [id,r] of rooms){
   if(r.sockets.size)continue
   if(now-r.updated>(r.match.claimed.b?86400000:GRACE))rooms.delete(id)
 }
 for(const [ip,times] of created){
   const recent=times.filter(t=>now-t<600000)
   if(recent.length)created.set(ip,recent);else created.delete(ip)
 }
},60000).unref()
// Each address may create a limited number of rooms in ten minutes. Behind a reverse proxy,
// set TRUST_PROXY=1 so the client address comes from X-Forwarded-For.
const created=new Map<string,number[]>()
function address(req:import('node:http').IncomingMessage){
 const forwarded=process.env.TRUST_PROXY&&String(req.headers['x-forwarded-for']??'').split(',')[0].trim()
 return forwarded||req.socket.remoteAddress||'unknown'
}
function allowCreate(ip:string){
 const now=Date.now(),times=(created.get(ip)??[]).filter(t=>now-t<600000)
 if(times.length>=20)return false
 times.push(now);created.set(ip,times)
 return true
}
const mime:Record<string,string>={webmanifest:'application/manifest+json',wasm:'application/wasm',html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',png:'image/png',woff2:'font/woff2',woff:'font/woff',txt:'text/plain'}
export const server=createServer()
const dev=process.argv.includes('--dev')?await (await import('vite')).createServer({server:{middlewareMode:true,hmr:false}}):null
server.on('request',async(req,res)=>{
 const path=req.url?.split('?')[0]||'/'
 // Lets the page know it can use this server's rooms instead of peer-to-peer.
 if(path==='/play/health'){res.setHeader('content-type','text/plain');res.end('chess-rooms');return}
 if(dev)return dev.middlewares(req,res)
 const file=path==='/'?'/index.html':path
 if(/^\/(assets\/)?[\w.-]+$/.test(file)&&mime[file.split('.').pop()!]){
   try{const data=await readFile('dist'+file)
     res.setHeader('content-type',mime[file.split('.').pop()!])
     if(file.startsWith('/assets/')||file.startsWith('/stockfish-18-'))res.setHeader('Cache-Control','public, max-age=86400')
     res.end(data);return
   }catch{}
 }
 res.writeHead(404).end()
})
const wss=new WebSocketServer({noServer:true,maxPayload:1024})
server.on('upgrade',(req,socket,head)=>{
 const {origin,host}=req.headers
 const allowed=origin&&([`https://${host}`,`http://${host}`,process.env.CHESS_ORIGIN].includes(origin))
 if(req.url!=='/play'||!allowed)return socket.destroy()
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,address(req)))
})
const waiting=new Set<WebSocket>()
setInterval(()=>{for(const ws of wss.clients){
 if(waiting.has(ws))ws.terminate()
 else{waiting.add(ws);ws.ping()}
}},20000).unref()
wss.on('connection',(ws:WebSocket,ip:string)=>{
 let room:Room|undefined,token='',watching=false
 ws.on('pong',()=>waiting.delete(ws))
 ws.on('error',()=>ws.terminate())
 ws.on('message',raw=>{
   try{
     const msg=JSON.parse(raw.toString())
     if(!room){
       if(msg.type==='create'){
         if(rooms.size>=2000)return ws.close(4001,'The server is busy. Try again later.')
         if(!allowCreate(ip))return ws.close(4001,'Too many new rooms. Wait a few minutes and try again.')
         room=new Room(key(),timeControl(msg.time));rooms.set(room.id,room)
       }else if(msg.type==='join'){
         room=rooms.get(msg.id)
         if(!room)return ws.close(4001,'Room expired or unavailable')
       }else return ws.close(4001,'Invalid request')
       const match=room.match
       const seat=msg.type==='create'?'w':match.seat(typeof msg.token==='string'?msg.token:undefined)
       if(!seat){
         // Both seats are taken: a newcomer joins the audience instead.
         if(msg.type!=='join'||room.watchers.size>=20){room=undefined;return ws.close(4001,'Both seats are taken')}
         watching=true;room.watchers.add(ws);room.sync();return
       }
       token=match.tokens[seat]
       room.sockets.get(token)?.close(4001,'Seat resumed in another window')
       room.sockets.set(token,ws)
       match.arrive(seat)
     }else{
       if(watching||room.sockets.get(token)!==ws)return
       const seat=room.match.seatOf(token)
       if(!seat||!room.match.play(seat,msg))return
     }
     room.sync()
   }catch{ws.close(4001,'Invalid request')}
 })
 ws.on('close',()=>{
   waiting.delete(ws)
   if(room&&watching){room.watchers.delete(ws);room.sync();return}
   if(!room||room.sockets.get(token)!==ws)return
   room.sockets.delete(token)
   const seat=room.match.seatOf(token)
   if(seat)room.match.leave(seat)
   room.sync()
 })
})
// Clocks and abandoned seats are checked every second.
setInterval(()=>{for(const r of rooms.values())if(r.match.tick())r.sync()},1000).unref()
const port=Number(process.env.PORT||4173)
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('CHESS on port '+port))
