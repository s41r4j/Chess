import type {Square} from 'chess.js'
export const files='abcdefgh'
export function square(col:number,row:number,flipped:boolean):Square{
 return (files[flipped?7-col:col]+(flipped?1+row:8-row)) as Square
}
export function geometry(top:boolean){
 const depth=(row:number)=>Math.round(top?18+54*row:91+30*row+.52*row*row)
 const width=(row:number)=>top?54:45+2*row
 const across=(col:number,row:number)=>Math.round(272+(col-4)*width(row))
 function point(sq:Square,flipped:boolean){
   let col=files.indexOf(sq[0]),row=8-Number(sq[1])
   if(flipped){col=7-col;row=7-row}
   const foot=row+(top?.93:row===7?.86:row===6?.58:.8)
   return {x:across(col+.5,foot),y:depth(foot),s:top?1:1+row*.013,col,row}
 }
 function hit(x:number,y:number,flipped:boolean){
   for(let r=0;r<8;r++)if(y>=depth(r)&&y<depth(r+1)){
     const row=r+(y-depth(r))/(depth(r+1)-depth(r))
     const col=Math.floor((x-272)/width(row)+4)
     if(col>=0&&col<8)return square(col,r,flipped)
   }
 }
 return {depth,across,point,hit,top}
}
export const perspective=geometry(false), overhead=geometry(true)
export const {depth,across,point,hit}=perspective
