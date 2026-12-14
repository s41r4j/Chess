const paths:Record<string,string>={
 film:'M1 2h18v16H1zM3 4v2h2V4zM3 9v2h2V9zM3 14v2h2v-2zM15 4v2h2V4zM15 9v2h2V9zM15 14v2h2v-2zM8 6v8l6-4z',
 book:'M1 3h6l3 2 3-2h6v13h-6l-3 2-3-2H1zM3 5v9h4l2 1V7L7 5zM17 5v9h-4l-2 1V7l2-2z',
 undo:'M1 8l7-7v5h5v1h3v2h2v2h1v7h-3v-5h-1v-2h-2V10H8v5z',
 bulb:'M7 1h6v1h2v2h2v6h-2v2h-2v3H7v-3H5v-2H3V4h2V2h2zM7 4v2H6v3h2V6h2V4zM7 17h6v2H7z',
 gear:'M8 0h4v3l3 1 2-2 2 3-2 2 1 1h2v4h-2l-1 2 2 2-3 3-2-2-2 1v2H8v-2l-2-1-2 2-3-3 2-2-1-2H0V8h2l1-2-2-2 3-3 2 2 2-1zM7 7h6v6H7z',
 crown:'M1 4h3v2h2v2h2V5h1V2h2v3h1v3h2V6h2V4h3v3h-1v4h-1v3H3v-3H2V7H1zM3 15h14v2H3z',
 flag:'M3 1h2v1h4V1h3v1h3v1h4v11h-5v-1h-3v-1H8v1H5v6H3z',
 swords:'M1 1h4l11 11 2-2 2 2-3 3 3 3-2 2-3-3-3 3-2-2 2-2z M19 1h-4L4 12l-2-2-2 2 3 3-3 3 2 2 3-3 3 3 2-2-2-2z',
 sound:'M0 7h4l6-5v16l-6-5H0zM12 6h2v2h1v4h-1v2h-2v-2h1V8h-1zM15 3h2v2h1v2h1v6h-1v2h-1v2h-2v-2h1v-2h1V7h-1V5h-1z',
 mute:'M0 7h4l6-5v16l-6-5H0zM13 6l3 3 3-3 1 1-3 3 3 3-1 1-3-3-3 3-1-1 3-3-3-3z',
 full:'M1 2h7v2H3v4H1zM19 2h-7v2h5v4h2zM1 18h7v-2H3v-4H1zM19 18h-7v-2h5v-4h2z',
 first:'M3 4h2v12H3zM16 4v12l-9-6z',
 prev:'M14 4v12l-9-6z',
 next:'M6 4v12l9-6z',
 last:'M17 4h-2v12h2zM4 4v12l9-6z',
 shield:'M2 3l8-2 8 2v8l-2 4-6 4-6-4-2-4z',
 talk:'M2 3h16v11H10l-5 4v-4H2zM5 7v2h2V7zM9 7v2h2V7zM13 7v2h2V7z',
 share:'M14 1l5 4-5 4V7c-4 0-7 1-9 5 0-5 3-8 9-8zM1 6h4v2H3v9h12v-3h2v5H1z',
 white:'M2 3l8-2 8 2v8l-2 4-6 4-6-4-2-4z M4 5l6-2 6 2v6l-2 3-4 3-4-3-2-3z'
}
// 8×8 one-bit silhouettes for the captured-piece tray.
const figures:Record<string,string[]>={
 p:['........','...##...','..####..','...##...','...##...','..####..','.######.','........'],
 n:['........','..###...','.#####..','##.###..','...###..','..####..','.######.','........'],
 b:['...##...','..#.##..','..##.#..','..####..','...##...','..####..','.######.','........'],
 r:['........','.#.##.#.','.######.','..####..','..####..','..####..','.######.','........'],
 q:['........','#.#..#.#','########','.######.','..####..','..####..','.######.','........']
}
export function figure(type:string){
 const cells=figures[type].flatMap((row,y)=>[...row].map((c,x)=>c==='#'?'M'+x+' '+y+'h1v1h-1z':'')).join('')
 return '<svg class="figure" viewBox="0 0 8 8" aria-hidden="true"><path d="'+cells+'"/></svg>'
}
export const icon=(name:string)=>'<svg viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[name]+'"/></svg>'
export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export const dialog=el<HTMLDialogElement>('dialog')
export function modal(title:string,html:string,lab=false){
 dialog.classList.toggle('lab',lab)
 dialog.innerHTML='<header><button aria-label="Close" data-action="close">×</button><strong>'+title+'</strong></header><div class="content">'+html+'</div>'
 if(!dialog.open)dialog.showModal()
}
export function button(action:string,label:string,primary=false){
 return '<button data-action="'+action+'" class="'+(primary?'primary':'')+'">'+label+'</button>'
}
export function menu(){
 document.querySelectorAll<HTMLElement>('[data-icon]').forEach(node=>node.insertAdjacentHTML('afterbegin',icon(node.dataset.icon!)))
 const menus={
 Game:[['new','New Game…'],['invite','Online Game…'],['undo','Undo Move  [U]'],['hint','Show Hint  [H]'],['draw','Draw…'],['resign','Resign…'],['copyPgn','Copy PGN'],['savePgn','Download PGN'],['home','Main Menu']],
 View:[['themes','Battlefields…'],['camera','Cycle View  [V]'],['boardOnly','Board Only'],['theater','Battle Theater'],['full','Fullscreen']],
 Options:[['settings','Settings'],['skip','Skip Animation'],['replay','Replay Last Move'],['help','How to Play  [?]'],['about','About CHESS']]
 }
 el('menus').innerHTML=Object.entries(menus).map(([label,items])=>'<div><button aria-expanded="false">'+label+'</button><div class="drop" hidden>'+items.map(([a,l])=>button(a,l)).join('')+'</div></div>').join('')
}
export function closeMenus(target?:HTMLElement){
 document.querySelectorAll<HTMLElement>('[aria-expanded]').forEach(btn=>{
   const open=btn===target&&btn.getAttribute('aria-expanded')==='false'
   btn.setAttribute('aria-expanded',String(open))
   btn.classList.toggle('active',open)
   ;(btn.nextElementSibling as HTMLElement).hidden=!open
 })
}
