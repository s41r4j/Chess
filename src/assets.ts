import type {Pose,Role} from './catalog'
type Sheet={w:number,h:number,x0:number,y0:number,roles:Role[],clips:Record<Pose,{start:number,length:number}>,rear:Partial<Record<Pose,{start:number,length:number}>>,fps:number}
declare global { interface Window {embedded?:{engine:string[],atlas:string,overhead:string,land:string,meta:Sheet}} }
async function load(src:string){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
export async function assets(){
 const data=window.embedded
 const [atlas,land,overhead,meta]=await Promise.all([
   load(data?.atlas??'/court.png'),load(data?.land??'/valley.png'),load(data?.overhead??'/overhead.png'),
   data?.meta??fetch('/court.json').then(r=>r.json() as Promise<Sheet>)
 ])
 if(atlas.height!==meta.h*12||atlas.width!==meta.w*Object.values(meta.clips).concat(Object.values(meta.rear)).reduce((a,c)=>a+c.length,0))throw Error('Atlas size mismatch')
 return {atlas,land,overhead,meta}
}
export type Art=Awaited<ReturnType<typeof assets>>
