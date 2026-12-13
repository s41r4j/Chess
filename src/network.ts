import type {Action,Snapshot} from './rules'
import type {TimeControl} from './match'

// Both transports, the Node room server and peer-to-peer, look the same to the game.
export interface Online{
 state?:Snapshot
 issue:string
 id:string
 hosting:boolean
 connect():void
 send(action:Action):void
 leave():void
 invite():string
}

const endpoint=import.meta.env.VITE_ROOM_URL||location.origin.replace(/^http/,'ws')+'/play'
// A room server is used when the build names one, or when this page is served by it.
export async function roomServer(){
 if(import.meta.env.VITE_ROOM_URL)return true
 if(location.protocol==='file:')return false
 try{
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),1500)
   const res=await fetch(location.origin+'/play/health',{cache:'no-store',signal:ctl.signal})
   clearTimeout(timer)
   return res.ok&&(await res.text()).trim()==='chess-rooms'
 }catch{return false}
}

export class Link implements Online{
 socket?:WebSocket
 id=location.hash.slice(1)
 state?:Snapshot
 issue=''
 retry?:number
 failures=0
 hosting=false
 constructor(private update:(snapshot?:Snapshot)=>void,private time?:TimeControl){}
 invite(){return location.href}
 connect(){
   this.issue=this.id?'Joining room…':'Creating room…'
   this.update()
   let socket:WebSocket
   try{socket=this.socket=new WebSocket(endpoint)}
   catch{this.issue='Check the multiplayer server address.';this.update();return}
   socket.onopen=()=>{
     if(this.socket!==socket)return
     let token=this.state?.token
     try{token??=sessionStorage.getItem('CHESS.room.'+this.id)??undefined}catch{}
     socket.send(JSON.stringify(this.id?{type:'join',id:this.id,token}:{type:'create',time:this.time}))
   }
   socket.onmessage=event=>{
     if(this.socket!==socket)return
     const next:Snapshot=JSON.parse(event.data)
     this.state=next;this.id=next.id;this.issue='';this.failures=0
     try{sessionStorage.setItem('CHESS.room.'+this.id,next.token)}catch{}
     history.replaceState(null,'','#'+this.id)
     this.update(next)
   }
   socket.onclose=e=>{
     if(this.socket!==socket)return
     this.issue=e.code===4001?e.reason:this.state?'Reconnecting…':'Room server unavailable. Retrying…'
     this.update()
     if(e.code!==4001)this.retry=window.setTimeout(()=>this.connect(),Math.min(12000,650*2**this.failures++))
   }
 }
 send(action:Action){if(this.socket?.readyState===1)this.socket.send(JSON.stringify(action))}
 leave(){
   clearTimeout(this.retry)
   this.socket?.close();this.socket=undefined
   history.replaceState(null,'',location.pathname+location.search)
 }
}
