import {Ink} from './pixel.ts'
let seed=392
const rand=(n:number)=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
const valley=new Ink(544,396)
const {box,dot,path,line,poly,oval}=valley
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
import {across,depth,overhead} from '../src/geometry.ts'
// A band of reflected sky behind the far rank gives the dark court a clean silhouette.
const birdsEye=new Ink(544,468)
for(let y=0;y<468;y++)for(let x=0;x<544;x++){
 const off=(Math.floor(y*396/468)*544+x)*4
 birdsEye.dot(x,y,valley.img.data[off]/255)
}
birdsEye.box(38,0,468,468,0)
for(const i of [2,14,16])birdsEye.box(38+i,i,468-i*2,468-i*2,0,1)
for(let r=0;r<8;r++)for(let c=0;c<8;c++){
 const x=overhead.across(c,r),y=overhead.depth(r),dark=(r+c)%2
 birdsEye.box(x,y,54,54,dark?.25:1,0)
 birdsEye.line(x+1,y+1,x+52,y+1,dark?.5:1)
}
birdsEye.save('overhead')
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
valley.save('valley')
