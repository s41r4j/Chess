import {Chess,type Square,type Move} from 'chess.js'
import {assets,isTheme,landUrl,useTheme} from './assets'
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
import {RES} from './characters'
import {Link,roomServer,type Online} from './network'
import {PeerLink,isPeerInvite} from './peer'
import {Clock,GRACE,timeout,type TimeControl} from './match'
import {result,side,other,validMove,type Choice,type Snapshot} from './rules'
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
const shown=()=>reviewGame??game
const art=await assets(isTheme(preferences.theme)?preferences.theme:'medieval')
sound.voice=art.theme
el('themeName').textContent=themes.find(t=>t.id===art.theme)!.name
// Swaps the whole army, battlefield and sound set. Purely local: an opponent online keeps their own.
async function chooseTheme(id:ThemeId){
 if(id===art.theme)return
 await useTheme(art,id)
 preferences.theme=sound.voice=id;save()
 for(const b of document.querySelectorAll<HTMLElement>('[data-action^="theme-"]'))b.classList.toggle('active',b.dataset.action==='theme-'+id)
 const pick=document.getElementById('themePick') as HTMLSelectElement|null
 if(pick)pick.value=id
 el('themeName').textContent=themes.find(t=>t.id===id)!.name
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
 if(!home)paint()
}
view.onchange=()=>{
 preferences.view=view.value;save();changeView();view.blur()
}
function paint(time=performance.now(),cue:(name:import('./audio').Cue)=>void=()=>{}){
 board(ctx,art,shown(),anim,anim.speed?Math.floor(time/100):0,flip,selected,focus,cue,pointer.drag,camera,marks)
}
function animate(move:Move){
 const c=anim.add(move)
 if(!c){sound.play(move.captured?'clash':'step');return}
 if(c.score&&!c.mate&&preferences.highlights)void outstanding(move).then(yes=>c.epic=yes)
}
const blocked=()=>review!==undefined||cpu?.color===game.turn()||!!link&&(!!link.issue||!link.state?.connected||link.state.seat!==game.turn())
function hint(){
 const state=link?.state
 let msg=''
 if(anim.current)msg=(anim.replay?'Replay · ':'')+(anim.current.score?.[0]??side(anim.current.move.color)+' moves '+anim.current.move.san)
 else if(review!==undefined)msg='Reviewing move '+Math.ceil(review/2)+(review?(review%2?' (White)':' (Black)'):' · start')+' · ] next · End returns to the game'
 else if(!over&&cpu?.color===game.turn())msg='Computer is thinking…'
 else if(link?.issue)msg=link.issue
 else if(over)msg=over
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
 el('mode').textContent=link?'Online Game'+(state?' — You play '+side(state.seat):''):cpu?'You play '+side(other(cpu.color))+' · '+(cpu.backup?'Backup opponent':cpu.elo?'Stockfish '+cpu.elo:'Beginner'):'Local Game'
 el('invite').hidden=!link||!!state?.connected
 el('speaker').innerHTML=icon(sound.enabled?'sound':'mute')
 el('speaker').setAttribute('aria-pressed',String(sound.enabled))
 const live=shown()
 el('status').innerHTML=over?icon('flag')+'Game over':icon(live.turn()==='w'?'white':'shield')+side(live.turn())+' to move'+(live.inCheck()?' · Check!':'')
 el('status').classList.toggle('check',!over&&live.inCheck())
 el('new').innerHTML=icon('flag')+(over?'Rematch':'New Game')
 const moves=game.history(),log=el('log'),now=(review??moves.length)-1
 const entry=(i:number)=>moves[i]?'<span role="button" tabindex="0" data-ply="'+i+'" title="Show and replay '+moves[i]+'"'+(i===now&&review!==undefined?' class="now" aria-current="step"':'')+'>'+moves[i]+'</span>':'<span></span>'
 log.innerHTML=''
 for(let i=0;i<moves.length;i+=2)log.insertAdjacentHTML('beforeend','<div><span>'+(i/2+1)+'</span>'+entry(i)+entry(i+1)+'</div>')
 if(review===undefined)log.scrollTop=log.scrollHeight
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
 el('drawButton').hidden=!!cpu||!!over
 el('resignButton').hidden=!!over
 tray(live)
 store()
 hint()
}
const worth={p:1,n:3,b:3,r:5,q:9,k:0}
// Captured pieces are the difference from a full army. Promotions can hide a lost pawn,
// as on most chess sites.
function tray(position:Chess){
 const left={w:{p:0,n:0,b:0,r:0,q:0,k:0},b:{p:0,n:0,b:0,r:0,q:0,k:0}}
 let balance=0
 for(const p of position.board().flat())if(p){left[p.color][p.type]++;balance+=(p.color==='w'?1:-1)*worth[p.type]}
 const full={p:8,n:2,b:2,r:2,q:1}
 const row=(c:'w'|'b')=>{
   const foe=left[other(c)]
   const taken=(['q','r','b','n','p'] as const).flatMap(t=>Array(Math.max(0,full[t]-foe[t])).fill(figure(t))).join('')
   const lead=c==='w'?balance:-balance
   return '<div class="taken" title="Captured by '+side(c)+'">'+icon(c==='w'?'white':'shield')+'<span>'+(taken||'<em>—</em>')+'</span>'+(lead>0?'<b>+'+lead+'</b>':'')+(clockView()?'<time id="clock-'+c+'"></time>':'')+'</div>'
 }
 el('tray').innerHTML=row('w')+row('b')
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
     const left=v[c]-(v.turn===c?passed:0),text=mmss(left)
     if(t.textContent!==text)t.textContent=text
     t.classList.toggle('run',v.turn===c&&!over)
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
function names(c:'w'|'b'){
 if(cpu)return cpu.color===c?(cpu.elo?'Stockfish '+cpu.elo:'Computer'):'Player'
 if(link)return link.state?.seat===c?'You':'Opponent'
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
}
function startLocal(opponent?:Computer){
 link?.leave();link=undefined;reset();cpu=opponent
 const time=timeControl();clock=time&&new Clock(time.base,time.inc)
 changeView();enter();dialog.close();sound.play('chime');refresh()
}
function invite(){
 if(!link){if(game.history().length&&!over){action('new');return}startOnline();return}
 modal('Private Game','<p id="online">Connecting…</p><input aria-label="Invitation link" id="url" readonly><div class="row">'+button('close','Back to Board')+button('copy','Copy Link',true)+'</div>')
 updateInvite()
}
function updateInvite(){
 if(!el('url')||!link)return
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 el('online').textContent=link.issue||(link.state?.connected?'Your opponent is connected.':
   link.hosting?'Send this link to one friend. Your browser hosts the game, so keep this tab open until the game ends. The invitation expires after 10 minutes.':
   local?'This link works on this computer or through a separate tunnel to the same server. Keep this tab open.':'Share this link with one other player. Keep this tab open to retain your seat.')
 el<HTMLInputElement>('url').value=link.state?link.invite():''
}
function receive(s?:Snapshot){
 if(s){
   clockAt=Date.now()
   // Heartbeat snapshots repeat the same state; only the clocks need them.
   const key=JSON.stringify([s.round,s.moves.length,s.over,s.offer,s.again,s.connected,s.seat,!!s.waiting,!!s.away])
   if(key===lastKey){hint();ticks();updateInvite();return}
   lastKey=key
   if(round!==s.round){
     reset();round=s.round;changeView()
     if(dialog.open&&!el('url'))dialog.close()
     for(const san of s.moves)game.move(san)
   }else{
     if(s.moves.length>game.history().length){review=reviewGame=undefined;marks=[]}
     for(const san of s.moves.slice(game.history().length)){
       if(anim.replay)anim.skip()
       selected=undefined
       animate(game.move(san))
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
 link?.leave();link=undefined;reset();clock=undefined;lastKey='';enter()
 const time=timeControl()
 dialog.close();el('hint').textContent='Preparing an online table…'
 // Use the room server when this page has one; otherwise the browsers connect directly.
 const next=await roomServer()?new Link(receive,time):new PeerLink(receive,undefined,time)
 ;(link as Online|undefined)?.leave();link=next
 link.connect();invite()
}
function makeMove(choice:Choice){
 if(over||anim.current||link&&blocked()||review!==undefined)return
 selected=undefined;marks=[];hintSerial++
 if(link)link.send({type:'move',choice})
 else{
   const move=validMove(game,choice)
   if(move){
     animate(move);over=result(game)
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
 if(!sq||blocked()||over||anim.current)return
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
function endGame(){
 const again=link?.state?.again
 const note=again?(again===link?.state?.seat?'Waiting for your opponent to accept the rematch…':'Your opponent wants a rematch.'):''
 const mine=cpu?other(cpu.color):link?.state?.seat
 const title=over.startsWith('Draw')?'Draw':mine&&over.includes('wins')?(over.startsWith(side(mine))?'Victory':'Defeat'):over.includes('checkmate')?'Checkmate':'Game Over'
 const moves=Math.ceil(game.history().length/2)
 modal(title,'<h3 id="again">'+over+'</h3><p class="center">'+moves+' move'+(moves===1?'':'s')+' played'+(note?'<br>'+note:'')+'</p><div class="row">'+button('close','Review Board')+button('copyPgn','Copy PGN')+button('new','New Game')+button('rematch',again&&again===link?.state?.seat?'Waiting…':'Rematch',true)+'</div>')
}
function action(id:string){
 if(id.startsWith('theme-')){void chooseTheme(id.slice(6) as ThemeId);return}
 if(id.startsWith('promote')&&pending){dialog.close();makeMove({...pending,promotion:id.slice(-1)});pending=undefined;return}
 switch(id){
 case 'close':dialog.close();break
 case 'new':
   modal('New Game',(game.history().length&&!over?'<p class="center">The current game will end.</p>':'')+
     '<label>Battlefield <select id="themePick">'+themeOptions()+'</select></label>'+
     '<label>Clock <select id="clockPick"><option value="off">No clock</option><option value="3+2">3 min + 2 s</option><option value="5+0">5 min</option><option value="10+0">10 min</option><option value="15+10">15 min + 10 s</option></select></label>'+
     button('computer','Play Computer',true)+button('local','Two Players on This Device')+(location.protocol!=='file:'?button('online','Create Online Game'):'')+button('close','Cancel'))
   {const pick=el<HTMLSelectElement>('clockPick');pick.value=preferences.clock;pick.onchange=()=>{preferences.clock=pick.value;save()}}
   {const pick=el<HTMLSelectElement>('themePick');pick.value=art.theme;pick.onchange=()=>void chooseTheme(pick.value as ThemeId)}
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
 case 'settings':settings(sound,view,speed);break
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
   anim.skip();cpu?.cancel();marks=[];hintSerial++
   if(!game.history().length||cpu&&game.history().length===1&&cpu.color==='w')break
   game.undo();if(cpu&&game.turn()===cpu.color)game.undo()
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
 case 'rematch':if(link){link.send({type:'rematch'});endGame()}else startLocal(cpu?new Computer(other(cpu.color),cpu.elo):undefined);break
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
   modal('Battlefields','<div class="themes">'+themes.map(t=>'<button data-action="theme-'+t.id+'" class="theme'+(t.id===art.theme?' active':'')+'"><img src="'+landUrl(t.id)+'" alt=""><strong>'+t.name+'</strong><small>'+t.blurb+'</small><small class="cast">'+(['p','n','b','r','q','k'] as const).map(r=>t.names[r]).join(' · ')+'</small></button>').join('')+'</div><small>Each battlefield has its own armies, scenery, battle effects and sounds. Online, each player sees the battlefield they choose.</small>'+button('close','Done',true),true);break
 case 'about':modal('About CHESS','<img style="margin:auto;filter:invert(1)" src="'+import.meta.env.BASE_URL+'crest.png" alt=""><h3>CHESS</h3><p>An original game of medieval chess. Visit the Battle Theater to see all 36 encounters, including exhibition duels against kings.</p><small>Stockfish 18 Lite · GPLv3 · <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Engine source</a></small>'+button('theater','Battle Theater')+button('close','OK'));break
 case 'help':{
   const keys=[['Click / drag','Move a piece'],['Arrows + Enter','Move with the keyboard'],['Esc','Clear selection or leave review'],['Space','Skip the animation'],['V','Cycle views · hold to peek'],['H','Show a hint'],['U','Undo'],['[ ]','Step through moves'],['Home / End','First move / back to the game'],['?','This help']]
   modal('How to Play','<p>Play the computer, take turns on one device or invite a friend online. White moves first. Every capture becomes a battle.</p><p>Try e2–e4, d7–d5, then e4 takes d5 to see one.</p><table class="keys">'+keys.map(([k,v])=>'<tr><td><kbd>'+k+'</kbd></td><td>'+v+'</td></tr>').join('')+'</table><p>Click a move in the history to see that position and replay it. Your game is saved in this browser, so you can close the tab and resume later.</p>'+button('close','OK',true));break
 }
 }
}
document.addEventListener('pointerdown',()=>sound.unlock())
document.addEventListener('click',e=>{
 const target=(e.target as Element).closest('button')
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
 if(blocked()||over)return
 if(anim.current?.score)return
 return {game,flip,selected,camera}
},sq=>{
 if(anim.current&&!anim.current.score)anim.skip()
 focus=undefined;select(sq)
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
   pointer.clear();selected=focus=undefined;hint();closeMenus();return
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
speed.onchange=()=>{preferences.speed=speed.value;save();anim.speed=Number(speed.value);if(!anim.speed)action('skip');speed.blur()}
speed.value=preferences.speed;anim.speed=Number(speed.value)
if(location.protocol==='file:'||!location.hash)restore()
view.value=preferences.view;changeView()
sound.volume=preferences.volume;sound.enabled=preferences.enabled
document.body.classList.toggle('crt',preferences.crt)
if(location.protocol!=='file:'&&location.hash){enter();link=isPeerInvite(location.hash)?new PeerLink(receive,location.hash.slice(3)):new Link(receive);link.connect()}
refresh()
let last=performance.now(),previous:Move|undefined,prevFrame=-1
function render(time:number){
 if(home){last=time;return}
 anim.advance(Math.min(140,time-last));last=time
 if(clock&&!link&&!over){
   const flag=clock.flagged(Date.now())
   if(flag){clock.pause(Date.now());over=timeout(game,flag);cpu?.cancel();refresh()}
 }
 ticks()
 if(cpu&&!over&&cpu.color===game.turn()&&!dialog.open){
   cpu.think(game)
   if(!anim.current&&review===undefined){
     const choice=cpu.take()
     if(choice)makeMove(choice)
   }
 }
 const m=anim.current?.move,f=anim.frame
 if(m!==previous)hint()
 const c=anim.current,finale=c?.mate&&f>=c.end
 const moment=el('moment')
 const title=finale?'Checkmate':c?.epic&&c.score&&f>=c.steps&&!c.mate?'Great Move':''
 if(title!==moment.textContent){
   moment.hidden=!title;moment.textContent=title
   if(title)sound.fanfare(!!finale)
 }
 if(m&&m!==previous&&m.san.endsWith('+'))sound.play('bell')
 paint(time,cue=>{
   if((previous!==m||prevFrame!==f)&&!dialog.open)sound.play(cue)
 })
 if(over&&!m&&!alerted&&!dialog.open){alerted=true;if(!game.isCheckmate()||!anim.speed)sound.play('win');endGame()}
 previous=m;prevFrame=f
}
function loop(time:number){
 if(pointer.drag||time-last>=(anim.current?20:50))render(time)
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
render(last)
