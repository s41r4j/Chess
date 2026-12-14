// Contact sheet for comparing silhouettes and team colors across all armies.
import {PNG} from 'pngjs'
import {writeFileSync} from 'node:fs'
import {frame,W,AX,AY,themes} from '../src/figures.ts'
import {roles} from '../src/catalog.ts'
const cw=113,ch=128
const img=new PNG({width:cw*12,height:ch*themes.length})
themes.forEach(({id},row)=>roles.forEach((role,i)=>[false,true].forEach((dark,team)=>{
 const px=frame(role,dark,'idle',0,false,id,true)
 const col=i+team*6
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const s=((y+AY-ch+8)*W+x+AX-49)*4,d=((row*ch+y)*img.width+col*cw+x)*4
   const bg=(col+row)%2?[55,74,112]:[29,44,79]
   for(let c=0;c<3;c++)img.data[d+c]=px[s+3]?px[s+c]:bg[c]
   img.data[d+3]=255
 }
})))
writeFileSync('public/reference.png',PNG.sync.write(img))
