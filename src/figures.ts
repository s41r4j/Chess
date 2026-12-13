// Procedural 1-bit figures. Each actor is an articulated rig of lit volumes:
// limbs are capsules, heads and plates are ellipsoids, robes are rounded polygons.
// Every pixel gets a light value from its surface normal, then an ordered dither
// turns it into black or white. Frames are drawn at twice the board resolution
// and at fractional times, so motion can be smoother than the 10 fps game clock.
import {lengths,type Pose,type Role} from './catalog'

export const W=192,H=192,AX=84,AY=154
type Mat={a:number,s:number,k:number,r:number}
type V3=[number,number,number]
const L=((v:V3)=>{const n=Math.hypot(...v);return v.map(c=>c/n) as V3})([-.6,-.62,.5])
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))

export class Sprite{
 lum=new Float32Array(W*H)
 on=new Uint8Array(W*H)
 edge=1.25
 k=1.3 // figure scale
 tex?:(x:number,y:number)=>number
 private light(x:number,y:number,n:V3,m:Mat){
   const d=n[0]*L[0]+n[1]*L[1]+n[2]*L[2]
   const rz=2*d*n[2]-L[2]
   let v=m.a*(.4+.8*Math.max(0,d))+m.s*Math.max(0,rz)**m.k+m.r*Math.max(0,-n[0]-.25)*(1-n[2])*1.6
   if(this.tex)v*=this.tex(x,y)
   return v
 }
 private put(x:number,y:number,v:number){
   // Keep a clear border so the halo never touches the frame edge.
   if(x<3||y<3||x>=W-3||y>=H-3)return
   const i=y*W+x
   this.lum[i]=v;this.on[i]=1
 }
 // Solid strokes for details such as visor slits and trims.
 line(x:number,y:number,u:number,v:number,value=0,width=1){
   const k=this.k;x=x*k+AX;y=y*k+AY;u=u*k+AX;v=v*k+AY;width*=k*.9
   const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1
   const r=(width-1)/2
   for(let i=0;i<=n;i++){
     const px=x+(u-x)*i/n,py=y+(v-y)*i/n
     for(let j=Math.floor(py-r);j<=Math.ceil(py+r);j++)for(let k=Math.floor(px-r);k<=Math.ceil(px+r);k++)
       if(Math.hypot(k-px,j-py)<=r+.5)this.put(k,j,value)
   }
 }
 dot(x:number,y:number,value=0){
   const k=this.k,px=Math.round(x*k+AX),py=Math.round(y*k+AY)
   for(let j=0;j<Math.round(k);j++)this.put(px,py+j,value)
 }
 // A tapered limb from (ax,ay) radius ra to (bx,by) radius rb, shaded as a cylinder.
 capsule(ax:number,ay:number,bx:number,by:number,ra:number,rb:number,m:Mat,outline=0){
   const k=this.k;ax=ax*k+AX;ay=ay*k+AY;bx=bx*k+AX;by=by*k+AY;ra*=k;rb*=k
   const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-6,r=Math.max(ra,rb)
   for(let y=Math.floor(Math.min(ay,by)-r);y<=Math.ceil(Math.max(ay,by)+r);y++)
   for(let x=Math.floor(Math.min(ax,bx)-r);x<=Math.ceil(Math.max(ax,bx)+r);x++){
     const t=clamp(((x-ax)*dx+(y-ay)*dy)/l2),cx=ax+dx*t,cy=ay+dy*t
     const rr=ra+(rb-ra)*t,ox=x-cx,oy=y-cy,d=Math.hypot(ox,oy)
     if(d>rr)continue
     if(rr-d<this.edge&&rr>1.6){this.put(x,y,outline);continue}
     const q=d/rr,nx=ox/rr,ny=oy/rr
     const v=this.light(x,y,[nx,ny,Math.sqrt(Math.max(0,1-q*q))],m)
     // Thin shafts stay solid; a dither would break them into dots.
     this.put(x,y,rr<2.4?(v>.45?1:0):v)
   }
 }
 // An ellipsoid rotated by angle, used for heads, helmets, pauldrons and fists.
 ellipse(cx:number,cy:number,rx:number,ry:number,m:Mat,angle=0,outline=0,flat=0){
   const k=this.k;cx=cx*k+AX;cy=cy*k+AY;rx*=k;ry*=k
   const c=Math.cos(angle),s=Math.sin(angle),r=Math.max(rx,ry)
   for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){
     const px=x-cx,py=y-cy,u=px*c+py*s,v=-px*s+py*c
     const q=(u/rx)**2+(v/ry)**2
     if(q>1)continue
     if((1-Math.sqrt(q))*Math.min(rx,ry)<this.edge){this.put(x,y,outline);continue}
     let nu=u/rx*(1-flat),nv=v/ry*(1-flat)
     const nz=Math.sqrt(Math.max(0,1-nu*nu-nv*nv))
     this.put(x,y,this.light(x,y,[nu*c-nv*s,nu*s+nv*c,nz],m))
   }
 }
 // A filled polygon. round bends the normal across each row, like cloth over a body.
 poly(p:number[],m:Mat,round=.8,outline=0,tilt=0){
   const pts=p.map((v,i)=>v*this.k+(i%2?AY:AX))
   const ys=pts.filter((_,i)=>i%2),xs=pts.filter((_,i)=>i%2===0)
   const y0=Math.floor(Math.min(...ys)),y1=Math.ceil(Math.max(...ys))
   const x0=Math.floor(Math.min(...xs)),x1=Math.ceil(Math.max(...xs))
   const n=pts.length/2
   const inside=(x:number,y:number)=>{
     let c=false
     for(let i=0,j=n-1;i<n;j=i++){
       const xi=pts[2*i],yi=pts[2*i+1],xj=pts[2*j],yj=pts[2*j+1]
       if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c
     }
     return c
   }
   const edgeDist=(x:number,y:number)=>{
     let best=1e9
     for(let i=0,j=n-1;i<n;j=i++){
       const ax=pts[2*j],ay=pts[2*j+1],bx=pts[2*i],by=pts[2*i+1]
       const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))
       best=Math.min(best,Math.hypot(x-ax-dx*t,y-ay-dy*t))
     }
     return best
   }
   for(let y=y0;y<=y1;y++){
     let lo=1e9,hi=-1e9
     for(let x=x0;x<=x1;x++)if(inside(x+.5,y+.5)){lo=Math.min(lo,x);hi=Math.max(hi,x)}
     if(lo>hi)continue
     const mid=(lo+hi)/2,half=Math.max(1,(hi-lo)/2+.5)
     for(let x=lo;x<=hi;x++){
       if(!inside(x+.5,y+.5))continue
       if(edgeDist(x+.5,y+.5)<this.edge){this.put(x,y,outline);continue}
       const nx=clamp((x-mid)/half*round,-.97,.97),ny=tilt
       this.put(x,y,this.light(x,y,[nx,ny,Math.sqrt(Math.max(0,1-nx*nx-ny*ny))],m))
     }
   }
 }
 // Dither to one bit, then add a light halo so dark figures read on dark squares.
 pixels(halo=2){
   const out=new Uint8ClampedArray(new ArrayBuffer(W*H*4))
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const i=y*W+x
     if(!this.on[i])continue
     const v=clamp((this.lum[i]-.12)/.72)
     const white=v*16>bayer[(x&3)+4*(y&3)]+.5
     out.set(white?[255,255,255,255]:[0,0,0,255],i*4)
   }
   if(halo){
     const mask=this.on.slice()
     for(let y=0;y<H;y++)for(let x=0;x<W;x++){
       if(mask[y*W+x])continue
       let near=false
       for(let j=-halo;j<=halo&&!near;j++)for(let k=-halo;k<=halo;k++){
         const u=x+k,v=y+j
         if(u>=0&&v>=0&&u<W&&v<H&&mask[v*W+u]&&k*k+j*j<=halo*halo+1){near=true;break}
       }
       if(near)out.set([255,255,255,255],(y*W+x)*4)
     }
   }
   return out
 }
}

// Materials for the two courts. White wears polished steel; Black wears dark steel
// with bright glints, so both read as metal in one bit.
function palette(dark:boolean){
 return dark?{
   steel:{a:.3,s:1.1,k:7,r:.5},cloth:{a:.15,s:.08,k:4,r:.38},trim:{a:.55,s:.9,k:6,r:.2},
   skin:{a:.78,s:.05,k:4,r:0},hair:{a:.15,s:.25,k:6,r:.3},wood:{a:.42,s:.1,k:4,r:.1},
   stone:{a:.3,s:.08,k:3,r:.35},light:{a:.9,s:.4,k:8,r:0},
   ink:0,paper:1
 }:{
   steel:{a:.97,s:.6,k:12,r:0},cloth:{a:.86,s:.04,k:3,r:0},trim:{a:1,s:.6,k:8,r:0},
   skin:{a:.84,s:.05,k:4,r:0},hair:{a:.82,s:.15,k:5,r:0},wood:{a:.55,s:.05,k:4,r:0},
   stone:{a:.9,s:.05,k:3,r:0},light:{a:1,s:.4,k:8,r:0},
   ink:0,paper:1
 }
}

type Build={thigh:number,shin:number,torso:number,chest:number,waist:number,head:number,upper:number,fore:number,limb:number}
const builds:Record<Exclude<Role,'r'>,Build>={
 p:{thigh:12,shin:12,torso:20,chest:8.5,waist:7.5,head:7,upper:10,fore:9,limb:3},
 n:{thigh:16,shin:15,torso:25,chest:11,waist:9,head:8.5,upper:12,fore:11,limb:4},
 b:{thigh:15,shin:15,torso:27,chest:9.5,waist:8.5,head:7.5,upper:12,fore:11,limb:3.4},
 q:{thigh:16,shin:15,torso:27,chest:9,waist:7,head:7.5,upper:12,fore:11,limb:3},
 k:{thigh:16,shin:15,torso:28,chest:11.5,waist:10,head:8,upper:12,fore:11,limb:3.8}
}

type Rig={dx:number,bob:number,lean:number,step:number,lift:number,sN:number,eN:number,sF:number,eF:number,wpn:number,tilt:number,flow:number,fall:number,shield:number}
// Pose curves. t runs 0→1 over the clip and w is a single arch.
function rig(role:Role,pose:Pose,f:number):Rig{
 const len=lengths[pose],t=clamp(f/(len-1)),w=Math.sin(Math.PI*t)
 const spear=role==='p',staff=role==='b'||role==='q'
 const r:Rig={dx:0,bob:0,lean:0,step:0,lift:0,sN:.35,eN:.9,sF:-.15,eF:.6,wpn:spear||staff?.06:.5,tilt:0,flow:0,fall:0,shield:0}
 switch(pose){
  case 'idle':{
    const b=Math.sin(f/len*Math.PI*2)
    r.bob=b*.7;r.flow=b;r.tilt=b*.03
    if(!spear&&!staff){r.sN=.2;r.eN=1.1;r.wpn=.75}
    break}
  case 'select':
    r.bob=-w*5;r.sN=.6+w*.9;r.eN=.5;r.wpn=spear||staff?-.15-w*.25:.1-w*.6;r.flow=w*2;r.tilt=-w*.06;break
  case 'walk':{
    const p=f/len*Math.PI*2
    r.step=Math.sin(p);r.lift=Math.cos(p);r.bob=-Math.abs(Math.sin(p))*2.2+1
    r.sN=.3-Math.sin(p)*.45;r.sF=-.1+Math.sin(p)*.45;r.eN=.8;r.lean=.06;r.flow=Math.sin(p)*2
    if(!spear&&!staff){r.wpn=.9-Math.sin(p)*.2}
    break}
  case 'ready':
    r.bob=t*4;r.lean=t*.16;r.dx=-t*2;r.sN=.3-t*1.2;r.eN=.7+t*1.2;r.sF=.4+t*.6;r.eF=.9
    r.wpn=spear?.1+t*1.2:staff?-.1-t*.5:.4-t*1.4;r.shield=t;break
  case 'strike':{
    // Anticipation, a fast blow, then follow-through.
    const b=clamp(Math.min(f*.75,(5-f)*.5))
    r.dx=b*7;r.lean=b*.32;r.bob=b*3;r.sF=.6;r.eF=1
    if(spear){r.sN=.4+b*1.15;r.eN=.6-b*.5;r.wpn=1.25+b*.32}
    else if(staff){r.sN=.6+b*1.4;r.eN=.6-b*.4;r.wpn=.1+b*1.3}
    else{r.sN=2.6-b*1.7;r.eN=.3;r.wpn=-.3+b*2.6}
    r.flow=-b*3;break}
  case 'sweep':
    r.dx=w*5;r.lean=.1+w*.2;r.bob=w*2;r.sN=2.2-t*1.9;r.eN=.3;r.wpn=-1+t*3.3;r.flow=-w*3;r.sF=-.4;break
  case 'guard':
    r.bob=3+w;r.lean=-.06;r.dx=-w*2;r.sF=1.35;r.eF=1.5;r.sN=.1;r.eN=1.7;r.wpn=spear||staff?.3:-.4;r.shield=1;break
  case 'hit':
    r.dx=-w*8;r.lean=-.38*w;r.tilt=-.45*w;r.sN=-.5*w;r.eN=.4;r.sF=-.9*w;r.eF=.3;r.bob=w*2
    r.wpn=spear||staff?-.5*w:.5-1.2*w;r.flow=w*4;break
  case 'fall':
    r.fall=t;r.lean=-t*1.;r.dx=t*3;r.bob=t*t*16;r.tilt=-t*.4;r.sN=-.8*t;r.sF=-1.2*t;r.eN=.3;r.wpn=-.8*t;r.flow=t*3;break
  case 'cheer':
    r.bob=-Math.abs(Math.sin(t*Math.PI*2))*6;r.sN=2.7;r.eN=.2+Math.sin(f)*.15;r.wpn=spear||staff?-.05+Math.sin(f*.9)*.15:.1+Math.sin(f*.9)*.25
    r.sF=-1.2-w*.5;r.eF=.4;r.flow=w*2;break
 }
 return r
}

const emblemShape=(s:Sprite,x:number,y:number,dark:boolean,size=1,ink=0)=>{
 if(dark){
   // Split chevron for Black.
   s.line(x-4*size,y+1*size,x,y-3*size,ink,1.6);s.line(x,y-3*size,x+4*size,y+1*size,ink,1.6)
   s.line(x-4*size,y+4*size,x-1*size,y+1*size,ink,1.4);s.line(x+1*size,y+1*size,x+4*size,y+4*size,ink,1.4)
 }else{
   // Diamond for White.
   for(let j=-3;j<=3;j++){const a=(3-Math.abs(j))*size;s.line(x-a,y+j*size,x+a,y+j*size,ink,1.2)}
 }
}

function ik(hx:number,hy:number,fx:number,fy:number,a:number,b:number,bend=1){
 let dx=fx-hx,dy=fy-hy,d=Math.hypot(dx,dy)
 const max=a+b-.01
 if(d>max){dx*=max/d;dy*=max/d;d=max}
 const cos=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),base=Math.atan2(dy,dx),ang=base-bend*Math.acos(cos)
 return {kx:hx+Math.cos(ang)*a,ky:hy+Math.sin(ang)*a,fx:hx+dx,fy:hy+dy}
}
// Direction for limb angles: 0 points down, positive turns forward (+x).
const down=(a:number,l:number):[number,number]=>[Math.sin(a)*l,Math.cos(a)*l]
// Direction for weapon angles: 0 points up, positive tips forward.
const up=(a:number,l:number):[number,number]=>[Math.sin(a)*l,-Math.cos(a)*l]

function humanoid(s:Sprite,role:Exclude<Role,'r'>,dark:boolean,pose:Pose,f:number,rear:boolean){
 const c=palette(dark),B=builds[role],R=rig(role,pose,f)
 const ink=c.ink
 const robe=role==='b'||role==='q'
 // Hip, legs and stride
 const legLen=B.thigh+B.shin
 const hx=R.dx,hy=-legLen+1+R.bob
 const stride=R.step*7,lift=(k:number)=>pose==='walk'?Math.max(0,k*R.lift)*4:0
 const crouch=R.bob>0?R.bob:0
 const feet:[number,number][]=[[-3-stride+R.dx*.3-(pose==='strike'||pose==='ready'?4:0),-lift(-1)],[4+stride+R.dx*.8+(pose==='strike'?6:0),-lift(1)]]
 const legs=feet.map(([fx,fy])=>ik(hx,hy,fx,fy,B.thigh,B.shin,-1))
 // Torso
 const sinL=Math.sin(R.lean),cosL=Math.cos(R.lean)
 const nx=hx+sinL*B.torso,ny=hy-cosL*B.torso
 const at=(u:number,v:number):[number,number]=>[nx+u*cosL-v*sinL,ny+u*sinL+v*cosL]
 const [shNx,shNy]=at(2,4),[shFx,shFy]=at(-3,3)
 const headR=B.head
 const hc=at(1,-headR-1),headX=hc[0],headY=hc[1]
 const tilt=R.tilt+R.lean*.5
 const arm=(sx:number,sy:number,a:number,e:number)=>{
   const [ux,uy]=down(a+R.lean,B.upper),ex=sx+ux,ey=sy+uy
   const [vx,vy]=down(a+e+R.lean,B.fore)
   return {ex,ey,hx:ex+vx,hy:ey+vy}
 }
 const armN=arm(shNx,shNy,R.sN,R.eN),armF=arm(shFx,shFy,R.sF,R.eF)
 const limbMat=role==='p'?c.cloth:c.steel
 const drawLeg=(i:number)=>{
   const {kx,ky,fx,fy}=legs[i]
   const legMat=role==='p'?c.cloth:role==='k'?c.cloth:c.steel
   s.capsule(hx+(i?2:-2),hy,kx,ky,B.limb+1.4,B.limb+.6,legMat,ink)
   s.capsule(kx,ky,fx,fy-2,B.limb+.6,B.limb-.2,legMat,ink)
   if(role==='n'||role==='k')s.ellipse(kx+1,ky,B.limb+.8,B.limb,c.steel,0,ink)
   // Boot
   s.poly([fx-3,fy-5,fx+2,fy-5,fx+7,fy-2,fx+7,fy,fx-4,fy,fx-4,fy-3],role==='n'?c.steel:c.hair,.5,ink)
 }
 const weapon=()=>{
   const gx=armN.hx,gy=armN.hy
   if(role==='p'){
     const [bx,by]=up(R.wpn,-22),[tx,ty]=up(R.wpn,30)
     s.capsule(gx+bx,gy+by,gx+tx,gy+ty,1.3,1.1,c.wood,ink)
     const [px,py]=up(R.wpn,41),[mx,my]=up(R.wpn,33),[wx,wy]=up(R.wpn+Math.PI/2,3.2)
     s.poly([gx+tx,gy+ty,gx+mx+wx,gy+my+wy,gx+px,gy+py,gx+mx-wx,gy+my-wy],c.light,.6,ink)
     s.line(gx+tx,gy+ty,gx+px,gy+py,dark?.3:.5,1)
   }else if(role==='b'){
     const [bx,by]=up(R.wpn,-34),[tx,ty]=up(R.wpn,26)
     s.capsule(gx+bx,gy+by,gx+tx,gy+ty,1.4,1.2,c.trim,ink)
     // Crook: a spiral of short segments
     let px=gx+tx,py=gy+ty,a=R.wpn
     for(let i=0;i<9;i++){
       const [ox,oy]=up(a,3.2)
       s.capsule(px,py,px+ox,py+oy,1.5,1.5,c.trim,ink);px+=ox;py+=oy;a+=.55
     }
     const [kx,ky]=up(R.wpn,12)
     s.ellipse(gx+kx,gy+ky,2.6,2,c.trim,R.wpn,ink)
   }else if(role==='q'){
     const [tx,ty]=up(R.wpn,16)
     s.capsule(gx,gy+2,gx+tx,gy+ty,1.1,1,c.trim,ink)
     const ox=gx+tx,oy=gy+ty
     s.ellipse(ox,oy,4.5,4.5,c.light,0,ink)
     const spin=f*.7
     for(let i=0;i<4;i++){
       const a=spin+i*Math.PI/2
       s.line(ox+Math.cos(a)*6,oy+Math.sin(a)*6,ox+Math.cos(a)*9,oy+Math.sin(a)*9,c.paper,1.2)
     }
   }else{
     const long=role==='n'?34:28
     const [px,py]=up(R.wpn,-5),[gx2,gy2]=up(R.wpn,3),[tx,ty]=up(R.wpn,long)
     s.capsule(gx+px,gy+py,gx+gx2,gy+gy2,1.4,1.4,c.hair,ink)
     s.ellipse(gx+px,gy+py,2,2,c.trim,0,ink)
     const [nx2,ny2]=up(R.wpn+Math.PI/2,6)
     s.capsule(gx+gx2-nx2,gy+gy2-ny2,gx+gx2+nx2,gy+gy2+ny2,1.4,1.4,c.trim,ink)
     const [sx,sy]=up(R.wpn+Math.PI/2,2.2)
     s.poly([gx+gx2-sx,gy+gy2-sy,gx+gx2+sx,gy+gy2+sy,gx+tx+sx*.3,gy+ty+sy*.3,gx+tx+up(R.wpn,4)[0],gy+ty+up(R.wpn,4)[1],gx+tx-sx*.3,gy+ty-sy*.3],{a:1,s:.9,k:6,r:0},.9,ink)
     const [mx,my]=up(R.wpn,long*.8)
     s.line(gx+gx2,gy+gy2,gx+mx,gy+my,.55,1)
   }
 }
 const shield=()=>{
   if(role!=='p'&&role!=='n')return
   const {hx:sx,hy:sy}=armF
   if(role==='p'){
     const x=sx+2,y=sy-2
     s.ellipse(x,y,8.5,9.5,c.wood,0,ink,.35)
     s.ellipse(x,y,6.2,7.2,c.cloth,0,ink,.5)
     s.ellipse(x,y,2,2,c.steel,0,ink)
     emblemShape(s,x,y+.5,dark,.9,dark?c.paper:ink)
   }else{
     const x=sx+3,y=sy-3
     s.poly([x-8,y-10,x+8,y-10,x+9,y-2,x+5,y+8,x,y+14,x-5,y+8,x-9,y-2],c.steel,.55,ink)
     s.poly([x-5.5,y-7.5,x+5.5,y-7.5,x+6.3,y-2,x+3.2,y+6,x,y+10.5,x-3.2,y+6,x-6.3,y-2],dark?c.cloth:{a:.7,s:.1,k:3,r:0},.4,ink)
     emblemShape(s,x,y-.5,dark,1.2,dark?c.paper:ink)
   }
 }
 // Far side first
 if(role==='k'||role==='q'){
   // Cape or long hair behind the body
   const fl=R.flow
   const cape=role==='k'
   const top=at(-4,cape?2:-headR-2)
   s.poly([top[0]+5,top[1],top[0]-4,top[1]+2,top[0]-12-fl,hy+12,top[0]-15-fl*1.5,(cape?-3:hy+4),top[0]-2,(cape?-1:hy+2),top[0]+6,hy+6],cape?c.cloth:c.hair,.7,ink)
   if(cape)for(let i=0;i<6;i++)s.dot(top[0]-11-fl+i*2.2,-4-(i%2)*1.5,dark?c.paper:ink)
 }
 if(!robe)drawLeg(0)
 // Far arm
 s.capsule(shFx,shFy,armF.ex,armF.ey,B.limb+.6,B.limb,robe?c.cloth:limbMat,ink)
 s.capsule(armF.ex,armF.ey,armF.hx,armF.hy,B.limb,B.limb-.3,robe?c.cloth:limbMat,ink)
 s.ellipse(armF.hx,armF.hy,2.4,2.4,role==='p'||robe?c.skin:c.steel,0,ink)
 if(!R.shield)shield()
 if(robe){
   // Robes and gowns fall to the ground and flare with the stride.
   const hem=role==='q'?17:13,sway=R.flow*.8+stride*.3
   const [l0x,l0y]=at(-B.chest+1,6),[r0x,r0y]=at(B.chest-1,6)
   s.poly([l0x,l0y,r0x,r0y,hx+B.waist+2,hy,hx+hem+sway,-1,hx+hem*.3+sway,1,hx-hem*.4+sway,1,hx-hem+sway,-1,hx-B.waist-2,hy],c.cloth,.9,ink)
   for(let i=-2;i<=2;i++)s.line(hx+i*3.5,hy+6,hx+i*(hem/2.6)+sway,-3,dark?.35:.55,1)
   if(role==='b'){
     // Stole with a cross
     s.poly([hx+1,ny+3,hx+5,ny+3,hx+5+sway*.5,-3,hx+1+sway*.5,-3],c.trim,.4,ink)
     s.line(hx+3,hy-4,hx+3,hy+4,ink,1);s.line(hx,hy-1,hx+6,hy-1,ink,1)
   }else{
     s.line(hx-hem+sway+1,-2,hx+hem+sway-1,-2,c.trim.a,2)
   }
 }else{
   drawLeg(1)
 }
 // Torso
 const torsoMat=role==='p'?c.cloth:role==='b'||role==='q'?c.cloth:c.steel
 s.capsule(hx,hy-2,nx,ny+B.chest*.6,B.waist,B.chest,torsoMat,ink)
 if(role==='p'){
   // Quilted gambeson
   for(let i=-2;i<=2;i++){const [ax,ay]=at(i*3,5),[bx,by]=[hx+i*3,hy-3];s.line(ax,ay,bx,by,dark?.3:.6,1)}
   s.line(hx-B.waist,hy-3,hx+B.waist,hy-3,ink,2)
 }else if(role==='n'||role==='k'){
   // Breastplate ridge, fauld and tabard
   const [ax,ay]=at(3,4)
   s.line(ax,ay,hx+3,hy-5,dark?.85:.35,1)
   s.poly([hx-B.waist-1,hy-3,hx+B.waist+1,hy-3,hx+B.waist+3,hy+8,hx-B.waist-2,hy+8],role==='k'?c.trim:c.cloth,.7,ink)
   if(!rear)emblemShape(s,...at(2,10),dark,1.1,dark?c.paper:ink)
   if(role==='k')for(let i=-1;i<=1;i++)s.dot(hx+i*4,hy+3,ink)
 }else if(!rear){
   const [ax,ay]=at(0,8)
   if(role==='q'){
     s.poly([ax-5,ay-6,ax+6,ay-6,ax+3,ay+8,ax-3,ay+8],c.trim,.6,ink)
     emblemShape(s,ax,ay,dark,.8,dark?c.paper:ink)
   }
 }
 // Head
 const face=!rear
 if(role==='p'){
   s.ellipse(headX,headY+1,headR-1,headR,c.skin,tilt,ink)
   if(face){s.dot(headX+3,headY,ink);s.dot(headX+3,headY+1,ink);s.line(headX+5,headY+1,headX+6,headY+3,ink);s.line(headX+2,headY+5,headX+4,headY+5,ink)}
   // Kettle hat
   s.ellipse(headX,headY-3,headR+.5,headR-1.5,c.steel,tilt,ink)
   s.ellipse(headX,headY-1.5,headR+5,2.4,c.steel,tilt,ink,.3)
 }else if(role==='n'){
   // Great helm with a visor slit and a flowing plume
   const fl=R.flow
   s.poly([headX-2,headY-headR,headX-8-fl,headY-headR-6,headX-18-fl*2,headY-headR-1,headX-20-fl*2.5,headY-headR+7,headX-11-fl,headY-headR+4,headX-4,headY-headR+4],c.hair,.6,ink)
   s.poly([headX-headR,headY-headR+2,headX-headR+3,headY-headR-1,headX+headR-2,headY-headR-1,headX+headR,headY-headR+3,headX+headR,headY+headR-1,headX-headR+1,headY+headR-1],c.steel,.85,ink)
   if(face){
     s.line(headX+1,headY-2,headX+headR,headY-2,ink,2)
     s.line(headX+4,headY-headR,headX+4,headY+headR-2,dark?.9:.4,1)
     for(let i=0;i<3;i++)s.dot(headX+3+i*2,headY+3,ink)
   }else s.line(headX-headR+2,headY,headX+headR-2,headY,dark?.6:.5,1)
 }else if(role==='b'){
   s.ellipse(headX,headY+1,headR-.5,headR,c.skin,tilt,ink)
   if(face){s.dot(headX+3,headY,ink);s.line(headX+5,headY,headX+6,headY+3,ink);s.line(headX+2,headY+5,headX+4,headY+5,ink)}
   // Mitre with lappets and a cross
   const top=headY-headR-14
   s.poly([headX-6,headY-3,headX+6,headY-3,headX+5,top+6,headX+1,top,headX-1,top+3,headX-5,top+6],c.cloth,.85,ink)
   s.line(headX+.5,top+4,headX+.5,headY-5,c.trim.a>.6?ink:c.paper,1)
   s.line(headX-2,top+9,headX+3,top+9,c.trim.a>.6?ink:c.paper,1)
   s.line(headX-6,headY-3,headX+6,headY-3,c.trim.a,2)
 }else{
   // Queen and King
   s.ellipse(headX,headY+1,headR-.5,headR,c.skin,tilt,ink)
   if(role==='q'){
     s.poly([headX-headR,headY-3,headX-2,headY-headR-1,headX+3,headY-headR,headX-1,headY-3,headX-6,headY+4,headX-9,headY+12,headX-10,headY+4],c.hair,.6,ink)
     if(face){s.dot(headX+3,headY,ink);s.line(headX+2,headY-2,headX+4,headY-2,ink);s.line(headX+5,headY+1,headX+6,headY+3,ink);s.line(headX+3,headY+5,headX+4,headY+5,ink)}
     const b=headY-headR+1
     s.poly([headX-6,b,headX+6,b,headX+7,b-10,headX+4,b-5,headX+2,b-12,headX,b-6,headX-2,b-12,headX-4,b-5,headX-7,b-10],c.trim,.7,ink)
     s.ellipse(headX,b-3,1.4,1.4,c.light,0,ink)
   }else{
     // Beard and a crown with crosses
     if(face){
       s.poly([headX-1,headY+1,headX+6,headY+1,headX+5,headY+8,headX+1,headY+11,headX-3,headY+6],c.hair.a>.5?{a:.95,s:.05,k:3,r:0}:{a:.5,s:.05,k:3,r:0},.6,ink)
       s.dot(headX+3,headY-1,ink);s.line(headX+5,headY,headX+6,headY+2,ink)
     }
     const b=headY-headR+2
     s.poly([headX-7,b,headX+7,b,headX+7,b-7,headX+4,b-4,headX+2,b-9,headX,b-4,headX-2,b-9,headX-4,b-4,headX-7,b-7],c.trim,.7,ink)
     for(const i of [-4,0,4])s.ellipse(headX+i*.9,b-9+(i?0:-1),1.5,1.5,c.trim,0,ink)
     s.line(headX-7,b,headX+7,b,ink,1)
   }
 }
 // Near arm, shield and weapon
 if(role==='n'||role==='k')s.ellipse(shNx,shNy+1,B.limb+3,B.limb+2,c.steel,R.lean,ink)
 const sleeve=robe?c.cloth:limbMat
 if(R.shield)shield()
 s.capsule(shNx,shNy,armN.ex,armN.ey,B.limb+.6,B.limb,sleeve,ink)
 s.capsule(armN.ex,armN.ey,armN.hx,armN.hy,B.limb,robe?B.limb+1.6:B.limb-.3,sleeve,ink)
 weapon()
 s.ellipse(armN.hx,armN.hy,2.4,2.4,role==='p'||robe?c.skin:c.steel,0,ink)
 if(role==='n'||role==='k')s.ellipse(shNx,shNy-1,B.limb+2.5,B.limb+1.5,c.steel,R.lean,ink)
}

// The rook is a walking tower: a lit stone cylinder that grows stone limbs in battle.
function tower(s:Sprite,dark:boolean,pose:Pose,f:number){
 const c=palette(dark),ink=c.ink,R=rig('r',pose,f)
 const live=pose!=='idle'&&pose!=='fall'
 const lift=live?9:0,x=R.dx*.8,base=-lift+R.bob*.6
 const lean=R.lean*.5
 if(live){
   for(const k of [-1,1]){
     const fx=x+k*7+R.step*k*6,fy=pose==='walk'?-Math.max(0,k*R.lift)*4:0
     s.capsule(x+k*6,base-2,fx,fy-3,4.5,4,c.stone,ink)
     s.poly([fx-5,fy-6,fx+5,fy-6,fx+7,fy,fx-6,fy],c.stone,.5,ink)
   }
 }
 const top=base-58
 // Stone courses and staggered joints
 s.tex=(px,py)=>{
   const yy=(py-AY)/s.k-top,row=Math.floor(yy/7),xx=(px-AX)/s.k-x+(row%2)*5
   if(yy%7<1)return .25
   if(((xx%10)+10)%10<1)return .35
   return 1-((px*7+py*13)%5)*.03
 }
 s.poly([x-16,base,x+16,base,x+15,top+10,x-15,top+10],c.stone,.95,ink)
 s.tex=undefined
 // Base plinth and battlements
 s.poly([x-18,base+1,x+18,base+1,x+18,base-5,x-18,base-5],c.stone,.9,ink)
 s.poly([x-19,top+12,x+19,top+12,x+19,top+3,x-19,top+3],c.stone,.9,ink)
 for(let i=-2;i<=2;i++)s.poly([x+i*8-3,top+4,x+i*8+3,top+4,x+i*8+3,top-4,x+i*8-3,top-4],c.stone,.7,ink)
 // A watchful slit; in battle two eyes glow inside it.
 s.poly([x+2,top+18,x+8,top+18,x+8,top+32,x+2,top+32],{a:0,s:0,k:1,r:0},.1,ink)
 if(live&&pose!=='hit'){s.dot(x+4,top+22,c.paper);s.dot(x+6,top+22,c.paper);s.dot(x+4,top+23,c.paper);s.dot(x+6,top+23,c.paper)}
 if(pose==='hit'){s.line(x+3,top+21,x+7,top+24,c.paper,1);s.line(x+7,top+21,x+3,top+24,c.paper,1)}
 if(live){
   // Stone fists swing from the shoulders of the tower.
   const sh=top+22
   for(const [k,a,e] of [[-1,R.sF,R.eF],[1,R.sN,R.eN]] as const){
     const sx=x+k*15,sy=sh
     const [ux,uy]=down(a+lean,13),[vx,vy]=down(a+e+lean,12)
     s.capsule(sx,sy,sx+ux,sy+uy,4.6,4.2,c.stone,ink)
     s.capsule(sx+ux,sy+uy,sx+ux+vx,sy+uy+vy,4.2,4,c.stone,ink)
     s.ellipse(sx+ux+vx,sy+uy+vy,6,5.5,c.stone,a,ink)
     s.line(sx+ux+vx-2,sy+uy+vy-3,sx+ux+vx+3,sy+uy+vy-3,dark?.6:.4,1)
   }
 }
}

const cache=new Map<string,Uint8ClampedArray<ArrayBuffer>>()
// Renders one frame as RGBA pixels. f may be fractional for in-between frames.
export function frame(role:Role,dark:boolean,pose:Pose,f:number,rear=false){
 const key=role+dark+pose+f+rear
 let px=cache.get(key)
 if(px)return px
 const s=new Sprite()
 if(role==='r')tower(s,dark,pose,f)
 else humanoid(s,role,dark,pose,f,rear)
 px=s.pixels()
 if(pose==='fall'){
   // Dissolve in a scattered pattern, as the old frames did.
   const cut=Math.max(0,(f-3)*2.4)
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(((x>>1)*13+(y>>1)*31)%17<cut)px[(y*W+x)*4+3]=0
 }
 cache.set(key,px)
 return px
}
