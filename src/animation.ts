import {Chess,type Move} from 'chess.js'
import {figureTheme} from './figures'
import {script,duration} from './duels'
export function clip(move:Move,battles=true){
 const steps=5+Math.max(Math.abs(move.to.charCodeAt(0)-move.from.charCodeAt(0)),Math.abs(+move.to[1]-+move.from[1]))
 const score=battles&&move.captured?script(figureTheme(),move.piece,move.captured):null
 const mate=battles&&move.san.endsWith('#'),end=steps+(score?duration(score):0)
 return {move,before:new Chess(move.before),after:new Chess(move.after),steps,score,end,mate,epic:mate,length:end+(mate?19:0)}
}
export class Timeline{
 replay=false
 queue:ReturnType<typeof clip>[]=[]
 position=0
 speed=1
 get current(){return this.queue[0]}
 get frame(){return Math.floor(this.position)}
 add(move:Move,battles=true){
   if(!this.speed)return
   const c=clip(move,battles)
   this.queue.push(c)
   return c
 }
 skip(){this.replay=false;this.queue=[];this.position=0}
 advance(ms:number){
   const c=this.current
   if(!c)return
   const slow=c.epic&&this.frame>=c.end-10&&this.frame<c.end
   this.position+=ms*this.speed*(slow?.62:1)/100
   if(this.position>=c.length){this.position=0;this.queue.shift();if(!this.current)this.replay=false}
 }
}
