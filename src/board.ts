import type {Chess,Square,Move} from 'chess.js'
import {character,ground,line,RES,type Ctx} from './characters'
import type {Art} from './assets'
import type {Cue} from './audio'
import {perspective} from './geometry'
import {captureSquare} from './rules'
import type {Timeline} from './animation'
import type {Drag} from './pointer'
import {duel,impact} from './combat'
const glyphs=[
 '0e11111f111111','1e11111e11111e','0f10101010100f','1e11111111111e','1f10101e10101f','1f10101e101010','0f10101711110f','1111111f111111',
 '040c040404040e','0e11010204081f','1e01010e01011e','02060a121f0202','1f10101e01011e','0e10101e11110e','1f010204080808','0e11110e11110e'
]
function glyph(ctx:Ctx,x:number,y:number,n:number){
 ctx.fillStyle='white'
 for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(parseInt(glyphs[n].slice(j*2,j*2+2),16)&(16>>i))ctx.fillRect(x-2+i,y-3+j,1,1)
}
function outline(ctx:Ctx,col:number,row:number,k:number,{across,depth}:typeof perspective){
 for(const [w,white] of [[3,false],[1,true]] as const)for(let i=0;i<4;i++){
   let edge=(j:number)=>[across(col+Number(j===1||j===2),row+Number(j>=2))+(j===1||j===2?-k:k),depth(row+Number(j>=2))+(j<2?k:-k)]
   let a=edge(i),b=edge((i+1)%4)
   line(ctx,a[0],a[1],b[0],b[1],white,w)
 }
}
// The battle floor: large squares in perspective. Light squares are plain and dark
// squares a light, even dot screen, so the fighters stay the darkest, busiest thing
// on screen. Built once at logical resolution.
let floorArt:HTMLCanvasElement|undefined
function floor(){
 if(floorArt)return floorArt
 const w=544,h=480,c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d')!,img=g.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const d=y+7,u=(x-272)*30/d+10,v=5200/d
   const dark=((Math.floor(u/20)+Math.floor(v/20))&1)===1
   let white=dark?!((x&1)===0&&(y&1)===0&&((x>>1)+(y>>1)&1)===0)&&!(y<60&&(x+y)%3===0):true
   // Distant squares melt into haze; seams between squares are drawn in black.
   if(y<10)white=((x+y)&3)!==0
   const seam=Math.abs(((u%20)+20)%20-10)>9.6-y*.004||Math.abs(((v%20)+20)%20-10)>9.75
   if(seam&&y>3)white=false
   const k=(y*w+x)*4
   img.data[k]=img.data[k+1]=img.data[k+2]=white?255:0;img.data[k+3]=255
 }
 g.putImageData(img,0,0)
 return floorArt=c
}
// A fine screen of white dots laid over the scenery, so the backdrop recedes like
// distant haze and never competes with the figures.
let hazeArt:CanvasPattern|null|undefined
function haze(ctx:Ctx){
 if(hazeArt!==undefined)return hazeArt
 const c=document.createElement('canvas');c.width=c.height=2
 const g=c.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,1,1);g.fillRect(1,1,1,1)
 return hazeArt=ctx.createPattern(c,'repeat')
}
// Whether a scenery strip has a dark sky, judged from its top rows.
const skies=new WeakMap<CanvasImageSource,boolean>()
function nightSky(land:HTMLImageElement|HTMLCanvasElement){
 let dark=skies.get(land)
 if(dark===undefined){
   const c=document.createElement('canvas');c.width=544;c.height=4
   const g=c.getContext('2d')!;g.drawImage(land,0,0,544,4,0,0,544,4)
   const d=g.getImageData(0,0,544,4).data;let sum=0
   for(let i=0;i<d.length;i+=4)sum+=d[i]
   dark=sum/(d.length/4)<128;skies.set(land,dark)
 }
 return dark
}
export function stage(ctx:Ctx,art:Art,h:number,groundY:number,x:number,age:number){
 const horizon=Math.round(groundY-58)
 ctx.fillStyle='white';ctx.fillRect(0,0,544,h)
 // Scenery from the valley, magnified and panned a little toward the duel.
 // The strip is magnified at most 2.3 times so the scenery keeps its detail; any
 // sky left above it continues the strip's top row.
 const tall=Math.min(200,Math.max(160,horizon)),sw=Math.round(88*544/tall)
 const sx=Math.max(0,Math.min(544-sw,x-sw/2+age*1.5))
 ctx.drawImage(art.land,sx,0,sw,88,0,horizon-tall,544,tall)
 if(horizon>tall){ctx.fillStyle=nightSky(art.land)?'black':'white';ctx.fillRect(0,0,544,horizon-tall+1)}
 const screen=haze(ctx)
 if(screen){
   // The screen works in device pixels, so it stays fine at any zoom.
   const t=ctx.getTransform(),top=t.f
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=screen
   ctx.fillRect(Math.floor(t.e),Math.floor(top),Math.ceil(544*t.a),Math.ceil(horizon*t.d))
   ctx.restore()
 }
 ctx.drawImage(floor(),0,0,544,Math.max(1,h-horizon),0,horizon,544,Math.max(1,h-horizon))
 ctx.fillStyle='black';ctx.fillRect(0,horizon-1,544,2)
}
function bars(ctx:Ctx,h:number,age:number){
 const bar=age===0?64:age===1?34:18
 ctx.fillStyle='black';ctx.fillRect(0,0,544,bar);ctx.fillRect(0,h-bar,544,bar)
 ctx.fillStyle='white';ctx.fillRect(0,bar,544,1);ctx.fillRect(0,h-bar-1,544,1)
}
let cached: {game:Chess,fen:string,last?:Move}|undefined
function lastMove(game:Chess){
 const fen=game.fen()
 if(cached?.game!==game||cached.fen!==fen)cached={game,fen,last:game.history({verbose:true}).at(-1)}
 return cached.last
}
export function board(ctx:Ctx,art:Art,game:Chess,anim:Timeline,tick:number,flip:boolean,sel:Square|undefined,focus:Square|undefined,play:(cue:Cue)=>void,drag?:Drag,camera=perspective,marks:Square[]=[]){
 const {point,depth,across,top}=camera
 const current=anim.current,f=anim.frame,sub=Math.max(0,anim.position-f)
 const finale=current?.mate&&f>=current.end
 const position=finale?current.after:current?.before??game,move=finale?undefined:current?.move
 const at=(s:Square)=>point(s,flip)
 const dest=move&&at(move.to),battle=!!(move&&current?.score&&f>=current.steps)
 const origin=move&&at(move.from)
 const dir=dest&&origin?(dest.col===0?-1:dest.col===7?1:dest.col===origin.col?(dest.col<4?-1:1):Math.sign(dest.col-origin.col)):1
 ctx.setTransform(RES,0,0,RES,0,0)
 const view=ctx.canvas.height/RES
 ctx.save()
 if(battle&&dest){
   // Cut to the battle stage: scenery, a floor in perspective and letterbox bars.
   const h=view,age=f-current.steps
   // With FIG=.8 a zoom of 5 keeps each figure pixel on a whole number of screen pixels.
   const z=age===0?3:age===1?4:5
   const cx=dest.x-dir*22,cy=dest.y-(current.epic?20:26)
   const {shake,flash}=impact(move.piece,move.captured!,age)
   const jx=shake*(f%2?1:-1),jy=shake*.5*((f>>1)%2?1:-1)
   const ty=Math.round(h/2-cy*z)
   stage(ctx,art,h,ty+dest.y*z,dest.x,age)
   ctx.translate(Math.round(272-cx*z+jx),ty+Math.round(jy));ctx.scale(z,z)
   ctx.translate(dest.x-22*dir,dest.y);ctx.scale(dir,1)
   if(current.epic){
     for(let j=0;j<22;j++){
       const a=j*6.28/22,r=42+(j*17+f*7)%29
       const x=Math.cos(a),y=Math.sin(a)*.8
       for(const w of [3,1])line(ctx,r*x,-22+r*y,(r+30)*x,-22+(r+30)*y,w===1,w,.5)
     }
   }
   duel(ctx,art,move.piece,move.captured!,move.color,age,play,sub)
   ctx.restore()
   bars(ctx,h,age)
   if(flash){
     // The decisive blow inverts the whole picture for one frame.
     ctx.save();ctx.globalCompositeOperation='difference';ctx.fillStyle='white';ctx.fillRect(0,0,544,h);ctx.restore()
   }
   return
 }
 const fallen=finale?at(position.board().flat().find(p=>p?.type==='k'&&p.color===position.turn())!.square):null
 if(fallen){
   const {x,y}=fallen,h=view
   const cx=Math.max(136,Math.min(408,x)),cy=Math.max(h/4,Math.min(h*.75,y-20))
   ctx.translate(272-cx*2,h/2-cy*2);ctx.scale(2,2)
 }
 ctx.drawImage(top?art.overhead:art.land,0,0)
 for(let i=0;i<8;i++){
   glyph(ctx,across(i+.5,8),top?459:371,flip?7-i:i)
   const x=across(0,i+.5)-(top?9:8)
   for(const a of [x,544-x])glyph(ctx,a,depth(i+.5),flip?8+i:15-i)
 }
 const last=lastMove(game)
 if(!current&&last)for(const sq of [last.from,last.to]){
   const {col,row}=at(sq);outline(ctx,col,row,3,camera)
 }
 const pieces=position.board().flat().filter(p=>!!p).sort((a,b)=>at(a.square).row-at(b.square).row)
 const castle=move?.isKingsideCastle()||move?.isQueensideCastle()
 const rook=castle?(move!.isKingsideCastle()?'h':'a')+move!.from[1]:null
 const options=sel&&!current?game.moves({square:sel,verbose:true}):[]
 for(const p of pieces){
   if(move&&(p.square===move.from||rook===p.square||(battle&&p.square===captureSquare(move))))continue
   const {x,y,s,col,row}=at(p.square)
   // Nearby bystanders step out of the close-up so the pair stays legible.
   if(battle&&dest&&Math.abs(x-(dest.x-22*dir))<82&&y>=dest.y-100&&y<=dest.y+99)continue
   if(move?.isEnPassant()&&dest&&p.square===captureSquare(move)){
     const step=Math.max(0,(f+4-current.steps)/3)
     const px=x+(dest.x-x)*step,py=y+(dest.y-y)*step
     ground(ctx,px,py,s)
     character(ctx,art,p.type,p.color,px,py,-dir,'guard',f,s)
     continue
   }
   if(fallen&&p.type!=='k'&&Math.abs(x-fallen.x)<65&&Math.abs(y-fallen.y)<55)continue
   const selected=p.square===sel
   if(selected)outline(ctx,col,row,5,camera)
   if(drag?.source===p.square)continue
   ground(ctx,x,y,s)
   if(finale&&p.type==='k'&&p.color===position.turn()){
     const age=f-current.end
     character(ctx,art,'k',p.color,x,y-Math.min(11,age*2),col>5?-1:1,'hit',Math.min(4,age),s,s,Math.min(1,age/8)*1.48)
     for(let j=0;j<16;j++){
       const angle=j*Math.PI/8,r=age*3+9
       const px=x+r*Math.cos(angle),py=y-16+r*Math.sin(angle)
       line(ctx,px,py,px+4*Math.cos(angle),py+4*Math.sin(angle),false,3)
       line(ctx,px,py,px+4*Math.cos(angle),py+4*Math.sin(angle),true)
     }
     continue
   }
   character(ctx,art,p.type,p.color,x,y-(selected?4:0),p.color===(flip?'b':'w')?1:-1,selected?'select':'idle',tick+row*2+col,s,s,0,!top&&p.color===(flip?'b':'w'))
   if(p.type==='k'&&position.inCheck()&&p.color===position.turn()){
     for(const w of [5,3]){
       line(ctx,x-16,y-38,x-16,y-31,w===3,w);line(ctx,x-16,y-26,x-16,y-26,w===3,w)
     }
   }
 }
 for(const option of options){
   let {col,row,x}=at(option.to),y=depth(row+.5)
   if(option.captured)outline(ctx,col,row,4,camera)
   else for(const n of [7,5,3])for(let i=-n;i<=n;i++)line(ctx,x-n+Math.abs(i),y+i,x+n-Math.abs(i),y+i,n===5)
 }
 // A suggested move gets a double frame on its start and end squares.
 if(!current)for(const sq of marks){
   const {col,row}=at(sq)
   for(const k of [2,6])outline(ctx,col,row,k,camera)
 }
 if(drag&&!current){
   const piece=game.get(drag.source)
   if(drag.target&&options.some(m=>m.to===drag.target)){
     const {col,row}=at(drag.target);outline(ctx,col,row,3,camera)
   }
   if(piece)character(ctx,art,piece.type,piece.color,drag.x,drag.y+12,drag.x>at(drag.source).x?1:-1,'select',tick,1.35)
 }
 if(focus&&!current){const {col,row}=at(focus);outline(ctx,col,row,2,camera)}
 if(move&&dest){
   const start=at(move.from),t=Math.min(1,(f+sub+1)/current.steps)
   {
     const walk=(a:typeof start,b:typeof dest,p=move.piece,dx=0)=>{
       let x=a.x+(b.x-a.x)*t+dx*t*t,y=a.y+(b.y-a.y)*t,s=a.s+(b.s-a.s)*t
       if(dx&&a.row===b.row)y-=Math.sin(t*Math.PI)*12
       ground(ctx,x,y,s)
       character(ctx,art,p,move.color,x,y-(p==='n'?Math.sin(t*Math.PI)*29:0),dx?dir:a.x===b.x?(a.y>b.y?1:-1):a.x>b.x?-1:1,'walk',f+sub,s,s,0,!top&&b.row<a.row)
     }
     if(f%3===0)play(move.piece==='n'?'clank':'step')
     walk(start,dest,move.piece,move.captured?-44*dir:0)
     if(rook)walk(at(rook as Square),at(((rook[0]==='a'?'d':'f')+rook[1]) as Square),'r')
   }
 }
 ctx.restore()
}
