import type {Color} from 'chess.js'
import type {Art} from './assets'
import {lengths,roles,type Role,type Pose} from './catalog'
import {frame,figureTheme,W,H,AX,AY} from './figures'
export type Ctx=CanvasRenderingContext2D
// The board canvas holds two device pixels per logical pixel, so figures keep their detail.
export const RES=2
type Cut={canvas:HTMLCanvasElement,x:number,y:number}
export let colored=false
export function setColor(on:boolean){
 if(colored!==on){colored=on;forget()}
}
const sprites=new Map<string,Cut>()
function sprite(role:Role,c:Color,pose:Pose,f:number,rear:boolean){
 const len=lengths[pose]
 // Half-frame steps give 20 fps motion from the 10 fps clips. Standing figures
 // breathe slowly, so whole steps are enough there.
 const step=pose==='idle'?1:2
 const q=(Math.round((((f%len)+len)%len)*step)/step)%len
 const key=figureTheme()+role+c+pose+q+rear
 let cut=sprites.get(key)
 if(!cut){
   // Keep only the figure's bounding box to save memory.
   const px=frame(role,c==='b',pose,q,rear,figureTheme(),colored)
   let x0=W,y0=H,x1=0,y1=0
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[(y*W+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
   if(x1<x0){x0=y0=0;x1=y1=0}
   const canvas=document.createElement('canvas');canvas.width=x1-x0+1;canvas.height=y1-y0+1
   canvas.getContext('2d')!.putImageData(new ImageData(px,W,H),-x0,-y0,x0,y0,canvas.width,canvas.height)
   cut={canvas,x:x0,y:y0}
   sprites.set(key,cut)
 }
 return cut
}
export const forget=()=>sprites.clear()
// Draw the standing frames in idle time so the first board appears without a pause.
let generation=0
export function warm(){
 const session=++generation
 const jobs:(()=>void)[]=[]
 for(const rear of [false,true])for(const c of ['w','b'] as const)for(const role of roles)
   for(let f=0;f<lengths.idle;f++)jobs.push(()=>sprite(role,c,'idle',f,rear))
 const idle=(window as any).requestIdleCallback??((cb:(d:{timeRemaining:()=>number})=>void)=>setTimeout(()=>cb({timeRemaining:()=>8}),16))
 const run=(d:{timeRemaining:()=>number})=>{
   if(generation!==session)return
   const start=performance.now()
   while(performance.now()-start<9&&jobs.length&&d.timeRemaining()>5)jobs.shift()!()
   if(jobs.length)idle(run)
 }
 idle(run)
}
export function character(ctx:Ctx,_art:Art,role:Role,c:Color,x:number,y:number,face:number,pose:Pose,f:number,size=1,sy=size,angle=0,rear=false){
 const {canvas,x:cx,y:cy}=sprite(role,c,pose,f,rear)
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face,1)
 ctx.rotate(angle)
 ctx.drawImage(canvas,(cx-AX)/RES*size,(cy-AY)/RES*sy,canvas.width/RES*size,canvas.height/RES*sy)
 ctx.restore()
}
// px is the pixel size: effects inside battle close-ups use .5 to match the figures' detail.
export function line(ctx:Ctx,x:number,y:number,u:number,v:number,white=false,width=1,px=1){
 ctx.fillStyle=colored?(white?'#ffeb8e':'#100e29'):white?'white':'black'
 const n=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))/px)||1,w=width*px,snap=(a:number)=>Math.round(a/px)*px
 for(let i=0;i<=n;i++)ctx.fillRect(snap(x+(u-x)*i/n)-(width>>1)*px,snap(y+(v-y)*i/n)-(width>>1)*px,w,w)
}
// An oval shadow. With px<1 (battle close-ups) it is drawn finer and fades at the rim.
export function ground(ctx:Ctx,x:number,y:number,s:number,px=1){
 ctx.fillStyle=colored?'#0a0c29bb':'black'
 for(let i=-3;i<=3;i+=px){
   const w=Math.round(s*(18-i*i)/px)*px
   if(px<1&&Math.abs(i)>2){
     for(let k=-w;k<w;k+=px*2)ctx.fillRect(Math.round(x/px)*px+k+(i/px&1)*px,y+i,px,px)
   }else ctx.fillRect(Math.round(x/px)*px-w,Math.round(y/px)*px+i,w*2,px)
 }
}

// Army previews use the same material ramps and poses as the board. Passing
// a theme explicitly lets a preview render without changing the current game.
export function lineup(canvas:HTMLCanvasElement,id:Art['theme']){
 canvas.width=672;canvas.height=144
 const ctx=canvas.getContext('2d')!
 roles.forEach((role,i)=>{
   const px=frame(role,false,'idle',0,false,id,colored)
   ctx.putImageData(new ImageData(px,W,H),i*112+49-AX,128-AY,AX-49,AY-128,112,144)
 })
}
