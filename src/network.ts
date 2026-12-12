import type {Action,Snapshot} from './rules'
const endpoint=import.meta.env.VITE_ROOM_URL||location.origin.replace(/^http/,'ws')+'/play'
export class Link{
 socket?:WebSocket
 id=location.hash.slice(1)
 state?:Snapshot
 issue=''
 retry?:number
 failures=0
 constructor(private update:(snapshot?:Snapshot)=>void){}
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
     socket.send(JSON.stringify(this.id?{type:'join',id:this.id,token}:{type:'create'}))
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
   history.replaceState(null,'',location.pathname)
 }
}
