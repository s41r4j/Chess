import {writeFileSync} from 'node:fs'
import {Ink} from './pixel.ts'
import {roles,poses,lengths,type Role,type Pose} from '../src/catalog.ts'
const w=96,h=84,x0=40,y0=66
function actor(role:Role,dark:boolean,pose:Pose,f:number,rear=false){
 const img=new Ink(w,h)
 const pawn=role==='p',knight=role==='n',king=role==='k',queen=role==='q',bishop=role==='b'
 const walk=pose==='walk',guard=pose==='guard',hit=pose==='hit',win=pose==='cheer',ready=pose==='ready',fall=pose==='fall'
 const t=f/(lengths[pose]-1),wave=Math.sin(t*Math.PI),stride=walk?Math.sin(f*Math.PI/4):0
 const blow=pose==='strike'?Math.min(1,f*.75, (5-f)*.5):pose==='sweep'?wave:0
 const up=pose==='select'||win?wave:0
 const X=x0+Math.round(blow*4-(hit?wave*5:ready?t*3:fall?f:0))
 const Y=y0+Math.round((walk?-Math.abs(stride)*2:pose==='idle'&&f>5?1:0)+
 (ready?2*t:guard?3:hit?2*wave:fall?f*3:0)-up*3)
 const body=dark?.0625:1,shade=dark?0:.44,edge=dark?1:0,bright=dark?.81:1
 const dot=(x:number,y:number,c=0)=>img.dot(x+X,y+Y,c)
 const line=(x:number,y:number,a:number,b:number,c=0)=>img.line(x+X,y+Y,a+X,b+Y,c)
 const rect=(x:number,y:number,a:number,b:number,c=0,o?:number)=>img.box(x+X,y+Y,a,b,c,o)
 const oval=(x:number,y:number,a:number,b:number,c=0)=>img.oval(x+X,y+Y,a,b,c)
 const poly=(p:number[],c=0,b=0)=>img.poly(p.map((a,i)=>a+(i%2?Y:X)),c,b)
 function plate(x:number,y:number,a:number,b:number){
   oval(x,y,a,b);oval(x,y,a-1,b-1,shade);oval(x+1,y-1,a-2,b-2,body);line(x-1,y-b+1,x+1,y-b+1,1);if(dark){
     line(x+a-2,y-b+2,x+a-2,y,1)
     line(x-a+1,y,x-a+2,y-b+2,.63)
     line(x-1,y+b-1,x+1,y+b-1,.5)
   }
 }
 function boots(size:number){
   for(const dir of [-1,1]){
     const x=Math.round(dir*(size+stride*4)-blow*2)
     const y=y0-Y-Math.max(0,Math.round(dir*(walk?Math.cos(f*Math.PI/4)*4:0)))
     const knee=Math.round((x+dir*size)/2)
     poly([dir*size-3,-16,dir*size+2,-16,knee+3,-10,x+2,y-3,x+4,y-2,x+4,y,x-3,y,x-2,y-4,knee-3,-9],shade)
     poly([knee-2,-10,knee+2,-10,x+2,y-3,x-2,y-3],body)
     line(knee-1,-9,x-1,y-4,bright)
     rect(x-3,y-4,6,2,shade,0)
     line(x-1,y-2,x+2,y-2,bright);line(x+1,y-1,x+3,y-1,shade)
     if(knight){plate(knee,-10,4,3);dot(knee+1,-9)}
     if(pawn)line(knee-2,-9,knee+2,-9,edge)
   }
 }
 if(role==='r'){
   const live=pose!=='idle'&&!fall
   const dy=live?-5:0
   if(live)boots(6)
   for(let s of [-1,1])if(live){
     const x=s*(14+(s>0?blow*10:0)),y=-13-blow*6-up*16-(guard?8:0)
     rect(s*13-5,-23,10,11,shade,0);rect(x-5,y-5,11,11,body,0)
     for(let i=-3;i<=3;i+=3)rect(x+i-1,y-3,4,7,bright,0)
   }
   rect(-11,-27+dy,23,26,body,0);rect(-10,-25+dy,6,23,shade)
   for(let j=0;j<4;j++){
     let y=-25+dy+j*5
     line(-10,y,10,y,dark?.44:0)
     for(let x=-8+j%2*4;x<11;x+=8)line(x,y,x,y+4,dark?.375:0)
   }
   rect(-12,-6+dy,25,5,body,0);line(-11,-5+dy,11,-5+dy,bright)
   rect(-13,-31+dy,27,7,body,0)
   for(let x=-13;x<=8;x+=10)rect(x,-35+dy,7,6,body,0)
   line(-12,-26+dy,12,-26+dy,bright)
   for(let x=-13;x<=8;x+=10){
     line(x+1,-34+dy,x+1,-31+dy,dark?1:.5)
     line(x+2,-34+dy,x+5,-34+dy,bright)
   }
   for(let x=-10;x<12;x+=4)rect(x,-24+dy,2,2,shade)
   line(8,-21+dy,8,-8+dy,dark?.625:.5)
   line(-9,-7+dy,10,-7+dy,edge)
   if(live){
     rect(-9,-23+dy,19,9)
     for(const i of [-5,5])poly([i-3,-21+dy,i+3,-21+dy,i,-18+dy],1,1)
     rect(-5,-13+dy,13,4);for(let i=-4;i<8;i+=3)rect(i,-13+dy,2,2,1)
   }else{
     for(let i of [-5,5])rect(i-1,-22,3,7,0,dark?1:0)
     oval(1,-8,5,5);rect(-4,-8,11,6);for(let i=-2;i<6;i+=3)line(i,-10,i,-3,.5)
   }
 }else{
   const neck=pawn?-22:knight?-29:king?-33:-31
   if(!pawn&&!knight){
     const flutter=Math.round(2*stride+3*wave)
     poly([-6,neck,-12,-17,-14-flutter,-6,-18-flutter,-3,-5,-1,6,-6,5,neck],shade)
     line(-8,-20,-12-flutter,-6,bright)
   }
   if(!fall)boots(pawn?4:5)
   if(pawn||knight){
     poly([-7,neck,7,neck,5,-15,8,-11,-8,-11,-5,-16],body)
     rect(-6,-16,13,3,0);rect(0,-16,4,3,1,0)
     for(let i=-6;i<7;i+=3)line(i,-13,i,-11,shade)
     line(-5,neck+2,-4,-17,shade)
     if(knight){plate(0,-23,9,8);line(2,-27,2,-19,edge);line(-1,-24,5,-24,edge)}
   }else{
     poly([-7,neck,6,neck,5,-17,12,-2,6,-1,-12,-2,-6,-17],body)
     poly([-6,-21,-8,-4,-3,-4,-2,-14],shade)
     for(const x of [-7,-3,1,5,9]){dot(x,-3,edge);line(x*.48,-13,x,-6,x%3===0?edge:shade)}
     line(4,-13,7,-4,edge);line(-9,-4,8,-4,edge)
     rect(-5,-17,11,3,0);rect(-1,-17,4,3,1,0)
     if(bishop){rect(1,-23,4,20,1-body,0);line(2,-12,2,-6,body);line(1,-10,3,-10,body)}
     if(queen)poly([-7,-31,-13,-37,-11,-27,3,-22,9,-35,3,-32],bright)
   }
   const a=neck
   if(knight||pawn){
     if(knight){
       const tail=-15-Math.round(3*wave)
       poly([1,a-10,0,a-15,-5,a-18,-12,a-18,tail,a-13,tail-1,a-7,-11,a-10,-12,a-7,-6,a-13,-3,a-13,-2,a-9],shade)
       line(-10,a-16,-4,a-16,1)
     }
     plate(0,a-6,pawn?7:8,pawn?6:8)
     if(pawn){
       oval(-1,a-13,2,2);oval(-1,a-13,1,1,bright)
       line(-1,a-11,-1,a-8,edge);line(1,a-10,1,a-8,shade)
     }else{
       line(-11,a-14,-6,a-15,bright);line(-14-Math.round(3*wave),a-11,-9,a-14,bright)
       line(1,a-13,1,a-8,bright)
     }
     if(pawn)poly([-9,a-6,-6,a-8,6,a-8,9,a-6,8,a-5,-9,a-5],body)
     if(rear){
       poly([-7,a-5,7,a-5,6,a+1,0,a+3,-6,a+1],body)
       line(-6,a-4,-5,a,shade);line(-4,a,4,a,shade)
       for(let i=-5;i<6;i+=5)dot(i,a-3,edge)
       if(knight){line(-7,a-8,-2,a-7,edge);line(1,a-7,7,a-8,edge)}
     }else{
     rect(-3,a-5,11,6);rect(-6,a-5,4,7,shade,0)
     if(dark){line(-7,a-6,7,a-6,1);line(-5,a-4,-5,a,1);dot(4,a+1,1)}
     if(pawn){dot(-2,a-1,.75);line(0,a,5,a,.5)}
     if(!(pose==='idle'&&f===10)){rect(0,a-4,2,2,1);rect(5,a-4,2,2,1)}
     if(knight){
       poly([-4,a-3,9,a-4,8,a+1,3,a+3,-4,a+1],bright)
       for(let i=0;i<8;i+=2)line(i,a-2,i,a,0)
       line(-1,a-12,-1,a-7,edge)
     }}
   }else{
     oval(0,a-4,8,9,0);oval(2,a-4,5,6,1)
     rect(5,a-4,4,2,1,0)
     line(-3,a-6,-1,a-2,.5)
     line(1,a-6,4,a-6)
     if(!(pose==='idle'&&f===10))dot(4,a-5)
     line(4,a-4,5,a-3,1)
     dot(5,a-2);dot(6,a-2)
     if(bishop){
       poly([-7,a-7,-8,a-13,0,a-20,7,a-14,6,a-7],body)
       line(0,a-16,0,a-9,edge);line(-3,a-13,3,a-13,edge);line(-6,a-9,5,a-9,edge)
     }else{
       const top=queen?21:15
       if(king)poly([-11,a-7,-12,a-16,-7,a-12,-5,a-16,-1,a-12,4,a-16,6,a-12,10,a-16,9,a-7],body)
       else poly([-8,a-7,-10,a-15,-5,a-11,0,a-top,4,a-11,9,a-15,7,a-7],body)
       line(-7,a-9,6,a-9,edge);rect(-1,a-12,3,3,edge);dot(0,a-11,body)
     }
     if(rear){
       const end=queen?11:4
       poly([-7,a-7,7,a-7,8,a+end,4,a+end-2,1,a+end+1,-7,a+end],queen?shade:.625)
       for(let i=-5;i<7;i+=3)line(i,a-6,i+1,a+end-2,i%2?0:1)
     }else if(queen){
       line(-6,a-8,-10,a-16,edge)
       poly([-6,a-7,-3,a-7,-4,a,-8,a+6,-12,a+7,-9,a+1],shade)
       line(-5,a-5,-9,a+4,1);line(3,a,5,a)
       line(-3,a-6,-3,a+1,.25);dot(-2,a+1,1);line(-4,a+3,-2,a+4,1)
       line(-2,a+6,3,a+9,edge);dot(3,a+10,1)
     }else{
       poly([-5,a-3,2,a-2,8,a,6,a+6,3,a+10,-3,a+6],1)
       line(-2,a+1,0,a+5,.5);line(3,a,6,a+1);dot(2,a+6)
       line(-3,a,-1,a+3,.5);line(4,a+4,3,a+7,.44)
       if(king){line(0,a-1,4,a-2);line(5,a-2,7,a-1);line(-1,a+2,1,a+7,.69)}
     }
   }
   // Arm and prop share a hand pivot. Swings follow a circular arc.
   const ax=Math.round(12+blow*5-(guard?4:0)),ay=Math.round(a+9-blow*5-up*9-(guard?5:0))
   poly([5,a+2,10,a+1,ax+1,ay,ax-2,ay+2,6,a+8],shade)
   plate(7,a+4,pawn?3:5,4)
   line(8,a+5,ax-1,ay-1,bright)
   if(!queen){
     const angle=pose==='sweep'?-0.9+t*3.1:0.14+blow*1.41-(ready?t*.7:0)-(guard?.6:0)+stride*.09
     const point=(d:number,s:number)=>[Math.round(ax+d*Math.sin(angle)+s*Math.cos(angle)),Math.round(ay-d*Math.cos(angle)+s*Math.sin(angle))]
     if(pawn||bishop){
       poly([...point(-9,-1),...point(19,-1),...point(19,1),...point(-9,1)],bright)
       if(pawn)poly([...point(18,0),...point(21,-2),...point(26,0),...point(21,2)],1)
       else{
         const [x,y]=point(18,0)
         oval(x,y,5,5);oval(x,y,4,4,1);oval(x,y,3,3);line(x,y-2,x,y+2,1);line(x-2,y,x+2,y,1)
       }
     }else{
       poly([...point(3,-2),...point(19,-2),...point(23,0),...point(19,2),...point(3,2)],1)
       const [x,y]=point(5,1),[u,v]=point(18,1);line(x,y,u,v,.5)
       poly([...point(2,-5),...point(4,-5),...point(4,5),...point(2,5)],bright)
     }
   }else{
     poly([4,a+2,ax,ay-3,ax,ay+2,ax-3,ay+10,5,a+8],shade)
     oval(ax+2,ay-6,4,4);oval(ax+2,ay-6,3,3,.5);dot(ax+1,ay-7,1)
     for(const j of [0,1,2,3]){const v=f*.3+j*1.57;dot(ax+2+6*Math.cos(v),ay-6+6*Math.sin(v))}
   }
   plate(ax,ay,3,3)
   if(pawn){
     const x=guard?4:-7,y=guard?-18:-16
     if(rear){
       poly([-8,a+1,6,a+1,7,-13,0,-12,-7,-13],body)
       line(-6,a+2,5,-14,0);line(5,a+2,-6,-14,0)
       rect(-6,-14,13,2,0);rect(-2,-15,4,3,bright,0)
       poly([-7,-23,-10,-20,-10,-12,-7,-9,-5,-13,-5,-21],shade)
       line(-8,-20,-8,-13,1)
     }else{
     oval(x,y,7,8);oval(x,y,6,7,body);oval(x,y,5,6,edge);oval(x,y,4,5,body)
     if(dark)img.path([X+x-3,Y+y+1,X+x,Y+y-2,X+x+3,Y+y+1],1)
     else poly([x,y-3,x+2,y,x,y+3,x-2,y],0)}
   }else{
     plate(-7,a+4,knight?6:5,5)
     if(knight){
       line(-12,a+5,-4,a+6,edge);line(-10,a+7,-6,a+8,.5)
       dot(-8,a+4,edge);dot(-6,a+4,edge)
       if(!rear){line(-2,-18,4,-18,edge);line(0,-29,5,-29,0)}
     }
     plate(-7+Math.round(blow*5),a+10-up*5,4,4)
     if(rear){
       const hem=knight?-12:-2,cx=knight?-2:0
       const tail=-12-Math.round(2*stride+2*wave)
       poly([-8,a+1,6,a+1,6,-18,9,hem-1,2,hem,-8,hem-1,tail,hem,-8,-17],body)
       poly([-8,a+3,-5,a+5,-6,hem-2,tail+2,hem-2,-7,-17],shade,shade)
       line(-7,a+3,4,a+3,edge);line(4,-16,6,hem-3,shade)
       line(tail+2,hem-2,7,hem-2,edge)
       if(bishop){rect(-2,a+4,4,23,edge);line(-5,a+10,4,a+10,edge);line(-5,a+11,4,a+11,edge)}
       else if(king){for(let j=0;j<3;j++)for(let i=-4;i<=4;i+=4){dot(i,-22+j*6,edge);line(i-1,-20+j*6,i+1,-20+j*6,edge)}}
       else{
         poly([cx,a+5,cx+2,a+9,cx+5,a+10,cx+2,a+11,cx,a+15,cx-2,a+11,cx-5,a+10,cx-2,a+9],edge,edge)
         dot(cx,a+10,body)
       }
       if(queen)for(let i=-4;i<=4;i+=2)line(i,a-5,i-2,a+7+Math.abs(i),i%4?1:0)
     }
   }
 }
 if(fall){
   const cut=new Ink(w,h)
   for(let j=0;j<=y0;j++)for(let i=0;i<w;i++){
     let idx=(j*w+i)*4
     if(img.img.data[idx+3]&&(i*13+j*31)%17>=Math.max(0,(f-4)*4))cut.dot(i,j,img.img.data[idx]/255)
   }
   return cut
 }
 return img
}
const clips={} as Record<Pose,{start:number,length:number}>
let count=0
for(const p of poses){clips[p]={start:count,length:lengths[p]};count+=lengths[p]}
const backs=['idle','select','walk'] as const
const rear={} as Partial<typeof clips>
for(const p of backs){rear[p]={start:count,length:lengths[p]};count+=lengths[p]}
const sheet=new Ink(w*count,h*12),ref=new Ink(6*64,4*64)
ref.box(0,0,ref.w,ref.h,.5)
for(let i=0;i<12;i++){
 const role=roles[i%6]
 for(const p of backs)for(let f=0;f<lengths[p];f++){
   const frame=actor(role,i>=6,p,f,true)
   sheet.paste(frame,w*(rear[p]!.start+f),h*i,true)
   if(p==='idle'&&!f)ref.paste(frame,i%6*64+30-x0,Math.floor(i/6)*64+184-y0,true)
 }
 for(const p of poses)for(let f=0;f<lengths[p];f++){
   const frame=actor(role,i>=6,p,f)
   sheet.paste(frame,w*(clips[p].start+f),h*i,true)
   if(p==='idle'&&!f)ref.paste(frame,i%6*64+30-x0,Math.floor(i/6)*64+56-y0,true)
 }
}
sheet.save('court');ref.save('reference')
writeFileSync('public/court.json',JSON.stringify({w,h,x0,y0,roles,clips,rear,fps:10},null,2))
