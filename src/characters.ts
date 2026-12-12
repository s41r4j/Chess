import type {Color} from 'chess.js'
import type {Art} from './assets'
import type {Role,Pose} from './catalog'
export type Ctx=CanvasRenderingContext2D
export function character(ctx:Ctx,art:Art,role:Role,c:Color,x:number,y:number,face:number,pose:Pose,f:number,size=1,sy=size,angle=0,rear=false){
 const {w,h,x0,y0,clips,roles}=art.meta
 const clip=rear?art.meta.rear[pose]??clips[pose]:clips[pose]
 const row=roles.indexOf(role)+(c==='b'?6:0)
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face,1)
 ctx.rotate(angle)
 ctx.drawImage(art.atlas,(clip.start+Math.floor(f)%clip.length)*w,row*h,w,h,-Math.round(x0*size),-Math.round(y0*sy),Math.round(w*size),Math.round(h*sy))
 ctx.restore()
}
export function line(ctx:Ctx,x:number,y:number,u:number,v:number,white=false,width=1){
 ctx.fillStyle=white?'white':'black'
 const n=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v)))||1
 for(let i=0;i<=n;i++)ctx.fillRect(Math.round(x+(u-x)*i/n)-(width>>1),Math.round(y+(v-y)*i/n)-(width>>1),width,width)
}
export function ground(ctx:Ctx,x:number,y:number,s:number){
 ctx.fillStyle='black'
 for(let i=-3;i<=3;i++){
 const w=Math.round(s*(18-i*i))
 ctx.fillRect(Math.round(x)-w,Math.round(y)+i,w*2,1)
 }
}
