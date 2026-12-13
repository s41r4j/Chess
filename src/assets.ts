import {lengths,poses,roles,type Pose} from './catalog'
import {warm} from './characters'
type Clip={start:number,length:number}
declare global { interface Window {embedded?:{engine:string[],overhead:string,land:string}} }
async function load(src:string){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
// Figures are drawn in code (src/figures.ts). The clip table describes them for the theater.
const clips=Object.fromEntries(poses.map(p=>[p,{start:0,length:lengths[p]}])) as Record<Pose,Clip>
const rear:Partial<Record<Pose,Clip>>={idle:clips.idle,select:clips.select,walk:clips.walk}
export async function assets(){
 const data=window.embedded
 const [land,overhead]=await Promise.all([load(data?.land??import.meta.env.BASE_URL+'valley.png'),load(data?.overhead??import.meta.env.BASE_URL+'overhead.png')])
 warm()
 return {land,overhead,meta:{roles,clips,rear}}
}
export type Art=Awaited<ReturnType<typeof assets>>
