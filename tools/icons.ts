// Writes the app icons: the crest, inverted to white on black like the sidebar emblem.
import {PNG} from 'pngjs'
import {readFileSync,writeFileSync} from 'node:fs'
const crest=PNG.sync.read(readFileSync('public/crest.png'))
for(const size of [192,512]){
 const img=new PNG({width:size,height:size}),scale=size*.78/crest.width
 const ox=(size-crest.width*scale)/2,oy=(size-crest.height*scale)/2
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const sx=Math.floor((x-ox)/scale),sy=Math.floor((y-oy)/scale),o=(y*size+x)*4
   let v=0
   if(sx>=0&&sy>=0&&sx<crest.width&&sy<crest.height){
     const i=(sy*crest.width+sx)*4
     if(crest.data[i+3]>127)v=255-crest.data[i]
   }
   img.data[o]=img.data[o+1]=img.data[o+2]=v>127?255:0;img.data[o+3]=255
 }
 writeFileSync('public/icon-'+size+'.png',PNG.sync.write(img))
}
