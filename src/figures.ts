// Figures for every theme. One articulated rig drives all humanoid actors; each theme
// dresses it with a costume per role (build, materials, head, chest, weapon, shield and
// whatever trails behind). Rooks may instead be machines: towers, pagodas, tanks, turrets.
// Frames are drawn on demand, lit, and palette shaded by Sprite (src/sprite.ts).
import {lengths,type Pose,type Role} from './catalog'
import {dyes} from "./palette"
import {Sprite,W,H,AX,AY,clamp,type Mat} from './sprite'
export {W,H,AX,AY}

export type ThemeId='medieval'|'war'|'wild'|'samurai'|'robot'
export const themes:{id:ThemeId,name:string,blurb:string,names:Record<Role,string>}[]=[
 {id:'medieval',name:'Medieval',blurb:'Steel, sorcery and stone towers beneath the castle walls.',names:{p:'Footman',n:'Knight',b:'Bishop',r:'Tower',q:'Sorceress',k:'King'}},
 {id:'war',name:'World War',blurb:'Trenches, tanks and field radios on a scarred front line.',names:{p:'Rifleman',n:'Cavalry Officer',b:'Signaller',r:'Tank',q:'Commander',k:'General'}},
 {id:'wild',name:'Animal Kingdom',blurb:'Rabbits, stallions and a lion king on the savanna.',names:{p:'Rabbit',n:'Stallion',b:'Owl Sage',r:'Elephant',q:'Lioness',k:'Lion King'}},
 {id:'samurai',name:'Samurai',blurb:'Spears, katanas and walking pagodas under cherry blossom.',names:{p:'Ashigaru',n:'Samurai',b:'Warrior Monk',r:'Pagoda',q:'Onna-musha',k:'Shogun'}},
 {id:'robot',name:'Robots',blurb:'Droids, mechs and laser turrets in a neon city.',names:{p:'Droid',n:'Mech',b:'Android',r:'Turret',q:'AI Queen',k:'Emperor'}}
]
let current:ThemeId='medieval'
export const setFigureTheme=(id:ThemeId)=>{current=id}
export const figureTheme=()=>current

// Materials for the two armies. White is bright and polished; Black is dark with
// bright glints and rims, so both keep their form in one bit.
function palette(dark:boolean){
 return dark?{
   steel:{a:.3,s:1.1,k:7,r:.5},cloth:{a:.15,s:.08,k:4,r:.38},trim:{a:.55,s:.9,k:6,r:.2},
   skin:{a:.78,s:.05,k:4,r:0},hair:{a:.15,s:.25,k:6,r:.3},wood:{a:.42,s:.1,k:4,r:.1},
   stone:{a:.3,s:.08,k:3,r:.35},light:{a:.9,s:.4,k:8,r:0},fur:{a:.24,s:.04,k:3,r:.42},
   leather:{a:.22,s:.35,k:6,r:.3},glow:{a:1.3,s:0,k:1,r:0},dark:{a:0,s:0,k:1,r:0},
   ink:0,paper:1
 }:{
   steel:{a:.97,s:.6,k:12,r:0},cloth:{a:.86,s:.04,k:3,r:0},trim:{a:1,s:.6,k:8,r:0},
   skin:{a:.84,s:.05,k:4,r:0},hair:{a:.82,s:.15,k:5,r:0},wood:{a:.55,s:.05,k:4,r:0},
   stone:{a:.9,s:.05,k:3,r:0},light:{a:1,s:.4,k:8,r:0},fur:{a:.9,s:.02,k:3,r:0},
   leather:{a:.6,s:.25,k:6,r:0},glow:{a:1.3,s:0,k:1,r:0},dark:{a:0,s:0,k:1,r:0},
   ink:0,paper:1
 }
}
type Pal=ReturnType<typeof palette>
type MatKey=Exclude<keyof Pal,'ink'|'paper'>

type Build={thigh:number,shin:number,torso:number,chest:number,waist:number,head:number,upper:number,fore:number,limb:number}
const builds={
 small:{thigh:12,shin:12,torso:20,chest:8.5,waist:7.5,head:7,upper:10,fore:9,limb:3},
 hero:{thigh:16,shin:15,torso:25,chest:11,waist:9,head:8.5,upper:12,fore:11,limb:4},
 tall:{thigh:15,shin:15,torso:27,chest:9.5,waist:8.5,head:7.5,upper:12,fore:11,limb:3.4},
 slim:{thigh:16,shin:15,torso:27,chest:9,waist:7,head:7.5,upper:12,fore:11,limb:3},
 royal:{thigh:16,shin:15,torso:28,chest:11.5,waist:10,head:8,upper:12,fore:11,limb:3.8},
 giant:{thigh:13,shin:12,torso:27,chest:15,waist:14,head:9,upper:12,fore:11,limb:5.5}
} satisfies Record<string,Build>

// How the weapon moves: thrust (spears, rifles), swing (swords, fists), staff (staves, wands).
type Style='thrust'|'swing'|'staff'
type Rig={dx:number,bob:number,lean:number,step:number,lift:number,sN:number,eN:number,sF:number,eF:number,wpn:number,tilt:number,flow:number,fall:number,shield:number}
// Pose curves. t runs 0→1 over the clip and w is a single arch.
function rig(style:Style,pose:Pose,f:number):Rig{
 const len=lengths[pose],t=clamp(f/(len-1)),w=Math.sin(Math.PI*t)
 const spear=style==='thrust',staff=style==='staff'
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

function ik(hx:number,hy:number,fx:number,fy:number,a:number,b:number,bend=1){
 let dx=fx-hx,dy=fy-hy,d=Math.hypot(dx,dy)
 const max=a+b-.01
 if(d>max){dx*=max/d;dy*=max/d;d=max}
 const cos=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),base=Math.atan2(dy,dx),ang=base-bend*Math.acos(cos)
 return {kx:hx+Math.cos(ang)*a,ky:hy+Math.sin(ang)*a,fx:hx+dx,fy:hy+dy}
}
// Limb angles: 0 points down, positive turns forward (+x).
const down=(a:number,l:number):[number,number]=>[Math.sin(a)*l,Math.cos(a)*l]
// Weapon angles: 0 points up, positive tips forward.
const up=(a:number,l:number):[number,number]=>[Math.sin(a)*l,-Math.cos(a)*l]

// Everything a costume needs to draw its parts.
type X={
 s:Sprite,c:Pal,ink:number,dark:boolean,pose:Pose,f:number,rear:boolean,R:Rig,B:Build,
 hx:number,hy:number,nx:number,ny:number,at:(u:number,v:number)=>[number,number],
 head:{x:number,y:number,r:number,tilt:number},
 armN:{ex:number,ey:number,hx:number,hy:number},armF:{ex:number,ey:number,hx:number,hy:number},
 stride:number
}
type Spec={
 build:Build,style:Style,
 leg:MatKey,torso:MatKey,arm:MatKey,hand:MatKey,boot:MatKey,
 robe?:{hem:number,mat?:MatKey,lines?:boolean},
 knees?:boolean,pauldrons?:boolean,bigHands?:boolean,
 back?:(x:X)=>void,chest?:(x:X)=>void,head:(x:X)=>void,weapon?:(x:X)=>void,shield?:(x:X)=>void
}

// Heraldry kept abstract: a diamond for White and a split chevron for Black.
function emblem(s:Sprite,x:number,y:number,dark:boolean,size=1,ink=0){
 if(dark){
   s.line(x-4*size,y+1*size,x,y-3*size,ink,1.6);s.line(x,y-3*size,x+4*size,y+1*size,ink,1.6)
   s.line(x-4*size,y+4*size,x-1*size,y+1*size,ink,1.4);s.line(x+1*size,y+1*size,x+4*size,y+4*size,ink,1.4)
 }else for(let j=-3;j<=3;j++){const a=(3-Math.abs(j))*size;s.line(x-a,y+j*size,x+a,y+j*size,ink,1.2)}
}
const mark=(x:X)=>x.dark?x.c.paper:x.ink

// Faces: a simple profile looking forward (+x).
function face(x:X,{nose=true,mouth=true,brow=false}={}){
 const {s,ink}=x,{x:hx,y:hy}=x.head
 if(x.rear)return
 s.line(hx+2,hy,hx+4.5,hy,x.c.paper,2);s.line(hx+4,hy,hx+4,hy+1,ink,1.5)
 if(brow)s.line(hx+2,hy-2,hx+4,hy-2,ink)
 if(nose)s.line(hx+5,hy+1,hx+6,hy+3,ink)
 if(mouth)s.line(hx+2,hy+5,hx+4,hy+5,ink)
}
function skull(x:X,mat:MatKey='skin'){
 const {x:hx,y:hy,r,tilt}=x.head
 x.s.ellipse(hx,hy+1,r-.5,r,x.c[mat],tilt,x.ink)
}

// Weapon painters. All hold at the near hand and follow the rig's weapon angle.
const grip=(x:X)=>[x.armN.hx,x.armN.hy] as const
function polearm(x:X,{back=22,len=30,tip='leaf' as 'leaf'|'bayonet'|'yari'|'naginata'|'energy'|'carrot',shaft='wood' as MatKey}={}){
 const {s,c,ink,R}=x,[gx,gy]=grip(x)
 const [bx,by]=up(R.wpn,-back),[tx,ty]=up(R.wpn,len)
 s.capsule(gx+bx,gy+by,gx+tx,gy+ty,1.3,1.1,c[shaft],ink)
 const side=(d:number,w:number)=>{const [ax,ay]=up(R.wpn,d),[wx,wy]=up(R.wpn+Math.PI/2,w);return [gx+ax+wx,gy+ay+wy,gx+ax-wx,gy+ay-wy]}
 const P=(d:number)=>{const [ax,ay]=up(R.wpn,d);return [gx+ax,gy+ay]}
 if(tip==='leaf'||tip==='carrot'){
   const [l1,l2,r1,r2]=side(len+3,tip==='carrot'?4:3.2),[px,py]=P(len+(tip==='carrot'?14:11))
   s.poly([gx+tx,gy+ty,l1,l2,px,py,r1,r2],tip==='carrot'?c.trim:c.light,.6,ink)
   if(tip==='carrot'){const [a,b]=P(len+1);s.line(a,b,a-3,b-5,ink,1.4);for(let i=1;i<4;i++){const [u,v]=P(len+3+i*3);const [w1,w2]=side(len+3+i*3,2.5);s.line(u,v,w1,w2,ink,1)}}
   else{const [px2,py2]=P(len+11);s.line(gx+tx,gy+ty,px2,py2,x.dark?.3:.5,1)}
 }else if(tip==='bayonet'){
   // Rifle: shoulder stock, wooden body, barrel and a slim bayonet.
   const [s1x,s1y]=up(R.wpn,-back),[s2x,s2y]=up(R.wpn,-back+9),[w1,w2]=up(R.wpn+Math.PI/2,2.6)
   s.poly([gx+s1x+w1,gy+s1y+w2,gx+s1x-w1*1.4,gy+s1y-w2*1.4,gx+s2x-w1,gy+s2y-w2,gx+s2x+w1,gy+s2y+w2],c.wood,.5,ink)
   const [mx,my]=up(R.wpn,len-6);s.capsule(gx+tx,gy+ty,gx+mx,gy+my,1.2,1.2,c.steel,ink)
   const [bx2,by2]=P(len+13),[b1,b2]=up(R.wpn+Math.PI/2,1.4);s.poly([gx+tx+b1,gy+ty+b2,bx2,by2,gx+tx-b1,gy+ty-b2],{a:1,s:.9,k:6,r:0},.2,ink)
   const [ox,oy]=P(len-2);s.line(gx+tx,gy+ty,ox,oy,ink,1.6)
 }else if(tip==='yari'){
   const [l1,l2,r1,r2]=side(len+2,1.8),[px,py]=P(len+13)
   s.poly([gx+tx,gy+ty,l1,l2,px,py,r1,r2],c.light,.6,ink)
   const [a1,a2,b1,b2]=side(len,3.5);s.line(a1,a2,b1,b2,ink,1.4)
 }else if(tip==='naginata'){
   const [bw1,bw2]=up(R.wpn+Math.PI/2,3.5),[mx,my]=P(len+8),[px,py]=P(len+16)
   s.poly([gx+tx,gy+ty,gx+tx+bw1,gy+ty+bw2,mx+bw1*1.1,my+bw2*1.1,px+bw1*1.6,py+bw2*1.6,mx-bw1*.3,my-bw2*.3],c.light,.6,ink)
 }else{
   const [px,py]=P(len+12)
   s.capsule(gx+tx,gy+ty,px,py,2.2,.8,c.glow,ink)
   for(let i=0;i<3;i++){const a=x.f*1.3+i*2.1;s.dot(px+Math.cos(a)*4,py+Math.sin(a)*4,c.paper)}
 }
}
function blade(x:X,{len=34,curve=0,glow=false,broad=2.2,guard=6,hilt='hair' as MatKey}={}){
 const {s,c,ink,R}=x,[gx,gy]=grip(x)
 const [px,py]=up(R.wpn,-5),[gx2,gy2]=up(R.wpn,3)
 s.capsule(gx+px,gy+py,gx+gx2,gy+gy2,1.4,1.4,c[hilt],ink)
 s.ellipse(gx+px,gy+py,2,2,c.trim,0,ink)
 if(guard){const [nx,ny]=up(R.wpn+Math.PI/2,guard);s.capsule(gx+gx2-nx,gy+gy2-ny,gx+gx2+nx,gy+gy2+ny,1.4,1.4,c.trim,ink)}
 // A curved blade bends toward its edge along a gentle arc.
 const pts:number[]=[],back:number[]=[],n=6
 for(let i=0;i<=n;i++){
   const d=3+(len-3)*i/n,bend=curve*Math.sin(i/n*Math.PI*.5)*len*.12
   const [ax,ay]=up(R.wpn,d),[wx,wy]=up(R.wpn+Math.PI/2,1)
   const half=broad*(1-.55*(i/n)**3)
   pts.push(gx+ax+wx*(half-bend),gy+ay+wy*(half-bend));back.unshift(gx+ax-wx*(half+bend),gy+ay-wy*(half+bend))
 }
 const [tx,ty]=up(R.wpn,len+3),[cx,cy]=up(R.wpn+Math.PI/2,-curve*len*.12)
 s.poly([...pts,gx+tx+cx,gy+ty+cy,...back],glow?c.glow:{a:1,s:.9,k:6,r:0},.9,glow?c.paper:ink)
 if(glow){const [mx,my]=up(R.wpn,len*.85);s.line(gx+gx2,gy+gy2,gx+mx,gy+my,c.paper,1)}
 else{const [mx,my]=up(R.wpn,len*.8);s.line(gx+gx2,gy+gy2,gx+mx,gy+my,.55,1)}
}
function staff(x:X,{top='crook' as 'crook'|'ring'|'leaves'|'flag',mat='trim' as MatKey}={}){
 const {s,c,ink,R,f}=x,[gx,gy]=grip(x)
 const [bx,by]=up(R.wpn,-34),[tx,ty]=up(R.wpn,26)
 s.capsule(gx+bx,gy+by,gx+tx,gy+ty,1.4,1.2,c[mat],ink)
 const ox=gx+tx,oy=gy+ty
 if(top==='crook'){
   let px=ox,py=oy,a=R.wpn
   for(let i=0;i<9;i++){const [vx,vy]=up(a,3.2);s.capsule(px,py,px+vx,py+vy,1.5,1.5,c[mat],ink);px+=vx;py+=vy;a+=.55}
   const [kx,ky]=up(R.wpn,12);s.ellipse(gx+kx,gy+ky,2.6,2,c[mat],R.wpn,ink)
 }else if(top==='ring'){
   const [cx,cy]=up(R.wpn,6)
   s.ellipse(ox+cx,oy+cy,6,6,c.steel,0,ink);s.ellipse(ox+cx,oy+cy,3.5,3.5,c.dark,0,ink)
   s.ellipse(ox+cx,oy+cy,1.6,1.6,c.glow,0,ink)
 }else if(top==='leaves'){
   for(let i=0;i<3;i++){const a=R.wpn-.9+i*.9,[lx,ly]=up(a,7);s.ellipse(ox+lx,oy+ly,4,2,c.fur,a+Math.PI/2,ink)}
   s.ellipse(ox,oy,2.5,2.5,c.light,0,ink)
 }else{
   // Signal flag on a pole, rippling with the wind.
   const ripple=Math.sin(f*1.4+x.R.flow)*2
   s.poly([ox,oy,ox-14,oy+1+ripple,ox-15,oy+9+ripple,ox-1,oy+9],c.cloth,.5,ink)
   s.line(ox-7,oy+1+ripple*.5,ox-7,oy+9+ripple*.5,mark(x),1.4)
 }
}
function wand(x:X,kind:'orb'|'flare'|'fan'|'energy'='orb'){
 const {s,c,ink,R,f}=x,[gx,gy]=grip(x)
 const [tx,ty]=up(R.wpn,kind==='flare'?9:16),ox=gx+tx,oy=gy+ty
 if(kind==='flare'){
   // Signal pistol: grip, barrel and a burning flare at the muzzle.
   const [ax,ay]=up(R.wpn+.3,-4);s.capsule(gx,gy,gx+ax,gy+ay,1.8,1.6,c.leather,ink)
   s.capsule(gx,gy,ox,oy,2.4,2.2,c.steel,ink)
 }else if(kind==='fan'){
   for(let i=-3;i<=3;i++){const a=R.wpn+i*.28,[fx,fy]=up(a,15);s.line(gx,gy,gx+fx,gy+fy,ink,1)}
   const pts:number[]=[gx,gy];for(let i=-3;i<=3;i++){const [fx,fy]=up(R.wpn+i*.28,15);pts.push(gx+fx,gy+fy)}
   s.poly(pts,c.cloth,.4,ink)
   for(let i=-2;i<=2;i+=2){const [fx,fy]=up(R.wpn+i*.28,13);s.line(gx,gy,gx+fx,gy+fy,mark(x),1)}
 }else s.capsule(gx,gy+2,ox,oy,1.1,1,kind==='energy'?c.steel:c.trim,ink)
 if(kind!=='fan')s.ellipse(ox,oy,kind==='flare'?3.4:4.5,kind==='flare'?3.4:4.5,kind==='orb'?c.light:c.glow,0,ink)
 const spin=f*.7
 for(let i=0;i<4;i++){
   const a=spin+i*Math.PI/2,r=kind==='fan'?18:6
   const cx=kind==='fan'?gx:ox,cy=kind==='fan'?gy:oy
   if(kind==='fan')s.ellipse(cx+Math.cos(a)*r,cy+Math.sin(a)*r-6,1.6,1,c.light,a,ink)
   else s.line(cx+Math.cos(a)*r,cy+Math.sin(a)*r,cx+Math.cos(a)*(r+3),cy+Math.sin(a)*(r+3),c.paper,1.2)
 }
}
function fist(x:X,mat:MatKey){const {s,c,ink}=x;s.ellipse(x.armN.hx,x.armN.hy,5.5,5,c[mat],x.R.wpn,ink)}
function roundShield(x:X,{rim='wood' as MatKey,face='cloth' as MatKey,sign=true}={}){
 const {s,c,ink,dark}=x,sx=x.armF.hx+2,sy=x.armF.hy-2
 s.ellipse(sx,sy,8.5,9.5,c[rim],0,ink,.35);s.ellipse(sx,sy,6.2,7.2,c[face],0,ink,.5);s.ellipse(sx,sy,2,2,c.steel,0,ink)
 if(sign)emblem(s,sx,sy+.5,dark,.9,mark(x))
}
function kiteShield(x:X,{inner,sign=true}:{inner?:Mat,sign?:boolean}={}){
 const {s,c,ink,dark}=x,sx=x.armF.hx+3,sy=x.armF.hy-3
 s.poly([sx-8,sy-10,sx+8,sy-10,sx+9,sy-2,sx+5,sy+8,sx,sy+14,sx-5,sy+8,sx-9,sy-2],c.steel,.55,ink)
 s.poly([sx-5.5,sy-7.5,sx+5.5,sy-7.5,sx+6.3,sy-2,sx+3.2,sy+6,sx,sy+10.5,sx-3.2,sy+6,sx-6.3,sy-2],inner??c.cloth,.4,ink)
 if(sign)emblem(s,sx,sy-.5,dark,1.2,mark(x))
}

// Shared torso details
function plateChest(x:X,skirt:MatKey='cloth',sign=true){
 const {s,c,ink,dark,hx,hy,B}=x,[ax,ay]=x.at(3,4)
 s.line(ax,ay,hx+3,hy-5,dark?.85:.35,1)
 s.poly([hx-B.waist-1,hy-3,hx+B.waist+1,hy-3,hx+B.waist+3,hy+8,hx-B.waist-2,hy+8],c[skirt],.7,ink)
 if(sign&&!x.rear)emblem(s,...x.at(2,10),dark,1.1,mark(x))
}
function belt(x:X,{buckle=true,y=-3}={}){
 const {s,ink,hx,hy,B}=x
 s.line(hx-B.waist,hy+y,hx+B.waist,hy+y,ink,2)
 if(buckle&&!x.rear)s.ellipse(hx+B.waist*.4,hy+y,1.6,1.4,x.c.trim,0,ink)
}
function lamellar(x:X,rows=4){
 const {s,hx,hy,dark}=x
 for(let i=0;i<rows;i++){const [ax,ay]=x.at(-8,6+i*4.5),[bx,by]=x.at(8,6+i*4.5);s.line(ax,ay,bx,by,dark?.55:.3,1)}
 s.line(hx-x.B.waist,hy-3,hx+x.B.waist,hy-3,x.c.trim.a,2)
}
function medals(x:X,n=3){
 if(x.rear)return
 for(let i=0;i<n;i++){const [mx,my]=x.at(3+i*2.4,9);x.s.line(mx,my-2,mx,my,x.ink,1);x.s.ellipse(mx,my+1.3,1.2,1.2,x.c.trim,0,x.ink)}
}
function cape(x:X,{ermine=false,len=-3}={}){
 const {s,c,ink,R,hy}=x,fl=R.flow,top=x.at(-4,2)
 s.poly([top[0]+5,top[1],top[0]-4,top[1]+2,top[0]-15-fl,hy+9,top[0]-22-fl*1.5,len,top[0]-2,len+2,top[0]+6,hy+6],c.cloth,.7,ink)
 if(ermine)for(let i=0;i<6;i++)s.dot(top[0]-17-fl+i*2.3,len-1-(i%2)*1.5,mark(x))
}
function longHair(x:X,mat:MatKey='hair'){
 const {s,c,ink,R}=x,{x:hx,y:hy,r}=x.head
 s.poly([hx-r,hy-3,hx-2,hy-r-1,hx+3,hy-r,hx-1,hy-3,hx-6,hy+4,hx-9-R.flow,hy+12,hx-10-R.flow,hy+4],c[mat],.6,ink)
}
function tail(x:X,{len=16,tuft=true,mat='fur' as MatKey}={}){
 const {s,c,ink,R,hx,hy}=x,sw=Math.sin(x.f*.9)*3+R.flow*2
 const ax=hx-x.B.waist,ay=hy+1,mx=ax-len*.6,my=ay+4-sw,ex=ax-len,ey=ay-4-sw*1.4
 s.capsule(ax,ay,mx,my,1.6,1.4,c[mat],ink);s.capsule(mx,my,ex,ey,1.4,1.2,c[mat],ink)
 if(tuft)s.ellipse(ex,ey,2.8,3.4,c.hair,.4,ink)
}

// Head gear and animal heads
function crown(x:X,tall=false){
 const {s,c,ink}=x,{x:hx,y:hy,r}=x.head,b=hy-r+(tall?1:2)
 if(tall){
   s.poly([hx-6,b,hx+6,b,hx+7,b-10,hx+4,b-5,hx+2,b-12,hx,b-6,hx-2,b-12,hx-4,b-5,hx-7,b-10],c.trim,.7,ink)
   s.capsule(hx-6,b-2,hx+6,b-2,1.8,1.8,c.trim,ink);s.ellipse(hx,b-3,2.2,2.2,c.light,0,ink)
 }else{
   s.poly([hx-7,b,hx+7,b,hx+7,b-7,hx+4,b-4,hx+2,b-9,hx,b-4,hx-2,b-9,hx-4,b-4,hx-7,b-7],c.trim,.7,ink)
   for(const i of [-4,0,4])s.ellipse(hx+i*1.3,b-9+(i?0:-1),2.1,2.1,c.trim,0,ink)
   s.capsule(hx-7,b,hx+7,b,1.7,1.7,c.trim,ink);s.ellipse(hx,b-2,2,2,c.glow)
 }
}
function beard(x:X,white=true){
 if(x.rear)return
 const {s,ink}=x,{x:hx,y:hy}=x.head
 s.poly([hx-3,hy+1,hx+7,hy+1,hx+8,hy+9,hx+4,hy+14,hx-3,hy+6],white&&!x.dark||!white&&x.dark?{a:.95,s:.05,k:3,r:0}:{a:.5,s:.05,k:3,r:0},.6,ink)
 s.dot(hx+3,hy-1,ink);s.line(hx+5,hy,hx+6,hy+2,ink)
}
function moustache(x:X){
 if(x.rear)return
 const {x:hx,y:hy}=x.head
 x.s.line(hx+2,hy+3,hx+7,hy+3,x.ink,1.6);x.s.line(hx+2,hy+4,hx+1,hy+5,x.ink,1)
}
function peakedCap(x:X,{badge=true,big=false}={}){
 const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
 s.ellipse(hx-.5,hy-r+1,r+(big?2.5:1.5),big?4.6:3.6,c.cloth,tilt-.08,ink,.2)
 s.line(hx-r+1,hy-r+3,hx+r,hy-r+3,c.leather.a,2)
 s.poly([hx+r-3,hy-r+3,hx+r+5,hy-r+4,hx+r+4,hy-r+5.5,hx+r-3,hy-r+5],c.leather,.3,ink)
 if(badge&&!x.rear)s.ellipse(hx+2,hy-r,1.6,1.4,c.trim,0,ink)
}

// The costume table: five themes, six roles each (rooks may be machines instead).
type Machine={machine:'castle'|'pagoda'|'tank'|'turret'}
const costumes:Record<ThemeId,Record<Role,Spec|Machine>>={
 medieval:{
  p:{build:builds.small,style:'thrust',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'leather',
   chest:x=>{for(let i=-2;i<=2;i++){const [ax,ay]=x.at(i*3,5);x.s.line(ax,ay,x.hx+i*3,x.hy-3,x.dark?.3:.6,1)};belt(x,{buckle:false})},
   head:x=>{skull(x);face(x);const {x:hx,y:hy,r,tilt}=x.head
     x.s.ellipse(hx,hy-5,r+.5,r-1.5,x.c.steel,tilt,x.ink)
     x.s.ellipse(hx,hy-2.6,r+5,2.1,x.c.steel,tilt,x.ink,.3)
     x.s.ellipse(hx,hy-5,1.8,1.8,x.c.trim)},
   weapon:x=>polearm(x),shield:x=>roundShield(x)},
  n:{build:builds.hero,style:'swing',leg:'steel',torso:'steel',arm:'steel',hand:'steel',boot:'steel',knees:true,pauldrons:true,
   chest:x=>plateChest(x),
   head:x=>{
     const {s,c,ink,R}=x,{x:hx,y:hy,r}=x.head,fl=R.flow
     s.poly([hx-2,hy-r,hx-10-fl,hy-r-11,hx-19-fl*2,hy-r-5,hx-25-fl*2.5,hy-r+9,hx-11-fl,hy-r+4,hx-4,hy-r+4],c.cloth,.6,ink)
     s.poly([hx-r,hy-r+2,hx-r+3,hy-r-1,hx+r-2,hy-r-1,hx+r,hy-r+3,hx+r,hy+r-1,hx-r+1,hy+r-1],c.steel,.85,ink)
     if(!x.rear){s.line(hx-2,hy-2,hx+r,hy-2,ink,3);s.line(hx+2,hy-2,hx+6,hy-2,c.paper,1);s.line(hx+4,hy-r,hx+4,hy+r-2,x.dark?.9:.4,1);for(let i=0;i<3;i++)s.dot(hx+3+i*2,hy+3,ink)}
     else s.line(hx-r+2,hy,hx+r-2,hy,x.dark?.6:.5,1)
   },
   weapon:x=>blade(x),shield:x=>kiteShield(x)},
  b:{build:builds.tall,style:'staff',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'hair',robe:{hem:13,lines:true},
   chest:x=>{const {s,c,ink,hx,hy,ny,R,stride}=x,sway=R.flow*.8+stride*.3
     s.poly([hx+1,ny+3,hx+5,ny+3,hx+5+sway*.5,-3,hx+1+sway*.5,-3],c.trim,.4,ink)
     s.line(hx+3,hy-4,hx+3,hy+4,ink,1);s.line(hx,hy-1,hx+6,hy-1,ink,1)},
   head:x=>{skull(x);face(x);const {s,c,ink}=x,{x:hx,y:hy,r}=x.head,top=hy-r-14
     s.poly([hx-6,hy-3,hx+6,hy-3,hx+5,top+6,hx+1,top,hx-1,top+3,hx-5,top+6],c.cloth,.85,ink)
     s.line(hx+.5,top+4,hx+.5,hy-5,x.dark?c.paper:ink,1);s.line(hx-2,top+9,hx+3,top+9,x.dark?c.paper:ink,1);s.capsule(hx-6,hy-3,hx+6,hy-3,1.6,1.6,c.trim)},
   weapon:x=>staff(x)},
  r:{machine:'castle'},
  q:{build:builds.slim,style:'staff',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'hair',robe:{hem:17,lines:true},
   back:x=>longHair(x),
   chest:x=>{if(x.rear)return;const [ax,ay]=x.at(0,8);x.s.poly([ax-5,ay-6,ax+6,ay-6,ax+3,ay+8,ax-3,ay+8],x.c.trim,.6,x.ink);emblem(x.s,ax,ay,x.dark,.8,mark(x))},
   head:x=>{skull(x);face(x,{brow:true});crown(x,true)},
   weapon:x=>wand(x)},
  k:{build:builds.royal,style:'swing',leg:'cloth',torso:'steel',arm:'steel',hand:'steel',boot:'hair',knees:true,pauldrons:true,
   back:x=>cape(x,{ermine:true}),
   chest:x=>{plateChest(x,'trim');for(let i=-1;i<=1;i++)x.s.dot(x.hx+i*4,x.hy+3,x.ink)},
   head:x=>{skull(x);beard(x);crown(x)},
   weapon:x=>blade(x,{len:28})}
 },
 war:{
  p:{build:builds.small,style:'thrust',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'leather',
   chest:x=>{belt(x);if(!x.rear)for(const i of [-3,3]){const [px,py]=x.at(i,12);x.s.ellipse(px,py,2,1.6,x.c.leather,0,x.ink)};const [a,b]=x.at(-6,2);x.s.line(a,b,x.hx+5,x.hy-3,x.c.leather.a,1.6)},
   head:x=>{skull(x);face(x);const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     // Shallow steel helmet with a wide brim and chin strap
     s.ellipse(hx,hy-2.5,r+.5,r-2,c.steel,tilt,ink);s.ellipse(hx,hy-.5,r+4,1.8,c.steel,tilt,ink,.3)
     if(!x.rear)s.line(hx+1,hy,hx+2,hy+6,ink,1)},
   weapon:x=>polearm(x,{back:18,len:26,tip:'bayonet'})},
  n:{build:builds.hero,style:'swing',leg:'cloth',torso:'cloth',arm:'cloth',hand:'leather',boot:'leather',
   chest:x=>{const {s,ink,hx,hy}=x,[a,b]=x.at(-7,4);s.line(a,b,hx+8,hy-3,x.c.leather.a,2);belt(x);medals(x,2)
     if(!x.rear)for(let i=0;i<4;i++){const [bx,by]=x.at(4,6+i*4);s.dot(bx,by,x.c.trim.a>.6?ink:x.c.paper)}},
   head:x=>{skull(x);face(x);moustache(x);peakedCap(x)},
   weapon:x=>blade(x,{len:30,curve:.9,broad:1.6,guard:3})},
  b:{build:builds.tall,style:'staff',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'leather',
   back:x=>{
     // Field radio pack with a whip antenna that sways as he moves.
     const {s,c,ink,R}=x,[ax,ay]=x.at(-11,6)
     s.poly([ax-5,ay-2,ax+4,ay-2,ax+4,ay+16,ax-5,ay+16],c.leather,.5,ink)
     s.line(ax-4,ay+4,ax+3,ay+4,ink,1);s.ellipse(ax-1,ay+9,1.4,1.4,c.steel,0,ink)
     const sw=R.flow*2+Math.sin(x.f)*1.5;s.line(ax-3,ay-2,ax-8-sw,ay-30,ink,1.2);s.dot(ax-8-sw,ay-31,c.paper)},
   chest:x=>belt(x),
   head:x=>{skull(x);face(x);const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     s.ellipse(hx-1,hy-r+2,r-.5,3,c.cloth,tilt,ink,.3)
     if(!x.rear){s.capsule(hx-r+1,hy-1,hx-r+1,hy+3,2,2,c.leather,ink)}},
   weapon:x=>staff(x,{top:'flag',mat:'wood'})},
  r:{machine:'tank'},
  q:{build:builds.slim,style:'staff',leg:'cloth',torso:'cloth',arm:'cloth',hand:'leather',boot:'leather',robe:{hem:13},
   chest:x=>{belt(x,{y:2});medals(x,3);if(!x.rear)for(let i=0;i<3;i++){const [bx,by]=x.at(3,4+i*5);x.s.dot(bx,by,mark(x))}},
   head:x=>{longHair(x);skull(x);face(x,{brow:true});peakedCap(x)},
   weapon:x=>wand(x,'flare')},
  k:{build:builds.royal,style:'swing',leg:'cloth',torso:'cloth',arm:'cloth',hand:'leather',boot:'leather',
   back:x=>cape(x,{len:-14}),
   chest:x=>{belt(x);medals(x,4);if(!x.rear){const [a,b]=x.at(-6,4);x.s.line(a,b,x.hx+6,x.hy-3,x.c.trim.a,2)}},
   head:x=>{skull(x);face(x);moustache(x);peakedCap(x,{big:true})},
   weapon:x=>blade(x,{len:26,curve:.8,broad:1.7,guard:3,hilt:'trim'})}
 },
 wild:{
  p:{build:builds.small,style:'thrust',leg:'fur',torso:'fur',arm:'fur',hand:'fur',boot:'fur',
   back:x=>tail(x,{len:4,tuft:true}),
   chest:x=>{const {s,c,ink}=x,[a,b]=x.at(0,9);s.ellipse(a,b,4.5,7,c.cloth,0,ink,.4)},
   head:x=>{
     // Rabbit: long ears that bend with motion, a round muzzle and buck teeth.
     const {s,c,ink,R}=x,{x:hx,y:hy,r,tilt}=x.head,sw=R.flow*1.5
     for(const [dx,k] of [[-3,1],[0,1.2]]){s.capsule(hx+dx,hy-r+2,hx+dx-4-sw*k,hy-r-15,2.6,2.2,c.fur,ink);s.capsule(hx+dx,hy-r,hx+dx-3.6-sw*k,hy-r-12,1,.8,c.skin,ink)}
     s.ellipse(hx,hy+1,r,r,c.fur,tilt,ink);s.ellipse(hx+4,hy+3,3,2.5,c.skin,0,ink)
     if(!x.rear){s.dot(hx+2,hy-1,ink);s.dot(hx+2,hy,ink);s.dot(hx+7,hy+2,ink);s.line(hx+5,hy+5,hx+5,hy+7,c.paper,1.2)}},
   weapon:x=>polearm(x,{tip:'carrot'}),shield:x=>roundShield(x,{rim:'wood',face:'fur'})},
  n:{build:builds.hero,style:'swing',leg:'steel',torso:'steel',arm:'steel',hand:'fur',boot:'hair',knees:true,pauldrons:true,
   chest:x=>plateChest(x),
   head:x=>{
     // Stallion: long muzzle, mane flowing back, upright ears.
     const {s,c,ink,R}=x,{x:hx,y:hy,r,tilt}=x.head,fl=R.flow
     s.poly([hx-3,hy-r-2,hx-9-fl,hy-r+2,hx-14-fl*2,hy+6,hx-9-fl,hy+12,hx-4,hy+4],c.hair,.6,ink)
     s.ellipse(hx,hy,r-1,r,c.fur,tilt,ink);s.ellipse(hx+6,hy+4,6,3.6,c.fur,tilt+.5,ink)
     s.capsule(hx-1,hy-r+1,hx-3,hy-r-6,1.8,1,c.fur,ink)
     if(!x.rear){s.dot(hx+2,hy-2,ink);s.dot(hx+2,hy-1,ink);s.dot(hx+10,hy+6,ink);s.line(hx+6,hy+7,hx+10,hy+8,ink,1)}},
   weapon:x=>blade(x),shield:x=>kiteShield(x)},
  b:{build:builds.tall,style:'staff',leg:'fur',torso:'fur',arm:'fur',hand:'hair',boot:'hair',robe:{hem:12,mat:'fur'},
   chest:x=>{const {s,ink,hx,hy}=x;for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){const cx=hx+i*4+(j%2)*2,cy=hy+2+j*4;s.line(cx-1.5,cy-1,cx,cy+1,x.dark?.5:.35,1);s.line(cx,cy+1,cx+1.5,cy-1,x.dark?.5:.35,1)}},
   head:x=>{
     // Owl: round head, two ear tufts, large ringed eyes and a hooked beak.
     const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     s.ellipse(hx,hy,r+1.5,r+.5,c.fur,tilt,ink)
     for(const d of [-1,1])s.poly([hx+d*4-1,hy-r+1,hx+d*6,hy-r-5,hx+d*6+1,hy-r+2],c.fur,.4,ink)
     if(!x.rear){for(const d of [0,5]){s.ellipse(hx+d,hy-1,2.8,2.8,c.light,0,ink);s.dot(hx+d+1,hy-1,ink)}
       s.poly([hx+2,hy+2,hx+4,hy+2,hx+3,hy+6],c.trim,.3,ink)}},
   weapon:x=>staff(x,{top:'leaves',mat:'wood'})},
  r:{build:{...builds.giant,head:9.5},style:'swing',leg:'stone',torso:'stone',arm:'stone',hand:'stone',boot:'stone',bigHands:true,
   back:x=>tail(x,{len:7,tuft:true,mat:'stone'}),
   chest:x=>{
     // A howdah blanket with a tasselled hem
     const {s,c,ink}=x,[a,b]=x.at(-1,4);s.poly([a-13,b,a+11,b,a+12,b+20,a-14,b+20],c.cloth,.5,ink)
     for(let i=0;i<6;i++)s.ellipse(a-12+i*4.6,b+21,1.4,1.8,c.trim,0,ink)
     s.line(a-13,b+3,a+11,b+3,c.trim.a,2);if(!x.rear)emblem(s,a,b+11,x.dark,1.2,mark(x))},
   head:x=>{
     // Elephant: a broad dome, a big fan ear, a long trunk that curls with the action, and tusks.
     const {s,c,ink,R,f}=x,{x:hx,y:hy,r,tilt}=x.head,curl=R.flow*.12+Math.sin(f*.8)*.08+(x.pose==='strike'?-.25:0)
     s.ellipse(hx+1,hy-1,r+1,r,c.stone,tilt,ink)
     let px=hx+r-1,py=hy+3,a=1.05
     for(let i=0;i<7;i++){const nx=px+Math.cos(a)*4,ny=py+Math.sin(a)*4;s.capsule(px,py,nx,ny,3.4-i*.3,3.1-i*.3,c.stone,ink);px=nx;py=ny;a-=.2+curl}
     if(!x.rear){s.poly([hx+3,hy+6,hx+13,hy+5,hx+14,hy+3,hx+4,hy+4],c.light,.3,ink);s.dot(hx+4,hy-1,ink);s.dot(hx+4,hy-2,ink);s.line(hx+2,hy-4,hx+6,hy-4,ink)}
     // The ear sits on the side of the head and flaps a little.
     const flap=Math.sin(f*.6)*1.2+R.flow*.6
     s.ellipse(hx-4-flap*.5,hy+2,6.5+flap*.4,10,c.stone,tilt+.15,ink,.25)
     s.ellipse(hx-4-flap*.5,hy+2,3.5,7,c.stone,tilt+.15,0,.1)
     s.line(hx-2,hy-6,hx-2,hy+10,x.dark?.7:.45,1)},
   weapon:x=>fist(x,'stone')},
  q:{build:builds.slim,style:'staff',leg:'fur',torso:'cloth',arm:'fur',hand:'fur',boot:'fur',robe:{hem:16,lines:true},
   back:x=>tail(x,{len:16}),
   chest:x=>{if(x.rear)return;const [a,b]=x.at(0,7);x.s.poly([a-5,b-5,a+6,b-5,a+3,b+7,a-3,b+7],x.c.trim,.6,x.ink)},
   head:x=>{
     const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     s.ellipse(hx-1,hy-r+2,2.6,2.6,c.fur,0,ink)
     s.ellipse(hx,hy+1,r,r-.5,c.fur,tilt,ink);s.ellipse(hx+5,hy+3,3.4,2.6,c.skin,0,ink)
     if(!x.rear){s.dot(hx+3,hy-1,ink);s.line(hx+2,hy-2,hx+4,hy-2,ink);s.dot(hx+8,hy+2,ink);s.line(hx+6,hy+4,hx+11,hy+3,ink,.8);s.line(hx+6,hy+5,hx+11,hy+6,ink,.8)}
     crown(x,true)},
   weapon:x=>wand(x)},
  k:{build:builds.royal,style:'swing',leg:'fur',torso:'steel',arm:'fur',hand:'fur',boot:'fur',pauldrons:true,
   back:x=>{cape(x,{ermine:true});tail(x,{len:18})},
   chest:x=>plateChest(x,'trim'),
   head:x=>{
     // Lion: a spiked mane around a broad muzzle.
     const {s,c,ink,R}=x,{x:hx,y:hy,r,tilt}=x.head
     const pts:number[]=[]
     for(let i=0;i<16;i++){const a=i/16*Math.PI*2,rr=(i%2?r+3:r+7)+R.flow*.5;pts.push(hx-2+Math.cos(a)*rr,hy+2+Math.sin(a)*rr)}
     s.poly(pts,c.hair,.8,ink)
     s.ellipse(hx+1,hy+1,r-1,r-.5,c.fur,tilt,ink);s.ellipse(hx+5,hy+4,3.6,3,c.skin,0,ink)
     if(!x.rear){s.dot(hx+3,hy-1,ink);s.line(hx+2,hy-2,hx+5,hy-3,ink);s.dot(hx+8,hy+3,ink);s.line(hx+5,hy+6,hx+7,hy+6,ink)}
     crown(x)},
   weapon:x=>blade(x,{len:28})}
 },
 samurai:{
  p:{build:builds.small,style:'thrust',leg:'cloth',torso:'steel',arm:'cloth',hand:'skin',boot:'hair',
   chest:x=>lamellar(x,3),
   head:x=>{skull(x);face(x);const {s,c,ink}=x,{x:hx,y:hy,r}=x.head
     // Conical jingasa hat
     s.poly([hx-r-6,hy-1.5,hx,hy-r-6,hx+r+6,hy-1.5,hx+r+4,hy,hx-r-4,hy],c.steel,.7,ink);s.line(hx-r-3,hy-1,hx+r+3,hy-1,x.dark?.7:.3,1)},
   weapon:x=>polearm(x,{tip:'yari'})},
  n:{build:builds.hero,style:'swing',leg:'cloth',torso:'steel',arm:'steel',hand:'leather',boot:'hair',pauldrons:true,
   chest:x=>{lamellar(x,4);if(!x.rear)emblem(x.s,...x.at(2,8),x.dark,1,mark(x))},
   head:x=>{
     // Kabuto: dome, flared neck guard, horned crest and a half mask.
     const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     s.poly([hx-r-3,hy+2,hx-r+1,hy-3,hx+r-2,hy-3,hx+r,hy+1,hx-1,hy+5],c.steel,.6,ink)
     s.ellipse(hx,hy-1,r,r-1,c.skin,tilt,ink)
     s.ellipse(hx,hy-r+2,r+.5,r-3,c.steel,tilt,ink)
     s.line(hx+1,hy-r-1,hx-4,hy-r-10,c.trim.a,2);s.line(hx+2,hy-r-1,hx+8,hy-r-10,c.trim.a,2)
     if(!x.rear){s.dot(hx+3,hy-1,ink);s.poly([hx+1,hy+1,hx+r+1,hy,hx+r,hy+5,hx+2,hy+6],c.steel,.4,ink);s.line(hx+3,hy+3,hx+6,hy+3,ink)}},
   weapon:x=>blade(x,{len:36,curve:1,broad:1.4,guard:2.5,hilt:'cloth'})},
  b:{build:builds.tall,style:'staff',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'hair',robe:{hem:12,lines:true},
   chest:x=>{if(x.rear)return;for(let i=0;i<6;i++){const [a,b]=x.at(-5+i*2,4+Math.abs(i-2.5)*1.2);x.s.ellipse(a,b,1.2,1.2,x.c.wood,0,x.ink)}},
   head:x=>{
     // Hooded warrior monk, face framed by the cowl
     const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     s.ellipse(hx-1,hy,r+2,r+2.5,c.cloth,tilt,ink)
     if(!x.rear){s.ellipse(hx+2.5,hy+1,r-3,r-2,c.skin,tilt,ink);s.dot(hx+4,hy,ink);s.line(hx+4,hy+3,hx+5,hy+3,ink)}},
   weapon:x=>polearm(x,{back:30,len:26,tip:'naginata'})},
  r:{machine:'pagoda'},
  q:{build:builds.slim,style:'staff',leg:'cloth',torso:'cloth',arm:'cloth',hand:'skin',boot:'hair',robe:{hem:15,lines:true},
   back:x=>{const {s,c,ink,R}=x,{x:hx,y:hy,r}=x.head;s.capsule(hx-r+1,hy-2,hx-r-6-R.flow,hy+16,2.6,1.6,c.hair,ink)},
   chest:x=>{const {s,c,ink,hx,hy}=x;s.poly([hx-x.B.waist-1,hy-6,hx+x.B.waist+1,hy-6,hx+x.B.waist+1,hy,hx-x.B.waist-1,hy],c.trim,.6,ink)
     if(!x.rear){const [a,b]=x.at(0,2);s.line(a-5,b,a,b+8,ink,1);s.line(a+5,b,a,b+8,ink,1)}},
   head:x=>{const {s,c,ink}=x,{x:hx,y:hy,r}=x.head;s.ellipse(hx-2,hy-r+1,r-.5,4,c.hair,0,ink);skull(x);face(x,{brow:true})
     s.ellipse(hx-3,hy-r-2,3.4,3,c.hair,0,ink);s.line(hx-6,hy-r-5,hx+1,hy-r+1,c.trim.a,1.2)},
   weapon:x=>wand(x,'fan')},
  k:{build:builds.royal,style:'swing',leg:'cloth',torso:'steel',arm:'steel',hand:'leather',boot:'hair',pauldrons:true,
   back:x=>cape(x,{len:-8}),
   chest:x=>{lamellar(x,4);medals(x,0);if(!x.rear)emblem(x.s,...x.at(2,8),x.dark,1.1,mark(x))},
   head:x=>{
     const {s,c,ink}=x,{x:hx,y:hy,r,tilt}=x.head
     s.poly([hx-r-4,hy+3,hx-r+1,hy-3,hx+r-2,hy-3,hx+r,hy+2,hx-1,hy+6],c.steel,.6,ink)
     s.ellipse(hx,hy-1,r,r-1,c.skin,tilt,ink)
     s.ellipse(hx,hy-r+2,r+1,r-2.5,c.steel,tilt,ink)
     // Crescent crest
     s.poly([hx-9,hy-r-12,hx-5,hy-r-4,hx,hy-r-2,hx+5,hy-r-4,hx+9,hy-r-12,hx+4,hy-r-6,hx,hy-r-5,hx-4,hy-r-6],c.trim,.5,ink)
     if(!x.rear){s.dot(hx+3,hy-1,ink);s.poly([hx+1,hy+1,hx+r+1,hy,hx+r,hy+6,hx+2,hy+7],c.steel,.4,ink);s.line(hx+2,hy+4,hx+7,hy+4,c.paper,1)}},
   weapon:x=>blade(x,{len:32,curve:1,broad:1.5,guard:3,hilt:'trim'})}
 },
 robot:{
  p:{build:builds.small,style:'thrust',leg:'steel',torso:'steel',arm:'steel',hand:'steel',boot:'steel',knees:true,
   chest:x=>{const {s,c,ink}=x,[a,b]=x.at(0,9);s.poly([a-4,b-4,a+4,b-4,a+4,b+3,a-4,b+3],c.dark,.1,ink);s.line(a-2,b-1,a+2,b-1,c.glow.a,1);s.dot(a,b+1,c.paper)},
   head:x=>{
     // Dome droid with a visor band and a single antenna
     const {s,c,ink,R}=x,{x:hx,y:hy,r,tilt}=x.head
     s.ellipse(hx,hy,r,r-.5,c.steel,tilt,ink)
     if(!x.rear){s.line(hx-1,hy-1,hx+r-1,hy-1,c.dark.a,3);s.line(hx+1,hy-1,hx+r-2,hy-1,c.paper,1)}
     s.line(hx-2,hy-r,hx-4-R.flow,hy-r-8,ink,1);s.ellipse(hx-4-R.flow,hy-r-9,1.5,1.5,c.glow,0,ink)},
   weapon:x=>polearm(x,{tip:'energy',shaft:'steel'}),shield:x=>roundShield(x,{rim:'steel',face:'dark',sign:false})},
  n:{build:builds.hero,style:'swing',leg:'steel',torso:'steel',arm:'steel',hand:'steel',boot:'steel',knees:true,pauldrons:true,
   chest:x=>{const {s,c,ink}=x,[a,b]=x.at(1,8);s.ellipse(a,b,3,3,c.dark,0,ink);s.ellipse(a,b,1.6,1.6,c.glow,0,ink);belt(x,{buckle:false})},
   head:x=>{
     // Angular mech helm with a V-shaped glowing visor and fins
     const {s,c,ink}=x,{x:hx,y:hy,r}=x.head
     s.poly([hx-r,hy-r+3,hx-r+4,hy-r-2,hx+r-1,hy-r,hx+r+1,hy+2,hx+r-2,hy+r-1,hx-r+2,hy+r-1],c.steel,.85,ink)
     s.poly([hx-r-3,hy-r+1,hx-r+1,hy-r-6,hx-r+3,hy-r+2],c.steel,.4,ink)
     if(!x.rear){s.line(hx,hy-3,hx+3,hy,c.glow.a,1.6);s.line(hx+3,hy,hx+r,hy-3,c.glow.a,1.6)}},
   weapon:x=>blade(x,{len:34,glow:true,broad:2.4,guard:5}),shield:x=>kiteShield(x,{inner:{a:0,s:0,k:1,r:0},sign:false})},
  b:{build:builds.tall,style:'staff',leg:'steel',torso:'cloth',arm:'cloth',hand:'steel',boot:'steel',robe:{hem:12},
   chest:x=>{const {s,ink,hx,hy}=x;for(let i=0;i<3;i++){const [a,b]=x.at(-2,6+i*5);s.line(a,b,a+5,b,ink,1)};s.line(hx+3,hy-4,hx+3,hy+4,x.c.glow.a,1)},
   head:x=>{
     const {s,c,ink,f}=x,{x:hx,y:hy,r,tilt}=x.head
     s.ellipse(hx,hy,r-.5,r+.5,c.steel,tilt,ink)
     if(!x.rear)s.line(hx+1,hy-1,hx+r-1,hy-1,c.glow.a,2)
     s.ellipse(hx,hy-r-4,r-1,2,c.dark,0,ink);s.ellipse(hx,hy-r-4,r-2.5,1,c.glow,0,c.paper)
     s.dot(hx+Math.cos(f)*5,hy-r-4,c.paper)},
   weapon:x=>staff(x,{top:'ring',mat:'steel'})},
  r:{machine:'turret'},
  q:{build:builds.slim,style:'staff',leg:'steel',torso:'steel',arm:'steel',hand:'steel',boot:'steel',robe:{hem:16},
   back:x=>{const {s,c,ink,R}=x,{x:hx,y:hy,r}=x.head;for(let i=0;i<3;i++)s.capsule(hx-r+2,hy-2+i*2,hx-r-7-R.flow-i,hy+12+i*2,1.2,1,c.leather,ink)},
   chest:x=>{const {s,c,ink}=x,[a,b]=x.at(0,8);s.ellipse(a,b,3.4,3.4,c.dark,0,ink);s.ellipse(a,b,2,2,c.glow,0,ink)},
   head:x=>{skull(x,'steel');const {s,c,ink}=x,{x:hx,y:hy,r}=x.head
     if(!x.rear){s.line(hx+1,hy-1,hx+5,hy-1,c.glow.a,1.6);s.line(hx+3,hy+4,hx+5,hy+4,ink)}
     for(let i=-2;i<=2;i++)s.line(hx+i*2.6,hy-r+1,hx+i*3.6,hy-r-6-(i%2?0:3),c.glow.a,1.4)},
   weapon:x=>wand(x,'energy')},
  k:{build:builds.royal,style:'swing',leg:'steel',torso:'steel',arm:'steel',hand:'steel',boot:'steel',knees:true,pauldrons:true,
   back:x=>cape(x),
   chest:x=>{plateChest(x,'dark',false);const [a,b]=x.at(1,9);x.s.ellipse(a,b,3,3,x.c.glow,0,x.ink)},
   head:x=>{
     const {s,c,ink}=x,{x:hx,y:hy,r}=x.head
     s.poly([hx-r,hy-r+2,hx-r+2,hy-r-1,hx+r-1,hy-r-1,hx+r+1,hy+1,hx+r-1,hy+r,hx-r+1,hy+r],c.steel,.85,ink)
     for(const d of [-5,0,5])s.poly([hx+d-2,hy-r,hx+d,hy-r-8-(d?0:3),hx+d+2,hy-r],c.trim,.4,ink)
     if(!x.rear){s.line(hx+1,hy-1,hx+r,hy-1,c.glow.a,2);s.line(hx+2,hy+4,hx+r-1,hy+4,ink,1)}},
   weapon:x=>blade(x,{len:34,glow:true,broad:2.8,guard:6,hilt:'trim'})}
 }
}

function humanoid(s:Sprite,spec:Spec,dark:boolean,pose:Pose,f:number,rear:boolean,c:Pal){
 const B=spec.build,R=rig(spec.style,pose,f),ink=c.ink
 const robe=spec.robe
 const legLen=B.thigh+B.shin
 const hx=R.dx,hy=-legLen+1+R.bob
 const stride=R.step*7,lift=(k:number)=>pose==='walk'?Math.max(0,k*R.lift)*4:0
 const feet:[number,number][]=[[-3-stride+R.dx*.3-(pose==='strike'||pose==='ready'?4:0),-lift(-1)],[4+stride+R.dx*.8+(pose==='strike'?6:0),-lift(1)]]
 const legs=feet.map(([fx,fy])=>ik(hx,hy,fx,fy,B.thigh,B.shin,-1))
 const sinL=Math.sin(R.lean),cosL=Math.cos(R.lean)
 const nx=hx+sinL*B.torso,ny=hy-cosL*B.torso
 const at=(u:number,v:number):[number,number]=>[nx+u*cosL-v*sinL,ny+u*sinL+v*cosL]
 const [shNx,shNy]=at(2,4),[shFx,shFy]=at(-3,3)
 const hc=at(1,-B.head-1)
 const arm=(sx:number,sy:number,a:number,e:number)=>{
   const [ux,uy]=down(a+R.lean,B.upper),ex=sx+ux,ey=sy+uy
   const [vx,vy]=down(a+e+R.lean,B.fore)
   return {ex,ey,hx:ex+vx,hy:ey+vy}
 }
 const x:X={s,c,ink,dark,pose,f,rear,R,B,hx,hy,nx,ny,at,head:{x:hc[0],y:hc[1],r:B.head,tilt:R.tilt+R.lean*.5},
   armN:arm(shNx,shNy,R.sN,R.eN),armF:arm(shFx,shFy,R.sF,R.eF),stride}
 const drawLeg=(i:number)=>{
   const {kx,ky,fx,fy}=legs[i]
   s.capsule(hx+(i?2:-2),hy,kx,ky,B.limb+1.4,B.limb+.6,c[spec.leg],ink)
   s.capsule(kx,ky,fx,fy-2,B.limb+.6,B.limb-.2,c[spec.leg],ink)
   if(spec.knees)s.ellipse(kx+1,ky,B.limb+.8,B.limb,c.steel,0,ink)
   const w=B.limb>5?2:0
   s.poly([fx-3-w,fy-5,fx+2,fy-5,fx+7+w,fy-2,fx+7+w,fy,fx-4-w,fy,fx-4-w,fy-3],c[spec.boot],.5,ink)
 }
 const sleeve=robe?c.cloth:c[spec.arm]
 const hand=(a:typeof x.armN,big=false)=>s.ellipse(a.hx,a.hy,big?4.5:2.4,big?4:2.4,c[spec.hand],0,ink)
 const shieldNow=()=>spec.shield?.(x)
 // Keep the coat of arms visible at rest, with the elbow tucked behind it.
 if(pose==='idle'&&spec.shield){
   x.armF.hx=hx-B.chest-4
   x.armF.hy=hy-5
   R.shield=1
 }
 // Far side first
 spec.back?.(x)
 if(!robe)drawLeg(0)
 s.capsule(shFx,shFy,x.armF.ex,x.armF.ey,B.limb+.6,B.limb,sleeve,ink)
 s.capsule(x.armF.ex,x.armF.ey,x.armF.hx,x.armF.hy,B.limb,B.limb-.3,sleeve,ink)
 hand(x.armF,spec.bigHands)
 if(!R.shield)shieldNow()
 if(robe){
   // Robes, gowns and greatcoats fall to the ground and flare with the stride.
   const hem=robe.hem,sway=R.flow*.8+stride*.3
   const [l0x,l0y]=at(-B.chest+1,6),[r0x,r0y]=at(B.chest-1,6)
   s.poly([l0x,l0y,r0x,r0y,hx+B.waist+2,hy,hx+hem+sway,-1,hx+hem*.3+sway,1,hx-hem*.4+sway,1,hx-hem+sway,-1,hx-B.waist-2,hy],c[robe.mat??'cloth'],.9,ink)
   if(robe.lines!==false)for(let i=-2;i<=2;i++)s.line(hx+i*3.5,hy+6,hx+i*(hem/2.6)+sway,-3,dark?.35:.55,1)
   s.capsule(hx-hem+sway+1,-2,hx+hem+sway-1,-2,1.5,1.5,c.trim)
 }else drawLeg(1)
 s.capsule(hx,hy-2,nx,ny+B.chest*.6,B.waist,B.chest,c[spec.torso],ink)
 spec.chest?.(x)
 spec.head(x)
 if(spec.pauldrons)s.ellipse(shNx,shNy+1,B.limb+3,B.limb+2,c.steel,R.lean,ink)
 if(R.shield)shieldNow()
 s.capsule(shNx,shNy,x.armN.ex,x.armN.ey,B.limb+.6,B.limb,sleeve,ink)
 s.capsule(x.armN.ex,x.armN.ey,x.armN.hx,x.armN.hy,B.limb,robe?B.limb+1.6:B.limb-.3,sleeve,ink)
 spec.weapon?.(x)
 if(!spec.bigHands)hand(x.armN)
 if(spec.pauldrons)s.ellipse(shNx,shNy-1,B.limb+2.5,B.limb+1.5,c.steel,R.lean,ink)
}

// Machines that stand in for rooks.
function machine(s:Sprite,kind:Machine['machine'],dark:boolean,pose:Pose,f:number,c:Pal){
 const ink=c.ink,R=rig('swing',pose,f)
 const live=pose!=='idle'&&pose!=='fall'
 if(kind==='tank')return tank(s,c,pose,f,R)
 const lift=live?9:0,x=R.dx*.8,base=-lift+R.bob*.6,lean=R.lean*.5
 const robot=kind==='turret'
 const body=robot?c.steel:c.stone
 if(live){
   for(const k of [-1,1]){
     const fx=x+k*7+R.step*k*6,fy=pose==='walk'?-Math.max(0,k*R.lift)*4:0
     if(robot){
       // Jointed walker legs
       s.capsule(x+k*7,base-2,x+k*13+R.step*k*4,base+4,3.4,3,c.steel,ink)
       s.capsule(x+k*13+R.step*k*4,base+4,fx,fy-3,3,2.6,c.steel,ink)
       s.poly([fx-6,fy-5,fx+6,fy-5,fx+8,fy,fx-7,fy],c.steel,.4,ink)
     }else{
       s.capsule(x+k*6,base-2,fx,fy-3,4.5,4,body,ink)
       s.poly([fx-5,fy-6,fx+5,fy-6,fx+7,fy,fx-6,fy],body,.5,ink)
     }
   }
 }
 const top=base-58
 if(kind==='pagoda'){
   // Three tiers with sweeping eaves and a spire
   s.tex=(px,py)=>((((px-AX)/s.k-x)%6+6)%6<1?.45:1)
   s.poly([x-13,base,x+13,base,x+12,top+14,x-12,top+14],c.wood,.95,ink)
   s.tex=undefined
   for(let i=0;i<3;i++){
     const y=top+14+i*15,w=20-i*3
     s.poly([x-w-5,y+3,x-w,y-2,x+w,y-2,x+w+5,y+3,x+w+3,y+5,x-w-3,y+5],c.hair,.9,ink)
     s.line(x-w+2,y,x+w-2,y,dark?.7:.3,1)
   }
   s.poly([x-8,top+14,x+8,top+14,x+6,top+4,x-6,top+4],c.wood,.8,ink)
   s.poly([x-14,top+6,x,top-2,x+14,top+6,x+12,top+8,x-12,top+8],c.hair,.9,ink)
   s.line(x,top-2,x,top-12,c.trim.a,1.6);for(let i=0;i<3;i++)s.ellipse(x,top-4-i*3,2,1,c.trim,0,ink)
   s.poly([x+2,top+20,x+8,top+20,x+8,top+28,x+2,top+28],c.dark,.1,ink)
 }else if(robot){
   s.tex=(_px,py)=>{const yy=(py-AY)/s.k-top;return yy%10<1?.4:1}
   s.poly([x-15,base,x+15,base,x+13,top+14,x-13,top+14],c.steel,.95,ink)
   s.tex=undefined
   s.poly([x-18,base+1,x+18,base+1,x+18,base-5,x-18,base-5],c.steel,.9,ink)
   s.ellipse(x,top+14,16,13,c.steel,0,ink)
   s.poly([x-16,top+15,x+16,top+15,x+16,top+19,x-16,top+19],c.dark,.1,ink)
   for(let i=-3;i<=3;i++)s.dot(x+i*4,top+17,c.paper)
   for(const k of [-8,0,8])s.line(x+k,top+24,x+k,base-8,dark?.6:.4,1)
   if(!live){
     // At rest the cannon is stowed level, pointing forward.
     s.capsule(x+6,top+9,x+32,top+9,3.2,2.6,c.steel,ink);s.ellipse(x+32,top+9,3.6,3.6,c.dark,0,ink)
     s.poly([x-14,top+2,x-6,top-8,x-4,top+2],c.steel,.4,ink)
   }
 }else{
   s.tex=(px,py)=>{
     const yy=(py-AY)/s.k-top,row=Math.floor(yy/7),xx=(px-AX)/s.k-x+(row%2)*5
     if(yy%7<1)return .25
     if(((xx%10)+10)%10<1)return .35
     return 1-((px*7+py*13)%5)*.03
   }
   s.poly([x-16,base,x+16,base,x+15,top+10,x-15,top+10],c.stone,.95,ink)
   s.tex=undefined
   s.poly([x-18,base+1,x+18,base+1,x+18,base-5,x-18,base-5],c.stone,.9,ink)
   s.poly([x-19,top+12,x+19,top+12,x+19,top+3,x-19,top+3],c.stone,.9,ink)
   for(let i=-2;i<=2;i++)s.poly([x+i*8-3,top+4,x+i*8+3,top+4,x+i*8+3,top-4,x+i*8-3,top-4],c.stone,.7,ink)
   s.poly([x+2,top+18,x+8,top+18,x+8,top+32,x+2,top+32],c.dark,.1,ink)
   s.poly([x-11,top+14,x-2,top+14,x-2,top+34,x-6,top+31,x-11,top+34],c.cloth,.6,ink)
   s.ellipse(x-6,top+20,2.6,3,c.trim,0,ink)
   if(live&&pose!=='hit'){s.dot(x+4,top+22,c.paper);s.dot(x+6,top+22,c.paper);s.dot(x+4,top+23,c.paper);s.dot(x+6,top+23,c.paper)}
   if(pose==='hit'){s.line(x+3,top+21,x+7,top+24,c.paper,1);s.line(x+7,top+21,x+3,top+24,c.paper,1)}
 }
 if(live){
   const sh=top+(kind==='pagoda'?30:22)
   if(robot){
     // The turret swings its cannon instead of fists.
     const a=R.wpn-.75,[ux,uy]=up(a+.9,28),ox=x+4,oy=top+10
     s.capsule(ox,oy,ox+ux,oy+uy,3.2,2.6,c.steel,ink)
     s.ellipse(ox+ux,oy+uy,3.6,3.6,c.dark,0,ink)
     if(pose==='strike'&&f>=1.5&&f<3.5)for(let i=0;i<8;i++){const b=i*Math.PI/4,[mx,my]=[ox+ux*1.12,oy+uy*1.12];s.line(mx,my,mx+Math.cos(b)*(5+i%2*4),my+Math.sin(b)*(5+i%2*4),c.paper,1.4)}
   }
   for(const [k,a,e] of robot?[[-1,R.sF,R.eF]] as const:[[-1,R.sF,R.eF],[1,R.sN,R.eN]] as const){
     const sx=x+k*15,sy=sh
     const [ux,uy]=down(a+lean,13),[vx,vy]=down(a+e+lean,12)
     s.capsule(sx,sy,sx+ux,sy+uy,4.6,4.2,body,ink)
     s.capsule(sx+ux,sy+uy,sx+ux+vx,sy+uy+vy,4.2,4,body,ink)
     s.ellipse(sx+ux+vx,sy+uy+vy,6,5.5,body,a,ink)
   }
 }
}
function tank(s:Sprite,c:Pal,pose:Pose,f:number,R:Rig){
 const ink=c.ink,live=pose!=='idle'&&pose!=='fall'
 const x=R.dx*.6,y=R.bob*.4,roll=pose==='walk'?f*.8:R.dx*.2
 // Tracks with road wheels that turn as it moves
 s.poly([x-27,y-3,x+25,y-3,x+30,y-9,x+25,y-16,x-27,y-16,x-31,y-9],c.leather,.5,ink)
 for(let i=0;i<6;i++){
   const wx=x-21+i*9,wy=y-9.5
   s.ellipse(wx,wy,4.2,4.2,c.steel,0,ink)
   const a=roll+i;s.line(wx-Math.cos(a)*3,wy-Math.sin(a)*3,wx+Math.cos(a)*3,wy+Math.sin(a)*3,ink,1)
 }
 for(let i=0;i<14;i++){const tx=x-27+((i*4+roll*3)%56);s.dot(tx,y-16,c.paper)}
 // Hull with a sloped glacis
 s.poly([x-28,y-15,x+22,y-15,x+30,y-21,x+24,y-29,x-26,y-29,x-30,y-23],c.steel,.6,ink)
 s.line(x-24,y-22,x+22,y-22,c.dark.a,1)
 emblem(s,x-8,y-22,c.steel.a<.5,1,c.steel.a<.5?c.paper:ink)
 // Turret and gun; the gun recoils on the shot and droops when hit
 const recoil=pose==='strike'?clamp(Math.min(f*.75,(5-f)*.5))*-6:0
 const elev=pose==='hit'?.25*Math.sin(clamp(f/4)*Math.PI):pose==='cheer'?-.35:pose==='ready'?-.12*clamp(f/4):pose==='sweep'?-.3+clamp(f/5)*.5:0
 const tx=x-2+recoil*.3,ty=y-34
 s.capsule(tx+6,ty+1,tx+6+Math.cos(elev)*34+recoil,ty+1+Math.sin(elev)*34,2.4,2,c.steel,ink)
 s.ellipse(tx+6+Math.cos(elev)*(36+recoil),ty+1+Math.sin(elev)*(36+recoil),3,3,c.steel,0,ink)
 s.ellipse(tx,ty,13,7,c.steel,0,ink,.3)
 s.ellipse(tx-3,ty-6,5,2.4,c.steel,0,ink)
 if(pose==='cheer'||pose==='select'){
   // The commander pops out of the hatch and waves.
   const up2=Math.sin(clamp(f/4)*Math.PI)*3
   s.ellipse(tx-3,ty-11-up2,4,4,c.skin,0,ink);s.ellipse(tx-3,ty-14-up2,4.6,2.6,c.steel,0,ink)
   s.capsule(tx,ty-9-up2,tx+6,ty-18-up2-Math.sin(f*2)*2,1.6,1.4,c.cloth,ink)
 }
 if(pose==='strike'&&f>=1&&f<3.2){
   const mx=tx+6+Math.cos(elev)*44,my=ty+1+Math.sin(elev)*44
   for(let i=0;i<10;i++){const b=i*Math.PI/5,r=6+(i%2)*6;s.line(mx,my,mx+Math.cos(b)*r,my+Math.sin(b)*r,c.paper,1.6)}
   s.ellipse(mx,my,4,4,c.glow,0,c.paper)
 }
 if(pose==='hit'||live&&pose==='guard'){
   for(let i=0;i<3;i++)s.ellipse(tx-10-i*5,ty-10-i*6-f,3+i,3+i,{a:.6,s:0,k:1,r:0},0,ink)
 }
}

const cache=new Map<string,Uint8ClampedArray<ArrayBuffer>>()
// Renders one frame as RGBA pixels. f may be fractional for in-between frames.
export function frame(role:Role,dark:boolean,pose:Pose,f:number,rear=false,theme:ThemeId=current,color=false){
 const key=theme+color+role+dark+pose+f+rear
 let px=cache.get(key)
 if(px)return px
 const s=new Sprite()
 const spec=costumes[theme][role],c=palette(dark)
 if(color){
   const ramps=dyes(theme,role,dark)
   for(const key of Object.keys(ramps) as MatKey[])(c[key] as Mat).dye=ramps[key]
 }
 if('machine' in spec)machine(s,spec.machine,dark,pose,f,c)
 else humanoid(s,spec,dark,pose,f,rear,c)
 px=s.pixels(2,dark,color)
 if(pose==='fall'){
   // Dissolve in a scattered pattern.
   const cut=Math.max(0,(f-3)*2.4)
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(((x>>1)*13+(y>>1)*31)%17<cut)px[(y*W+x)*4+3]=0
 }
 if(cache.size>550)cache.clear()
 cache.set(key,px)
 return px
}
