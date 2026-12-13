import type {Color} from 'chess.js'
import type {Art} from './assets'
import type {Pose,Role} from './catalog'
import {character,line,ground,type Ctx} from './characters'
import {scores,type Beat,type Exit} from './duels'
import type {Cue} from './audio'
import {other} from './rules'
import {figureTheme,type ThemeId} from './figures'
// Props for the finishing gags, drawn per theme. '#' is ink, '.' is paper.
type Props={frog:string[],ghost:string[],debris:string[]}
const props:Record<ThemeId,Props>={
 medieval:{
  frog:[' ###     ### ',' #.#     #.# ','#####...#####',' #.........# ',' ###.....### ','  #########  ','##  #   #  ##'],
  ghost:['  #####  ',' #.....# ','#.......#','#.#...#.#','#.......#','#..###..#','#.......#','##.###.##',' #.# #.# '],
  debris:['#####','#...#','#####']},
 war:{
  // A white flag of surrender, a dove, and sandbags
  frog:['##       ','#######  ','#......# ','#.......#','#......# ','#######  ','#        ','#        ','#        ','#        '],
  ghost:['    ##    ','   #..#  #','####...##.','#.......#.',' #.....## ','  #####   ','   #  #   '],
  debris:[' ### ','#...#','#...#',' ### ']},
 wild:{
  // A mouse scurries off, a butterfly rises, coconuts fall
  frog:['        ##  ','       #..# ','  ######..# ',' #.......#.#','#.........##',' #########  ','  #   #     '],
  ghost:['##     ##','#.#   #.#','#..#.#..#',' #..#..# ','#..#.#..#','#.#   #.#','##     ##'],
  debris:[' ## ','#..#','#..#',' ## ']},
 samurai:{
  // A paper crane, a paper lantern, roof tiles
  frog:['#         #','.#       #.',' .#     #. ','  .#####.  ','   #...#   ','    #.#    ','     #     '],
  ghost:['   #   ','  ###  ',' #...# ','#.....#','#.###.#','#.....#','#.###.#','#.....#',' #...# ','  ###  ','   #   '],
  debris:['#####','#.#.#',' ### ']},
 robot:{
  // A tiny software bug, a dead screen, nuts and bolts
  frog:['#  ###  #',' #.....# ','#.#.#.#.#',' #.....# ','#.#####.#',' #     # '],
  ghost:['###########','#.........#','#.#.#.#.#.#','#..#...#..#','#.#.#.#.#.#','#.........#','#..#####..#','###########','    ###    '],
  debris:[' ### ','#...#','#.#.#','#...#',' ### ']}
}
const beats:Record<Beat,[Pose,Pose,Cue?]>={
 bow:['ready','ready'],jab:['strike','hit','clash'],parry:['guard','strike','clank'],
 duck:['guard','sweep','tap'],taunt:['idle','cheer','grunt'],charge:['ready','guard','rumble'],
 hop:['cheer','strike','hop'],slam:['sweep','hit','rumble'],cast:['strike','hit','spell'],
 hex:['hit','strike','spell'],reflect:['sweep','hit','spell'],clash:['sweep','sweep','clash'],
 stare:['idle','idle'],rush:['strike','hit','clash'],spin:['sweep','hit','clash'],
 bonk:['sweep','hit','clank'],quake:['strike','guard','rumble'],feint:['strike','guard','step'],salute:['cheer','cheer','chime']
}
// Each battlefield fights in its own style: the shared scripts name generic beats,
// and a theme swaps them for its own moves. Unlisted beats keep the classic staging.
type Special='fire'|'bayonet'|'grenade'|'incoming'|'shell'|'advance'
 |'bite'|'pounce'|'tussle'|'stomp'|'roar'|'headbutt'|'stampede'
 |'iai'|'lock'|'whirl'|'leap'|'wind'|'dash'
 |'rocket'|'blink'|'saber'|'shield'|'emp'|'boost'
type Move=Beat|Special
const styles:Record<ThemeId,Partial<Record<Beat,Special>>>={
 medieval:{},
 war:{jab:'fire',spin:'fire',rush:'bayonet',bonk:'bayonet',cast:'grenade',reflect:'grenade',hex:'incoming',duck:'incoming',quake:'shell',slam:'shell',charge:'advance'},
 wild:{jab:'bite',rush:'pounce',slam:'pounce',clash:'tussle',spin:'tussle',quake:'stomp',cast:'roar',reflect:'roar',bonk:'headbutt',charge:'stampede'},
 samurai:{jab:'iai',rush:'iai',clash:'lock',spin:'whirl',bonk:'whirl',slam:'leap',quake:'leap',cast:'wind',reflect:'wind',charge:'dash'},
 robot:{jab:'rocket',bonk:'rocket',rush:'blink',clash:'saber',spin:'saber',parry:'shield',quake:'emp',slam:'emp',charge:'boost'}
}
// Attacker pose, defender pose, sound and the frame it plays on.
const moves:Record<Special,[Pose,Pose,Cue,number]>={
 fire:['strike','guard','shot',0],bayonet:['strike','guard','thump',2],grenade:['sweep','guard','tap',0],
 incoming:['guard','strike','shot',0],shell:['ready','guard','whistle',0],advance:['walk','ready','ricochet',1],
 bite:['strike','guard','growl',0],pounce:['strike','guard','hop',0],tussle:['sweep','sweep','thump',0],
 stomp:['strike','guard','rumble',2],roar:['cheer','guard','roar',0],headbutt:['strike','guard','thump',2],stampede:['walk','guard','rumble',0],
 iai:['ready','guard','shing',2],lock:['sweep','sweep','clank',1],whirl:['sweep','guard','shing',2],
 leap:['strike','guard','hop',0],wind:['sweep','guard','shing',1],dash:['walk','ready','step',0],
 rocket:['strike','guard','servo',0],blink:['strike','guard','bleep',0],saber:['sweep','sweep','zap',2],
 shield:['strike','guard','zap',2],emp:['ready','hit','zap',0],boost:['ready','ready','servo',0]
}
// Finishing moves per theme, replacing some of the classic exits.
type Finish=Exit|'blast'|'flee'|'slice'|'glitch'
const finishes:Record<ThemeId,Partial<Record<Exit,Finish>>>={
 medieval:{},
 war:{smoke:'blast',scatter:'blast',flatten:'blast',bounce:'blast'},
 wild:{bounce:'flee',tumble:'flee',smoke:'flee'},
 samurai:{bounce:'slice',tumble:'slice',flatten:'slice',sink:'slice'},
 robot:{shrink:'glitch',sink:'glitch',smoke:'glitch',flatten:'glitch'}
}
const styled=(beat:Beat|undefined):Move|undefined=>beat&&(styles[figureTheme()][beat]??beat)
const special=(m:Move|undefined):m is Special=>!!m&&m in moves
// Drawing helpers for the close-up, all at the figures' half-pixel size.
const P=.5,snap=(a:number)=>Math.round(a/P)*P
function disc(ctx:Ctx,cx:number,cy:number,r:number,white:boolean){
 ctx.fillStyle=white?'white':'black'
 for(let y=-r;y<=r;y+=P){
   const w=Math.sqrt(Math.max(0,r*r-y*y)),a=snap(cx-w),b=snap(cx+w)
   ctx.fillRect(a,snap(cy+y),Math.max(P,b-a),P)
 }
}
// Overlapping puffs with one shared outline, like a cartoon cloud.
function cloud(ctx:Ctx,puffs:[number,number,number][]){
 for(const [x,y,r] of puffs)disc(ctx,x,y,r+1,false)
 for(const [x,y,r] of puffs)disc(ctx,x,y,r,true)
}
function blast(ctx:Ctx,cx:number,cy:number,r:number,seed:number){
 for(let k=0;k<12;k++){
   const a=k*Math.PI/6+seed,len=r*(k%2?1.5:1)
   line(ctx,cx,cy,cx+Math.cos(a)*len,cy+Math.sin(a)*len,false,5,P)
 }
 for(let k=0;k<12;k++){
   const a=k*Math.PI/6+seed,len=r*(k%2?1.5:1)-1
   line(ctx,cx,cy,cx+Math.cos(a)*len,cy+Math.sin(a)*len,true,3,P)
 }
 const puffs:[number,number,number][]=[]
 for(let k=0;k<6;k++){const a=k*1.05+seed*2;puffs.push([cx+Math.cos(a)*r*.5,cy+Math.sin(a)*r*.4,r*.38])}
 cloud(ctx,puffs)
}
function zig(ctx:Ctx,ax:number,ay:number,bx:number,by:number,seed:number){
 const pts:[number,number][]=[[ax,ay]],n=6,dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1
 for(let i=1;i<n;i++){const o=Math.sin(seed*13.7+i*7.1)*5;pts.push([ax+dx*i/n-dy/l*o,ay+dy*i/n+dx/l*o])}
 pts.push([bx,by])
 for(const [w,white] of [[5,false],[3,true]] as const)for(let i=1;i<pts.length;i++)line(ctx,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],white,w,P)
}
// A tapered sword trail along an arc.
function crescent(ctx:Ctx,cx:number,cy:number,r:number,a0:number,a1:number){
 const n=14,at=(i:number)=>[cx+Math.cos(a0+(a1-a0)*i/n)*r,cy+Math.sin(a0+(a1-a0)*i/n)*r]
 for(const pass of [0,1])for(let i=1;i<=n;i++){
   const [x,y]=at(i-1),[u,v]=at(i),w=Math.round(1+3*Math.sin(Math.PI*i/n))
   line(ctx,x,y,u,v,pass===1,pass?w:w+2,P)
 }
}
function speed(ctx:Ctx,x0:number,x1:number,seed:number){
 for(let k=0;k<7;k++){
   const y=-6-k*7,a=x0+(Math.sin(seed+k*3.3)*.5+.5)*(x1-x0)*.4
   line(ctx,a,y,x1-(k%3)*4,y,false,1,P)
 }
}
const star=[' # ','###',' # ']
const jaws=['#.#.#.#.#','.#.#.#.#.']
const grenadeShape=[' ## ','####','#..#','####',' ## ']
const fistShape=[' #### ','#....##','#.....#','#.....#',' ##### ']
// A robot fault: the figure is drawn in horizontal bands, each nudged sideways, and
// bands drop out as the fault grows.
function glitched(ctx:Ctx,draw:()=>void,amount:number,seed:number){
 if(amount<=0)return draw()
 for(let k=0;k<9;k++){
   if(Math.abs(Math.sin(seed*3.1+k*5.7))*14<amount-4)continue
   const off=snap(Math.sin(seed*7.3+k*12.9)*amount)
   ctx.save();ctx.beginPath();ctx.rect(-300,-80+k*10,600,10);ctx.clip();ctx.translate(off,0);draw();ctx.restore()
 }
}
// A clean diagonal cut: the upper part slides down the cut and both halves fade out.
function cut(ctx:Ctx,u:number,draw:()=>void,q:number){
 const k=1,y0=-30,half=(upper:boolean)=>{
   ctx.save();ctx.beginPath()
   if(upper){ctx.moveTo(u-60,y0-60*k);ctx.lineTo(u+60,y0+60*k);ctx.lineTo(u+60,-120);ctx.lineTo(u-60,-120)}
   else{ctx.moveTo(u-60,y0-60*k);ctx.lineTo(u+60,y0+60*k);ctx.lineTo(u+60,30);ctx.lineTo(u-60,30)}
   ctx.closePath();ctx.clip()
   if(upper){ctx.translate(snap(q*20),snap(q*16+q*q*14));ctx.rotate(q*.35)}
   draw();ctx.restore()
 }
 half(false);half(true)
 // The bright line of the cut itself
 if(q<.6)line(ctx,u-14,y0-14*k,u+14,y0+14*k,true,2,P)
}
export const FIG=.8
const heavy=new Set<Beat>(['clash','rush','jab','slam','bonk','spin','quake','charge'])
// Camera shake and the decisive-blow flash for a duel frame.
const shaking=new Set<Move>(['fire','bayonet','grenade','shell','pounce','tussle','stomp','headbutt','stampede','iai','lock','leap','whirl','rocket','blink','saber','emp'])
export function impact(a:Role,b:Role,frame:number){
 const [,,...sequence]=scores[a][b]
 const index=Math.floor(frame/5),beat=styled(sequence[index]),f=frame%5
 const last=index===sequence.length-1
 let shake=0
 if(beat&&(heavy.has(beat as Beat)||shaking.has(beat)))shake=f===2?(last?4:2.5):f===3?1.2:0
 if(beat==='grenade'||beat==='shell')shake=f===3?(last?4:3):f===4?1.5:f===2&&beat==='shell'?3:0
 if(beat==='quake'||beat==='stampede')shake=f>=1?2:0
 if(beat==='tussle')shake=1.5
 if(frame===sequence.length*5)shake=2
 return {shake,flash:last&&f===(beat==='grenade'||beat==='iai'?3:2)&&!!beat&&(heavy.has(beat as Beat)||shaking.has(beat))}
}
// sub is the fraction between clock frames; it smooths motion but never changes cues.
export function duel(ctx:Ctx,art:Art,a:Role,b:Role,c:Color,frame:number,play:(cue:Cue)=>void,sub=0){
 const [,script,...sequence]=scores[a][b]
 const theme=figureTheme()
 const beat=sequence[Math.floor(frame/5)],move=styled(beat)
 const exit:Finish=finishes[theme][script]??script
 const after=frame-sequence.length*5, f=frame%5,t=Math.min(1,(f+sub)/4),wave=Math.sin(t*Math.PI)
 const [first,second,cue,cueAt]:[Pose,Pose,Cue?,number?]=special(move)?moves[move]:beats[beat]??['cheer','fall']
 if(cue&&f===(cueAt??(['clash','clank','rumble'].includes(cue)?2:0)))play(cue)
 if(after===0)play(exit==='frog'||exit==='flee'?'hop':exit==='blast'?'boom':exit==='slice'?'shing':exit==='glitch'?'zap':'grunt')
 if(after===6)play('win')
 let x=-22,y=0,u=22,v=0,s=1,h=1,angle=0,lean=0,flip=1,squat=1
 let pa=first,pb=second,hideA=false,hideB=false,glitchA=0,glitchB=0
 const arc=(a:number,b:number,r:number,n:number)=>{
   for(let j=0;j<n;j++){
     let z=j*6.28/n+frame*.4
     let dx=Math.cos(z)*r,dy=Math.sin(z)*r
     line(ctx,a+dx*.5,b+dy*.5,a+dx,b+dy,false,3,.5)
     line(ctx,a+dx*.5,b+dy*.5,a+dx,b+dy,true,1,.5)
   }
 }
 const bolt=(from:number,to:number)=>{
   const dir=Math.sign(to-from)||1
   if(theme==='war'){
     // Tracer rounds and a muzzle flash
     for(let i=0;i<3;i++){const p=((f+sub)/4+i*.3)%1,bx=from+(to-from)*p;line(ctx,bx,-22-i,bx+dir*5,-22-i,false,3,.5);line(ctx,bx,-22-i,bx+dir*5,-22-i,true,1,.5)}
     arc(from,-22,5,8);if(f>=2)arc(to,-22,6+f,6);return
   }
   if(theme==='robot'){
     // A laser beam: a bright core inside a dark sheath, sparks where it lands
     line(ctx,from,-22,to,-22,false,5,.5);line(ctx,from,-22,to,-22,true,3,.5);line(ctx,from,-22,to,-22,false,1,.5)
     arc(to,-22,5+(frame%2)*3,8);return
   }
   if(theme==='wild'){
     // A roar: shock rings rolling toward the target
     for(let i=0;i<4;i++){const p=((f+sub)/4+i*.25)%1,cx=from+(to-from)*p,r=4+p*10
       for(let k=-3;k<=3;k++){const a=k*.3,px=cx+dir*Math.cos(a)*r,py=-22+Math.sin(a)*r;line(ctx,px,py,px,py,true,3,.5);line(ctx,px,py,px,py,false,1,.5)}}
     return
   }
   if(theme==='samurai'){
     // A wind slash: a crescent of steel and drifting petals
     const cx=from+(to-from)*Math.min(1,(f+sub)/3)
     for(let k=-5;k<=5;k++){const a=k*.22,px=cx+dir*Math.cos(a)*10,py=-24+Math.sin(a)*14;line(ctx,px,py,px+dir,py,true,3,.5);line(ctx,px,py,px+dir,py,false,1,.5)}
     for(let j=0;j<6;j++){const px=from+(to-from)*((j*.17+frame*.05)%1),py=-32+((j*13+frame*3)%22);line(ctx,px,py,px+1,py+1,false,2,.5)}
     return
   }
   for(let i=0;i<8;i++){
     let x=from+(to-from)*i/8,y=-22+Math.sin(i*11+frame)*5
     let u=from+(to-from)*(i+1)/8,v=-22+Math.sin((i+1)*11+frame)*5
     line(ctx,x,y,u,v,false,4,.5);line(ctx,x,y,u,v,true,2,.5)
   }
   arc(to,-22,8,6)
 }
 function symbol(cx:number,cy:number,shape:string[]){
   for(const size of [3,1])shape.forEach((row,j)=>[...row].forEach((value,i)=>{
     if(value!==' ')line(ctx,cx+i,cy+j,cx+i,cy+j,value==='#'?size===3:size===1,size)
   }))
 }
 if(!special(move))switch(beat){
  case 'bow':lean=.48*wave;angle=lean;break
  case 'parry':u-=7*wave;x-=3*wave;break
  case 'duck':u-=6*wave;y=0;lean=-.6*wave;squat=1-wave*.37;break
  case 'charge':x-=t*8;arc(x,-21,25-t*9,8);break
  case 'hop':y=-26*wave;x+=8*wave;u-=5*wave;break
  case 'slam':y=-20*(1-t);x+=11*wave;v=f>1?-8*wave:0;break
  case 'rush':x+=22*wave;u+=10*wave;break
  case 'spin':flip=f===1||f===2?-1:1;x+=17*wave;y=-8*wave;break
  case 'bonk':x+=10*wave;y=-12*wave;h=1-wave*.4;break
  case 'quake':v=-Math.abs(Math.sin(t*5))*13;line(ctx,-8,0,u+10,-3,false,4);line(ctx,-8,0,u+10,-3,true);break
  case 'clash':x+=5*wave;u-=5*wave;break
  case 'jab':x+=9*wave;u+=4*wave;break
  case 'feint':x+=Math.sin(t*5)*8;u+=5*wave;break
  case 'cast':case 'hex':case 'reflect':v=beat==='hex'?0:-7*wave;break
  case 'taunt':case 'stare':symbol(beat==='taunt'?u:x,-55,beat==='taunt'?['###','  #',' ##',' # ','   ',' # ']:['#','#','#',' ','#']);break
 }
 else{
   const p=(n:number)=>Math.min(1,(f+sub)/n),hit=(at:number)=>{if(f>=at)pb='hit'}
   switch(move){
    // World War: rifles, bayonets, grenades and shellfire
    case 'fire':{
      const tank=a==='r',mx=x+(tank?27:16),my=tank?-15:-23
      if(f===1||f===2)play(tank?'boom':'shot')
      x-=f<3?wave*2:0
      if(f<3&&(f+Math.round(sub))%2===0)blast(ctx,mx+2,my,tank?5:3,f)
      for(let i=0;i<(tank?1:3);i++){
        const q=(f+sub)/2.2-i*.3
        if(q>0&&q<1){const bx=mx+(u-8-mx)*q;line(ctx,bx,my,bx+(tank?6:4),my,false,tank?5:3,P);line(ctx,bx,my,bx+(tank?6:4),my,true,tank?3:1,P)}
      }
      if(f>=2){hit(2);if(tank&&f<4)blast(ctx,u-4,-20,6+f*2,frame)}
      break}
    case 'bayonet':x+=24*wave;hit(2);if(f>=2)for(let j=0;j<3;j++)cloud(ctx,[[x-6-j*5,-2-j,2+j]]);break
    case 'grenade':{
      const q=p(3),gx=x+8+(u-x-8)*q,gy=-30-24*Math.sin(Math.PI*q)
      if(f<3)symbol(gx-2,gy-2,grenadeShape)
      else{blast(ctx,u,-14,7+(f-3+sub)*6,frame);hit(3);v=-6*(f-2);u+=3*(f-2)}
      if(f===3)play('boom')
      break}
    case 'incoming':{
      squat=1-wave*.4
      if(f===1||f===2)play('shot')
      for(let i=0;i<3;i++){const q=((f+sub)/2+i*.33)%1,bx=u-14-(u+8)*q,by=-30-i*3;line(ctx,bx,by,bx-5,by,false,3,P);line(ctx,bx,by,bx-5,by,true,1,P)}
      if(f===3)play('ricochet')
      break}
    case 'shell':{
      if(f<2){const q=p(2),sx=u+30-30*q,sy=-90+85*q;line(ctx,sx,sy,sx+3,sy-6,false,4,P);line(ctx,sx,sy,sx+3,sy-6,true,2,P)}
      else{blast(ctx,u,-8,8+(f-2+sub)*7,frame);hit(2);v=-16*Math.sin(Math.PI*Math.min(1,(f-2+sub)/2.5));angle=-(f-2)*.3}
      if(f===2)play('boom')
      break}
    case 'advance':{
      x+=10*t
      for(let j=0;j<3;j++){const px=x-6+Math.sin(frame*5+j*2)*14,py=-2-((frame*3+j*7)%9);if((f+j)%2)symbol(px,py,star)}
      cloud(ctx,[[x-8,-2,2+t*2],[x-12,-3,1.5+t]])
      if(f===3)play('shot')
      break}
    // Animal Kingdom: bites, pounces, roars and the classic dust-cloud brawl
    case 'bite':{
      x+=14*wave
      if(f>=2){
        const gap=Math.max(0,4-(f-2+sub)*3)
        symbol(u-10,-34-gap,jaws);symbol(u-10,-30+gap,[...jaws].reverse())
        for(let j=0;j<4;j++){const a=j*1.4+frame,r=6+(f-2)*4;line(ctx,u-6+Math.cos(a)*r,-28+Math.sin(a)*r,u-6+Math.cos(a)*(r+3),-28+Math.sin(a)*(r+3),false,2,P)}
        hit(2)
      }
      if(f===2)play('thump')
      break}
    case 'pounce':{
      const q=p(2.6)
      x=-22+(u+8)*q;y=-34*Math.sin(Math.PI*q)
      if(f>=3){hit(3);h=.78+.22*Math.min(1,(f-3+sub)/1.5);cloud(ctx,[[u-10,-2,3],[u+8,-2,3],[u-1,-1,2.5]])}
      if(f===3)play('thump')
      break}
    case 'tussle':{
      hideA=hideB=true
      const puffs:[number,number,number][]=[]
      for(let k=0;k<9;k++){const a=k*.7+frame*.9,r=10+Math.sin(frame*2.3+k)*3;puffs.push([Math.cos(a)*r,-20+Math.sin(a)*r*.7,8+Math.sin(k*3+frame)*2])}
      cloud(ctx,puffs)
      // Limbs, stars and fur poke out of the cloud.
      for(let k=0;k<3;k++){
        const a=frame*1.7+k*2.1,r=18,px=Math.cos(a)*r,py=-20+Math.sin(a)*r*.7
        if(k===0){line(ctx,px*.6,py*.6-8,px,py,false,5,P);line(ctx,px*.6,py*.6-8,px,py,true,3,P);disc(ctx,px,py,2.5,false)}
        else symbol(px-1,py-1,star)
      }
      if(f===2||f===4)play('thump')
      if(f===1)play('growl')
      break}
    case 'stomp':{
      y=f<2?-12*Math.sin(Math.PI*p(2)/2):0
      if(f>=2){
        hit(2);v=-12*Math.sin(Math.PI*Math.min(1,(f-2+sub)/2.5))
        for(let k=0;k<3;k++){const ox=x+8+k*((u-x-8)/3);line(ctx,ox,0,ox+6,-1+(k%2)*2,false,2,P)}
        cloud(ctx,[[x-6,-2,3],[x+8,-2,3]])
      }
      break}
    case 'roar':bolt(x+12,u-6);angle=-.3*wave;u+=6*wave;if(f>=2)pb='hit';break
    case 'headbutt':{
      lean=.35*wave;x+=16*wave
      if(f>=2){hit(2);for(let k=0;k<3;k++){const a=frame*.8+k*2.1;symbol(u+Math.cos(a)*7-1,-56+Math.sin(a)*2,star)}}
      break}
    case 'stampede':{
      x+=8*t
      cloud(ctx,[[x-10,-3,4+t*3],[x-18,-5,3+t*4],[x-26,-3,2+t*3]])
      break}
    // Samurai: the quick draw, locked blades, leaping cuts and wind slashes
    case 'iai':{
      if(f<2){if(f===1)symbol(x+14,-30,star)}
      else{
        x=u+12;pa='strike'
        if(f===2){speed(ctx,-22,u+6,frame);crescent(ctx,u,-26,16,-2.2,.9)}
        if(f===3)line(ctx,u-10,-40,u+10,-10,true,2,P)
        if(f>=4)hit(4)
      }
      if(f===4)play('thump')
      break}
    case 'lock':{
      const push=Math.sin((f+sub)*1.6)*3
      x=-11+push;u=11+push
      for(let k=0;k<4;k++){const a=frame*1.3+k*1.6;line(ctx,push,-27,push+Math.cos(a)*5,-27+Math.sin(a)*5,false,2,P);line(ctx,push,-27,push+Math.cos(a)*4,-27+Math.sin(a)*4,true,1,P)}
      if(f===3)play('clank')
      break}
    case 'whirl':{
      flip=f===1||f===3?-1:1;x+=18*wave
      crescent(ctx,x,-24,17,frame*1.3,frame*1.3+2.4)
      if(f>=3)hit(3)
      break}
    case 'leap':{
      const q=p(2.4)
      x=-22+(u+8)*q;y=-46*Math.sin(Math.PI*q)
      if(f>=2){crescent(ctx,u-6,-30,20,-1.9,-.1+(f-2)*.3);hit(3)}
      if(f===2)play('shing')
      break}
    case 'wind':bolt(x+11,u-6);if(f>=3)hit(3);break
    case 'dash':x+=14*t;speed(ctx,x-30,x-6,frame);break
    // Robots: rocket fists, teleports, energy blades, force fields and pulses
    case 'rocket':{
      const q=Math.max(0,p(3)*1.2-.2)
      if(q>0&&q<1){
        const fx=x+14+(u-x-22)*q
        symbol(fx-3,-27,fistShape)
        for(let j=1;j<4;j++)cloud(ctx,[[fx-4-j*5,-25+Math.sin(frame+j)*1.5,1.5+j*.5]])
      }
      if(f>=3){hit(3);blast(ctx,u-6,-25,5+(f-3)*3,frame);u+=f-2}
      if(f===3)play('thump')
      break}
    case 'blink':
      if(f<2){glitchA=(f+sub)*5;if(f===1)speed(ctx,x,x+20,frame)}
      else{x=u-15;glitchA=Math.max(0,6-(f-2+sub)*5);if(f>=3)hit(3)}
      if(f===2)play('zap')
      if(f===3)play('thump')
      break
    case 'saber':
      x+=5*wave;u-=5*wave
      if(f>=2)for(let k=0;k<3;k++){const a=k*2.1+frame;zig(ctx,0,-27,Math.cos(a)*12,-27+Math.sin(a)*10,frame+k)}
      break
    case 'shield':{
      x+=9*wave-(f>=3?4*(f-2):0)
      const r=24+(f>=2?Math.sin((f-2+sub)*3):0)*2,cx=u,cy=-26
      const pts=Array.from({length:7},(_,k)=>[cx+Math.cos(k*Math.PI/3+Math.PI/6)*r*.8,cy+Math.sin(k*Math.PI/3+Math.PI/6)*r] as const)
      for(const [w,white] of [[f>=2&&f<4?5:3,false],[f>=2&&f<4?3:1,true]] as const)for(let k=1;k<7;k++)line(ctx,pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1],white,w,P)
      if(f>=2&&f<4)zig(ctx,cx-r*.7,cy-4,cx-r*.7-6,cy+8,frame)
      break}
    case 'emp':{
      zig(ctx,x+4,-52,u,-44,frame)
      if(f>=1){glitchB=2+wave*3;for(let k=0;k<2;k++)zig(ctx,u-8+k*14,-50,u-4+k*8,-6,frame*3+k)}
      if(f===2)play('zap')
      break}
    case 'boost':{
      y=-12*wave
      for(const fx of [x-3,x+4]){const l=6+(frame%2)*3;line(ctx,fx,y,fx,y+l,false,4,P);line(ctx,fx,y+1,fx,y+l-2,true,2,P)}
      cloud(ctx,[[x-6,-1,2+wave*2],[x+6,-1,2+wave*2]])
      break}
   }
 }
 // Knockback, foot dust and a brief follow-through give each blow weight.
 if(move&&f>=2&&['clash','rush','jab','slam','bonk','spin','cast','reflect','fire','bayonet','bite','headbutt','rocket','blink','whirl'].includes(move)){
   const power=a==='r'?1.5:a==='p'?.75:1
   const impact=[0,0,1,.6,.18][f]*power
   if(move==='clash')x-=impact*3
   else{angle-=impact*.17;u+=impact*4;v-=impact*2}
   for(let j=0;j<6;j++){
     const px=u+9+j*(f-1),py=-1-Math.floor((j%3)*impact*2)
     line(ctx,px,py,px+1,py,true,3,.5);line(ctx,px,py,px+1,py,false,1,.5)
   }
 }
 const pair=a+b
 const beatIndex=Math.floor(frame/5)
 // Character business between the main beats.
 if(pair==='pk'&&move==='stare'){
   angle=-.2
   for(let j=0;j<=f;j+=2)symbol(29+j*3,-43-j*3,['###','  #',' # ','#  ','###'])
 }
 if(pair==='pp'&&move==='bow'){
   // Both try to give way, then bump helmets.
   if(beatIndex===0){x-=wave*6;u+=wave*6}
   else{x+=wave*6;u-=wave*6;lean=.36*wave;angle=lean}
 }
 if(pair==='nn'&&move==='clash'){
   const high=beatIndex===1
   y=high?-9*wave:0;v=high?0:-9*wave
   if(f===2)play('clank')
 }
 if(pair==='bq'&&move==='charge'){
   const radius=18-11*t
   for(let j=0;j<5;j++){
     let z=frame*.7+j*Math.PI*2/5
     arc(x+Math.sin(z)*radius,-39+Math.cos(z)*radius,5,4)
   }
 }
 if(pair==='qr'&&move==='cast'){
   for(let j=0;j<3;j++)arc(u-8+j*7,-44+f*7,6,6)
 }
 if(pair==='rn'&&move==='slam'){
   v=0;h=1-t*.58;s=1+t*.25
   x+=t*16
 }
 if(after>=0){
   const q=Math.min(1,(after+sub)/8)
   x+=44*Math.max(0,(after+sub-6)/5)
   switch(exit){
     case 'bounce':v=-Math.abs(Math.sin(2*Math.PI*q))*24;u+=q*25;angle=q*4;break
     case 'tumble':u+=26*q;angle=-q*5;v=-18*q;break
     case 'lift':v=-q*72;angle=q*2;break
     case 'shrink':s=h=1-q;break
     case 'flatten':s=1+q*.5;h=1-q*.98;break
     case 'smoke':arc(u,-19,30*q,14);break
     case 'sink':h=1-q;break
     case 'frog':
      if(after<10)symbol(u-7+q*17,theme==='samurai'||theme==='war'?-14-q*30:-9-Math.abs(Math.sin(q*7))*15,props[theme].frog)
      break
     case 'blast':
      if(after<5)blast(ctx,u,-12,8+after*5,after)
      u+=24*q;v=-62*q+40*q*q;angle=-q*6
      break
     case 'flee':
      u+=q*90
      if(after<3)symbol(u-1,-66,['#','#','#',' ','#'])
      cloud(ctx,[[u-12,-2,2+q*3],[u-20,-3,1+q*3]])
      break
     case 'slice':
      if(after===1||after===2)line(ctx,u-16,-46,u+16,-14,true,2,P)
      break
     case 'glitch':
      glitchB=after*2.2
      if(after%2===0)zig(ctx,u-10,-48,u+8,-12,after)
      if(after>3)for(let j=0;j<6;j++)symbol(u+(j%3-1)*8*q+Math.sin(j)*4,Math.min(-3,-30+j*4+after*after*.5),props.robot.debris)
      break
     case 'ghost':
      symbol(u-4+(theme==='wild'?Math.sin(q*12)*5:0),-23-q*43,props[theme].ghost);break
     case 'crown':
      symbol(u-6-q*44+Math.max(0,after-6)*8.8,-40-23*Math.sin(q*Math.PI)+(a==='p'?12*q:0),['#    #    #','##  ###  ##','#.##...##.#','#.........#','###########']);break
     case 'rain':case 'scatter':
      for(let j=0;j<10;j++){
       const z=(j%5)-2,dx=exit==='rain'?z*6:z*q*15,dy=exit==='rain'?-70+(j%3)*12+q*q*76:-15-(24+j)*Math.sin(q*Math.PI)+q*18
       symbol(u+dx,Math.min(-3,dy),j===1&&b==='n'&&theme==='medieval'?[' ###### ','#......#','########','#.#.#.##',' ###### ']:props[theme].debris)
      }
   }
 }
 // Figures are drawn at FIG scale so the larger art keeps the stage spacing of the scripts.
 ground(ctx,x,0,FIG*.85,.5)
 if(after<7)ground(ctx,u,0,s*FIG*.85,.5)
 if(after<8&&!(after>=0&&exit==='frog')&&!(after>2&&pair==='rn')){
  const p:Pose=after<0?pb:exit==='flee'?'walk':['lift','bounce','flatten','tumble','shrink','sink','blast','slice','glitch'].includes(exit)?'hit':'fall'
  // A sliced figure freezes on its last frame while the cut slides apart.
  const time=exit==='slice'&&after>=0?4:(after<0?f:after)+sub
  const draw=()=>character(ctx,art,b,other(c),u,v,exit==='flee'&&after>=0?1:-1,p,time,s*FIG,h*FIG,angle)
  if(!hideB){
    if(exit==='slice'&&after>=3)cut(ctx,u,draw,Math.min(1,(after-3+sub)/4))
    else glitched(ctx,draw,glitchB,frame)
  }
 }
 if(!hideA)glitched(ctx,()=>character(ctx,art,a,c,x,y,flip,after>=8?'walk':pa,(after<0?f:after)+sub,FIG,FIG*squat,lean),glitchA,frame+3)
 // Props drawn in front of both actors, independent of atlas poses.
 if(pair==='nn'&&after>=0){
   const q=after/11
   symbol(18+q*31,Math.min(-8,-26-27*Math.sin(q*5.2)+q*8),
     ['   ######  ','  #......# ',' #........#','#..########','#..#......#',' ##########',' #.#.#.#.##','  ######## '])
   if(after===8)play('clank')
 }
 if(pair==='pp'&&move==='hop'&&theme==='medieval'){
   // A stray shield sails beneath the jumping pawn.
   symbol(13-t*55,-11-4*wave,['  #####  ',' #.....# ','#...#...#','#..###..#','#...#...#',' #.....# ','  #####  '])
 }
 if(pair==='qr'&&after>=0&&after<9){
   for(let j=0;j<28;j++){
     const px=22+Math.sin(j*89)*(6+after*3)
     const py=Math.min(-1,-33+(j%8)*3+after*after*.7)
     line(ctx,px,py,px+1,py,true,3);line(ctx,px,py,px+1,py)
   }
 }
 if(pair==='rn'&&after>=0&&after<9){
   symbol(12,-4,[' ######################## ','#...##....##...##....#..##',' ######################## '])
   if(after===4)play('clank')
 }
 if(pair==='bq'&&after>=0&&after<7){
   for(let j=0;j<4;j++)arc(u+12*Math.sin(after+j*1.57),-27+after*4+10*Math.cos(after+j*1.57),5,4)
 }
 if(move==='cast'||move==='reflect')bolt(x+11,u-6)
 if(move==='hex')bolt(u-11,x+6)
 if(!special(move)&&(cue==='clash'||cue==='clank'||beat==='slam')&&f>=2){
   for(let j=0;j<9;j++){
     const t=f-1,dx=(j%5-2)*3,dy=t*3-10-(j*3)%8
     const px=(beat==='clash'?0:u-9)+t*dx,py=-22+t*dy
     for(const w of [3,1])line(ctx,px,py,px+dx*.5,py+dy*.3,w===1,w,.5)
   }
 }
 if(!special(move)&&(cue==='clash'||cue==='clank'||beat==='slam')&&f>=2)arc(beat==='clash'?0:beat==='parry'?x+11:u-9,-22,7+(f-2)*5,8)
}
