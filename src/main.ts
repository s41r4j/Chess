import {Chess,type Square,type Move} from 'chess.js'
import {assets,isTheme,useTheme} from './assets'
import {themes,type ThemeId} from './figures'
import {Timeline} from './animation'
import {Sound} from './audio'
import {board} from './board'
import {cast} from './catalog'
import {Computer} from './computer'
import {controls} from './pointer'
import {settings,computerSetup,preferences,save} from './settings'
import {advice,outstanding} from './engine'
import Think from './think.worker?worker&inline'
import {perspective,overhead,square} from './geometry'
import {RES,setColor,lineup} from './characters'
import {Link,roomServer,type Online} from './network'
import {PeerLink,isPeerInvite} from './peer'
import {Clock,GRACE,timeout,type TimeControl} from './match'
import {result,side,other,validMove,cleanName,REACTIONS,type Choice,type Snapshot,type Said} from './rules'
import type {Color} from 'chess.js'
import {theater} from './theater'
import {button,closeMenus,dialog,el,figure,icon,menu,modal} from './ui'

const sound=new Sound(),anim=new Timeline()
const canvas=el<HTMLCanvasElement>('board'),ctx=canvas.getContext('2d')!
ctx.imageSmoothingEnabled=false
const speed=el<HTMLSelectElement>('speed')
let game=new Chess(),over='',flip=false,selected:Square|undefined,focus:Square|undefined
let cpu:Computer|undefined
let link:Online|undefined,round=0,pending:Choice|undefined,alerted=false
// Local and computer games keep their clock here; online clocks come from the host.
let clock:Clock|undefined,clockAt=Date.now(),lastKey=''
const clocks:Record<string,TimeControl|undefined>={off:undefined,'3+2':{base:180_000,inc:2000},'5+0':{base:300_000,inc:0},'10+0':{base:600_000,inc:0},'15+10':{base:900_000,inc:10_000}}
const timeControl=()=>clocks[preferences.clock]
// review is the number of plies shown while stepping through history; undefined shows the live game.
let review:number|undefined,reviewGame:Chess|undefined
let marks:Square[]=[],hintText='',hintSerial=0
// Pencil marks drawn with the right mouse button, and a move queued for your next turn.
let arrows:[Square,Square][]=[],circles:Square[]=[],premove:Choice|undefined
let greats=new Set<number>() // plies whose capture earned a Great Move
let freeze=0 // hit-stop: the animation holds still until this time
const shown=()=>reviewGame??game
setColor(preferences.color)
const art=await assets(isTheme(preferences.theme)?preferences.theme:'medieval')
sound.voice=art.theme
function battlefield(){
 const t=themes.find(t=>t.id===art.theme)!
 el('brand').innerHTML=icon('swords')+'<span>'+t.name+'</span>'+icon('next')
}
battlefield()
// Swaps the whole army, battlefield and sound set. Purely local: an opponent online keeps their own.
let themeSerial=0
async function chooseTheme(id:ThemeId){
 const serial=++themeSerial
 if(id===art.theme)return
 if(!await useTheme(art,id,()=>serial===themeSerial))return
 anim.skip()
 preferences.theme=sound.voice=id;save();battlefield()
 sound.setAmbience(preferences.ambience)
 if(link?.state)greet(link.state)
 for(const b of document.querySelectorAll<HTMLElement>('[data-action^="theme-"]'))b.classList.toggle('active',b.dataset.action==='theme-'+id)
 const pick=document.getElementById('themePick') as HTMLSelectElement|null
 if(pick)pick.value=id
 sound.play('clash');paint()
}
const themeOptions=()=>themes.map(t=>'<option value="'+t.id+'">'+t.name+'</option>').join('')
document.body.classList.remove('loading')
// Installable app with offline support, when served over HTTPS (or localhost).
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))void navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(()=>{})
menu()
const view=el<HTMLSelectElement>('view')
let camera=perspective,home=true
for(let i=0;i<48;i++){
 const star=document.createElement('i')
 star.className='star'
 star.style.cssText='left:'+(20+Math.random()*60)+'%;top:'+Math.random()*85+'%;animation-delay:-'+Math.random()*5+'s'
 el('night').appendChild(star)
}
function enter(){
 home=false;document.body.classList.remove('title')
 if(clock&&!link&&!over&&game.history().length)clock.run(game.turn(),Date.now())
 el('resume').hidden=false
 paint()
}
function changeView(peek=false){
 pointer.clear()
 camera=view.value.startsWith('top')||view.value==='reverse'?overhead:perspective
 const height=(camera.top?468:396)*RES
 if(canvas.height!==height||canvas.width!==544*RES){
   canvas.width=544*RES;canvas.height=height
   ctx.imageSmoothingEnabled=false
 }
 document.body.classList.toggle('overhead',camera.top)
 const black=link?.state?.seat==='b'||cpu?.color==='w'
 flip=(black!==['other','reverse'].includes(view.value))!==peek
 cards(shown())
 if(!home)paint()
}
view.onchange=()=>{
 preferences.view=view.value;save();changeView();view.blur()
}
function paint(time=performance.now(),cue:(name:import('./audio').Cue)=>void=()=>{}){
 const ahead=selected&&canPremove()?future():undefined
 board(ctx,art,shown(),anim,anim.speed&&preferences.idle?Math.floor(time/100):0,flip,selected,focus,cue,pointer.drag,camera,marks,
   {arrows,circles,premove:premove&&review===undefined?[premove.from,premove.to]:undefined,moves:ahead??undefined})
}
// ply is given for moves of the live game, so a Great Move can be counted for the summary.
function animate(move:Move,ply?:number){
 const c=anim.add(move,preferences.battles)
 if(!c){sound.play(move.captured?'clash':'step');return}
 if(c.score&&!c.mate&&preferences.highlights)void outstanding(move).then(yes=>{
   c.epic=yes&&preferences.highlights
   if(c.epic&&ply!==undefined&&game.history()[ply]===move.san)greats.add(ply)
 })
}
const blocked=()=>review!==undefined||cpu?.color===game.turn()||!!link&&(!!link.issue||!!link.state?.watch||!link.state?.connected||link.state.seat!==game.turn())
// Your side, when there is one opponent to wait for: the computer or a player online.
function mySide():Color|undefined{
 if(cpu)return other(cpu.color)
 if(link?.state&&!link.state.watch)return link.state.seat
}
// While the opponent is to move you may queue a premove. It plays the moment your turn comes.
const canPremove=()=>{const me=mySide();return !!me&&!over&&review===undefined&&game.turn()!==me&&!link?.issue}
// The position with the move handed to you, so your pieces offer their moves for a premove.
let futureOf:{fen:string,g:Chess|null}|undefined
function future(){
 const fen=game.fen()
 if(futureOf?.fen!==fen){
   const f=fen.split(' ');f[1]=other(f[1] as Color);f[3]='-'
   let g:Chess|null=null
   try{g=new Chess(f.join(' '))}catch{}
   futureOf={fen,g}
 }
 return futureOf.g
}
function queue(sq:Square){
 const g=future()
 if(!g)return
 if(selected){
   const moves=g.moves({square:selected,verbose:true}).filter(m=>m.to===sq)
   if(moves.length){
     premove={from:selected,to:sq,promotion:moves[0].promotion?'q':undefined}
     selected=undefined;sound.play('tap');paint();hint();return
   }
 }
 premove=undefined
 selected=selected!==sq&&g.get(sq)?.color===g.turn()?sq:undefined
 if(selected)sound.play('tap')
 paint();hint()
}
// A premove that is still legal plays at once in a timed game; otherwise after the opponent's move has played out.
function playPremove(){
 if(!premove||over||review!==undefined||blocked())return
 if(anim.current&&!clockView())return
 const choice=premove;premove=undefined
 if(validMove(new Chess(game.fen()),choice))makeMove(choice)
 else{el('hint').textContent='Premove '+choice.from+'–'+choice.to+' is no longer legal.';paint()}
}
function hint(){
 const state=link?.state
 let msg=''
 if(anim.current)msg=(anim.replay?'Replay · ':'')+(anim.current.score?.[0]??side(anim.current.move.color)+' moves '+anim.current.move.san)+(anim.current.score&&!anim.replay&&!blocked()&&!over?' · your move: tap a piece to skip':'')
 else if(review!==undefined)msg='Reviewing move '+Math.ceil(review/2)+(review?(review%2?' (White)':' (Black)'):' · start')+' · ] next · End returns to the game'
 else if(premove&&!over)msg='Premove '+premove.from+'–'+premove.to+' queued · it plays on your turn · Esc cancels'
 else if(selected&&canPremove())msg='Premove: choose a square for your '+cast[future()?.get(selected)?.type??'p']
 else if(!over&&cpu?.color===game.turn())msg='Computer is thinking…'
 else if(link?.issue)msg=link.issue
 else if(over)msg=over
 else if(state?.watch)msg=state.connected?'Watching · '+side(game.turn())+' to move':'Watching · waiting for both players'
 else if(link&&!state?.connected)msg=absence()
 else if(state?.offer)msg=state.offer===state.seat?'Draw offered':'Opponent offers a draw. Open Game → Draw.'
 else if(blocked())msg='Waiting for '+side(game.turn())+' to move.'
 else if(selected){
   const count=new Set(game.moves({square:selected,verbose:true}).map(m=>m.to)).size
   msg=cast[game.get(selected)!.type]+' on '+selected+(count?' · '+count+' legal '+(count===1?'move':'moves'):' has no legal moves.')
 }
 else if(marks.length)msg=hintText
 else msg=(game.inCheck()?'Check! ':'')+'Select a '+(game.turn()==='w'?'white':'black')+' piece to move.'
 el('hint').textContent=msg
 el('skip').hidden=!anim.current
}
function refresh(){
 const state=link?.state
 el('back').hidden=!!link
 el('mode').textContent=link?(state?.watch?'Watching online game':'Online Game'+(state?' — You play '+side(state.seat):''))+(state?.watchers?' · '+state.watchers+' watching':''):cpu?'You play '+side(other(cpu.color))+' · '+(cpu.backup?'Backup opponent':cpu.elo?'Stockfish '+cpu.elo:'Beginner'):'Local Game'
 el('invite').hidden=!link||!!state?.connected||!!state?.watch
 el('speaker').innerHTML=icon(sound.enabled?'sound':'mute')
 el('speaker').setAttribute('aria-pressed',String(sound.enabled))
 const live=shown()
 el('status').innerHTML=over?icon('flag')+'Game over':icon(live.turn()==='w'?'white':'shield')+side(live.turn())+' to move'+(live.inCheck()?' · Check!':'')
 el('status').classList.toggle('check',!over&&live.inCheck())
 el('new').innerHTML=icon('flag')+(over&&!state?.watch?'Rematch':'New Game')
 const moves=game.history(),log=el('log'),now=(review??moves.length)-1
 const entry=(i:number)=>moves[i]?'<span role="button" tabindex="0" data-ply="'+i+'" title="Show and replay '+moves[i]+'"'+(i===now&&review!==undefined?' class="now" aria-current="step"':'')+'>'+moves[i]+'</span>':'<span></span>'
 log.innerHTML=''
 for(let i=0;i<moves.length;i+=2)log.insertAdjacentHTML('beforeend','<div><span>'+(i/2+1)+'</span>'+entry(i)+entry(i+1)+'</div>')
 if(review===undefined){log.scrollTop=log.scrollHeight;log.scrollLeft=log.scrollWidth}
 else log.querySelector('.now')?.scrollIntoView({block:'nearest'})
 // History stepper
 const at=review??moves.length
 for(const [id,off] of [['first',at===0],['prev',at===0],['next',review===undefined],['last',review===undefined]] as const)
   el<HTMLButtonElement>('step-'+id).disabled=off
 el('stepper').hidden=!moves.length
 // Buttons that depend on the mode
 const canUndo=!link&&moves.length>0&&!(cpu&&cpu.color==='w'&&moves.length===1)
 el<HTMLButtonElement>('back').disabled=!canUndo
 el('hintButton').hidden=!!link||!!over
 el('drawButton').hidden=!!cpu||!!over||!!state?.watch
 el('resignButton').hidden=!!over||!!state?.watch
 cards(live)
 store()
 hint()
}
const worth={p:1,n:3,b:3,r:5,q:9,k:0}
// A card for each side frames the board: name, state, captured pieces and clock.
// The opponent's card sits above the board and the near side's below, following the camera.
// Captured pieces are the difference from a full army. Promotions can hide a lost pawn,
// as on most chess sites.
function cards(position:Chess){
 const left={w:{p:0,n:0,b:0,r:0,q:0,k:0},b:{p:0,n:0,b:0,r:0,q:0,k:0}}
 let balance=0
 for(const p of position.board().flat())if(p){left[p.color][p.type]++;balance+=(p.color==='w'?1:-1)*worth[p.type]}
 const full={p:8,n:2,b:2,r:2,q:1}
 const state=link?.state,timed=!!clockView()
 const card=(c:'w'|'b')=>{
   const foe=left[other(c)]
   const taken=(['q','r','b','n','p'] as const).flatMap(t=>Array(Math.max(0,full[t]-foe[t])).fill(figure(t))).join('')
   const lead=c==='w'?balance:-balance
   const turn=!over&&game.turn()===c
   let tag=''
   if(over.startsWith(side(c)+' wins'))tag='Winner'
   else if(turn&&cpu?.color===c)tag='Thinking…'
   else if(link&&state&&state.seat!==c&&!state.connected)tag=state.waiting?'Not joined':'Away'
   else if(turn&&game.inCheck())tag='Check!'
   const classes='player'+(turn?' turn':'')+(tag==='Winner'?' won':'')+(tag==='Check!'?' check':'')
   // Online, each player fights on their own battlefield: the card names the other one's.
   const theirs=state&&(state.watch||state.seat!==c)?themes.find(t=>t.id===state.themes?.[c]):undefined
   const talk=state&&!state.watch&&state.seat===c&&state.connected
   return {classes,html:'<span class="who">'+icon(tag==='Winner'?'crown':c==='w'?'white':'shield')+'<strong>'+label(c)+'</strong>'+(theirs?'<small title="Fights on the '+theirs.name+' battlefield">'+theirs.name+'</small>':'')+(tag?'<em>'+tag+'</em>':'')+'</span>'+
     (talk?'<button class="talk" data-action="talk" aria-label="Send a reaction" title="React" aria-expanded="'+!el('reacts').hidden+'">'+icon('talk')+'</button>':'')+
     '<span class="loot" title="Captured by '+side(c)+'">'+taken+(lead>0?'<b>+'+lead+'</b>':'')+'</span>'+
     (timed?'<time id="clock-'+c+'"></time>':'')}
 }
 const near=flip?'b':'w'
 for(const [id,c] of [['near',near],['far',other(near)]] as const){
   const box=el(id),{classes,html}=card(c)
   box.className=classes;box.setAttribute('aria-label',label(c)+(c===game.turn()&&!over?' · to move':''))
   if(box.innerHTML!==html)box.innerHTML=html
 }
 ticks()
}
const clockView=()=>link?link.state?.clock:clock?.view(Date.now())
const mmss=(ms:number)=>{
 ms=Math.max(0,ms)
 if(ms<10_000)return (ms/1000).toFixed(1)
 const s=Math.ceil(ms/1000)
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
function absence(){
 const s=link?.state
 if(!s)return 'Waiting for your opponent…'
 const since=Date.now()-clockAt
 if(s.waiting)return 'Waiting for your friend to join · invitation expires in '+mmss(GRACE-s.waiting-since)+(link!.hosting?' · keep this tab open':'')
 if(s.away)return 'Opponent disconnected · they forfeit in '+mmss(GRACE-s.away-since)+' unless they return'
 return 'Waiting for your opponent…'
}
// Updates the clock faces and countdowns without rebuilding the sidebar.
function ticks(){
 const v=clockView()
 if(v){
   const now=Date.now(),passed=link?now-clockAt:0
   for(const c of ['w','b'] as const){
     const t=el('clock-'+c)
     if(!t)continue
     const left=v[c]-(v.turn===c?Math.max(0,passed-(v.delay??0)):0),text=mmss(left)
     if(t.textContent!==text)t.textContent=text
     t.classList.toggle('run',v.turn===c&&!over)
     t.classList.toggle('wait',v.turn===c&&!over&&passed<(v.delay??0))
     t.classList.toggle('low',left<20_000)
   }
 }
 if(link?.state&&!link.issue&&!link.state.connected&&!over&&!anim.current&&review===undefined){
   const text=absence()
   if(el('hint').textContent!==text)el('hint').textContent=text
 }
}
// Local and computer games survive a reload. Online games recover from the room server.
function store(){
 if(link)return
 try{
   const c=clock&&{w:clock.left('w',Date.now()),b:clock.left('b',Date.now()),base:clock.base,inc:clock.inc}
   if(!game.history().length&&!cpu)localStorage.removeItem('CHESS.game')
   else localStorage.setItem('CHESS.game',JSON.stringify({moves:game.history(),over,cpu:cpu?{color:cpu.color,elo:cpu.elo}:null,clock:c}))
 }catch{}
}
function restore(){
 try{
   const saved=JSON.parse(localStorage.getItem('CHESS.game')??'null')
   if(!saved||!Array.isArray(saved.moves))return
   const g=new Chess()
   for(const san of saved.moves)g.move(san)
   game=g;over=typeof saved.over==='string'?saved.over:result(g);alerted=!!over
   if(saved.cpu&&(saved.cpu.color==='w'||saved.cpu.color==='b'))cpu=new Computer(saved.cpu.color,Number(saved.cpu.elo)||0)
   if(saved.clock&&saved.clock.base>0)clock=Clock.from(saved.clock)
   el('resume').hidden=false
 }catch{try{localStorage.removeItem('CHESS.game')}catch{}}
}
function goto(n?:number){
 const total=game.history().length
 if(n!==undefined){n=Math.max(0,Math.min(total,n));if(n===total)n=undefined}
 anim.skip();pointer.clear();selected=focus=undefined;marks=[]
 review=n
 if(n===undefined)reviewGame=undefined
 else{
   reviewGame=new Chess()
   for(const san of game.history().slice(0,n))reviewGame.move(san)
 }
 refresh();paint()
}
// How a side is named on its card.
function label(c:'w'|'b'){
 if(cpu)return cpu.color===c?(cpu.backup?'Backup opponent':cpu.elo?'Stockfish '+cpu.elo:'Beginner'):(preferences.name||'You')
 const s=link?.state,name=s?.names?.[c]
 if(s?.watch)return name||side(c)
 if(s)return name?(s.seat===c?name+' (you)':name):s.seat===c?'You':'Opponent'
 return names(c)
}
// Names are cleaned by the host, so they hold no markup.
function names(c:'w'|'b'){
 if(cpu)return cpu.color===c?(cpu.elo?'Stockfish '+cpu.elo:'Computer'):(preferences.name||'Player')
 if(link)return link.state?.names?.[c]||(link.state?.watch?side(c):link.state?.seat===c?'You':'Opponent')
 return side(c)
}
function pgn(){
 const g=new Chess()
 for(const san of game.history())g.move(san)
 const res=over.startsWith('White wins')?'1-0':over.startsWith('Black wins')?'0-1':over.startsWith('Draw')?'1/2-1/2':'*'
 g.setHeader('Event','CHESS '+(link?'online game':cpu?'game against the computer':'local game'))
 g.setHeader('Date',new Date().toISOString().slice(0,10).replaceAll('-','.'))
 g.setHeader('White',names('w'));g.setHeader('Black',names('b'))
 g.setHeader('Result',res)
 if(over)g.setHeader('Termination',over)
 const text=g.pgn()
 return text.trimEnd().endsWith(res)?text:text+' '+res
}
function copyPgn(){
 const text=pgn()
 const fallback=()=>modal('PGN','<textarea id="pgnText" readonly rows="8" aria-label="Game in PGN format"></textarea>'+button('close','Done',true))
 if(!navigator.clipboard){fallback();el<HTMLTextAreaElement>('pgnText').value=text;return}
 navigator.clipboard.writeText(text).then(()=>{el('hint').textContent='PGN copied to the clipboard.'},()=>{fallback();el<HTMLTextAreaElement>('pgnText').value=text})
}
function savePgn(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([pgn()],{type:'application/x-chess-pgn'}))
 a.download='chess-'+new Date().toISOString().slice(0,10)+'.pgn'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function showHint(){
 if(link){modal('Hint','<p>Hints are available in local and computer games.</p>'+button('close','OK',true));return}
 if(over||anim.current)return
 if(review!==undefined)goto()
 if(blocked()){el('hint').textContent='Wait for your turn to ask for a hint.';return}
 const fen=game.fen(),serial=++hintSerial
 el('hint').textContent='Looking for a good move…'
 let lan:string|undefined=await advice(fen)
 if(!lan){
   // Stockfish is unavailable. Ask the built-in opponent instead.
   const choice=await new Promise<Choice|null>(done=>{
     const w=new Think()
     w.onmessage=e=>{w.terminate();done(e.data)}
     w.onerror=()=>{w.terminate();done(null)}
     w.postMessage({moves:game.history(),budget:700})
   })
   lan=choice?choice.from+choice.to+(choice.promotion??''):undefined
 }
 if(serial!==hintSerial||game.fen()!==fen||!lan)return hint()
 const from=lan.slice(0,2) as Square,to=lan.slice(2,4) as Square
 let san=from+'–'+to
 try{san=new Chess(fen).move({from,to,promotion:lan[4]}).san}catch{}
 marks=[from,to]
 hintText='Hint: '+cast[game.get(from)?.type??'p']+' '+san+' ('+from+' to '+to+')'
 sound.play('chime');paint();hint()
}
function reset(){
 cpu?.cancel();cpu=undefined;pointer.clear();pending=undefined
 review=reviewGame=undefined;marks=[];hintSerial++
 selected=focus=undefined;anim.skip();game=new Chess();over='';alerted=false;flip=false;round=0
 premove=undefined;arrows=[];circles=[];greats=new Set()
 clearTimeout(unconfirmed);unconfirmed=undefined
}
function startLocal(opponent?:Computer){
 link?.leave();link=undefined;reset();cpu=opponent
 const time=timeControl();clock=time&&new Clock(time.base,time.inc)
 changeView();enter();dialog.close();sound.play('chime');refresh()
}
function invite(){
 if(!link){if(game.history().length&&!over){action('new');return}startOnline();return}
 modal('Private Game','<p id="online">Connecting…</p><input aria-label="Invitation link" id="url" readonly><div class="row">'+button('close','Back to Board')+button('copy','Copy Link',true)+'</div>'+
   '<label>Your name <input id="inviteName" maxlength="16" placeholder="Shown to your opponent" autocomplete="nickname"></label>')
 nameField('inviteName')
 updateInvite()
}
// A name field that saves as you leave it and tells the host.
function nameField(id:string,done?:()=>void){
 const input=el<HTMLInputElement>(id)
 input.value=preferences.name
 input.onchange=()=>{preferences.name=cleanName(input.value);input.value=preferences.name;save();if(link?.state)greet(link.state);refresh()}
 input.onkeydown=e=>{if(e.key==='Enter'){input.dispatchEvent(new Event('change'));done?.()}}
}
function updateInvite(){
 if(!el('url')||!link)return
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 el('online').textContent=link.issue||(link.state?.connected?'Your opponent is connected. Anyone else who opens this link can watch.':
   link.hosting?'Send this link to one friend. Your browser hosts the game, so keep this tab open until the game ends. The invitation expires after 10 minutes.':
   local?'This link works on this computer or through a separate tunnel to the same server. Keep this tab open.':'Share this link with one other player. Keep this tab open to retain your seat.')
 el<HTMLInputElement>('url').value=link.state?link.invite():''
}
// While the tab is in the background, the title flashes and a bell rings when the game needs you.
const title=document.title
let flashing:number|undefined
function alertTab(text:string){
 if(!document.hidden)return
 clearInterval(flashing)
 let on=false
 const flash=()=>{on=!on;document.title=on?'● '+text+' · '+title:title}
 flash();flashing=window.setInterval(flash,1000)
 sound.play('bell')
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return
 clearInterval(flashing);flashing=undefined;document.title=title
})
let prior:Snapshot|undefined
function notice(was:Snapshot|undefined,s:Snapshot){
 if(!was||s.watch)return
 const mine=(s.moves.length%2===0)===(s.seat==='w')
 if(was.round!==s.round)alertTab('Rematch started')
 else if(s.over&&!was.over)alertTab(s.over)
 else if(s.moves.length>was.moves.length&&mine&&!s.over)alertTab('Your move')
 else if(s.connected&&!was.connected)alertTab(s.moves.length?'Opponent is back':'Opponent joined')
 else if(s.offer&&s.offer!==s.seat&&was.offer!==s.offer)alertTab('Draw offered')
 else if(s.again&&s.again!==s.seat&&was.again!==s.again)alertTab('Rematch?')
}
// Tells the host your name and battlefield until its updates show them.
let helloAt=0,helloKey=''
function greet(s:Snapshot){
 if(s.watch||!link)return
 const name=preferences.name,theme=art.theme
 if((s.names?.[s.seat]??'')===name&&(s.themes?.[s.seat]??'')===theme)return
 const key=name+'|'+theme
 if(key===helloKey&&Date.now()-helloAt<4000)return
 helloKey=key;helloAt=Date.now()
 link.send({type:'hello',name,theme})
}
// Quick reactions appear as a speech bubble by the card of the player who sent them.
let heard:number|undefined,hush:Record<string,number>={}
function speak(said:Said){
 const near=flip?'b':'w',id=said.seat===near?'say-near':'say-far',bubble=el(id)
 bubble.textContent=REACTIONS[said.id];bubble.hidden=false
 bubble.classList.remove('pop');void bubble.offsetWidth;bubble.classList.add('pop')
 clearTimeout(hush[id]);hush[id]=window.setTimeout(()=>{bubble.hidden=true},3400)
 const mine=said.seat===link?.state?.seat
 sound.play(mine?'tap':'chime')
 if(!mine)alertTab(label(said.seat)+': '+REACTIONS[said.id])
}
function receive(s?:Snapshot){
 if(s){
   clockAt=Date.now()
   greet(s)
   if(heard===undefined)heard=s.said?.n??0
   else if(s.said&&s.said.n!==heard){heard=s.said.n;speak(s.said)}
   // Heartbeat snapshots repeat the same state; only the clocks need them.
   const key=JSON.stringify([s.round,s.moves.length,s.over,s.offer,s.again,s.connected,s.seat,!!s.waiting,!!s.away,s.names,s.themes,s.watchers,s.watch])
   if(key===lastKey){hint();ticks();updateInvite();return}
   lastKey=key
   notice(prior,s);prior=s
   if(round!==s.round){
     reset();round=s.round;changeView()
     if(dialog.open&&!el('url')&&!el('joinName'))dialog.close()
     for(const san of s.moves)game.move(san)
   }else{
     const local=game.history()
     const agree=local.slice(0,s.moves.length).every((san,i)=>san===s.moves[i])
     if(s.moves.length>=local.length){clearTimeout(unconfirmed);unconfirmed=undefined}
     if(s.moves.length>local.length||!agree){review=reviewGame=undefined;marks=[]}
     // A move shown ahead of the host stands while it waits for confirmation, unless the game ended first.
     if(!agree||local.length>s.moves.length&&(unconfirmed===undefined||s.over))resync(s)
     else for(const san of s.moves.slice(local.length)){
       if(anim.replay)anim.skip()
       selected=undefined;arrows=[];circles=[]
       animate(game.move(san),game.history().length-1)
     }
   }
   over=s.over
   if(s.connected&&el('url')&&dialog.open)dialog.close()
   if(el('again')&&dialog.open)endGame()
 }
 updateInvite();refresh()
}
async function startOnline(){
 if(location.protocol==='file:'){
   modal('Online Game','<p>Online play needs the game to be opened from a website, such as GitHub Pages, Vercel or the included Node server. A copy opened from disk plays on one device.</p>'+button('close','OK',true))
   return
 }
 link?.leave();link=undefined;reset();clock=undefined;lastKey='';prior=undefined;heard=undefined;enter()
 const time=timeControl()
 dialog.close();el('hint').textContent='Preparing an online table…'
 // Use the room server when this page has one; otherwise the browsers connect directly.
 const next=await roomServer()?new Link(receive,time):new PeerLink(receive,undefined,time)
 ;(link as Online|undefined)?.leave();link=next
 link.connect();invite()
}
// A player whose turn it is never waits for an animation: acting skips it.
function interrupt(){
 if(!anim.current)return true
 if(anim.replay)return false
 anim.skip();return true
}
// Online moves show at once instead of after a round trip to the host. The host's next
// update confirms them; a move it refuses, or never confirms, is taken back.
let unconfirmed:number|undefined
function resync(s:Snapshot){
 anim.skip();pointer.clear();selected=undefined
 const g=new Chess()
 for(const san of s.moves)g.move(san)
 game=g
}
function makeMove(choice:Choice){
 if(over||link&&blocked()||review!==undefined||!interrupt())return
 selected=undefined;marks=[];hintSerial++
 if(link){
   const move=validMove(game,choice)
   if(!move)return
   arrows=[];circles=[]
   animate(move,game.history().length-1)
   clearTimeout(unconfirmed)
   unconfirmed=window.setTimeout(()=>{
     unconfirmed=undefined
     const s=link?.state
     if(s&&s.moves.length<game.history().length){resync(s);refresh()}
   },6000)
   link.send({type:'move',choice})
   refresh()
 }
 else{
   const move=validMove(game,choice)
   if(move){
     arrows=[];circles=[]
     animate(move,game.history().length-1);over=result(game)
     const now=Date.now()
     if(clock){
       if(over)clock.pause(now)
       else if(game.history().length===1)clock.run(game.turn(),now)
       else clock.moved(move.color,now)
     }
     refresh()
   }
 }
}
function select(sq?:Square){
 if(!sq)return
 if(canPremove()&&!anim.replay){queue(sq);return}
 if(blocked()||over||!interrupt())return
 if(selected){
   const moves=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq)
   if(moves.length){
     const choice={from:selected,to:sq}
     if(moves[0].promotion){
       pending=choice
       modal('Promote Pawn',(['q','r','b','n'] as const).map(p=>button('promote'+p,cast[p])).join(''))
     }else makeMove(choice)
     return
   }
 }
 selected=selected!==sq&&game.get(sq)?.color===game.turn()?sq:undefined
 if(selected)sound.play('tap')
 paint();hint()
}
// The end of a game shows a summary: battles won, material, checks, Great Moves and the best fight.
function summary(){
 const moves=game.history({verbose:true}),t=themes.find(t=>t.id===art.theme)!
 const stat={w:{battles:0,material:0,checks:0,great:0},b:{battles:0,material:0,checks:0,great:0}}
 let best:{move:Move,ply:number}|undefined
 const gain=(m:Move)=>worth[m.captured!]*10-worth[m.piece]
 moves.forEach((m,ply)=>{
   const me=stat[m.color]
   if(m.captured){
     me.battles++;me.material+=worth[m.captured]
     if(!best||gain(m)>gain(best.move))best={move:m,ply}
   }
   if(/[+#]$/.test(m.san))me.checks++
   if(greats.has(ply))me.great++
 })
 const rows=[['Battles won','battles'],['Material taken','material'],['Checks','checks'],['Great Moves','great']] as const
 const table='<table class="summary"><tr><th></th><th>'+label('w')+'</th><th>'+label('b')+'</th></tr>'+
   rows.map(([name,key])=>'<tr><td>'+name+'</td><td>'+stat.w[key]+'</td><td>'+stat.b[key]+'</td></tr>').join('')+'</table>'
 const fight=best?'<p class="center best">Best battle: move '+Math.ceil((best.ply+1)/2)+', '+t.names[best.move.piece]+' defeats '+t.names[best.move.captured!]+(greats.has(best.ply)?' · Great Move':'')+'</p>':''
 const battles=stat.w.battles+stat.b.battles,great=stat.w.great+stat.b.great
 return {html:table+fight,best:best?.ply,battles,great,theme:t.name}
}
let bestPly:number|undefined,shareText=''
function endGame(){
 const watching=!!link?.state?.watch
 const again=link?.state?.again
 const note=again&&!watching?(again===link?.state?.seat?'Waiting for your opponent to accept the rematch…':'Your opponent wants a rematch.'):''
 const mine=watching?undefined:cpu?other(cpu.color):link?.state?.seat
 const title=over.startsWith('Draw')?'Draw':mine&&over.includes('wins')?(over.startsWith(side(mine))?'Victory':'Defeat'):over.includes('checkmate')?'Checkmate':'Game Over'
 const moves=Math.ceil(game.history().length/2)
 const sum=summary()
 bestPly=sum.best
 shareText=(title==='Victory'?'I won':title==='Defeat'?'I lost':'')+(title==='Victory'||title==='Defeat'?': ':'')+over+' in '+moves+' move'+(moves===1?'':'s')+' on the '+sum.theme+' battlefield · '+sum.battles+' battle'+(sum.battles===1?'':'s')+(sum.great?' · '+sum.great+' Great Move'+(sum.great===1?'':'s'):'')+'.'
 modal(title,'<h3 id="again">'+over+'</h3><p class="center">'+moves+' move'+(moves===1?'':'s')+' played'+(note?'<br>'+note:'')+'</p>'+sum.html+
   '<div class="row">'+(bestPly!==undefined&&anim.speed?button('replayBest','Replay Best Battle'):'')+button('share',icon('share')+'Share')+button('copyPgn','Copy PGN')+'</div><p class="center" id="shared" role="status"></p>'+
   '<div class="row">'+button('close','Review Board')+button('new','New Game')+(watching?'':button('rematch',again&&again===link?.state?.seat?'Waiting…':'Rematch',true))+'</div>')
}
async function share(){
 const url=location.protocol==='file:'?'':location.origin+location.pathname
 const text='CHESS · '+shareText
 try{
   if(navigator.share){await navigator.share({title:'CHESS',text,url:url||undefined});return}
   await navigator.clipboard.writeText(text+(url?' '+url:''))
   el('shared').textContent='Copied to the clipboard.'
 }catch(e){if((e as Error).name!=='AbortError')el('shared').textContent=text}
}
function action(id:string){
 if(id.startsWith('theme-')){void chooseTheme(id.slice(6) as ThemeId);return}
 if(id.startsWith('say-')){
   el('reacts').hidden=true
   if(link?.state&&!link.state.watch)link.send({type:'react',id:Number(id.slice(4))})
   return
 }
 if(id.startsWith('promote')&&pending){dialog.close();makeMove({...pending,promotion:id.slice(-1)});pending=undefined;return}
 switch(id){
 case 'close':dialog.close();break
 case 'share':void share();break
 case 'replayBest':if(bestPly!==undefined){dialog.close();replay(bestPly)}break
 case 'talk':{const box=el('reacts');box.hidden=!box.hidden;document.querySelector('.talk')?.setAttribute('aria-expanded',String(!box.hidden));if(!box.hidden)box.querySelector('button')?.focus();break}
 case 'joinGo':
   preferences.name=cleanName(el<HTMLInputElement>('joinName').value);save()
   dialog.close();if(link?.state)greet(link.state);refresh();break
 case 'new':
   modal('New Game',(game.history().length&&!over?'<p class="center">The current game will end.</p>':'')+
     '<label>Battlefield <select id="themePick">'+themeOptions()+'</select></label>'+
     '<canvas id="armyPreview" aria-label="Army preview"></canvas>'+
     '<label>Clock <select id="clockPick"><option value="off">No clock</option><option value="3+2">3 min + 2 s</option><option value="5+0">5 min</option><option value="10+0">10 min</option><option value="15+10">15 min + 10 s</option></select></label>'+
     button('computer','Play Computer',true)+button('local','Two Players on This Device')+(location.protocol!=='file:'?button('online','Create Online Game'):'')+button('close','Cancel'))
   {const pick=el<HTMLSelectElement>('clockPick');pick.value=preferences.clock;pick.onchange=()=>{preferences.clock=pick.value;save()}}
   {
     const pick=el<HTMLSelectElement>('themePick')
     const preview=el<HTMLCanvasElement>('armyPreview')
     pick.value=art.theme;lineup(preview,art.theme)
     pick.onchange=()=>{
       const id=pick.value as ThemeId
       lineup(preview,id);void chooseTheme(id)
     }
   }
   break
 case 'home':
   if(clock&&!link)clock.pause(Date.now())
   home=true;document.body.classList.add('title');pointer.clear();break
 case 'resume':enter();changeView();refresh();break
 case 'hint':void showHint();break
 case 'copyPgn':copyPgn();break
 case 'savePgn':savePgn();break
 case 'first':goto(0);break
 case 'prev':goto((review??game.history().length)-1);break
 case 'next':if(review!==undefined)goto(review+1);break
 case 'last':goto();break
 case 'settings':settings(sound,view,speed,applySettings);break
 case 'computer':computerSetup();break
 case 'solo':startLocal(new Computer(el<HTMLSelectElement>('army').value as 'w'|'b',preferences.elo));break
 case 'local':startLocal();break
 case 'online':startOnline();break
 case 'invite':invite();break
 case 'copy':{
   const url=el<HTMLInputElement>('url');url.select()
   if(url.value)void navigator.clipboard?.writeText(url.value).then(()=>{el('online').textContent='Link copied.'}).catch(()=>{el('online').textContent='Copy the selected invitation link.'})
   break
 }
 case 'undo':
   if(link){modal('Online Game','<p>Undo is available in local games.</p>'+button('close','OK'));break}
   if(review!==undefined)goto()
   anim.skip();cpu?.cancel();marks=[];hintSerial++;premove=undefined
   if(!game.history().length||cpu&&game.history().length===1&&cpu.color==='w')break
   game.undo();if(cpu&&game.turn()===cpu.color)game.undo()
   for(const ply of greats)if(ply>=game.history().length)greats.delete(ply)
   if(clock){if(game.history().length)clock.run(game.turn(),Date.now());else clock.pause(Date.now())}
   selected=focus=undefined;over='';alerted=false;sound.play('step');refresh();break
 case 'resign':case 'draw':{
   if(over){endGame();break}
   if(link&&(!link.state?.connected||link.issue)){invite();break}
   if(cpu&&id==='draw'){modal('Draw','<p>Computer games use automatic draws for repetition, insufficient material, stalemate and the fifty-move rule.</p>'+button('close','OK'));break}
   const draw=id==='draw',offer=link?.state?.offer
   const label=!draw?'Resign':!link?'Agree to Draw':offer===link.state?.seat?'Withdraw Offer':offer?'Accept Draw':'Offer Draw'
   modal(draw?'Draw':'Resign','<p>'+(draw?(link?'Draw by mutual agreement.':'Do both players agree to a draw?'):side(cpu?other(cpu.color):link?.state?.seat??game.turn())+' will concede the game.')+'</p><div class="row">'+button('close','Cancel')+(offer&&offer!==link?.state?.seat&&draw?button('decline','Decline'):'')+button(draw?(offer&&offer===link?.state?.seat?'decline':'agree'):'concede',label,true)+'</div>')
   break
 }
 case 'decline':case 'concede':case 'agree':
   dialog.close()
   if(link)link.send({type:id==='decline'?'decline':id==='agree'?'draw':'resign'})
   else{over=id==='agree'?'Draw by agreement':side(cpu?.color??other(game.turn()))+' wins by resignation';refresh()}
   break
 case 'rematch':if(link?.state?.watch){action('new');break}
   if(link){link.send({type:'rematch'});endGame()}else startLocal(cpu?new Computer(other(cpu.color),cpu.elo):undefined);break
 case 'replay':replay(game.history().length-1);break
 case 'boardOnly':{
   const only=document.body.classList.toggle('boardOnly')
   document.querySelector('[data-action="boardOnly"]')!.textContent=only?'Show Sidebar':'Board Only'
   refresh()
   break
 }
 case 'camera':
   view.selectedIndex=(view.selectedIndex+1)%view.options.length
   view.dispatchEvent(new Event('change'));sound.play('tap');break
 case 'skip':anim.skip();hint();break
 case 'speed':speed.focus();try{speed.showPicker()}catch{}break
 case 'sound':preferences.enabled=sound.enabled=!sound.enabled;save();sound.adjust();sound.unlock();sound.play('chime');refresh();break
 case 'zoom':modal('Fullscreen','<p>Use your browser’s fullscreen control on this device.</p>'+button('close','OK'));break
 case 'full':if(document.fullscreenElement)void document.exitFullscreen()
   else if(document.fullscreenEnabled)void document.documentElement.requestFullscreen().catch(()=>action('zoom'))
   else action('zoom');break
 case 'crt':document.body.classList.toggle('crt');break
 case 'theater':theater(art,sound,themeOptions(),id=>chooseTheme(id));break
 case 'themes':
   modal('Battlefields','<div class="themes">'+themes.map(t=>'<button data-action="theme-'+t.id+'" class="theme'+(t.id===art.theme?' active':'')+'"><canvas id="preview-'+t.id+'" aria-hidden="true"></canvas><strong>'+t.name+'</strong><small>'+t.blurb+'</small><small class="cast">'+(['p','n','b','r','q','k'] as const).map(r=>t.names[r]).join(' · ')+'</small></button>').join('')+'</div><small>Each battlefield has its own armies, scenery, battle effects and sounds. Online, each player sees the battlefield they choose.</small>'+button('close','Done',true),true)
   for(const t of themes)lineup(el<HTMLCanvasElement>('preview-'+t.id),t.id)
   break
 case 'about':modal('About CHESS','<img style="margin:auto;filter:invert(1)" src="'+import.meta.env.BASE_URL+'crest.png" alt=""><h3>CHESS</h3><p>An original game of medieval chess. Visit the Battle Theater to see all 180 encounters, including exhibition duels against kings.</p><small>Stockfish 18 Lite · GPLv3 · <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Engine source</a></small>'+button('theater','Battle Theater')+button('close','OK'));break
 case 'help':{
   const keys=[['Click / drag','Move a piece'],['Right-drag','Draw an arrow · right-click circles a square'],['Move on their turn','Queue a premove'],['Arrows + Enter','Move with the keyboard'],['Esc','Clear selection or leave review'],['Space','Skip the animation'],['V','Cycle views · hold to peek'],['H','Show a hint'],['U','Undo'],['[ ]','Step through moves'],['Home / End','First move / back to the game'],['?','This help']]
   modal('How to Play','<p>Play the computer, take turns on one device or invite a friend online. White moves first. Every capture becomes a battle.</p><p>Try e2–e4, d7–d5, then e4 takes d5 to see one.</p><table class="keys">'+keys.map(([k,v])=>'<tr><td><kbd>'+k+'</kbd></td><td>'+v+'</td></tr>').join('')+'</table><p>Click a move in the history to see that position and replay it. Your game is saved in this browser, so you can close the tab and resume later.</p>'+button('close','OK',true));break
 }
 }
}
document.addEventListener('pointerdown',()=>sound.unlock())
document.addEventListener('click',e=>{
 const target=(e.target as Element).closest('button')
 if(!target?.closest('#reacts')&&target?.dataset.action!=='talk')el('reacts').hidden=true
 closeMenus(target??undefined)
 if(target?.dataset.action&&!["sound","skip"].includes(target.dataset.action))sound.play("tap")
 if(target?.dataset.action)action(target===el('new')&&over?'rematch':target.dataset.action)
})
function replay(ply:number){
 const move=game.history({verbose:true})[ply]
 if(!move)return
 goto(ply+1)
 if(anim.speed===0)return
 animate(move);anim.replay=true;hint()
}
el('log').onclick=e=>{
 const ply=(e.target as HTMLElement).dataset.ply
 if(ply!==undefined)replay(+ply)
}
const pointer=controls(canvas,()=>{
 if(anim.replay)return
 if(canPremove()){const g=future();return g?{game:g,flip,selected,camera}:undefined}
 if(blocked()||over)return
 return {game,flip,selected,camera}
},sq=>{
 focus=undefined;select(sq)
})
let drawFrom:Square|undefined
const hitAt=(e:PointerEvent)=>{const b=canvas.getBoundingClientRect();return camera.hit((e.clientX-b.left)*544/b.width,(e.clientY-b.top)*544/b.width,flip)}
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('pointerdown',e=>{
 if(e.button===2){drawFrom=hitAt(e);return}
 if(e.button===0&&(arrows.length||circles.length)){arrows=[];circles=[];paint()}
})
canvas.addEventListener('pointerup',e=>{
 if(e.button!==2||!drawFrom)return
 const from=drawFrom,to=hitAt(e);drawFrom=undefined
 if(!to)return
 if(to===from)circles=circles.includes(to)?circles.filter(s=>s!==to):[...circles,to]
 else{const i=arrows.findIndex(([a,b])=>a===from&&b===to);if(i>=0)arrows.splice(i,1);else arrows.push([from,to])}
 sound.play('tap');paint()
})
let held:number|undefined,peeking=false
function release(cycle=false){
 if(held===undefined)return
 clearTimeout(held);held=undefined
 if(peeking){peeking=false;changeView()}
 else if(cycle&&!home&&!dialog.open)action('camera')
}
window.addEventListener('blur',()=>release())
document.addEventListener('keyup',e=>{if(e.code==='KeyV')release(true)})
document.addEventListener('keydown',e=>{
 sound.unlock()
 if(dialog.open)return
 if(home){
   const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('#titleMenu button:not([hidden])'))
   const ix=buttons.indexOf(document.activeElement as HTMLButtonElement)
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();buttons[(Math.max(0,ix)+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length].focus()
   }else if(e.key==='Enter'&&!(document.activeElement instanceof HTMLButtonElement)){e.preventDefault();buttons[0].click()}
   return
 }
 if(e.code==='KeyV'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   if(!e.repeat)held=window.setTimeout(()=>{peeking=true;changeView(true)},220)
   return
 }
 if((e.target as HTMLElement).dataset?.ply&&e.key==='Enter'){replay(Number((e.target as HTMLElement).dataset.ply));return}
 if(e.key==='Escape'){
   if(review!==undefined&&!selected){goto();return}
   pointer.clear();selected=focus=undefined;premove=undefined;arrows=[];circles=[];el('reacts').hidden=true;paint();hint();closeMenus();return
 }
 const typing=e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement
 const shortcuts:Record<string,string>={u:'undo',U:'undo',h:'hint',H:'hint','?':'help','[':'prev',']':'next',Home:'first',End:'last'}
 if(!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&shortcuts[e.key]){e.preventDefault();action(shortcuts[e.key]);return}
 if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLButtonElement&&!anim.current)return
 if(e.code==='Space'){e.preventDefault();action('skip');return}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.key))return
 e.preventDefault();canvas.focus()
 const {col,row}=camera.point(focus??square(4,game.turn()===(flip?'b':'w')?6:1,flip),flip)
 const clamp=(n:number)=>Math.min(7,Math.max(0,n))
 focus=square(clamp(col+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')),clamp(row+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')),flip)
 if(e.key==='Enter'){select(focus);return}
 const p=game.get(focus)
 el('hint').textContent=focus+' '+(p?side(p.color)+' '+cast[p.type]:'empty')+(selected?' · '+selected+' selected':'')
})
function applySettings(){
 sound.setAmbience(preferences.ambience)
 if(link?.state)greet(link.state)
 cards(shown())
 document.body.classList.toggle('crt',preferences.crt)
 document.body.classList.toggle('mono',!preferences.color)
 document.body.classList.toggle('still',!anim.speed)
 setColor(preferences.color)
 if(!preferences.battles&&anim.current?.score)action('skip')
 if(!preferences.highlights)for(const clip of anim.queue)if(!clip.mate)clip.epic=false
 if(!home)paint()
}
speed.onchange=()=>{preferences.speed=speed.value;if(+speed.value)preferences.rate=speed.value;save();anim.speed=Number(speed.value);if(!anim.speed)action('skip');applySettings();speed.blur()}
speed.value=preferences.speed;anim.speed=Number(speed.value)
if(location.protocol==='file:'||!location.hash)restore()
view.value=preferences.view;changeView()
sound.volume=preferences.volume;sound.enabled=preferences.enabled
applySettings()
el('reacts').innerHTML=REACTIONS.map((r,i)=>button('say-'+i,r)).join('')
if(location.protocol!=='file:'&&location.hash){
 enter();link=isPeerInvite(location.hash)?new PeerLink(receive,location.hash.slice(3)):new Link(receive);link.connect()
 // A first-time guest is asked for a name to show their opponent.
 if(!preferences.name){
   modal('Join Game','<p class="center">You have been invited to a game of CHESS.</p><label>Your name <input id="joinName" maxlength="16" placeholder="Shown to your opponent" autocomplete="nickname"></label>'+button('joinGo','Join',true))
   nameField('joinName',()=>action('joinGo'))
 }
}
refresh()
let last=performance.now(),previous:Move|undefined,prevFrame=-1
function render(time:number){
 if(home){last=time;return}
 const step=Math.min(140,time-last);last=time
 if(time>=freeze)anim.advance(step)
 if(clock&&!link&&!over){
   const flag=clock.flagged(Date.now())
   if(flag){clock.pause(Date.now());over=timeout(game,flag);cpu?.cancel();refresh()}
   else if(anim.current&&!anim.replay)clock.hold(Date.now())
 }
 ticks()
 if(cpu&&!over&&cpu.color===game.turn()&&!dialog.open){
   cpu.think(game)
   if(!anim.current&&review===undefined){
     const choice=cpu.take()
     if(choice)makeMove(choice)
   }
 }
 playPremove()
 const m=anim.current?.move,f=anim.frame
 if(m!==previous)hint()
 const c=anim.current,finale=c?.mate&&f>=c.end
 const moment=el('moment')
 const title=finale?'Checkmate':c?.epic&&c.score&&f>=c.steps&&!c.mate?'Great Move':''
 if(title!==moment.textContent){
   moment.hidden=!title;moment.textContent=title
   if(title)sound.fanfare(!!finale)
   if(finale)impact(time,true)
 }
 if(m&&m!==previous&&m.san.endsWith('+'))sound.play('bell')
 paint(time,cue=>{
   if((previous!==m||prevFrame!==f)&&!dialog.open){
     sound.play(cue)
     if(c?.score&&blows.has(cue))impact(time,cue==='grunt'||cue==='shing')
   }
 })
 if(over&&!m&&!alerted&&!dialog.open){alerted=true;if(!game.isCheckmate()||!anim.speed)sound.play('win');endGame()}
 previous=m;prevFrame=f
}
// Hits land with a short freeze of the action and, if enabled, a shake of the board.
const blows=new Set(['clash','rumble','thump','boom','grunt','shing'])
function impact(time:number,big=false){
 freeze=time+(big?150:70)
 if(!preferences.shake||!anim.speed)return
 const stage=el('boardStage')
 stage.classList.remove('shake','quake');void stage.offsetWidth;stage.classList.add(big?'quake':'shake')
 if(big)navigator.vibrate?.(35)
}
function loop(time:number){
 if(pointer.drag||time-last>=(anim.current?20:50))render(time)
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
render(last)
