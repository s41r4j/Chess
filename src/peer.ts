// Peer-to-peer online play for static hosting (GitHub Pages, Vercel, any file host).
// The player who creates the game hosts it: their browser runs the Match and checks
// every move. A free PeerJS broker only introduces the two browsers; moves then travel
// directly between them over WebRTC. The host's tab must stay open.
import type {DataConnection,Peer as PeerType} from 'peerjs'
import {GRACE,Match,type TimeControl} from './match'
import type {Action,Snapshot} from './rules'
import type {Online} from './network'

const BEAT=4000,LOST=13000,DIAL=15000
// PeerJS ships a public STUN server and its own free TURN relays. A build can add more
// reliable servers, for example a paid TURN service, as JSON in VITE_ICE_SERVERS:
// [{"urls":"turn:turn.example.com:3478","username":"…","credential":"…"}]
function iceServers(defaults:RTCIceServer[]):RTCIceServer[]{
 let extra:RTCIceServer[]=[]
 try{extra=JSON.parse(import.meta.env.VITE_ICE_SERVERS||'[]')}catch{}
 return [...(Array.isArray(extra)?extra:[]),{urls:'stun:stun.cloudflare.com:3478'},...defaults]
}
const BLOCKED='Your browsers cannot reach each other directly. Some office, school and mobile networks block this. Still trying… If it keeps failing, one of you can switch networks (for example to a phone hotspot).'
function rand(n:number){
 const abc='abcdefghijkmnpqrstuvwxyz23456789',bytes=crypto.getRandomValues(new Uint8Array(n))
 return Array.from(bytes,b=>abc[b%abc.length]).join('')
}
const store={
 get:(k:string)=>{try{return sessionStorage.getItem(k)}catch{return null}},
 set:(k:string,v:string)=>{try{sessionStorage.setItem(k,v)}catch{}},
 drop:(k:string)=>{try{sessionStorage.removeItem(k)}catch{}}
}
export const isPeerInvite=(hash:string)=>hash.startsWith('#p-')

export class PeerLink implements Online{
 state?:Snapshot
 issue=''
 id:string
 hosting:boolean
 private peer?:PeerType
 private conn?:DataConnection
 private match?:Match
 private me=''
 private guest?:{conn:DataConnection,token:string,seen:number}
 private watchers=new Map<DataConnection,number>() // spectators and when each was last heard from
 private seen=0
 private timers:number[]=[]
 private pending?:number
 private closed=false
 private fatal=false
 private since=Date.now()
 private lastBeat=0
 constructor(private update:(s?:Snapshot)=>void,invite?:string,private time?:TimeControl){
   this.id=invite??'chs-'+rand(14)
   // Reloading the host's tab finds its saved table and keeps hosting.
   this.hosting=!invite||!!store.get('CHESS.p2p.'+invite)
 }
 invite(){return location.origin+location.pathname+location.search+'#p-'+this.id}
 async connect(){
   this.issue=this.hosting?'Opening your table…':'Connecting to your friend…'
   this.update()
   let Peer:typeof PeerType,options:{debug:0,config:RTCConfiguration}
   try{
     const lib=await import('peerjs')
     Peer=lib.Peer
     options={debug:0,config:{...lib.util.defaultConfig,iceServers:iceServers(lib.util.defaultConfig.iceServers??[])}}
   }
   catch{this.issue='Could not load online play. Check your internet connection.';this.update();return}
   if(this.closed)return
   if(this.hosting)this.host(Peer,options);else this.join(Peer,options)
   this.timers.push(window.setInterval(()=>this.beat(),1000))
 }
 send(action:Action){
   if(this.hosting){
     const seat=this.match&&this.match.seatOf(this.me)
     if(seat&&this.match!.play(seat,action))this.publish()
   }else if(this.conn?.open)this.conn.send(action)
 }
 leave(){
   this.closed=true
   for(const w of this.watchers.keys())try{w.close()}catch{}
   for(const t of this.timers)clearInterval(t)
   clearTimeout(this.pending)
   if(this.hosting)store.drop('CHESS.p2p.'+this.id)
   try{this.guest?.conn.close();this.conn?.close();this.peer?.destroy()}catch{}
   history.replaceState(null,'',location.pathname+location.search)
 }

 // Host side
 private host(Peer:typeof PeerType,options:object){
   const saved=store.get('CHESS.p2p.'+this.id)
   const match=this.match=saved?Match.load(JSON.parse(saved)):new Match(this.id,()=>rand(20),this.time)
   this.me=store.get('CHESS.room.'+this.id)??match.tokens.w
   match.arrive(match.seatOf(this.me)??'w')
   const open=()=>{
     if(this.closed)return
     const peer=this.peer=new Peer(this.id,options)
     peer.on('open',()=>{this.issue='';this.publish()})
     peer.on('connection',c=>this.accept(c))
     peer.on('disconnected',()=>{if(!this.closed&&!peer.destroyed)setTimeout(()=>peer.reconnect(),2000)})
     peer.on('error',e=>{
       if(this.closed)return
       const type=(e as {type?:string}).type
       if(type==='unavailable-id'){
         // The previous page of this tab is still registered; it frees up within a minute.
         this.issue='Reopening your table…';peer.destroy();setTimeout(open,4000)
       }else if(type==='browser-incompatible'){
         this.issue='This browser cannot play online. Try a current Chrome, Edge, Firefox or Safari.'
       }else if(type!=='peer-unavailable'){
         this.issue='Online service unreachable. Retrying…';peer.destroy();setTimeout(open,5000)
       }
       this.update()
     })
   }
   open()
 }
 private accept(c:DataConnection){
   const match=this.match!
   c.on('data',raw=>{
     const msg=raw as {type?:string,token?:unknown}
     if(!msg||typeof msg!=='object')return
     if(this.watchers.has(c)){this.watchers.set(c,Date.now());return}
     if(this.guest?.conn===c){
       this.guest.seen=Date.now()
       if(msg.type==='ping')return
       const seat=match.seatOf(this.guest.token)
       if(seat&&match.play(seat,msg as Action))this.publish()
       return
     }
     if(msg.type!=='join')return
     const seat=match.seat(typeof msg.token==='string'?msg.token:undefined)
     if(!seat&&this.watchers.size<8){
       // Both seats are taken: a newcomer joins the audience instead.
       this.watchers.set(c,Date.now());this.publish();return
     }
     if(!seat||seat===match.seatOf(this.me)){
       c.send({error:'Both seats are taken'});setTimeout(()=>c.close(),800);return
     }
     if(this.guest){try{this.guest.conn.send({error:'Seat resumed in another window'});this.guest.conn.close()}catch{}}
     this.guest={conn:c,token:match.tokens[seat],seen:Date.now()}
     match.arrive(seat)
     this.publish()
   })
   const gone=()=>{
     if(this.watchers.delete(c))this.publish()
     else if(this.guest?.conn===c)this.drop()
   }
   c.on('close',gone)
   c.on('error',gone)
 }
 private drop(){
   const g=this.guest
   if(!g)return
   this.guest=undefined
   const seat=this.match!.seatOf(g.token)
   if(seat)this.match!.leave(seat)
   try{g.conn.close()}catch{}
   this.publish()
 }
 private publish(){
   const m=this.match!
   m.watchers=this.watchers.size
   if(this.watchers.size){
     const view=m.watch()
     for(const w of this.watchers.keys())try{w.send(view)}catch{}
   }
   store.set('CHESS.p2p.'+this.id,JSON.stringify(m.save()))
   store.set('CHESS.room.'+this.id,this.me)
   const g=this.guest
   if(g){
     const seat=m.seatOf(g.token)
     if(seat)try{g.conn.send(m.snapshot(seat))}catch{}
   }
   const mine=m.seatOf(this.me)
   if(!mine)return
   this.state=m.snapshot(mine)
   history.replaceState(null,'','#p-'+this.id)
   this.update(this.state)
 }

 // Guest side
 private join(Peer:typeof PeerType,options:object){
   const peer=this.peer=new Peer(options)
   peer.on('open',()=>this.dial())
   peer.on('disconnected',()=>{if(!this.closed&&!peer.destroyed)setTimeout(()=>peer.reconnect(),2000)})
   peer.on('error',e=>{
     if(this.closed||this.fatal)return
     const type=(e as {type?:string}).type
     if(type==='peer-unavailable'){
       this.issue=this.state?'Your friend’s tab is closed or offline. Waiting for it to return…':'This table is not open. Your friend must keep the game tab open. Retrying…'
       this.retry()
     }else if(type==='browser-incompatible'){
       this.issue='This browser cannot play online. Try a current Chrome, Edge, Firefox or Safari.';this.fatal=true
     }else{this.issue='Online service unreachable. Retrying…';this.retry()}
     this.update()
   })
 }
 private retry(delay=3500){
   clearTimeout(this.pending)
   this.pending=window.setTimeout(()=>this.dial(),delay)
 }
 private dial(){
   if(this.closed||this.fatal||!this.peer)return
   if(Date.now()-this.since>GRACE){
     this.issue=this.state?'Your friend did not return within 10 minutes.':'Could not reach this table for 10 minutes. Ask your friend for a new invitation.'
     this.fatal=true;this.update();return
   }
   if(this.peer.disconnected){this.retry();return}
   const c=this.conn=this.peer.connect(this.id,{reliable:true,serialization:'json'})
   // The broker found the host, but the direct link is still not up: a strict network is likely.
   const stuck=window.setTimeout(()=>{
     if(c!==this.conn||c.open||this.closed||this.fatal)return
     this.conn=undefined;this.issue=BLOCKED;this.update()
     try{c.close()}catch{}
     this.retry(1500)
   },DIAL)
   c.on('open',()=>{
     clearTimeout(stuck)
     if(c!==this.conn)return
     this.seen=Date.now()
     c.send({type:'join',token:store.get('CHESS.room.'+this.id)??undefined})
   })
   c.on('data',raw=>{
     if(c!==this.conn)return
     this.seen=Date.now()
     const msg=raw as Snapshot&{error?:string}
     if(msg.error){this.issue=msg.error;this.fatal=true;this.update();return}
     if(!Array.isArray(msg.moves))return
     this.state=msg;this.issue='';this.since=Date.now()
     store.set('CHESS.room.'+this.id,msg.token)
     history.replaceState(null,'','#p-'+this.id)
     this.update(msg)
   })
   c.on('close',()=>{
     clearTimeout(stuck)
     if(c!==this.conn||this.closed||this.fatal)return
     this.conn=undefined
     this.issue='Connection lost. Reconnecting…'
     this.update();this.retry(1500)
   })
 }

 // Heartbeats find silent drops (closed laptops, lost Wi-Fi) that WebRTC does not report.
 private beat(){
   const now=Date.now()
   const send=now-this.lastBeat>=BEAT
   if(send)this.lastBeat=now
   if(this.hosting){
     const m=this.match
     if(!m)return
     if(this.guest&&now-this.guest.seen>LOST)this.drop()
     for(const [w,seen] of this.watchers)if(now-seen>LOST){this.watchers.delete(w);try{w.close()}catch{}}
     if(!m.claimed.b&&now-m.created>GRACE){
       this.issue='The invitation expired after 10 minutes. Start a new online game.'
       this.update();this.leave();return
     }
     if(m.tick(now)||send)this.publish()
   }else if(this.conn?.open){
     if(now-this.seen>LOST){this.conn.close();return}
     if(send)this.conn.send({type:'ping'})
   }
 }
}
