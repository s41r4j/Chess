import {button,el,modal} from './ui'
import type {Sound} from './audio'
import {cleanName} from './rules'
export const preferences={color:true,idle:true,battles:true,rate:"1",enabled:true,volume:.72,speed:matchMedia('(prefers-reduced-motion: reduce)').matches?'0':'1',view:'own',crt:false,highlights:true,elo:1600,clock:'off',theme:'medieval',
 name:'',ambience:true,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches}
try{
 const saved=JSON.parse(localStorage.getItem('CHESS.preferences')??'{}')
 for(const key of Object.keys(preferences) as (keyof typeof preferences)[]){
   if(typeof saved[key]===typeof preferences[key])Object.assign(preferences,{[key]:saved[key]})
 }
}catch{}
export function save(){
 try{localStorage.setItem('CHESS.preferences',JSON.stringify(preferences))}catch{}
}
if(preferences.speed!=='0')preferences.rate=preferences.speed
export function settings(sound:Sound,view:HTMLSelectElement,speed:HTMLSelectElement,update:()=>void){
 const check=(id:string,label:string,on:boolean)=>'<label>'+label+'<input type="checkbox" role="switch" id="'+id+'" '+(on?'checked':'')+'></label>'
 modal('Settings','<section class="prefs">'+
   '<h3>Playback</h3>'+check('motion','Animations',speed.value!=='0')+
   '<fieldset id="motionControls"><label>Animation speed <select id="rate">'+speed.innerHTML+'</select></label>'+
   check('battlesOn','On-board fights',preferences.battles)+check('idle','Idle movement',preferences.idle)+
   check('highlights','Great move effects',preferences.highlights)+check('shake','Screen shake on hits',preferences.shake)+'</fieldset>'+
   '<h3>Appearance</h3>'+check('color','Color pixels <i class="swatch"></i>',preferences.color)+
   '<label>Camera <select id="angle">'+view.innerHTML+'</select></label>'+check('scan','CRT scanlines',preferences.crt)+
   '<h3>Audio</h3>'+check('effects','Sound effects',sound.enabled)+check('ambience','Battlefield ambience',preferences.ambience)+
   '<label>Volume <input type="range" min="0" max="100" id="volume" value="'+Math.round(sound.volume*100)+'"></label>'+
   '<h3>Online</h3><label>Your name <input id="playerName" maxlength="16" placeholder="Shown to your opponent" autocomplete="nickname"></label></section>'+
   button('close','Done',true))
 const input=(id:string)=>el<HTMLInputElement>(id)
 const rate=el<HTMLSelectElement>('rate')
 rate.options[0].remove()
 rate.value=preferences.rate
 const change=(select:HTMLSelectElement,value:string)=>{
   select.value=value;select.dispatchEvent(new Event('change'))
 }
 input('angle').value=view.value
 input('angle').onchange=()=>change(view,input('angle').value)
 function playback(){
   const on=input('motion').checked
   el<HTMLFieldSetElement>('motionControls').disabled=!on
   input('highlights').disabled=!preferences.battles
   change(speed,on?rate.value:'0')
 }
 input('motion').onchange=rate.onchange=playback
 el<HTMLFieldSetElement>('motionControls').disabled=!input('motion').checked
 input('highlights').disabled=!preferences.battles
 for(const [id,key] of [['idle','idle'],['color','color'],['scan','crt'],['highlights','highlights'],['battlesOn','battles'],['shake','shake'],['ambience','ambience']] as const){
   input(id).onchange=()=>{
     preferences[key]=input(id).checked
     input('highlights').disabled=!preferences.battles
     save();update()
   }
 }
 input('playerName').value=preferences.name
 input('playerName').onchange=()=>{preferences.name=cleanName(input('playerName').value);input('playerName').value=preferences.name;save();update()}
 input('volume').disabled=!sound.enabled
 input('effects').onchange=()=>{el('speaker').click();input('volume').disabled=!sound.enabled}
 input('volume').oninput=()=>{
   preferences.volume=sound.volume=Number(input('volume').value)/100
   sound.adjust();save()
 }
 input('volume').onchange=()=>sound.play('clash')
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
