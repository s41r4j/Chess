import Think from './think.worker?worker&inline'
import type {Chess,Color,Square} from 'chess.js'
import type {Choice} from './rules'
import {rival} from './engine'
export class Computer {
 private fallback?:Worker
 private reply?:Choice
 private earliest=0
 private serial=0
 private busy=false
 backup=false
 constructor(public color:Color,public elo:number){}
 cancel(){
   this.serial++
   if(this.busy)rival.cancel()
   this.busy=false
   this.fallback?.terminate()
   this.fallback=undefined
   this.reply=undefined
 }
 async think(game:Chess){
   if(this.busy||this.reply||game.turn()!==this.color)return
   this.busy=true
   this.earliest=performance.now()+430
   const serial=++this.serial
   if(this.elo){
     const history=game.history({verbose:true}).map(m=>m.lan)
     const [answer]=await rival.search('startpos'+(history.length?' moves '+history.join(' '):''),this.elo)
     if(serial!==this.serial)return
     if(answer&&game.moves({verbose:true}).some(m=>m.lan===answer.move)){
       const m=answer.move
       this.reply={from:m.slice(0,2) as Square,to:m.slice(2,4) as Square,promotion:m[4]}
       this.busy=false
       return
     }
     this.backup=true
   }
   const engine=this.fallback=new Think()
   engine.onmessage=e=>{
     if(this.fallback!==engine)return
     this.cancel()
     this.reply=e.data
   }
   engine.postMessage({moves:game.history(),budget:this.elo?850:110})
 }
 take(){
   if(performance.now()<this.earliest)return
   const choice=this.reply
   this.reply=undefined
   return choice
 }
}
