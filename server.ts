import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {WebSocketServer,WebSocket} from 'ws'
import {Chess,type Color} from 'chess.js'
import {other,result,side,validMove,type Action,type Snapshot} from './src/rules.ts'

const key=()=>randomBytes(18).toString('base64url')
type Player={claimed?:boolean,token:string,socket?:WebSocket}
class Room {
 game=new Chess()
 players:Record<Color,Player>={w:{token:key()},b:{token:key()}}
 over=''
 round=1
 offer:Color|null=null
 again:Color|null=null
 updated=Date.now()
 constructor(public id:string){}
 sync(){
   this.updated=Date.now()
   for(const seat of ['w','b'] as const){
     const {token,socket}=this.players[seat]
     const state:Snapshot={seat,token,id:this.id,round:this.round,connected:!!this.players[other(seat)].socket,
       moves:this.game.history(),over:this.over,offer:this.offer,again:this.again}
     socket?.send(JSON.stringify(state))
   }
 }
 play(c:Color,action:Action){
   if(!this.players[other(c)].socket)return
   if(this.over){
     if(action.type==='rematch'){
       if(this.again===other(c)){
         this.players={w:this.players.b,b:this.players.w}
         this.game=new Chess();this.over='';this.round++;this.again=this.offer=null
       }else this.again=c
     }
   }else if(action.type==='move'&&this.game.turn()===c){
     const move=validMove(this.game,action.choice)
     if(move){this.over=result(this.game);if(this.offer!==c)this.offer=null}
   }else if(action.type==='resign')this.over=side(other(c))+' wins by resignation'
   else if(action.type==='draw'){
     if(this.offer===other(c))this.over='Draw by agreement'
     else this.offer=c
   }else if(action.type==='decline')this.offer=null
 }
}
const rooms=new Map<string,Room>()
setInterval(()=>{
 for(const [id,r] of rooms)if(!r.players.w.socket&&!r.players.b.socket&&Date.now()-r.updated>86400000)rooms.delete(id)
},60000).unref()
const mime:Record<string,string>={wasm:'application/wasm',html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',png:'image/png',woff2:'font/woff2',woff:'font/woff',txt:'text/plain'}
export const server=createServer()
const dev=process.argv.includes('--dev')?await (await import('vite')).createServer({server:{middlewareMode:true,hmr:false}}):null
server.on('request',async(req,res)=>{
 if(dev)return dev.middlewares(req,res)
 const path=req.url?.split('?')[0]||'/'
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
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
})
const waiting=new Set<WebSocket>()
setInterval(()=>{for(const ws of wss.clients){
 if(waiting.has(ws))ws.terminate()
 else{waiting.add(ws);ws.ping()}
}},20000).unref()
wss.on('connection',ws=>{
 let room:Room|undefined
 ws.on('pong',()=>waiting.delete(ws))
 ws.on('error',()=>ws.terminate())
 ws.on('message',raw=>{
   try{
     const msg=JSON.parse(raw.toString())
     if(!room){
       if(msg.type==='create'){
         if(rooms.size>=2000)return ws.close(4001,'Room limit reached')
         room=new Room(key());rooms.set(room.id,room)
       }else if(msg.type==='join'){
         room=rooms.get(msg.id)
         if(!room)return ws.close(4001,'Room expired or unavailable')
       }else return ws.close(4001,'Invalid request')
       const {w,b}=room.players
       const player=msg.type==='create'||msg.token===w.token?w:b
       if(player===b&&b.token!==msg.token&&(b.socket||b.claimed))return ws.close(4001,'Both seats are taken')
       player.claimed=true
       player.socket?.close(4001,'Seat resumed in another window')
       player.socket=ws
     }else{
       const seat=room.players.w.socket===ws?'w':'b'
       if(room.players[seat].socket!==ws)return
       room.play(seat,msg)
     }
     room.sync()
   }catch{ws.close(4001,'Invalid request')}
 })
 ws.on('close',()=>{
   waiting.delete(ws)
   if(!room)return
   for(const p of Object.values(room.players))if(p.socket===ws){delete p.socket;room.sync()}
 })
})
const port=Number(process.env.PORT||4173)
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('CHESS on port '+port))
