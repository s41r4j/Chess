import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
process.env.PORT='4193'
const {server}=await import('../server.ts')
after(()=>server.close())
const url='ws://127.0.0.1:4193/play',origin='http://127.0.0.1:4193'
type Reply={code?:number,reason?:string,state?:any}
// Opens a socket, sends one message and resolves with the first snapshot or the close reason.
function send(msg:object,keep=false){
 return new Promise<Reply&{ws:WebSocket}>((done,fail)=>{
   const ws=new WebSocket(url,{origin})
   ws.on('open',()=>ws.send(JSON.stringify(msg)))
   ws.on('message',raw=>{if(!keep)ws.close();done({ws,state:JSON.parse(raw.toString())})})
   ws.on('close',(code,reason)=>done({ws,code,reason:reason.toString()}))
   ws.on('error',fail)
 })
}
test('rejects sockets from a foreign origin',async()=>{
 const code=await new Promise(done=>{
   const ws=new WebSocket(url,{origin:'https://evil.example'})
   ws.on('error',()=>done('refused'));ws.on('open',()=>done('open'))
 })
 assert.equal(code,'refused')
})
test('creator plays White, guest claims Black, server validates moves',async()=>{
 const host=await send({type:'create'},true)
 assert.equal(host.state.seat,'w')
 const guest=await send({type:'join',id:host.state.id},true)
 assert.equal(guest.state.seat,'b')
 try{
   const next=new Promise<any>(done=>host.ws.on('message',raw=>{const m=JSON.parse(raw.toString());if(m.moves.length)done(m)}))
   host.ws.send(JSON.stringify({type:'move',choice:{from:'e2',to:'e5'}}))
   host.ws.send(JSON.stringify({type:'move',choice:{from:'e2',to:'e4'}}))
   // The illegal move is ignored; the legal one is applied and sent to both players.
   assert.deepEqual((await next).moves,['e4'])
   // A third visitor watches: they see the game but hold no seat.
   const third=await send({type:'join',id:host.state.id})
   assert.equal(third.state.watch,true)
   assert.equal(third.state.token,'')
   assert.deepEqual(third.state.moves,['e4'])
 }finally{host.ws.close();guest.ws.close()}
})
test('limits room creation from one address',async()=>{
 const replies=[]
 for(let i=0;i<20;i++)replies.push(await send({type:'create'}))
 const blocked=replies.filter(r=>r.code===4001).length
 const last=await send({type:'create'})
 assert.equal(last.code,4001)
 assert.match(last.reason!,/Too many new rooms/)
 assert.ok(blocked<20)
})
