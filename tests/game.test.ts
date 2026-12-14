import test from 'node:test'
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import {roles,poses,lengths} from '../src/catalog.ts'
import {frame,themes,W,H} from '../src/figures.ts'
import {scores,duration,script} from '../src/duels.ts'
import {validMove,captureSquare,result} from '../src/rules.ts'
import {Timeline} from '../src/animation.ts'
import {square,perspective,overhead} from '../src/geometry.ts'

test('all perspective targets resolve in both orientations',()=>{
 for(const {point,hit} of [perspective,overhead])for(const flip of [true,false])for(let i=0;i<64;i++){
   const sq=square(i%8,Math.floor(i/8),flip)
   const {x,y}=point(sq,flip)
   assert.equal(hit(x,y,flip),sq)
 }
})
test('move validation, castling and en passant',()=>{
 const game=new Chess()
 assert.equal(validMove(game,{from:'e2',to:'e5'}),null)
 for(const san of ['e4','a5','e5','d5'])game.move(san)
 const move=game.move('exd6')
 assert.equal(captureSquare(move),'d5')
 assert.equal(game.get('d5'),undefined)
 for(const san of ['exd6','Nf3','Nc6','Be2','Bg4','O-O'])game.move(san)
 assert.equal(game.get('f1')?.type,'r')
 assert.equal(game.get('g1')?.type,'k')
})
test('promotion and ending conditions',()=>{
 for(const promotion of ['n','q','b','r']){
   const g=new Chess('7k/P7/8/8/8/8/8/4K3 w - - 0 1')
   validMove(g,{from:'a7',to:'a8',promotion})
   assert.equal(g.get('a8')?.type,promotion)
 }
 const g=new Chess()
 for(const m of ['f3','e5','g4','Qh4#'])g.move(m)
 assert.match(result(g),/checkmate/)
 assert.match(result(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')),/stalemate/)
 assert.match(result(new Chess('7k/8/6K1/8/8/8/8/8 w - - 0 1')),/insufficient/)
 assert.match(result(new Chess('7k/8/6K1/8/8/8/8/R7 w - - 100 1')),/fifty/)
 g.reset()
 for(let n=0;n<2;n++)for(const m of ['Nf3','Nf6','Ng1','Ng8'])g.move(m)
 assert.match(result(g),/repetition/)
})
test('playback cannot alter chess state',()=>{
 const game=new Chess(),queue=new Timeline()
 for(const m of ['e4','d5','exd5'])queue.add(game.move(m))
 const fen=game.fen()
 queue.advance(800);queue.skip()
 assert.equal(game.fen(),fen)
})
test('battles and movement can be disabled independently',()=>{
 const chess=new Chess(),timeline=new Timeline()
 chess.move('e4');chess.move('d5')
 const capture=chess.move('exd5')
 const walk=timeline.add(capture,false)!
 assert.equal(walk.score,null)
 assert.equal(walk.length,walk.steps)
 timeline.skip()
 timeline.speed=0
 assert.equal(timeline.add(capture),undefined)
 assert.equal(timeline.current,undefined)
})
test('all 180 fights have distinct choreography and every character has a color palette',()=>{
 const sequences=new Set()
 for(const {id} of themes)for(const a of roles){
   for(const b of roles){
     const scene=script(id,a,b)
     sequences.add(scene.slice(1).join(' '))
     assert.ok(duration(scene)>=20&&duration(scene)<=50)
   }
   for(const side of [true,false]){
     const pixels=frame(a,side,'idle',0,false,id,true)
     const colors=new Set()
     for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]&&pixels[i]!==pixels[i+2])colors.add(pixels.slice(i,i+3).join())
     assert.ok(colors.size>9,id+' '+a+' palette')
   }
 }
 assert.equal(sequences.size,180)
})
test('36 distinct timed scripts',()=>{
 const set=new Set()
 for(const a of roles)for(const b of roles){
   const s=scores[a][b]
   assert.ok(duration(s)>=20&&duration(s)<=50)
   set.add(s.slice(1).join(' '))
 }
 assert.equal(set.size,36)
})
test('every figure of every theme is visible 1-bit artwork with transparent margins',()=>{
 for(const {id} of themes)for(const role of roles)for(const dark of [false,true])for(const pose of poses)for(let f=0;f<lengths[pose];f+=.5){
   const px=frame(role,dark,pose,f,pose==='idle'&&f===0,id)
   let visible=0
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     const k=(i+j*W)*4
     if(!px[k+3])continue
     assert.equal(px[k+3],255)
     assert.ok((px[k]===0||px[k]===255)&&px[k]===px[k+1]&&px[k]===px[k+2])
     assert.ok(i>0&&i<W-1&&j>0&&j<H-1,id+' '+role+' '+pose+' '+f+' touches the frame edge at '+i+','+j)
     visible++
   }
   assert.ok(visible>(pose==='fall'&&f>6?0:200),id+' '+role+' '+pose+' '+f+' is nearly empty')
 }
})
import {choose} from '../src/opponent.ts'
test('computer plays a legal reply and recognizes immediate checkmate',()=>{
 const game=new Chess()
 for(const m of ['f3','e5','g4'])game.move(m)
 const choice=choose(game.history(),100)
 assert.ok(choice)
 assert.equal(validMove(game,choice)?.san,'Qh4#')
 assert.equal(choose(game.history()),null)
 game.reset()
 for(const san of ['e4','e5','Nf3','Nc6','Bc4','Nf6','d3'])game.move(san)
 assert.ok(validMove(game,choose(game.history(),350)!))
})
import {Match,Clock,GRACE,BATTLE} from '../src/match.ts'
test('room rules: seats, clocks, flags and abandonment',()=>{
 let n=0
 const m=new Match('r',()=>'t'+n++,{base:60_000,inc:2000})
 assert.equal(m.seat(m.tokens.w),'w')
 assert.equal(m.seat(),'b')
 assert.equal(m.seat(),null)
 m.arrive('w',0);m.arrive('b',0)
 assert.ok(m.play('w',{type:'move',choice:{from:'e2',to:'e4'}},1000))
 // White's first move is untimed; Black's clock starts now.
 assert.equal(m.clock!.turn,'b')
 assert.ok(m.play('b',{type:'move',choice:{from:'e7',to:'e5'}},11_000))
 assert.equal(m.clock!.b,52_000)
 assert.equal(m.tick(11_000+60_001),true)
 assert.equal(m.over,'Black wins on time')
 const k=new Match('k',()=>'k'+n++)
 k.seat();k.arrive('w',0);k.arrive('b',0)
 k.play('w',{type:'move',choice:{from:'e2',to:'e4'}},0)
 k.leave('b',1000)
 assert.equal(k.tick(1000+GRACE-1),false)
 assert.equal(k.tick(1000+GRACE+1),true)
 assert.match(k.over,/White wins/)
 const c=Clock.from({w:5000,b:5000,base:5000,inc:0})
 c.run('w',0);c.pause(2000)
 assert.equal(c.left('w',99999),3000)
})
test('a capture delays the reply clock while the battle plays',()=>{
 let n=0
 const m=new Match('d',()=>'d'+n++,{base:60_000,inc:0})
 m.seat();m.arrive('w',0);m.arrive('b',0)
 m.play('w',{type:'move',choice:{from:'e2',to:'e4'}},0)
 m.play('b',{type:'move',choice:{from:'d7',to:'d5'}},1000)
 // exd5 captures: Black's clock waits out the battle before it runs.
 m.play('w',{type:'move',choice:{from:'e4',to:'d5'}},3000)
 assert.equal(m.snapshot('b',3000).clock!.delay,BATTLE)
 assert.equal(m.clock!.left('b',3000+BATTLE),59_000)
 assert.equal(m.clock!.left('b',3000+BATTLE+500),58_500)
 // Moving inside the delay costs nothing, and unused delay is not banked.
 m.play('b',{type:'move',choice:{from:'d8',to:'d5'}},3500)
 assert.equal(m.clock!.b,59_000)
 // Qxd5 is a capture too, so White's 58 s wait out the battle first.
 assert.equal(m.clock!.left('w',3500+BATTLE),58_000)
 assert.equal(m.clock!.left('w',3500+BATTLE+2000),56_000)
 // A quiet move starts the clock at once.
 m.play('w',{type:'move',choice:{from:'g1',to:'f3'}},3500+BATTLE+2000)
 assert.equal(m.snapshot('w',3500+BATTLE+2000).clock!.delay,0)
 // Holding keeps a local clock still while the board animates.
 const c=new Clock(10_000,0)
 c.run('w',0);c.hold(4000)
 assert.equal(c.left('w',5000),9000)
})
import {cleanName,REACTIONS} from '../src/rules.ts'
test('online extras: names, battlefields, reactions and spectators',()=>{
 assert.equal(cleanName('  <b>Sir   Lancelot</b> the Brave  '),'bSir Lancelot/b ')
 assert.equal(cleanName(42),'')
 let n=0
 const m=new Match('x',()=>'x'+n++)
 m.seat();m.arrive('w',0)
 // Names and battlefields are accepted before the opponent arrives.
 assert.ok(m.play('w',{type:'hello',name:'Ada<script>',theme:'samurai'},0))
 assert.ok(m.play('b',{type:'hello',name:'Bo',theme:'bogus'},0))
 assert.deepEqual(m.snapshot('b',0).names,{w:'Adascript',b:'Bo'})
 assert.deepEqual(m.snapshot('b',0).themes,{w:'samurai',b:''})
 // A reaction needs someone to hear it, a known phrase, and 1.5 s between reactions.
 assert.equal(m.play('w',{type:'react',id:1},10_000),false)
 m.arrive('b',0)
 assert.ok(m.play('w',{type:'react',id:1},10_000))
 assert.equal(m.play('w',{type:'react',id:2},11_000),false)
 assert.equal(m.play('b',{type:'react',id:REACTIONS.length},11_000),false)
 assert.ok(m.play('b',{type:'react',id:0},11_000))
 assert.deepEqual(m.snapshot('w',11_000).said,{seat:'b',id:0,n:2})
 // Spectators see both names and cannot be mistaken for a seat.
 const view=m.watch(11_000)
 assert.equal(view.watch,true);assert.equal(view.token,'');assert.equal(view.connected,true)
 // A rematch swaps colors, and the names travel with their players.
 m.play('w',{type:'resign'},12_000)
 m.play('w',{type:'rematch'},12_000);m.play('b',{type:'rematch'},12_000)
 assert.deepEqual(m.snapshot('w',12_000).names,{w:'Bo',b:'Adascript'})
 assert.equal(m.said,null)
 // Saved and restored by a reloading host.
 assert.deepEqual(Match.load(JSON.parse(JSON.stringify(m.save()))).names,{w:'Bo',b:'Adascript'})
})
