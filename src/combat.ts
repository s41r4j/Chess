import type {Color} from 'chess.js'
import type {Art} from './assets'
import type {Pose,Role} from './catalog'
import {character,line,ground,type Ctx} from './characters'
import {scores,type Beat} from './duels'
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
export const FIG=.8
const heavy=new Set<Beat>(['clash','rush','jab','slam','bonk','spin','quake','charge'])
// Camera shake and the decisive-blow flash for a duel frame.
export function impact(a:Role,b:Role,frame:number){
 const [,,...sequence]=scores[a][b]
 const index=Math.floor(frame/5),beat=sequence[index],f=frame%5
 const last=index===sequence.length-1
 let shake=0
 if(beat&&heavy.has(beat))shake=f===2?(last?4:2.5):f===3?1.2:0
 if(beat==='quake')shake=f>=1?2:0
 if(frame===sequence.length*5)shake=2
 return {shake,flash:last&&f===2&&!!beat&&heavy.has(beat)}
}
// sub is the fraction between clock frames; it smooths motion but never changes cues.
export function duel(ctx:Ctx,art:Art,a:Role,b:Role,c:Color,frame:number,play:(cue:Cue)=>void,sub=0){
 const [,exit,...sequence]=scores[a][b]
 const beat=sequence[Math.floor(frame/5)]
 const after=frame-sequence.length*5, f=frame%5,t=Math.min(1,(f+sub)/4),wave=Math.sin(t*Math.PI)
 const [first,second,cue]=beats[beat]??['cheer','fall']
 if(cue&&f===(['clash','clank','rumble'].includes(cue)?2:0))play(cue)
 if(after===0)play(exit==='frog'?'hop':'grunt')
 if(after===6)play('win')
 let x=-22,y=0,u=22,v=0,s=1,h=1,angle=0,lean=0,flip=1
 const arc=(a:number,b:number,r:number,n:number)=>{
   for(let j=0;j<n;j++){
     let z=j*6.28/n+frame*.4
     let dx=Math.cos(z)*r,dy=Math.sin(z)*r
     line(ctx,a+dx*.5,b+dy*.5,a+dx,b+dy,false,3,.5)
     line(ctx,a+dx*.5,b+dy*.5,a+dx,b+dy,true,1,.5)
   }
 }
 const theme=figureTheme()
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
 switch(beat){
  case 'bow':lean=.48*wave;angle=lean;break
  case 'parry':u-=7*wave;x-=3*wave;break
  case 'duck':u-=6*wave;y=0;lean=-.6*wave;break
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
 // Knockback, foot dust and a brief follow-through give each blow weight.
 if(beat&&f>=2&&['clash','rush','jab','slam','bonk','spin','cast','reflect'].includes(beat)){
   const power=a==='r'?1.5:a==='p'?.75:1
   const impact=[0,0,1,.6,.18][f]*power
   if(beat==='clash')x-=impact*3
   else{angle-=impact*.17;u+=impact*4;v-=impact*2}
   for(let j=0;j<6;j++){
     const px=u+9+j*(f-1),py=-1-Math.floor((j%3)*impact*2)
     line(ctx,px,py,px+1,py,true,3,.5);line(ctx,px,py,px+1,py,false,1,.5)
   }
 }
 const pair=a+b
 const beatIndex=Math.floor(frame/5)
 // Character business between the main beats.
 if(pair==='pk'&&beat==='stare'){
   angle=-.2
   for(let j=0;j<=f;j+=2)symbol(29+j*3,-43-j*3,['###','  #',' # ','#  ','###'])
 }
 if(pair==='pp'&&beat==='bow'){
   // Both try to give way, then bump helmets.
   if(beatIndex===0){x-=wave*6;u+=wave*6}
   else{x+=wave*6;u-=wave*6;lean=.36*wave;angle=lean}
 }
 if(pair==='nn'&&beat==='clash'){
   const high=beatIndex===1
   y=high?-9*wave:0;v=high?0:-9*wave
   if(f===2)play('clank')
 }
 if(pair==='bq'&&beat==='charge'){
   const radius=18-11*t
   for(let j=0;j<5;j++){
     let z=frame*.7+j*Math.PI*2/5
     arc(x+Math.sin(z)*radius,-39+Math.cos(z)*radius,5,4)
   }
 }
 if(pair==='qr'&&beat==='cast'){
   for(let j=0;j<3;j++)arc(u-8+j*7,-44+f*7,6,6)
 }
 if(pair==='rn'&&beat==='slam'){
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
  const p:Pose=after<0?second:['lift','bounce','flatten','tumble','shrink','sink'].includes(exit)?'hit':'fall'
  character(ctx,art,b,other(c),u,v,-1,p,(after<0?f:after)+sub,s*FIG,h*FIG,angle)
 }
 character(ctx,art,a,c,x,y,flip,after>=8?'walk':first,(after<0?f:after)+sub,FIG,FIG*(beat==='duck'?1-wave*.37:1),lean)
 // Props drawn in front of both actors, independent of atlas poses.
 if(pair==='nn'&&after>=0){
   const q=after/11
   symbol(18+q*31,Math.min(-8,-26-27*Math.sin(q*5.2)+q*8),
     ['   ######  ','  #......# ',' #........#','#..########','#..#......#',' ##########',' #.#.#.#.##','  ######## '])
   if(after===8)play('clank')
 }
 if(pair==='pp'&&beat==='hop'){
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
 if(beat==='cast'||beat==='reflect')bolt(x+11,u-6)
 if(beat==='hex')bolt(u-11,x+6)
 if((cue==='clash'||cue==='clank'||beat==='slam')&&f>=2){
   for(let j=0;j<9;j++){
     const t=f-1,dx=(j%5-2)*3,dy=t*3-10-(j*3)%8
     const px=(beat==='clash'?0:u-9)+t*dx,py=-22+t*dy
     for(const w of [3,1])line(ctx,px,py,px+dx*.5,py+dy*.3,w===1,w,.5)
   }
 }
 if((cue==='clash'||cue==='clank'||beat==='slam')&&f>=2)arc(beat==='clash'?0:beat==='parry'?x+11:u-9,-22,7+(f-2)*5,8)
}
