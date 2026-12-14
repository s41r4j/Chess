import type {Chess,Square,Move} from 'chess.js'
import {character,ground,line,RES,type Ctx} from './characters'
import type {Art} from './assets'
import type {Cue} from './audio'
import {perspective} from './geometry'
import {captureSquare} from './rules'
import type {Timeline} from './animation'
import type {Drag} from './pointer'
import {duel,FIG} from './combat'
import {terrain} from './terrain'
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
let cached: {game:Chess,fen:string,last?:Move}|undefined
function lastMove(game:Chess){
 const fen=game.fen()
 if(cached?.game!==game||cached.fen!==fen)cached={game,fen,last:game.history({verbose:true}).at(-1)}
 return cached.last
}
// Marks a player adds: arrows and circles drawn with the right mouse button, a queued premove,
// and the position whose moves the selected piece offers (the game itself unless premoving).
export type Extras={arrows:[Square,Square][],circles:Square[],premove?:Square[],moves?:Chess}
const noExtras:Extras={arrows:[],circles:[]}
export function board(ctx:Ctx,art:Art,game:Chess,anim:Timeline,tick:number,flip:boolean,sel:Square|undefined,focus:Square|undefined,play:(cue:Cue)=>void,drag?:Drag,camera=perspective,marks:Square[]=[],extras=noExtras){
 const {point,depth,across,top}=camera
 const current=anim.current,f=anim.frame,sub=Math.max(0,anim.position-f)
 const finale=current?.mate&&f>=current.end
 const position=finale?current.after:current?.before??game,move=finale?undefined:current?.move
 const at=(s:Square)=>point(s,flip)
 const dest=move&&at(move.to),battle=!!(move&&current?.score&&f>=current.steps)
 const origin=move&&at(move.from)
 const dir=dest&&origin?(dest.col===0?-1:dest.col===7?1:dest.col===origin.col?(dest.col<4?-1:1):Math.sign(dest.col-origin.col)):1
 ctx.setTransform(RES,0,0,RES,0,0)
 ctx.save()
 ctx.drawImage(terrain(art,camera),0,0)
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
 const options=sel&&!current?(extras.moves??game).moves({square:sel,verbose:true}):[]
 // A queued premove is tinted on its two squares.
 if(extras.premove)for(const sq of extras.premove){
   const {col,row}=at(sq)
   ctx.fillStyle='rgba(255,89,119,.32)'
   ctx.beginPath()
   ctx.moveTo(across(col,row),depth(row));ctx.lineTo(across(col+1,row),depth(row))
   ctx.lineTo(across(col+1,row+1),depth(row+1));ctx.lineTo(across(col,row+1),depth(row+1))
   ctx.fill()
 }
 for(const p of pieces){
   if(move&&(p.square===move.from||rook===p.square||(battle&&p.square===captureSquare(move))))continue
   const {x,y,s,col,row}=at(p.square)
   if(move?.isEnPassant()&&dest&&p.square===captureSquare(move)){
     const step=Math.min(1,Math.max(0,(f+sub+4-current.steps)/3))
     const px=x+(dest.x-x)*step,py=y+(dest.y-y)*step
     ground(ctx,px,py,s)
     character(ctx,art,p.type,p.color,px,py,-dir,'guard',f,s)
     continue
   }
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
   character(ctx,art,p.type,p.color,x,y-(selected?4:0),p.color===(flip?'b':'w')?1:-1,selected?'select':'idle',tick+row*2+col,s)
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
   const piece=(extras.moves??game).get(drag.source)
   if(drag.target&&options.some(m=>m.to===drag.target)){
     const {col,row}=at(drag.target);outline(ctx,col,row,3,camera)
   }
   if(piece)character(ctx,art,piece.type,piece.color,drag.x,drag.y+12,drag.x>at(drag.source).x?1:-1,'select',tick,1.35)
 }
 if(focus&&!current){const {col,row}=at(focus);outline(ctx,col,row,2,camera)}
 if(battle&&dest){
   // Grow only the fighting pair. Keep the defender's feet on the destination
   // and ease the victor back onto exactly the same square as the scene ends.
   const age=f-current.steps,remaining=current.end-f-sub
   const emphasis=Math.min(1,(age+sub)/3,remaining/4)
   const headroom=top&&dest.row===0
   const size=dest.s/FIG+(headroom?0:emphasis*.48)
   ctx.fillStyle='rgba(3,8,30,'+(.43*emphasis)+')'
   ctx.fillRect(0,0,544,468)
   outline(ctx,dest.col,dest.row,2,camera)
   ctx.translate(dest.x-dir*22*size,dest.y+(headroom?emphasis*16:0))
   ctx.scale(dir*size,size)
   if(current.epic){
     for(let j=0;j<18;j++){
       const a=j*Math.PI/9,r=39+(j*17+f*7)%11
       const x=Math.cos(a),y=Math.sin(a)*.72
       for(const w of [3,1])line(ctx,r*x,-22+r*y,(r+11)*x,-22+(r+11)*y,w===1,w,.5)
     }
   }
   duel(ctx,art,move.piece,move.captured!,move.color,age,play,sub)
 }else if(move&&dest){
   const start=at(move.from),t=Math.min(1,(f+sub+1)/current.steps)
   {
     const walk=(a:typeof start,b:typeof dest,p=move.piece,dx=0)=>{
       let x=a.x+(b.x-a.x)*t+dx*t,y=a.y+(b.y-a.y)*t,s=a.s+(b.s-a.s)*t
       if(dx&&a.row===b.row)y-=Math.sin(t*Math.PI)*5
       ground(ctx,x,y,s)
       character(ctx,art,p,move.color,x,y-(p==='n'?Math.sin(t*Math.PI)*29:0),dx?dir:a.x===b.x?(a.y>b.y?1:-1):a.x>b.x?-1:1,'walk',f+sub,s,s,0,!top&&b.row<a.row)
     }
     if(f%3===0)play(move.piece==='n'?'clank':'step')
     walk(start,dest,move.piece,current.score?-44*dir*dest.s/FIG:0)
     if(rook)walk(at(rook as Square),at(((rook[0]==='a'?'d':'f')+rook[1]) as Square),'r')
   }
 }
 ctx.restore()
 if(!current)annotate(ctx,extras,at,camera)
}
// Arrows and circles sit on top of the figures, like pencil marks on a diagram.
function annotate(ctx:Ctx,{arrows,circles}:Extras,at:(s:Square)=>{col:number,row:number},{across,depth}:typeof perspective){
 if(!arrows.length&&!circles.length)return
 const centre=(s:Square)=>{const {col,row}=at(s);return {x:across(col+.5,row+.5),y:depth(row+.5),w:across(col+1,row+.5)-across(col,row+.5)}}
 ctx.save()
 ctx.lineJoin='round'
 for(const sq of circles){
   const {x,y,w}=centre(sq)
   for(const [color,width] of [['#100e29cc',5],['#ffb347',2.5]] as const){
     ctx.strokeStyle=color;ctx.lineWidth=width
     ctx.beginPath();ctx.ellipse(x,y,w*.42,(depth(at(sq).row+1)-depth(at(sq).row))*.42,0,0,Math.PI*2);ctx.stroke()
   }
 }
 for(const [from,to] of arrows){
   const a=centre(from),b=centre(to),len=Math.hypot(b.x-a.x,b.y-a.y)
   if(!len)continue
   const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,head=Math.min(14,len*.45),tip={x:b.x-ux*4,y:b.y-uy*4}
   const base={x:tip.x-ux*head,y:tip.y-uy*head}
   for(const [color,grow] of [['#100e29cc',2],['#ffb347',0]] as const){
     ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=5+grow*2
     ctx.beginPath();ctx.moveTo(a.x+ux*8,a.y+uy*8);ctx.lineTo(base.x,base.y);ctx.stroke()
     const side=6+grow
     ctx.beginPath()
     ctx.moveTo(tip.x+ux*grow,tip.y+uy*grow)
     ctx.lineTo(base.x-uy*side-ux*grow,base.y+ux*side-uy*grow)
     ctx.lineTo(base.x+uy*side-ux*grow,base.y-ux*side-uy*grow)
     ctx.fill()
   }
 }
 ctx.restore()
}
