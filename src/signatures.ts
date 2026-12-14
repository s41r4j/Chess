import type {Role} from './catalog'
import type {ThemeId} from './figures'
import {colored,type Ctx} from './characters'

// The last two actions and their follow-through share one continuous clock.
// Negative time winds up, 0 is the hit and the defender exits at +3.
export function signature(ctx:Ctx,theme:ThemeId,role:Role,time:number,x:number,y:number,u:number,v:number){
 if(time < -7 || time>8)return
 const tau=Math.PI*2
 const progress=(start:number,end:number)=>Math.min(1,Math.max(0,(time-start)/(end-start)))
 const wind=progress(-7,0),hit=progress(0,8)
 const gold='#ffcf54',ice='#63faff',pink='#ff719a',violet='#bf89ff',white='#fffbd7',red='#ff5634'
 const pixel=(a:number,b:number,color:string,w=1,h=w)=>{
   ctx.fillStyle=colored?color:color==='#15132e'?'black':'white'
   ctx.fillRect(Math.round(a*2)/2,Math.round(b*2)/2,w,h)
 }
 const streak=(a:number,b:number,c:number,d:number,color:string,w=1)=>{
   const n=Math.ceil(Math.max(Math.abs(c-a),Math.abs(d-b)))||1
   for(let i=0;i<=n;i++)pixel(a+(c-a)*i/n,b+(d-b)*i/n,color,w)
 }
 const star=(a:number,b:number,r:number,color:string)=>{
   pixel(a-r,b-1,color,r*2+1,2);pixel(a-1,b-r,color,2,r*2+1)
   pixel(a-.5,b-.5,white,1.5)
 }
 const ring=(a:number,b:number,r:number,aspect:number,color:string,n=36)=>{
   for(let i=0;i<n;i++){
     const t=tau*i/n+time*.11
     pixel(a+r*Math.cos(t),b+r*aspect*Math.sin(t),color,1.5)
   }
 }
 const spray=(a:number,b:number,r:number,color:string,count=14)=>{
   for(let i=0;i<count;i++){
     const t=i*2.4,dx=Math.cos(t)*r,dy=Math.sin(t)*r
     streak(a+dx*.7,b+dy*.7,a+dx,b+dy,i%3?color:white,1.5)
   }
 }
 const crown=(a:number,b:number)=>{
   for(let i=-8;i<=8;i++)pixel(a+i,b+Math.abs(i%4)*1.4,gold,1,7-Math.abs(i%4)*1.4)
   pixel(a-8,b+8,white,17,1)
 }
 const crosshair=(a:number,b:number,r:number)=>{
   ring(a,b,r,1,red,24)
   for(const i of [-1,1]){
     streak(a+i*(r-3),b,a+i*(r+4),b,white)
     streak(a,b+i*(r-3),a,b+i*(r+4),white)
   }
 }
 const dust=(a:number,r:number,color:string)=>{
   for(let i=0;i<18;i++){
     const dx=Math.sin(i*19)*r,dy=Math.abs(Math.cos(i*7)*r*.38)
     pixel(a+dx,-dy,color,2+i%3,2)
   }
 }
 const petals=(a:number,b:number,r:number,color:string)=>{
   for(let i=0;i<19;i++){
     const t=i*2.4+time*.29,d=r*(1+i%3*.22)
     pixel(a+d*Math.cos(t),b+d*.62*Math.sin(t),i%3?color:white,2.5,1.5)
   }
 }
 ctx.save()
 ctx.globalAlpha=1-progress(5,8)
 if(theme==='medieval')switch(role){
   case 'p': // Low feint, then catch the rim of the shield.
     if(time>=0){spray(u-9,v-17,8+hit*21,gold,9);dust(x,hit*16,gold)}
     else if(time>-3)star(x+16,y-17,3,white)
     break
   case 'n': // A blue arc traces the knight's backswing.
     if(time>=-3&&time<3)for(let i=0;i<20;i++){
       const t=-2.4+progress(-3,2)*3.3-i*.078
       pixel(x+9+Math.cos(t)*26,y-23+Math.sin(t)*24,i<5?white:ice,3-i*.12)
     }
     if(time>=0)spray(u-6,v-23,8+20*hit,ice)
     break
   case 'b': // Seal at the target's feet, then a column of falling light.
     ring(u,0,17*wind,.27,gold)
     if(time>=-2){
       const z=progress(-2,1)
       for(let i=-2;i<=2;i++)streak(u+i*4,-62,u+i*4,-62+61*z,i?gold:white,i?1:2)
       star(u,-60+48*z,6,white)
     }
     break
   case 'r': // A fault runs out from the tower's landing point.
     if(time>=-2){
       for(let i=0;i<10*progress(-2,1);i++)streak(x+i*6,i%2?-3:1,x+i*6+6,i%2?1:-3,'#15132e',2)
       if(time>=0){dust(u,30*hit,gold);ring(u,-1,34*hit,.24,white)}
     }
     break
   case 'q': // Two stars spiral into a singularity and burst outwards.
     for(let i=0;i<2;i++){
       const t=time*.8+i*Math.PI,r=22*(1-wind)+hit*37
       star(u+Math.cos(t)*r,v-24+Math.sin(t)*r,4,i?pink:ice)
     }
     if(time>=0)petals(u,-24,hit*23,violet)
     break
   case 'k': // The royal seal bears down until the rival kneels.
     crown(u-1,-62+19*progress(-2,2))
     if(time>=0)for(const d of [-1,1])streak(u+d*10,-39,u+d*(13+hit*6),-2,gold,2)
 }
 if(theme==='wild')switch(role){
   case 'p':
     ring(22,0,16*wind,.26,'#15132e');dust(22,wind*14,'#a5592c');break
   case 'n':
     if(time>=-2)for(let i=0;i<4;i++)dust(x-4+i*11,12*progress(-2+i,2+i),gold)
     break
   case 'b':
     for(let i=0;i<3;i++)ring(u,-5-i*12-hit*18,wind*(10+i*3),.25,ice,18)
     petals(u,-17-hit*26,15,white);break
   case 'r':
     if(time>=0)for(let i=0;i<3;i++)ring(x+14,-1,progress(i,6+i)*43,.21,gold)
     break
   case 'q':
     if(time>=-1)for(let i=-1;i<=1;i++)streak(-10+i*6,-41,-10+i*6+27*progress(-1,1),-41+32*progress(-1,1),white,2)
     break
   case 'k':
     for(let i=0;i<3;i++){
       const t=progress(i-3,i+4)
       if(t>0&&t<1)ring(x+10+55*t,-30,4+7*t,1.75,gold)
     }
 }
 if(theme==='war')switch(role){
   case 'p':if(time>=0)dust(x-8,hit*24,'#ffc59a');break
   case 'n':if(time>=-2)for(let j=0;j<5;j++)streak(x-20,-5-j*5,x-6,-5-j*5,gold);break
   case 'b':
     if(time<0){star(x+44*wind,-36-22*Math.sin(wind*Math.PI),4,red);crosshair(u,-9,18-11*wind)}
     break
   case 'r':if(time>=0){spray(u,-16,22*hit,red);dust(x-14,16*hit,'#aea698')}break
   case 'q':if(time>=0)for(let i=0;i<5;i++)ring(u-17+i*9,-9-hit*(20+i%2*11),hit*13,1,'#dfdecb');break
   case 'k':
     for(let j=0;j<3;j++){
       const t=progress(j-3,j+1)
       if(t<1)streak(-30+56*t,-53+j*12+28*t,-19+56*t,-48+j*12+28*t,gold,2)
     }
 }
 if(theme==='samurai')switch(role){
   case 'p':if(time>=-1){streak(x+11,-14,u,-18,white,2);if(time>=0)spray(u,-18,14*hit,gold,7)}break
   case 'n':if(time>=0&&time<3){streak(-34,-35,37,-18,ice,2);star(21,-22,7,white)}break
   case 'b':for(let i=0;i<3;i++)ring(x+12+wind*32,-20,progress(i-4,i+3)*25,1,gold,24);break
   case 'r':if(time>=-2)for(let i=0;i<12;i++)pixel(u-19+(i*7)%38,-62+58*progress(-2+i%4,2+i%4),i%2?red:gold,5,2);break
   case 'q':petals(u,-22,26*(1-wind)+10+hit*16,pink);break
   case 'k':if(time>=-2)for(let j=0;j<32;j++){
     const t=-2+j*.08
     pixel(u-10+25*Math.cos(t),-24+25*Math.sin(t),gold,1+3*Math.sin(j*.1))
   }break
 }
 if(theme==='robot')switch(role){
   case 'p':if(time>=0)spray(u-4,-21,25*hit,ice,10);break
   case 'n':if(time>=-3)for(let j=0;j<9;j++)pixel(x-24+j%3*4,-5-j*4,ice,14,1);break
   case 'b':
     for(let i=0;i<4;i++)ring(u,-6-i*10,18-9*wind,.32,ice,18)
     break
   case 'r':
     if(time<0)crosshair(u,-22,23-18*wind)
     else streak(x+12,-22,u,-22,red,3-hit*2)
     break
   case 'q':
     for(let j=0;j<12;j++)pixel(u-13,-42+j*3.5,j%2?pink:ice,4+(j*17+Math.floor(time*3)+36)%20,1.5)
     ring(u,-45+45*progress(-4,4),15,.22,violet)
     break
   case 'k':if(time>=-2){streak(u,-65,u,-65+63*progress(-2,0),ice,4);ring(u,0,40*hit,.25,ice)}break
 }
 ctx.restore()
}
