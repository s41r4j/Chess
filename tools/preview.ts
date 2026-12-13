// Draws a contact sheet of figures for art review: npm run preview -- [poses] [scale] [steps] [out] [roles] [theme]
import {PNG} from 'pngjs'
import {writeFileSync} from 'node:fs'
import {frame,W,H,type ThemeId} from '../src/figures.ts'
import {roles,lengths,type Pose} from '../src/catalog.ts'
const poses=(process.argv[2]??'idle').split(',') as Pose[]
const scale=Number(process.argv[3]??2),steps=Number(process.argv[4]??1)
const out=process.argv[5]??'preview.png'
const only=(process.argv[6]??'pnbrqk').split('') as typeof roles
const theme=(process.argv[7]??'medieval') as ThemeId
const cw=120,ch=118,ox=40,oy=22 // crop window inside each frame
const cols=only.length*2,rows=poses.reduce((n,p)=>n+Math.ceil(lengths[p]/steps),0)
const img=new PNG({width:cols*cw*scale,height:rows*ch*scale})
let row=0
for(const pose of poses)for(let f=0;f<lengths[pose];f+=steps,row++){
 only.forEach((role,ri)=>[false,true].forEach((dark,di)=>{
   const col=ri*2+di,px=frame(role,dark,pose,f,false,theme)
   for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
     const sx=x+ox,sy=y+oy,i=(sy*W+sx)*4
     // checker board backdrop: alternating light and dithered dark squares
     const bg=((col+row)%2?((sx^sy)&1?255:0):220)
     const v=px[i+3]?px[i]:bg
     for(let j=0;j<scale;j++)for(let k=0;k<scale;k++){
       const o=(((row*ch+y)*scale+j)*img.width+(col*cw+x)*scale+k)*4
       img.data[o]=img.data[o+1]=img.data[o+2]=v;img.data[o+3]=255
     }
   }
 }))
}
writeFileSync(out,PNG.sync.write(img))
console.log(out,img.width,img.height,H)
