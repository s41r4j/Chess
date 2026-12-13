import {button,el,modal} from './ui'
import type {Sound} from './audio'
export const preferences={enabled:true,volume:.72,speed:matchMedia('(prefers-reduced-motion: reduce)').matches?'0':'1',view:'own',crt:false,highlights:true,elo:1600,clock:'off',theme:'medieval'}
try{
 const saved=JSON.parse(localStorage.getItem('CHESS.preferences')??'{}')
 for(const key of Object.keys(preferences) as (keyof typeof preferences)[]){
   if(typeof saved[key]===typeof preferences[key])Object.assign(preferences,{[key]:saved[key]})
 }
}catch{}
export function save(){
 try{localStorage.setItem('CHESS.preferences',JSON.stringify(preferences))}catch{}
}
export function settings(sound:Sound,view:HTMLSelectElement,speed:HTMLSelectElement){
 const check=(id:string,label:string,on:boolean)=>'<label>'+label+'<input type="checkbox" id="'+id+'" '+(on?'checked':'')+'></label>'
 modal('Settings',check('effects','Sound effects',sound.enabled)+
   '<label>Volume <input type="range" min="0" max="100" id="volume" value="'+Math.round(sound.volume*100)+'"></label>'+
   '<label>Camera <select id="angle">'+view.innerHTML+'</select></label>'+
   '<label>Animations <select id="rate">'+speed.innerHTML+'</select></label>'+
   check('highlights','Stockfish highlights',preferences.highlights)+check('scan','CRT scanlines',preferences.crt)+
   '<small>Tap V to cycle views. Hold V to peek from the other side.</small>'+button('close','Done',true))
 const input=(id:string)=>el<HTMLInputElement>(id)
 for(const [id,select] of [['angle',view],['rate',speed]] as const){
   input(id).value=select.value
   input(id).onchange=()=>{select.value=input(id).value;select.dispatchEvent(new Event('change'))}
 }
 input('effects').onchange=()=>el('speaker').click()
 input('volume').oninput=()=>{
   preferences.volume=sound.volume=Number(input('volume').value)/100
   sound.adjust();save()
 }
 input('volume').onchange=()=>sound.play('clash')
 input('scan').onchange=()=>{preferences.crt=document.body.classList.toggle('crt');save()}
 input('highlights').onchange=()=>{preferences.highlights=input('highlights').checked;save()}
}
export function computerSetup(){
 modal('Play Computer',`
   <label>You play <select id="army"><option value="b">White</option><option value="w">Black</option></select></label>
   <label>Strength <select id="level"><option value="0">Beginner</option><option value="1320">Easy</option><option value="1600">Medium</option><option value="2200">Hard</option><option value="2800">Master</option><option value="-1">Custom</option></select></label>
   <label id="target">Target Elo <output id="rating"></output></label>
   <input type="range" aria-label="Target Elo" id="elo" min="1320" max="3190" step="10">
   <small id="engineName"></small>`+button('solo','Start Game',true)+button('new','Back'))
 const level=el<HTMLSelectElement>('level'),slider=el<HTMLInputElement>('elo')
 function show(elo:number){
   preferences.elo=elo;save()
   level.value=[0,1320,1600,2200,2800].includes(elo)?String(elo):'-1'
   slider.hidden=el('target').hidden=!elo
   slider.value=String(elo||1800)
   el('rating').textContent=String(elo)
   el('engineName').textContent=elo?'Stockfish 18 Lite · Approximate strength':'Built-in opponent · Short search'
 }
 show(preferences.elo)
 level.onchange=()=>show(+level.value<0?1800:+level.value)
 slider.oninput=()=>show(+slider.value)
}
