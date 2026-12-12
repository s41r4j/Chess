import {Chess,type Square,type Move} from 'chess.js'
import {assets} from './assets'
import {Timeline} from './animation'
import {Sound} from './audio'
import {board} from './board'
import {cast} from './catalog'
import {Computer} from './computer'
import {controls} from './pointer'
import {settings,computerSetup,preferences,save} from './settings'
import {outstanding} from './engine'
import {perspective,overhead,square} from './geometry'
import {Link} from './network'
import {result,side,other,validMove,type Choice,type Snapshot} from './rules'
import {theater} from './theater'
import {button,closeMenus,dialog,el,icon,menu,modal} from './ui'

const sound=new Sound(),anim=new Timeline()
const canvas=el<HTMLCanvasElement>('board'),ctx=canvas.getContext('2d')!
ctx.imageSmoothingEnabled=false
const speed=el<HTMLSelectElement>('speed')
let game=new Chess(),over='',flip=false,selected:Square|undefined,focus:Square|undefined
let cpu:Computer|undefined
let link:Link|undefined,round=0,pending:Choice|undefined,alerted=false
const art=await assets()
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
 el('resume').hidden=false
 paint()
}
function changeView(peek=false){
 pointer.clear()
 camera=view.value.startsWith('top')||view.value==='reverse'?overhead:perspective
 const height=camera.top?468:396
 if(canvas.height!==height){
   canvas.height=height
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
 board(ctx,art,game,anim,anim.speed?Math.floor(time/100):0,flip,selected,focus,cue,pointer.drag,camera)
}
function animate(move:Move){
 const c=anim.add(move)
 if(!c){sound.play(move.captured?'clash':'step');return}
 if(c.score&&!c.mate&&preferences.highlights)void outstanding(move).then(yes=>c.epic=yes)
}
const blocked=()=>cpu?.color===game.turn()||!!link&&(!!link.issue||!link.state?.connected||link.state.seat!==game.turn())
function hint(){
 const state=link?.state
 let msg=''
 if(anim.current)msg=(anim.replay?'Replay · ':'')+(anim.current.score?.[0]??side(anim.current.move.color)+' moves '+anim.current.move.san)
 else if(!over&&cpu?.color===game.turn())msg='Computer is thinking…'
 else if(link?.issue)msg=link.issue
 else if(over)msg=over
 else if(link&&!state?.connected)msg='Waiting for your opponent…'
 else if(state?.offer)msg=state.offer===state.seat?'Draw offered':'Opponent offers a draw. Open Game → Draw.'
 else if(blocked())msg='Waiting for '+side(game.turn())+' to move.'
 else if(selected){
   const count=new Set(game.moves({square:selected,verbose:true}).map(m=>m.to)).size
   msg=cast[game.get(selected)!.type]+' on '+selected+(count?' · '+count+' legal '+(count===1?'move':'moves'):' has no legal moves.')
 }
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
 el('status').innerHTML=over?'Game over':icon(game.turn()==='w'?'white':'shield')+side(game.turn())+' to move'
 el('new').innerHTML=icon('flag')+(over?'Rematch':'New Game')
 const moves=game.history(),log=el('log')
 const entry=(i:number)=>moves[i]?'<span role="button" tabindex="0" data-ply="'+i+'" title="Replay '+moves[i]+'">'+moves[i]+'</span>':'<span></span>'
 log.innerHTML=''
 for(let i=0;i<moves.length;i+=2)log.insertAdjacentHTML('beforeend','<div><span>'+(i/2+1)+'</span>'+entry(i)+entry(i+1)+'</div>')
 log.scrollTop=log.scrollHeight
 hint()
}
function reset(){
 cpu?.cancel();cpu=undefined;pointer.clear();pending=undefined
 selected=focus=undefined;anim.skip();game=new Chess();over='';alerted=false;flip=false;round=0
}
function startLocal(opponent?:Computer){
 link?.leave();link=undefined;reset();cpu=opponent;changeView();enter();dialog.close();sound.play('chime');refresh()
}
function invite(){
 if(!link){if(game.history().length&&!over){action('new');return}startOnline();return}
 modal('Private Game','<p id="online">Connecting…</p><input aria-label="Invitation link" id="url" readonly><div class="row">'+button('close','Back to Board')+button('copy','Copy Link',true)+'</div>')
 updateInvite()
}
function updateInvite(){
 if(!el('url')||!link)return
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 el('online').textContent=link.issue||(link.state?.connected?'Your opponent is connected.':local?'This link works on this computer or through a separate tunnel to the same server. Keep this tab open.':'Share this link with one other player. Keep this tab open to retain your seat.')
 el<HTMLInputElement>('url').value=link.state?location.href:''
}
function receive(s?:Snapshot){
 if(s){
   if(round!==s.round){
     reset();round=s.round;changeView()
     if(dialog.open&&!el('url'))dialog.close()
     for(const san of s.moves)game.move(san)
   }else{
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
function startOnline(){
 if(location.protocol==='file:'){
   modal('Online Game','<p>Private games require the included Node server. Start it with npm start from the project directory, then open its address in your browser.</p>'+button('close','OK',true))
   return
 }
 link?.leave();reset();enter()
 link=new Link(receive);link.connect();invite()
}
function makeMove(choice:Choice){
 if(over||anim.current||link&&blocked())return
 selected=undefined
 if(link)link.send({type:'move',choice})
 else{
   const move=validMove(game,choice)
   if(move){animate(move);over=result(game);refresh()}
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
 const note=again?(again===link?.state?.seat?'Waiting for a rematch…':'Your opponent requests a rematch.'):''
 modal('Game Over','<h3 id="again">'+over+'</h3><p>'+note+'</p><div class="row">'+button('close','Review')+button('rematch','Rematch',true)+'</div>')
}
function action(id:string){
 if(id.startsWith('promote')&&pending){dialog.close();makeMove({...pending,promotion:id.slice(-1)});pending=undefined;return}
 switch(id){
 case 'close':dialog.close();break
 case 'new':
   modal('New Game',button('computer','Play Computer',true)+button('local','Two Players on This Device')+(location.protocol!=='file:'?button('online','Create Online Game'):'')+button('close','Cancel'));break
 case 'home':
   home=true;document.body.classList.add('title');pointer.clear();break
 case 'resume':enter();refresh();break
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
   anim.skip();cpu?.cancel()
   if(cpu&&game.history().length===1&&cpu.color==='w')break
   game.undo();if(cpu&&game.turn()===cpu.color)game.undo()
   selected=focus=undefined;over='';alerted=false;refresh();break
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
 case 'theater':theater(art,sound);break
 case 'about':modal('About CHESS','<img style="margin:auto;filter:invert(1)" src="/crest.png" alt=""><h3>CHESS</h3><p>An original game of medieval chess. Visit the Battle Theater to see all 36 encounters, including exhibition duels against kings.</p><small>Stockfish 18 Lite · GPLv3 · <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Engine source</a></small>'+button('theater','Battle Theater')+button('close','OK'));break
 case 'help':modal('How to Play','<p>Take turns on one device, play the computer or invite a friend. White moves first.</p><p>Drag a piece or select it and then a marked square. Click any move in the history to replay it. Try e2–e4, d7–d5, then e4 takes d5 to see a battle.</p><p>Use arrow keys and Enter to move. Escape clears a selection. Space skips an animation. Tap V to cycle views or hold V to see the other side.</p><p>Checkmate wins. Repetition and the fifty-move rule trigger automatic draws. Use Game to offer a draw or resign.</p>'+button('close','OK',true));break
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
 if(anim.speed===0){el('hint').textContent='Turn on animation speed to replay moves.';return}
 selected=focus=undefined;anim.skip();animate(move);anim.replay=true;hint()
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
 if(e.key==='Escape'){pointer.clear();selected=focus=undefined;hint();closeMenus();return}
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
view.value=preferences.view;changeView()
sound.volume=preferences.volume;sound.enabled=preferences.enabled
document.body.classList.toggle('crt',preferences.crt)
if(location.protocol!=='file:'&&location.hash){enter();link=new Link(receive);link.connect()}
refresh()
let last=performance.now(),previous:Move|undefined,prevFrame=-1
function render(time:number){
 if(home){last=time;return}
 anim.advance(Math.min(140,time-last));last=time
 if(cpu&&!over&&cpu.color===game.turn()&&!dialog.open){
   cpu.think(game)
   if(!anim.current){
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
