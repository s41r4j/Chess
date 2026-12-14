import type {Art} from './assets'
import {perspective} from './geometry'
import {colored} from './characters'

// Sky, horizon, distant ink, tile highlight, light tile, dark tile, seam.
const light={
 medieval:[0x18336b,0x81cef1,0x172456,0xfff1cb,0xdec6a1,0x5b759e,0x20274b],
 war:[0x404053,0xf4bc7a,0x282332,0xffe6bf,0xceb68d,0x6b7060,0x312f36],
 wild:[0xda6056,0xffdc84,0x533054,0xffefb6,0xebc481,0x668874,0x264451],
 samurai:[0x984c82,0xffc0aa,0x392552,0xffe6cb,0xf3cbbe,0x946791,0x48284b],
 robot:[0x142345,0x9145ab,0x171034,0xafffff,0x86d6eb,0x42539e,0x161d49]
}
function mix(a:number,b:number,t:number){
 const channel=(shift:number)=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t)
 return channel(16)<<16|channel(8)<<8|channel(0)
}
const cache=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
export function terrain(art:Art,camera:typeof perspective){
 const {top,depth,across}=camera
 const image=top?art.overhead:art.land
 if(!colored)return image
 const found=cache.get(image)
 if(found)return found
 const canvas=document.createElement('canvas')
 const w=canvas.width=image.width,h=canvas.height=image.height
 const ctx=canvas.getContext('2d')!
 ctx.drawImage(image,0,0)
 const pixels=ctx.getImageData(0,0,w,h),data=pixels.data
 const [sky,horizon,ink,edge,ivory,slate,seam]=light[art.theme]
 const put=(i:number,rgb:number)=>{data[i]=rgb>>16;data[i+1]=(rgb>>8)&255;data[i+2]=rgb&255}
 for(let y=0;y<h;y++){
   const back=mix(sky,horizon,Math.min(1,y/83))
   const glints=mix(horizon,sky,Math.min(.92,Math.max(0,(y-60)/170)))
   const inset=top?38:Math.round(78-(Math.min(y,378)-84)*.224)
   for(let x=0;x<w;x++){
     const i=(y*w+x)*4,lit=data[i]>128
     const rim=(top||y>=84&&y<388)&&x>=inset&&x<w-inset
     let rgb=lit?(y<70?back:glints):ink
     if(art.theme==='robot')rgb=lit?horizon:mix(ink,sky,y/h)
     if(!top&&art.theme==='medieval'&&(x-236)**2+(y-33)**2<23**2&&lit)rgb=0xffedbc
     if(rim)rgb=lit?(y>378&&!top?0x9e673b:0xeab565):0x111b39
     put(i,rgb)
   }
 }
 // Pixel bevels follow the very same scanlines as pointer hit testing.
 for(let row=0;row<8;row++)for(let y=depth(row);y<depth(row+1);y++){
   const r=row+(y-depth(row))/(depth(row+1)-depth(row))
   for(let col=0;col<8;col++){
     const x0=across(col,r),x1=across(col+1,r)
     const base=(col+row)%2?slate:ivory
     for(let x=x0;x<x1;x++){
       const grain=((x>>2)*53+y*61+(x*y%7))%69
       let rgb=grain<3?mix(base,seam,.08):grain===6?mix(base,edge,.14):base
       if(x===x0||y===depth(row))rgb=seam
       else if(y>=depth(row+1)-2||x===x1-1)rgb=mix(base,seam,.42)
       else if(x===x0+1||y===depth(row)+1)rgb=mix(base,edge,.48)
       put((y*w+x)*4,rgb)
     }
   }
 }
 ctx.putImageData(pixels,0,0)
 cache.set(image,canvas)
 return canvas
}
