import {roles,cast,poses,type Pose,type Role} from './catalog'
import {character,ground,line,RES} from './characters'
import type {Art} from './assets'
import {themes,type ThemeId} from './figures'
import type {Sound} from './audio'
import {scores,duration} from './duels'
import {duel} from './combat'
import {stage} from './board'
import {modal,dialog,el} from './ui'
export function theater(art:Art,sound:Sound,themeOptions:string,choose:(id:ThemeId)=>Promise<void>){
 const options=roles.map(r=>'<option value="'+r+'">'+cast[r]+'</option>').join('')
 modal('Battle Theater',`
 <div class="row"><button id="battles" class="active">Battles</button><button id="sprites">Sprite Viewer</button></div>
 <div class="row"><select id="world" aria-label="Battlefield">${themeOptions}</select><select id="side" aria-label="Army"><option value="w">White</option><option value="b">Black</option></select>
 <select id="actor" aria-label="Attacker">${options}</select>
 <label id="versus">vs. <select id="foe" aria-label="Defender">${options}</select></label>
 <select hidden id="pose" aria-label="Pose">${poses.map(p=>'<option>'+p+'</option>').join('')}${Object.keys(art.meta.rear).map(p=>'<option value="rear-'+p+'">'+p+' (rear)</option>').join('')}</select></div>
 <h3 id="scene"></h3>
 <canvas width="480" height="300" id="stage"></canvas>
 <div class="row"><input aria-label="Frame" id="progress" type="range" min="0" value="0"><output id="counter"></output></div>
 <div class="row"><button id="prev" aria-label="Previous frame">−1</button><button id="pause">Pause</button><button id="next" aria-label="Next frame">+1</button>
 <select aria-label="Playback speed" id="rate"><option value=".25">¼×</option><option value=".5">½×</option><option selected value="1">1×</option><option value="2">2×</option></select>
 <label><input id="guides" type="checkbox">Guides</label></div>
 <small id="assets"></small>`,true)
 const ctx=el<HTMLCanvasElement>('stage').getContext('2d')!
 ctx.imageSmoothingEnabled=false
 const input=(id:string)=>el<HTMLInputElement>(id)
 let single=false,playing=true,frame=0,last=-1,now=performance.now(),length=1
 const progress=input('progress')
 const count=Object.values(art.meta.clips).concat(Object.values(art.meta.rear)).reduce((a,c)=>a+c.length,0)*roles.length*2
 el('assets').textContent=count+' key frames drawn in code, with in-betweens  ·  '+(poses.length+Object.keys(art.meta.rear).length)+' clips per character  ·  '+roles.flatMap(a=>Object.values(scores[a])).length+'/36 battles'
 function paint(){
   const a=input('actor').value as Role,b=input('foe').value as Role,c=input('side').value as 'w'|'b',rear=input('pose').value.startsWith('rear-'),p=input('pose').value.replace('rear-','') as Pose
   const score=scores[a][b]
   length=single?art.meta.clips[p].length:duration(score)
   const f=Math.floor(frame)%length
   progress.max=String(length-1);progress.value=String(f)
   el('scene').textContent=single?themes.find(t=>t.id===art.theme)!.names[a]+' / '+p:score[0]
   el('counter').textContent=(f+1)+' / '+length
   el('pause').textContent=playing?'Pause':'Play'
   ctx.setTransform(RES,0,0,RES,0,0)
   // The same stage as in-game battles, at the same pixel scale for the figures.
   ctx.save();ctx.scale(240/544,240/544);stage(ctx,art,340,317,272,2);ctx.restore()
   ctx.save();ctx.translate(120,140);ctx.scale(2.5,2.5)
   if(single){ground(ctx,0,0,1);character(ctx,art,a,c,0,0,c==="w"?1:-1,p,f,1,1,0,rear)}
   else duel(ctx,art,a,b,c,f,cue=>{if(playing&&last!==f)sound.play(cue)})
   ctx.restore()
   if(input('guides').checked){
     for(const w of [3,1]){line(ctx,0,140,239,140,w===3,w);line(ctx,120,0,120,149,w===3,w)}
   }
   last=f
 }
 const reset=()=>{frame=0;last=-1;paint()}
 input('world').value=art.theme
 input('world').onchange=()=>void choose(input('world').value as ThemeId).then(()=>{names();reset()})
 // Character names follow the theme.
 function names(){const t=themes.find(t=>t.id===art.theme)!;for(const id of ['actor','foe'])for(const o of el<HTMLSelectElement>(id).options)o.textContent=cast[o.value as Role]+' · '+t.names[o.value as Role]}
 names()
 for(const id of ['actor','foe','pose','side'])input(id).onchange=reset
 input('guides').onchange=paint
 for(const id of ['battles','sprites'])el(id).onclick=()=>{
   single=id==='sprites';el('pose').hidden=!single;el('versus').hidden=single
   el('sprites').classList.toggle('active',single);el('battles').classList.toggle('active',!single)
   reset()
 }
 el('pause').onclick=()=>{playing=!playing;paint()}
 function seek(f:number){playing=false;frame=(f+length)%length;paint()}
 el('prev').onclick=()=>seek(Math.floor(frame)-1)
 el('next').onclick=()=>seek(Math.floor(frame)+1)
 progress.oninput=()=>seek(+progress.value)
 function run(time:number){
   if(!dialog.open||!ctx.canvas.isConnected)return
   if(playing)frame=(frame+Math.min(120,time-now)*Number(input('rate').value)/100)%length
   now=time
   if(Math.floor(frame)!==last)paint()
   requestAnimationFrame(run)
 }
 reset();requestAnimationFrame(run)
}
