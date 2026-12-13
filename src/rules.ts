import {Chess,type Color,type Square,type Move} from 'chess.js'
export type Choice={from:Square,to:Square,promotion?:string}
export const side=(c:Color)=>c==='w'?'White':'Black'
export const other=(c:Color)=>c==='w'?'b':'w'
export function result(game:Chess){
 if(game.isCheckmate())return side(other(game.turn()))+' wins by checkmate'
 if(game.isStalemate())return 'Draw by stalemate'
 if(game.isThreefoldRepetition())return 'Draw by repetition'
 if(game.isDrawByFiftyMoves())return 'Draw by fifty moves'
 if(game.isInsufficientMaterial())return 'Draw by insufficient material'
 return ''
}
export function captureSquare(m:Move):Square{
 return m.isEnPassant()?m.to[0]+m.from[1] as Square:m.to
}
export function validMove(game:Chess,choice:Choice){
 if(!choice||game.isGameOver())return null
 const {from,to,promotion}=choice
 if(!/^[a-h][1-8]$/.test(from)||!/^[a-h][1-8]$/.test(to))return null
 try{return game.move({from,to,promotion})}catch{return null}
}
export type Action={type:'move',choice:Choice}|{type:'draw'|'resign'|'rematch'|'decline'}
export type Snapshot={
 moves:string[],seat:Color,connected:boolean,over:string,offer:Color|null,
 again:Color|null,round:number,id:string,token:string,
 clock?:{w:number,b:number,turn:Color|null,base:number,inc:number},
 away?:number,waiting?:number // ms the opponent has been gone; ms an unanswered invitation has waited
}
