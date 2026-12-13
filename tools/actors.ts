// Writes public/reference.png: both courts facing forward and away, at full detail.
import {PNG} from 'pngjs'
import {writeFileSync} from 'node:fs'
import {frame,W} from '../src/figures.ts'
import {roles} from '../src/catalog.ts'
const cw=110,ch=120,ox=25,oy=20
const img=new PNG({width:cw*6,height:ch*4})
img.data.fill(255)
roles.forEach((role,i)=>[[false,false],[true,false],[false,true],[true,true]].forEach(([dark,rear],j)=>{
 const px=frame(role,dark,'idle',0,rear)
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const s=((y+oy)*W+x+ox)*4,d=((j*ch+y)*img.width+i*cw+x)*4
   const bg=(x^y)&1?255:200
   const v=px[s+3]?px[s]:bg
   img.data[d]=img.data[d+1]=img.data[d+2]=v;img.data[d+3]=255
 }
}))
writeFileSync('public/reference.png',PNG.sync.write(img))
