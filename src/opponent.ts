import {Chess,type Move} from 'chess.js'
import type {Choice} from './rules'
const value={p:100,n:320,b:330,r:500,q:900,k:0}
const mate=100000
const openings:Record<string,string[]>={
 '':['e4','d4','Nf3','c4'],
 e4:['e5','c5','d5','e6'],d4:['d5','Nf6'],c4:['e5','c5'],Nf3:['d5','Nf6'],
 'e4 e5':['Nf3','Bc4'],'e4 c5':['Nf3','Nc3'],'e4 d5':['exd5'],'e4 e6':['d4'],
 'd4 d5':['c4','Nf3'],'d4 Nf6':['c4','Nf3'],'e4 e5 Nf3':['Nc6','Nf6'],
 'e4 d5 exd5':['Qxd5','Nf6'],'e4 e5 Nf3 Nc6':['Bb5','Bc4','d4']
}
function evaluate(game:Chess){
 let points=0
 const bishops={w:0,b:0}
 for(const row of game.board())for(const piece of row){
   if(!piece)continue
   const {color,type,square}=piece
   const file=square.charCodeAt(0)-97
   const rank=color==='w'?+square[1]-1:8-Number(square[1])
   const center=7-Math.abs(3.5-file)-Math.abs(3.5-rank)
   let bonus=0
   switch(type){
    case 'p':bonus=rank*rank*2+center*3+(file===3||file===4?rank*3:0);break
    case 'n':bonus=8*center-(rank===0?10:0);break
    case 'b':bonus=center*4+(rank>0?10:0);bishops[color]++;break
    case 'r':bonus=rank===6?25:0;break
    case 'q':bonus=center;break
    case 'k':bonus=rank===0&&(file===6||file===2)?35:-center*5
   }
   points+=(color==='w'?1:-1)*(value[type]+bonus)
 }
 points+=25*(Number(bishops.w>1)-Number(bishops.b>1))
 return game.turn()==='w'?points:-points
}
function priority(m:Move){
 return (m.promotion?value[m.promotion]:0)+(m.captured?value[m.captured]*10-value[m.piece]:0)+(m.san.endsWith('#')?mate:m.san.endsWith('+')?65:0)
}
// Iterative deepening keeps a complete root result even if the worker hits its time limit.
export function choose(history:string[],budget=850):Choice|null{
 const game=new Chess()
 for(const san of history)game.move(san)
 if(game.isGameOver())return null
 const book=openings[history.join(' ')]
 if(book)return game.move(book[Math.floor(Math.random()*book.length)])
 const until=performance.now()+budget
 const expired=Symbol('timeout')
 function search(depth:number,alpha:number,beta:number,ply:number):number{
   if(performance.now()>until)throw expired
   if(game.isThreefoldRepetition()||game.isDrawByFiftyMoves()||game.isInsufficientMaterial())return 0
   const checked=game.inCheck()
   if(depth<=0&&!checked){
     if(game.isStalemate())return 0
     const stand=evaluate(game)
     if(stand>=beta||depth<=-2)return stand
     alpha=Math.max(alpha,stand)
   }
   const moves=game.moves({verbose:true})
   if(!moves.length)return checked?-mate+ply:0
   if(depth<=-3)return evaluate(game)
   const candidates=depth>0||checked?moves:moves.filter(m=>m.captured||m.promotion)
   candidates.sort((a,b)=>priority(b)-priority(a))
   for(const move of candidates){
     game.move(move)
     const score=-search(depth-1,-beta,-alpha,ply+1)
     game.undo()
     if(score>=beta)return score
     alpha=Math.max(alpha,score)
   }
   return alpha
 }
 const root=game.moves({verbose:true}).sort((a,b)=>priority(b)-priority(a))
 let best=root[0]
 if(best.san.endsWith('#'))return best
 for(let depth=1;depth<=5;depth++){
   let high=-Infinity,next=best
   try{
     for(const move of root){
       game.move(move)
       const score=-search(depth-1,-Infinity,-high,1)
       game.undo()
       if(score>high){high=score;next=move}
     }
   }catch(e){if(e===expired)break;throw e}
   best=next
   if(high>mate-100)break
   root.unshift(...root.splice(root.indexOf(best),1))
 }
 return {from:best.from,to:best.to,promotion:best.promotion}
}
