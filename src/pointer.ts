import type {Chess,Square} from 'chess.js'
import {perspective} from './geometry'

export type Drag={source:Square,x:number,y:number,target?:Square}
type State={game:Chess,camera:typeof perspective,flip:boolean,selected?:Square}
function pick({game,flip,selected,camera:{hit,point}}:State,x:number,y:number){
 const target=hit(x,y,flip)
 const legal=selected?game.moves({square:selected,verbose:true}):[]
 if(target&&(legal.some(m=>m.to===target)||game.get(target)?.color===game.turn()))return target
 // Heads can project into the next rank. Aim for the closest visible body.
 const figure=game.board().flat().filter(p=>!!p).filter(p=>p.color===game.turn()||legal.some(m=>m.to===p.square)).map(p=>({
   ...point(p.square,flip),sq:p.square,height:p.type==='p'?36:p.type==='r'?35:49
 })).filter(p=>Math.abs(p.x-x)<12*p.s&&y<=p.y+2&&y>=p.y-p.height*p.s)
 .sort((a,b)=>b.y-a.y)[0]
 return figure?.sq??target
}
export function controls(canvas:HTMLCanvasElement,state:()=>State|undefined,select:(sq?:Square)=>void){
 let press:{sq:Square,id:number,x:number,y:number,own:boolean}|undefined
 let drag:Drag|undefined
 const coords=(e:PointerEvent)=>{
   const b=canvas.getBoundingClientRect()
   return {x:(e.clientX-b.left)*544/b.width,y:(e.clientY-b.top)*canvas.height/b.height}
 }
 function clear(){press=drag=undefined;canvas.style.cursor='pointer'}
 canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   const view=state()
   if(!view)return
   const {x,y}=coords(e),sq=pick(view,x,y)
   if(!sq)return
   press={sq,id:e.pointerId,x,y,own:view.game.get(sq)?.color===view.game.turn()}
   canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
   const view=state()
   if(!view||!press?.own||press.id!==e.pointerId)return
   const {x,y}=coords(e)
   if(!drag&&Math.hypot(x-press.x,y-press.y)<4)return
   if(!drag&&view.selected!==press.sq)select(press.sq)
   canvas.style.cursor='grabbing'
   drag={source:press.sq,x,y,target:view.camera.hit(x,y,view.flip)}
 }
 canvas.onpointerup=e=>{
   if(!press||press.id!==e.pointerId)return
   const {sq}=press,view=state(),moved=!!drag
   clear()
   if(!view)return
   if(!moved){select(sq);return}
   const {x,y}=coords(e),target=view.camera.hit(x,y,view.flip)
   if(target&&view.game.moves({square:sq,verbose:true}).some(m=>m.to===target))select(target)
 }
 canvas.onlostpointercapture=canvas.onpointercancel=clear
 return {get drag(){return drag},clear}
}
