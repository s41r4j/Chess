// Procedural pixel figures. Each actor is an articulated rig of lit volumes:
// limbs are capsules, heads and plates are ellipsoids, robes are rounded polygons.
// Every pixel gets a light value from its surface normal, then a material ramp or ordered dither
// sets the color. Frames are drawn at twice the board resolution
// and at fractional times, so motion can be smoother than the 10 fps game clock.

export const W=192,H=192,AX=84,AY=154
export type Mat={a:number,s:number,k:number,r:number,dye?:number[]}
type V3=[number,number,number]
const L=((v:V3)=>{const n=Math.hypot(...v);return v.map(c=>c/n) as V3})([-.6,-.62,.5])
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
export const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))

export class Sprite{
 lum=new Float32Array(W*H)
 hue=new Uint32Array(W*H)
 on=new Uint8Array(W*H)
 edge=1.25
 k=1.3 // figure scale
 tex?:(x:number,y:number)=>number
 private light(x:number,y:number,n:V3,m:Mat){
   const d=n[0]*L[0]+n[1]*L[1]+n[2]*L[2]
   const rz=2*d*n[2]-L[2]
   let v=m.a*(.4+.8*Math.max(0,d))+m.s*Math.max(0,rz)**m.k+m.r*Math.max(0,-n[0]-.25)*(1-n[2])*1.6
   if(this.tex)v*=this.tex(x,y)
   return v
 }
 private put(x:number,y:number,v:number,mat?:Mat){
   // Keep a clear border so the halo never touches the frame edge.
   if(x<4||y<4||x>=W-4||y>=H-4)return
   const i=y*W+x
   this.lum[i]=v;this.on[i]=1
   if(mat?.dye){
     const scale=mat.dye
     const shade=v/(mat.a+.0001)
     const value=shade>1.35?4:clamp(Math.floor((shade-.4)*4.15+bayer[(x&3)+4*(y&3)]/32),0,3)
     this.hue[i]=scale[value]??scale[0]
   }else this.hue[i]=v>.78?0xffefc5:v>.42?0x7586ad:v>.2?0x37365a:0x090a21
 }
 // Solid strokes for details such as visor slits and trims.
 line(x:number,y:number,u:number,v:number,value=0,width=1){
   const k=this.k;x=x*k+AX;y=y*k+AY;u=u*k+AX;v=v*k+AY;width*=k*.9
   const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1
   const r=(width-1)/2
   for(let i=0;i<=n;i++){
     const px=x+(u-x)*i/n,py=y+(v-y)*i/n
     for(let j=Math.floor(py-r);j<=Math.ceil(py+r);j++)for(let k=Math.floor(px-r);k<=Math.ceil(px+r);k++)
       if(Math.hypot(k-px,j-py)<=r+.5)this.put(k,j,value)
   }
 }
 dot(x:number,y:number,value=0){
   const k=this.k,px=Math.round(x*k+AX),py=Math.round(y*k+AY)
   for(let j=0;j<Math.round(k);j++)this.put(px,py+j,value)
 }
 // A tapered limb from (ax,ay) radius ra to (bx,by) radius rb, shaded as a cylinder.
 capsule(ax:number,ay:number,bx:number,by:number,ra:number,rb:number,m:Mat,outline=0){
   const k=this.k;ax=ax*k+AX;ay=ay*k+AY;bx=bx*k+AX;by=by*k+AY;ra*=k;rb*=k
   const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-6,r=Math.max(ra,rb)
   for(let y=Math.floor(Math.min(ay,by)-r);y<=Math.ceil(Math.max(ay,by)+r);y++)
   for(let x=Math.floor(Math.min(ax,bx)-r);x<=Math.ceil(Math.max(ax,bx)+r);x++){
     const t=clamp(((x-ax)*dx+(y-ay)*dy)/l2),cx=ax+dx*t,cy=ay+dy*t
     const rr=ra+(rb-ra)*t,ox=x-cx,oy=y-cy,d=Math.hypot(ox,oy)
     if(d>rr)continue
     if(rr-d<this.edge&&rr>1.6){this.put(x,y,outline);continue}
     const q=d/rr,nx=ox/rr,ny=oy/rr
     const v=this.light(x,y,[nx,ny,Math.sqrt(Math.max(0,1-q*q))],m)
     // Thin shafts stay solid; a dither would break them into dots.
     this.put(x,y,m.dye?v:rr<2.4?(v>.45?1:0):v,m)
   }
 }
 // An ellipsoid rotated by angle, used for heads, helmets, pauldrons and fists.
 ellipse(cx:number,cy:number,rx:number,ry:number,m:Mat,angle=0,outline=0,flat=0){
   const k=this.k;cx=cx*k+AX;cy=cy*k+AY;rx*=k;ry*=k
   const c=Math.cos(angle),s=Math.sin(angle),r=Math.max(rx,ry)
   for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){
     const px=x-cx,py=y-cy,u=px*c+py*s,v=-px*s+py*c
     const q=(u/rx)**2+(v/ry)**2
     if(q>1)continue
     if((1-Math.sqrt(q))*Math.min(rx,ry)<this.edge){this.put(x,y,outline);continue}
     let nu=u/rx*(1-flat),nv=v/ry*(1-flat)
     const nz=Math.sqrt(Math.max(0,1-nu*nu-nv*nv))
     this.put(x,y,this.light(x,y,[nu*c-nv*s,nu*s+nv*c,nz],m),m)
   }
 }
 // A filled polygon. round bends the normal across each row, like cloth over a body.
 poly(p:number[],m:Mat,round=.8,outline=0,tilt=0){
   const pts=p.map((v,i)=>v*this.k+(i%2?AY:AX))
   const ys=pts.filter((_,i)=>i%2),xs=pts.filter((_,i)=>i%2===0)
   const y0=Math.floor(Math.min(...ys)),y1=Math.ceil(Math.max(...ys))
   const x0=Math.floor(Math.min(...xs)),x1=Math.ceil(Math.max(...xs))
   const n=pts.length/2
   const inside=(x:number,y:number)=>{
     let c=false
     for(let i=0,j=n-1;i<n;j=i++){
       const xi=pts[2*i],yi=pts[2*i+1],xj=pts[2*j],yj=pts[2*j+1]
       if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c
     }
     return c
   }
   const edgeDist=(x:number,y:number)=>{
     let best=1e9
     for(let i=0,j=n-1;i<n;j=i++){
       const ax=pts[2*j],ay=pts[2*j+1],bx=pts[2*i],by=pts[2*i+1]
       const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))
       best=Math.min(best,Math.hypot(x-ax-dx*t,y-ay-dy*t))
     }
     return best
   }
   for(let y=y0;y<=y1;y++){
     let lo=1e9,hi=-1e9
     for(let x=x0;x<=x1;x++)if(inside(x+.5,y+.5)){lo=Math.min(lo,x);hi=Math.max(hi,x)}
     if(lo>hi)continue
     const mid=(lo+hi)/2,half=Math.max(1,(hi-lo)/2+.5)
     for(let x=lo;x<=hi;x++){
       if(!inside(x+.5,y+.5))continue
       if(edgeDist(x+.5,y+.5)<this.edge){this.put(x,y,outline);continue}
       const nx=clamp((x-mid)/half*round,-.97,.97),ny=tilt
       this.put(x,y,this.light(x,y,[nx,ny,Math.sqrt(Math.max(0,1-nx*nx-ny*ny))],m),m)
     }
   }
 }
 // Dither to one bit with a few clean tones (solid, 75%, 50%, 25%, none) instead
 // of sixteen, so shading reads as drawn pixel art rather than noise. The white
 // army is pushed brighter and the black army darker. Then every figure gets a
 // sticker outline: a black contour hugging the silhouette and a white halo
 // outside it, so it stands out on light squares, dark squares and busy scenery.
 pixels(halo=2,dark=false,color=false){
   const out=new Uint8ClampedArray(new ArrayBuffer(W*H*4))
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const i=y*W+x
     if(!this.on[i])continue
     if(color){
       const rgb=this.hue[i]
       out.set([rgb>>16,(rgb>>8)&255,rgb&255,255],4*i)
       continue
     }
     let v=clamp((this.lum[i]-.12)/.72)
     v=dark?v**.75:v**.7
     // A sparse dot screen on the black army reads as glitter, so it goes solid.
     let q=Math.round(v*4)*4
     if(dark&&q===4)q=0
     const white=q>bayer[(x&3)+4*(y&3)]
     out.set(white?[255,255,255,255]:[0,0,0,255],i*4)
   }
   if(dark&&!color){
     // A rim of light just inside the black army's upper-left edges models its form.
     const on=(x:number,y:number)=>x>=0&&y>=0&&x<W&&y<H&&this.on[y*W+x]===1
     for(let y=0;y<H;y++)for(let x=0;x<W;x++)
       if(on(x,y)&&on(x-1,y)&&on(x,y-1)&&on(x+1,y)&&on(x,y+1)&&(!on(x-2,y)||!on(x,y-2)))out.set([255,255,255,255],(y*W+x)*4)
   }
   if(halo){
     // Expand only from silhouette edges. Most of a frame is transparent.
     const mask=this.on,r=color?2:halo+1
     const contour=color?[8,9,32,255]:[0,0,0,255]
     const rim=color?(dark?[255,154,113,255]:[212,247,255,255]):[255,255,255,255]
     for(let i=0;i<mask.length;i++){
       if(!mask[i]||mask[i-1]&&mask[i+1]&&mask[i-W]&&mask[i+W]&&
         mask[i-W-1]&&mask[i-W+1]&&mask[i+W-1]&&mask[i+W+1])continue
       for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
         const j=i+dy*W+dx,d=dx*dx+dy*dy
         if(mask[j]||d>r*r+1)continue
         if(d<=2)out.set(contour,4*j)
         else if(!out[j*4+3])out.set(rim,4*j)
       }
     }
   }
   return out
 }
}

