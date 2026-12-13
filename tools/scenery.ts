// Draws the five battlefields (land-<theme>.png with its board, top-<theme>.png for the
// overhead camera) and the crest. Every backdrop surrounds the same board.
import {Ink} from './pixel.ts'
import {across,depth,overhead} from '../src/geometry.ts'
let seed=392
const rand=(n:number)=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
let ink=new Ink(544,396)
const box:Ink['box']=(...a)=>ink.box(...a),dot:Ink['dot']=(...a)=>ink.dot(...a),path:Ink['path']=(...a)=>ink.path(...a)
const line:Ink['line']=(...a)=>ink.line(...a),poly:Ink['poly']=(...a)=>ink.poly(...a),oval:Ink['oval']=(...a)=>ink.oval(...a)
// Outlined oval: a dark rim one pixel wider than its fill.
const ring=(x:number,y:number,w:number,h:number,c:number,rim=0)=>{oval(x,y,w+1,h+1,rim);oval(x,y,w,h,c)}
// Visible ground: the sky band above the board, the side wedges and the strip below.
const side=(y:number)=>Math.max(36,99-(y-95)*.24)
const ground=(v:number,stroke:number,n=12)=>{for(let y=82;y<376;y++){line(0,y,543,y,v);for(let i=0;i<n;i++){let x=rand(544);line(x,y,x+rand(11),y,stroke)}}}
const hills=(y0:number,v:number,amp:number,seedx:number)=>{
 for(let x=0;x<544;x++){const h=Math.round(amp*(.5+.3*Math.sin(x/37+seedx)+.2*Math.sin(x/13+seedx*2)));line(x,y0-h,x,y0,v);dot(x,y0-h,0)}
}

function medieval(){
 box(0,0,544,396,1)
 for(let i=0;i<140;i++){
  const x=rand(544),y=rand(38)
  if(y<16||rand(4)===1)line(x,y,x+rand(23),y,.875)
 }
 function cloud(x:number,y:number,n:number){
  const pts=Array.from({length:n},(_,i)=>[x+i*8,y-rand(6),5+rand(9)])
  for(let p=0;p<2;p++)for(const [a,b,r] of pts)oval(a,b+p,r+5,r-p,p)
  box(x-20,y,8*n+40,12,1)
  for(let i=0;i<9;i++){let a=x+rand(8*n+6)-6;line(a,y+rand(5),a+rand(19),y+rand(2),.75)}
 }
 cloud(5,44,10);cloud(113,28,8);cloud(314,42,12);cloud(453,22,10)
 oval(236,33,23,23,0);oval(236,33,22,22,1)
 for(let j=25;j<55;j+=3){let a=Math.round(Math.sqrt(22*22-(j-33)**2));line(236-a,j,236+a,j,.5)}
 for(let j=0;j<20;j++){let v=Math.PI*j/10;line(236+26*Math.cos(v),33+26*Math.sin(v),236+(30+j%2*4)*Math.cos(v),33+(30+j%2*4)*Math.sin(v),.5)}
 function mountain(x:number,y:number,r:number,deep=false){
  let ridge=x
  for(let j=y;j<=125;j++){
    let t=(j-y)/(125-y),span=t*r
    ridge+=rand(5)-2
    let left=x-span-rand(5),right=x+span+rand(5)
    line(left,j,right,j,deep?.75:1)
    line(ridge+rand(5)-3,j,right,j,deep?.25:.625)
    dot(left,j);dot(right,j)
    for(let i=0;i<Math.floor(span/9);i++){
      let a=rand(Math.floor(span))
      line(x-a,j,x-a+rand(6),j-3,deep?.375:.625)
      line(x+a,j,x+a-3,j-3,rand(3)?(deep?0:.25):1)
    }
  }
 }
 for(let i=0;i<10;i++)mountain(i*60,40+rand(23),80+rand(50))
 mountain(153,35,111);mountain(290,49,95);mountain(391,29,111);mountain(424,45,91,true);mountain(64,53,92,true)
 for(const [x,y,s] of [[266,21,4],[283,15,3],[293,25,3],[197,34,2],[325,30,2],[360,16,3]]){
  path([x-s,y-2,x-1,y-1,x,y+1,x+1,y-1,x+s,y-2]);dot(x,y-1)
 }
 for(let y=82;y<376;y++){line(0,y,543,y,.875);for(let i=0;i<12;i++){let x=rand(544);line(x,y,x+rand(11),y,.5)}}
 function pine(x:number,y:number,h:number){
  let w=h*.16
  line(x,y,x,y-h)
  for(let j=1;j<h*.9;j++){
    let a=w*j/h*(.45+(j%7)*.09)
    line(x-a-rand(3),y-h+j,x+a+rand(3),y-h+j)
    if(rand(4)===0)line(x-a,y-h+j,x-a*.5,y-h+j-1,.5)
  }
 }
 for(let i=0;i<450;i++){let x=rand(544);pine(x,89+rand(4),4+rand(10)+Math.max(0,45-Math.min(x,544-x)*.31))}
 function cliff(x:number,y:number,r:number){
  for(let j=0;j<115;j++){
    let a=x-r*.6-j*.72-rand(4),b=x+r*.55+j*.85+rand(5)
    line(a,y+j,b,y+j,.25)
    for(let i=0;i<r;i+=8){
      const u=x+(i-r/2)*(1+j*.018)+4*Math.sin(j/9+i)
      line(u,y+j,u+rand(7),y+j,rand(2)?.75:1);dot(u+4,y+j)
    }
  }
 }
 function tower(x:number,y:number,w:number,b:number,roof=0,flag=false){
  box(x-w,y,w*2+1,b-y,1,0);box(x+1,y+1,w-1,b-y-2,.5);line(x+w-1,y,x+w-1,b-1)
  for(let j=y+5;j<b-2;j+=4){
    let a=x-w+rand(w*2-3);line(a,j,a+2,j,.5)
    if((j-y)%12===5){box(x-2,j,2,4);dot(x-2,j-1);if(w>6)box(x+3,j,2,4)}
  }
  box(x-w-1,y-2,w*2+3,4,1,0);line(x-w,y+2,x+w,y+2,.5)
  if(roof){
    poly([x-w-2,y-2,x,y-roof,x+w+2,y-2],.375);line(x,y-roof+4,x-w,y-3,1)
    line(x,y-roof-4,x,y-roof)
  }else for(let i=x-w-1;i<x+w;i+=4)box(i,y-5,3,5,1,0)
  if(flag){
    let top=y-roof-10;line(x,top,x,y-roof)
    poly([x+1,top,x+7,top-1,x+14,top+1,x+20,top,x+14,top+5,x+6,top+4,x+1,top+5])
    line(x+3,top+1,x+9,top+1,1)
  }
 }
 cliff(45,76,96)
 tower(49,37,9,80,22,true);tower(32,43,6,79,15);tower(66,46,6,78,17)
 tower(46,53,16,80);tower(11,58,8,83,19,true);tower(24,62,7,82)
 tower(78,56,7,83,18);tower(58,62,9,83);tower(92,72,5,85)
 oval(44,76,5,7);box(39,76,11,6)
 cliff(504,70,94);tower(494,48,5,73,14,true);tower(506,55,8,74);tower(518,42,5,74,16);tower(529,60,5,76)
 for(let s of [0,1])for(let j=0;j<300;j++){
  const y=95+rand(330),w=Math.max(36,99-(y-95)*.24),x=rand(w)
  pine(s?543-x:x,y,9+rand(15)+Math.floor((w-x)*.35))
 }
 for(let i=0;i<500;i++){
  const y=160+rand(250),x=rand(79),u=rand(2)?543-x:x
  if(x>90-(y-160)*.25&&y<379)continue
  poly([u-10,y,u-4,y-8,u+5,y-7,u+10,y],.25)
  path([u-8,y-1,u-4,y-6,u+3,y-6],1)
 }
 for(let y=376;y<396;y++)for(let x=0;x<544;x++)if(rand(5))line(x,y,x+rand(7)-3,y-rand(7),rand(4)?0:.5)
}

function war(){
 // An overcast sky, darker overhead
 for(let y=0;y<92;y++)line(0,y,543,y,.72+.22*y/92)
 for(let i=0;i<9;i++){
   const x=rand(544),y=6+rand(30),n=4+rand(5)
   for(let j=0;j<n;j++)ring(x+j*11,y+rand(5),9+rand(6),5+rand(3),.5+rand(3)*.07,.3)
 }
 // A pale sun through the haze
 ring(250,30,13,13,.97,.8)
 // Smoke rising from the front line, drifting with the wind
 for(const [sx,sy] of [[140,82],[370,80],[505,84]]){
   for(let i=11;i>=0;i--)ring(sx+i*i*.55,sy-i*6.5,3+i*1.5,2+i*1.1,.25+i*.035,0)
 }
 // Distant biplanes
 const plane=(x:number,y:number)=>{line(x,y,x+13,y);line(x+1,y+1,x+12,y+1);line(x+4,y-3,x+9,y-3);line(x+4,y+3,x+9,y+3);line(x+5,y-3,x+5,y+3);line(x+8,y-3,x+8,y+3);line(x,y-3,x,y+1);dot(x+14,y-1);dot(x+14,y+2)}
 plane(60,14);plane(84,22);plane(468,10)
 ground(.62,.3,16)
 hills(90,.45,16,2)
 // Ruined town on the horizon
 for(let x=0;x<544;){
   const w=10+rand(22),top=48+rand(30)
   box(x,top,w,90-top,.2)
   for(let i=0;i<w;i+=3)line(x+i,top,x+i,top-rand(6),.2)
   for(let j=top+4;j<86;j+=6)for(let i=x+2;i<x+w-3;i+=5)if(rand(3))box(i,j,2,3,rand(4)?.85:0)
   x+=w+rand(14)
 }
 // A broken bell tower
 box(300,26,14,64,.15);poly([300,26,307,10,312,20,314,26],.15);box(304,32,6,8,.9)
 // Shell craters
 for(let i=0;i<70;i++){
   const y=95+rand(280),x=rand(Math.round(side(y))),u=rand(2)?543-x:x,r=3+rand(7)
   ring(u,y,r+2,(r+2)*.45,.35,0);oval(u,y+1,r,r*.35,.75)
 }
 // Barbed wire running down both flanks
 for(const flip of [0,1])for(let y=96;y<378;y+=22){
   const x=Math.round(side(y)*.62),u=flip?543-x:x
   line(u-4,y-14,u+4,y);line(u+4,y-14,u-4,y)
   const y2=y+22,x2=Math.round(side(y2)*.62),u2=flip?543-x2:x2
   for(let k=0;k<11;k++){const p=k/11,q=(k+1)/11;line(u+(u2-u)*p,y-7+(y2-y)*p+(k%2?2:-2),u+(u2-u)*q,y-7+(y2-y)*q+(k%2?-2:2),0)}
 }
 // Sandbag walls
 const bags=(x:number,y:number,n:number,rows:number)=>{for(let r=0;r<rows;r++)for(let i=0;i<n-r;i++)ring(x+i*9+r*4.5,y-r*5,4,2.4,.85,0)}
 bags(4,150,5,3);bags(498,180,5,3);bags(10,300,6,4);bags(480,320,6,4)
 // Dead trees
 const snag=(x:number,y:number,h:number)=>{
   for(let k=0;k<3;k++)line(x+k-1,y,x+k-1+(rand(3)-1),y-h,0)
   for(let j=0;j<4;j++){const by=y-h*(.35+j*.15),d=rand(2)?1:-1;line(x,by,x+d*(4+rand(8)),by-4-rand(6),0);line(x+d*3,by-2,x+d*6,by-6,0)}
 }
 snag(22,140,44);snag(60,110,26);snag(520,130,40);snag(490,250,52);snag(30,250,50)
 // A wrecked tank on the left flank
 poly([8,212,52,212,58,204,50,198,10,198,4,204],.3);ring(30,195,11,5,.4,0);line(38,194,62,206);line(38,195,62,207)
 for(let i=0;i<5;i++)ring(12+i*9,210,3,3,.6,0)
 // Signal flag over the right bunker
 line(514,180,514,146);poly([515,146,532,149,531,157,515,155],.25,0)
 for(let y=376;y<396;y++)for(let x=0;x<544;x+=1)if(rand(4))line(x,y,x+rand(5)-2,y-rand(5),rand(3)?.3:.7)
}

function wild(){
 box(0,0,544,396,1)
 for(let i=0;i<60;i++){const x=rand(544),y=6+rand(46);line(x,y,x+20+rand(60),y,.8)}
 // A low, banded sun
 oval(330,62,40,40,0);oval(330,62,39,39,1)
 for(let j=24;j<92;j+=3){const a=Math.round(Math.sqrt(Math.max(0,39*39-(j-62)**2)));line(330-a,j,330+a,j,.45)}
 for(let i=0;i<9;i++){const x=60+rand(420),y=8+rand(40),s=2+rand(3);path([x-s,y-1,x,y+1,x+s,y-1])}
 ground(.92,.55,9)
 hills(88,.62,12,5)
 // Flat-topped acacias
 const acacia=(x:number,y:number,s:number)=>{
   line(x,y,x,y-s*.55,0);line(x+1,y,x+1,y-s*.55,0)
   line(x,y-s*.4,x-s*.35,y-s*.85,0);line(x+1,y-s*.45,x+s*.4,y-s*.8,0)
   oval(x,y-s*.88,s*.75,s*.16,.2);line(x-s*.6,y-s*.98,x+s*.5,y-s*.98,.6)
 }
 for(let i=0;i<16;i++)acacia(rand(544),86+rand(4),10+rand(10))
 // Giraffes and a distant herd
 const giraffe=(x:number,y:number,s:number,d=1)=>{
   // Long legs, a sloping back, a tall neck and a small head with horns
   for(const k of [-.32,-.2,.2,.32])line(x+s*k*d,y-s*.95,x+s*k*d+(k>0?1:-1)*0,y,0)
   poly([x-s*.4*d,y-s*.95,x-s*.38*d,y-s*1.25,x+s*.35*d,y-s*1.45,x+s*.4*d,y-s*1.05],0)
   for(let k=0;k<2;k++)line(x+s*.28*d+k*d,y-s*1.35,x+s*.62*d+k*d,y-s*2.35,0)
   poly([x+s*.55*d,y-s*2.3,x+s*.62*d,y-s*2.45,x+s*.95*d,y-s*2.25,x+s*.9*d,y-s*2.15],0)
   line(x+s*.6*d,y-s*2.4,x+s*.58*d,y-s*2.62,0);line(x+s*.66*d,y-s*2.42,x+s*.66*d,y-s*2.62,0)
   line(x-s*.4*d,y-s*1.15,x-s*.52*d,y-s*.7,0)
 }
 giraffe(80,88,16);giraffe(100,88,12);giraffe(462,87,15,-1)
 for(let i=0;i<5;i++){const x=180+i*12+rand(5);oval(x,84,5,3,.1);oval(x+5,83,2,2,.1);line(x+6,84,x+7,87,0);line(x-3,86,x-3,88,0);line(x+3,86,x+3,88,0)}
 for(let i=0;i<2600;i++){const y=95+rand(285),x=rand(Math.round(side(y))+6),u=rand(2)?543-x:x;line(u,y,u+rand(3)-1,y-2-rand(5),rand(3)?0:.4)}
 // Baobab and acacia on the flanks, termite mounds and rocks
 poly([20,180,38,180,34,120,40,100,18,100,24,120],.3);for(const [a,b] of [[18,100],[26,96],[34,97],[40,100]])line(a,b,a+rand(9)-4,b-14,0)
 for(const [a,b] of [[14,86],[25,82],[38,84],[46,88]])ring(a,b,5,4,.35,0)
 acacia(500,190,60);acacia(30,300,70);acacia(520,330,48)
 for(const [x,y,h] of [[60,150,24],[490,120,20],[485,260,30]])poly([x-7,y,x-4,y-h*.6,x-2,y-h,x+1,y-h*.7,x+3,y-h*.9,x+7,y],.55,0)
 for(let i=0;i<40;i++){const y=160+rand(220),x=rand(70),u=rand(2)?543-x:x;if(x>Math.round(side(y))-6)continue;poly([u-8,y,u-3,y-6,u+5,y-5,u+8,y],.6,0)}
 for(let y=376;y<396;y++)for(let x=0;x<544;x++)if(rand(3))line(x,y,x+rand(5)-2,y-rand(8),rand(4)?0:.6)
}

function samurai(){
 box(0,0,544,396,1)
 ground(.97,.97,0)
 // Stylized cloud bands
 for(const [x,y,w] of [[20,22,90],[150,44,64],[350,12,110],[300,52,70],[440,42,84]]){
   for(let j=0;j<3;j++){const a=x+j*7,u=x+w-j*11;line(a,y+j*3,u,y+j*3,0);line(a+1,y+j*3+1,u-1,y+j*3+1,.75)}
   path([x,y,x-3,y+2,x,y+4,x+3,y+3])
 }
 // The sun as a solid disc
 ring(452,30,20,20,.12,0)
 // A snow-capped volcano: a flat crater, long slopes, shade on the right
 for(let y=14;y<92;y++){
   const half=12+(y-14)*2.1+(y-14)**2*.035,x0=Math.round(200-half),x1=Math.round(200+half)
   line(x0,y,200,y,.55);line(200,y,x1,y,.3)
   const jag=y-40
   for(let x=x0;x<=x1;x++){const edge=22+5*Math.sin(x*.35)+3*Math.sin(x*.11);if(y<14+edge)dot(x,y,x>200?.85:1)}
   dot(x0,y,0);dot(x1,y,0)
   if(jag>0&&y%3===0)for(let i=0;i<4;i++){const a=x0+rand(x1-x0);line(a,y,a+1,y+4,.15)}
 }
 line(188,14,212,14,0)
 hills(90,.62,10,1)
 // A castle keep with tiered roofs, a pagoda and a gate
 const roof=(x:number,y:number,w:number)=>{poly([x-w-6,y+2,x-w,y-4,x+w,y-4,x+w+6,y+2,x+w+3,y+3,x-w-3,y+3],.12,0)}
 poly([470,90,520,90,514,70,476,70],.6,0);for(let j=72;j<90;j+=4)line(476,j,514,j,.3)
 box(480,52,30,18,.92,0);roof(495,52,18);box(484,38,22,14,.92,0);roof(495,38,13);box(488,26,14,12,.92,0);roof(495,26,9)
 for(const x of [486,494,502])box(x,57,3,5,0)
 box(56,40,10,50,.85,0);for(let i=0;i<5;i++)roof(61,44+i*9,12-i*1.4);line(61,24,61,34,0);for(let i=0;i<3;i++)dot(61,26+i*3)
 const torii=(x:number,y:number,s:number)=>{line(x-s*.6,y,x-s*.5,y-s,0);line(x+s*.6,y,x+s*.5,y-s,0);poly([x-s*.95,y-s*1.08,x+s*.95,y-s*1.08,x+s*.8,y-s*.95,x-s*.8,y-s*.95],0);line(x-s*.75,y-s*.8,x+s*.75,y-s*.8,0)}
 torii(116,90,16)
 // Raked gravel
 for(let y=84;y<376;y+=4)for(let x=0;x<544;x++)dot(x,y+Math.round(Math.sin(x/9+y)*1.2),.55)
 // Cherry trees, bamboo and stone lanterns
 const cherry=(x:number,y:number,s:number,d:number)=>{
   for(let k=0;k<3;k++)line(x+k,y,x+k+d*s*.25,y-s*.55,0)
   line(x+d*s*.25,y-s*.55,x+d*s*.6,y-s*.7,0);line(x+d*s*.2,y-s*.5,x-d*s*.2,y-s*.8,0)
   for(let i=0;i<14;i++){const bx=x+d*s*.2+(rand(2*s)-s)*.6,by=y-s*.75+(rand(s)-s/2)*.4;ring(bx,by,4+rand(5),3+rand(3),.88,.4)}
   for(let i=0;i<60;i++){const px=x+rand(2*s)-s,py=y-s*.8+rand(Math.round(s*1.2));dot(px,py,0)}
 }
 cherry(26,190,56,1);cherry(16,330,64,1);cherry(46,120,30,1)
 for(let i=0;i<9;i++){
   const x=486+i*6+rand(4),top=96+rand(40)
   for(let y=top;y<380;y++){line(x,y,x+2,y,.6);dot(x,y,0);dot(x+3,y,0);if((y-top)%18===0)line(x-1,y,x+4,y,0)}
   for(let j=0;j<5;j++){const ly=top+10+rand(200),d=rand(2)?1:-1;poly([x+1,ly,x+1+d*12,ly-4,x+1+d*14,ly-2],.3,0)}
 }
 const lantern=(x:number,y:number)=>{box(x-2,y-6,5,6,.7,0);box(x-5,y-14,11,8,.85,0);box(x-2,y-12,5,4,0);poly([x-8,y-14,x,y-20,x+8,y-14],.4,0);box(x-4,y-1,9,2,.5,0)}
 lantern(66,170);lantern(474,170)
 // Petals on the wind
 for(let i=0;i<120;i++){const x=rand(544),y=rand(396);if(y>84&&x>Math.round(side(y))&&x<543-Math.round(side(y)))continue;line(x,y,x+1,y+1,0);dot(x+1,y,1)}
 for(let y=376;y<396;y++)line(0,y,543,y,.9)
 for(let y=377;y<396;y+=3)for(let x=0;x<544;x++)dot(x,y+Math.round(Math.sin(x/7)*1),.4)
}

function robot(){
 box(0,0,544,396,.06)
 for(let y=40;y<92;y++)line(0,y,543,y,.06+(y-40)/52*.3)
 for(let i=0;i<220;i++){const x=rand(544),y=rand(80);dot(x,y,1);if(rand(9)===0){dot(x-1,y,1);dot(x+1,y,1);dot(x,y-1,1);dot(x,y+1,1)}}
 // A ringed planet
 ring(410,28,15,15,.55,1);for(let j=14;j<44;j+=2)line(397,j,410,j,.25);path([380,34,392,28,430,22,442,24,430,30,392,36,380,34],1)
 // Flying cars trailing light
 for(const [x,y,d] of [[40,30,1],[120,18,-1],[260,40,1],[480,52,-1]]){ring(x,y,4,1.6,.8,1);dot(x+d*4,y,1);for(let k=0;k<6;k++)line(x-d*(6+k*5),y,x-d*(8+k*5),y,.75)}
 // Skyline with lit windows, spires and beacons
 for(let x=0;x<544;){
   const w=8+rand(24),top=20+rand(58)
   box(x,top,w,92-top,0)
   line(x,top,x+w-1,top,.7);line(x+w-1,top,x+w-1,92,.4)
   for(let j=top+3;j<90;j+=4)for(let i=x+2;i<x+w-2;i+=3)if(rand(2)===0)box(i,j,2,1,1)
   if(rand(3)===0){line(x+w/2,top,x+w/2,top-8-rand(10),.6);dot(x+w/2,top-18,1)}
   x+=w+rand(3)
 }
 ring(150,88,26,22,.05,.7);for(let j=68;j<88;j+=5)line(130,j,170,j,.45)
 // A dark plaza with a neon grid
 box(0,82,544,296,.08)
 for(let y=86;y<376;y+=8)line(0,y,543,y,.5)
 for(let x=0;x<544;x+=12)line(x,82,x+(x-272)*.6,376,.5)
 // Towers on the flanks, a billboard and hovering drones
 const tower=(x:number,y:number,w:number,h:number)=>{
   box(x,y-h,w,h,.18,.7);for(let j=y-h+4;j<y-2;j+=5)for(let i=x+2;i<x+w-2;i+=4)if(rand(2))box(i,j,2,2,1)
   line(x+w/2,y-h,x+w/2,y-h-12,.7);dot(x+w/2,y-h-13,1)
 }
 tower(4,190,26,96);tower(36,150,16,52);tower(500,200,30,110);tower(470,140,18,40);tower(6,370,30,120);tower(505,372,34,110)
 box(476,240,40,24,0,1);for(let i=0;i<4;i++)line(480,246+i*4,480+8+rand(26),246+i*4,1)
 for(const [x,y] of [[60,210],[480,300],[40,270]]){ring(x,y,5,2,.5,1);line(x-9,y-3,x-3,y-3,1);line(x+3,y-3,x+9,y-3,1);dot(x,y+3,1)}
 for(let y=376;y<396;y++)line(0,y,543,y,y%4===0?.5:.06)
}

function board(){
 for(let y=61;y<84;y++){
  const inset=6+Math.round((84-y)*1.3)
  const a=78+inset
  line(a,y,544-a,y,y<66?.875:1)
  for(let j=0;j<20;j++){
    const x=a+rand(544-2*a)
    line(x,y,x+rand(6),y,y>70?.875:.625)
  }
 }
 for(let y=84;y<=387;y++){
  const a=Math.round(78-(Math.min(y,378)-84)*.224)
  line(a,y,543-a,y,y===84||y===387?1:y<378?0:.25)
  if(y>=378){line(a+2,y,541-a,y,y===379?1:y===385?0:.25);if(y>=380)for(let x=28;x<540;x+=61)line(x,y,x+1,y)}
  else for(let x of [a,543-a])dot(x,y,1)
 }
 for(let y=depth(0);y<depth(8);y++){
  let row=0
  while(y>=depth(row+1))row++
  const r=row+(y-depth(row))/(depth(row+1)-depth(row))
  for(let i=0;i<8;i++){
    let x=across(i,r),u=across(i+1,r),dark=(i+row)%2
    line(x,y,u-1,y,1)
    if(dark)for(let k=x;k<u;k++)dot(k,y,(k+y)%4===0?1:0)
    if(y===depth(row)||y===depth(row+1)-1)line(x,y,u-1,y,0)
    else if(y===depth(row)+1)line(x+1,y,u-2,y,dark?.625:1)
    else if(y===depth(row+1)-2)line(x+1,y,u-2,y,dark?0:.625)
    else if(rand(6)===0){
      let a=x+rand(u-x-8)+2;line(a,y,a+rand(5),y,dark?0:.75)
    }
    dot(x,y);dot(u-1,y);if(dark)dot(x+1,y,.5)
  }
 }
 path([90,89,454,89,518,365,26,365,90,89],1)
 path([79,86,464,86,529,376,14,376,79,86],1)
}

// The overhead view: the backdrop squeezed around a flat board.
function top(){
 const birdsEye=new Ink(544,468)
 for(let y=0;y<468;y++)for(let x=0;x<544;x++){
   const off=(Math.floor(y*396/468)*544+x)*4
   birdsEye.dot(x,y,ink.img.data[off]/255)
 }
 birdsEye.box(38,0,468,468,0)
 for(const i of [2,14,16])birdsEye.box(38+i,i,468-i*2,468-i*2,0,1)
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
   const x=overhead.across(c,r),y=overhead.depth(r),dark=(r+c)%2
   birdsEye.box(x,y,54,54,dark?.25:1,0)
   birdsEye.line(x+1,y+1,x+52,y+1,dark?.5:1)
 }
 return birdsEye
}

for(const [name,draw] of Object.entries({medieval,war,wild,samurai,robot})){
 ink=new Ink(544,396);seed=392
 draw()
 top().save('top-'+name)
 board()
 ink.save('land-'+name)
}

// Mirrored engraved arms
const badge=new Ink(120,72)
for(let i=0;i<2;i++){
 const {poly,line,oval,box}=badge
 poly([25,8,31,9,78,56,74,60,26,14],1)
 line(29,12,76,59);line(30,14,75,59,.5)
 poly([68,61,79,50,82,52,71,63],1);line(71,61,80,52)
 poly([74,59,77,56,85,64,82,67],.5)
 oval(85,67,3,3);oval(85,67,2,2,1);box(84,66,2,2)
 // laurel
 for(let j=0;j<7;j++){
   const x=13+Math.floor(j*j*.7),y=24+6*j
   poly([x,y+3,x-7,y-5,x-8,y-10,x-2,y-5,x+1,y+1])
   poly([x+1,y+4,x+4,y-4,x+9,y-7,x+7,y-1])
   line(x,y,x+j*1.5+2,y+7)
 }
 for(let y=0;y<72;y++)for(let x=0;x<60;x++){
   let a=(y*120+x)*4,b=(y*120+119-x)*4
   for(let c=0;c<4;c++){let z=badge.img.data[a+c];badge.img.data[a+c]=badge.img.data[b+c];badge.img.data[b+c]=z}
 }
}
for(let i=0;i<4;i++)badge.poly([37+i,22+i,60,17+i,82-i,22+i,80-i,43,74-i,53-i,60,63-i,46+i,53-i,39+i,43],i===3?0:1,i%2?1:0)
badge.poly([44,15,40,4,51,10,54,4,60,10,66,4,69,10,80,4,76,15,60,12],1)
badge.line(45,13,60,10);badge.line(60,10,75,13)
for(let x of [40,54,66,80])badge.oval(x,3,2,2)
badge.poly([60,23,63,34,73,37,63,40,60,54,57,40,47,37,57,34],1,1)
badge.oval(60,37,3,4)
for(let x of [49,71])for(let y of [28,45])badge.oval(x,y,1,1,1)
badge.save('crest')
