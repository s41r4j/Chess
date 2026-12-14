import {lengths,poses,roles,type Pose} from './catalog'
import {forget,warm} from './characters'
import {setFigureTheme,themes,type ThemeId} from './figures'
type Clip={start:number,length:number}
declare global { interface Window {embedded?:{engine:string[],lands?:Record<string,[land:string,top:string]>}} }
async function load(src:string){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
export const isTheme=(id:string):id is ThemeId=>themes.some(t=>t.id===id)
// The battlefield picture for a theme (board included), for menus and previews.
export const landUrl=(id:ThemeId)=>window.embedded?.lands?.[id]?.[0]??import.meta.env.BASE_URL+'land-'+id+'.png'
const pictures=new Map<ThemeId,Promise<[HTMLImageElement,HTMLImageElement]>>()
function pictures_(id:ThemeId){
 let p=pictures.get(id)
 if(!p){
   p=Promise.all([load(landUrl(id)),load(window.embedded?.lands?.[id]?.[1]??import.meta.env.BASE_URL+'top-'+id+'.png')])
   p.catch(()=>pictures.delete(id))
   pictures.set(id,p)
 }
 return p
}
// Figures are drawn in code (src/figures.ts). The clip table describes them for the theater.
const clips=Object.fromEntries(poses.map(p=>[p,{start:0,length:lengths[p]}])) as Record<Pose,Clip>
const rear:Partial<Record<Pose,Clip>>={idle:clips.idle,select:clips.select,walk:clips.walk}
export async function assets(id:ThemeId){
 setFigureTheme(id)
 const [land,overhead]=await pictures_(id)
 warm()
 return {land,overhead,theme:id,meta:{roles,clips,rear}}
}
export type Art=Awaited<ReturnType<typeof assets>>
// Switches every figure, the scenery and the overhead board to another theme.
export async function useTheme(art:Art,id:ThemeId,current:()=>boolean){
 const [land,overhead]=await pictures_(id)
 if(!current())return false
 setFigureTheme(id);forget()
 Object.assign(art,{land,overhead,theme:id})
 warm()
 return true
}
