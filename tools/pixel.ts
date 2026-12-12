import {PNG} from 'pngjs'
import {writeFileSync} from 'node:fs'
const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
export class Ink{
 img:PNG
 constructor(public w:number,public h:number){this.img=new PNG({width:w,height:h})}
 save(name:string){writeFileSync('public/'+name+'.png',PNG.sync.write(this.img))}
 dot=(x:number,y:number,v=0)=>{
   x=Math.round(x);y=Math.round(y)
   if(x<0||y<0||x>=this.w||y>=this.h)return
   const i=(y*this.w+x)*4,d=this.img.data
   d[i]=d[i+1]=d[i+2]=order[(x&3)+4*(y&3)]<v*16?255:0
   d[i+3]=255
 }
 line=(x:number,y:number,u:number,v:number,c=0)=>{
   let n=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v)))||1
   for(let i=0;i<=n;i++)this.dot(x+(u-x)*i/n,y+(v-y)*i/n,c)
 }
 path=(p:number[],c=0)=>{for(let i=2;i<p.length;i+=2)this.line(p[i-2],p[i-1],p[i],p[i+1],c)}
 box=(x:number,y:number,w:number,h:number,c=0,b?:number)=>{
   for(let i=0;i<h;i++)this.line(x,y+i,x+w-1,y+i,c)
   if(b!=null)this.path([x,y,x+w-1,y,x+w-1,y+h-1,x,y+h-1,x,y],b)
 }
 oval=(x:number,y:number,w:number,h:number,c=0)=>{
   for(let i=-h;i<=h;i++){
     let a=Math.round(w*Math.sqrt(1-i*i/(h*h+.01)))
     this.line(x-a,y+i,x+a,y+i,c)
   }
 }
 poly=(p:number[],c=0,b?:number)=>{
   const ys=p.filter((_,i)=>i%2)
   for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
     const xs:number[]=[]
     for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
       if((p[i+1]>y)!=(p[j+1]>y))xs.push(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]))
     }
     xs.sort((a,b)=>a-b)
     for(let i=0;i<xs.length;i+=2)this.line(Math.round(xs[i]),y,Math.round(xs[i+1]),y,c)
   }
   this.path([...p,p[0],p[1]],b??c)
 }
 paste(other:Ink,x:number,y:number,rim=false){
   const {w,h,img:{data}}=other
   for(let pass=rim?0:1;pass<2;pass++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const a=4*(i+j*w)
     if(!data[a+3])continue
     if(pass)this.dot(x+i,y+j,data[a]/255)
     else this.box(x+i-1,y+j-1,3,3,1)
   }
 }
}
