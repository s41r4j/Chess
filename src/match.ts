// Shared rules for a two-player room. The Node room server and the browser that hosts
// a peer-to-peer game both run this class, so both enforce the same game.
import {Chess,type Color} from 'chess.js'
import {other,result,side,validMove,type Action,type Snapshot} from './rules'

export const GRACE=10*60_000 // how long a seat may stay empty before it forfeits or the invitation expires

export type TimeControl={base:number,inc:number}
export class Clock{
 w:number;b:number
 turn:Color|null=null
 since=0
 constructor(public base:number,public inc:number){this.w=this.b=base}
 left(c:Color,now:number){return this[c]-(this.turn===c?now-this.since:0)}
 pause(now:number){if(this.turn){this[this.turn]-=now-this.since;this.turn=null}}
 run(c:Color,now:number){this.pause(now);this.turn=c;this.since=now}
 // c has just moved: charge the thinking time, add the increment, start the opponent.
 moved(c:Color,now:number){
   if(this.turn===c)this[c]-=now-this.since
   this[c]+=this.inc
   this.turn=other(c);this.since=now
 }
 flagged(now:number){return this.turn&&this.left(this.turn,now)<=0?this.turn:null}
 view(now:number){return {w:Math.max(0,this.left('w',now)),b:Math.max(0,this.left('b',now)),turn:this.turn,base:this.base,inc:this.inc}}
 static from(v:{w:number,b:number,base:number,inc:number}){const c=new Clock(v.base,v.inc);c.w=v.w;c.b=v.b;return c}
}
export type ClockView=ReturnType<Clock['view']>

// Running out of time loses, unless the opponent cannot possibly mate.
export function timeout(game:Chess,flag:Color){
 const winner=other(flag)
 const rest=game.board().flat().filter(p=>p&&p.color===winner&&p.type!=='k')
 if(!rest.length||rest.length===1&&(rest[0]!.type==='n'||rest[0]!.type==='b'))return 'Draw by timeout vs insufficient material'
 return side(winner)+' wins on time'
}

export class Match{
 game=new Chess()
 over=''
 round=1
 offer:Color|null=null
 again:Color|null=null
 tokens:Record<Color,string>
 claimed={w:true,b:false}
 present={w:false,b:false}
 away:Record<Color,number>={w:0,b:0}
 clock?:Clock
 created=Date.now()
 constructor(public id:string,key:()=>string,public time?:TimeControl){
   this.tokens={w:key(),b:key()}
   if(time)this.clock=new Clock(time.base,time.inc)
 }
 // The creator holds White's token. A newcomer claims Black once; a known token resumes its seat.
 seat(token?:string):Color|null{
   if(token&&token===this.tokens.w)return 'w'
   if(token&&token===this.tokens.b)return 'b'
   if(!this.claimed.b){this.claimed.b=true;return 'b'}
   return null
 }
 seatOf(token:string):Color|null{return token===this.tokens.w?'w':token===this.tokens.b?'b':null}
 arrive(c:Color,now=Date.now()){this.present[c]=true;this.away[c]=0;this.resume(now)}
 leave(c:Color,now=Date.now()){
   this.present[c]=false;this.away[c]=now
   this.clock?.pause(now)
 }
 private resume(now:number){
   // The clock runs only while both players are here and the game is under way.
   if(this.clock&&!this.over&&this.present.w&&this.present.b&&this.game.history().length)this.clock.run(this.game.turn(),now)
 }
 play(c:Color,action:Action,now=Date.now()){
   if(!this.present[other(c)])return false
   if(this.over){
     if(action.type!=='rematch')return false
     if(this.again===other(c)){
       // Colors swap with each rematch, so the tokens trade seats.
       this.tokens={w:this.tokens.b,b:this.tokens.w}
       this.present={w:this.present.b,b:this.present.w}
       this.game=new Chess();this.over='';this.round++;this.again=this.offer=null
       if(this.time)this.clock=new Clock(this.time.base,this.time.inc)
     }else this.again=c
     return true
   }
   if(this.tick(now))return true
   if(action.type==='move'&&this.game.turn()===c){
     const move=validMove(this.game,action.choice)
     if(!move)return false
     this.over=result(this.game)
     if(this.offer!==c)this.offer=null
     if(this.clock){
       if(this.over)this.clock.pause(now)
       else if(this.game.history().length===1)this.clock.run(this.game.turn(),now)
       else this.clock.moved(c,now)
     }
   }else if(action.type==='resign')this.over=side(other(c))+' wins by resignation'
   else if(action.type==='draw'){
     if(this.offer===other(c))this.over='Draw by agreement'
     else this.offer=c
   }else if(action.type==='decline')this.offer=null
   else return false
   if(this.over)this.clock?.pause(now)
   return true
 }
 // Flags fallen clocks and long absences. Returns true when the game state changed.
 tick(now=Date.now()){
   if(this.over)return false
   const flag=this.clock?.flagged(now)
   if(flag){this.clock!.pause(now);this.over=timeout(this.game,flag);return true}
   if(this.claimed.b&&this.game.history().length)for(const c of ['w','b'] as const){
     if(!this.present[c]&&this.present[other(c)]&&this.away[c]&&now-this.away[c]>GRACE){
       this.over=side(other(c))+' wins · opponent left';this.clock?.pause(now)
       return true
     }
   }
   return false
 }
 snapshot(seat:Color,now=Date.now()):Snapshot{
   const foe=other(seat)
   return {seat,token:this.tokens[seat],id:this.id,round:this.round,connected:this.present[foe],
     moves:this.game.history(),over:this.over,offer:this.offer,again:this.again,
     clock:this.clock?.view(now),away:!this.present[foe]&&this.away[foe]?now-this.away[foe]:0,
     waiting:!this.claimed.b?now-this.created:0}
 }
 save(){
   return {id:this.id,moves:this.game.history(),over:this.over,round:this.round,offer:this.offer,again:this.again,
     tokens:this.tokens,claimed:this.claimed,time:this.time,clock:this.clock&&{w:this.clock.w,b:this.clock.b,base:this.clock.base,inc:this.clock.inc},created:this.created}
 }
 static load(data:ReturnType<Match['save']>){
   const m=new Match(data.id,()=>'',data.time)
   for(const san of data.moves)m.game.move(san)
   Object.assign(m,{over:data.over,round:data.round,offer:data.offer,again:data.again,tokens:data.tokens,claimed:data.claimed,created:data.created})
   if(data.clock)m.clock=Clock.from(data.clock)
   return m
 }
}
