import type {Move} from 'chess.js'

// Each worker runs one UCI search at a time. The tactical judge never sees
// the opponent's strength settings and never delays a move.
let url:string|undefined
function worker(){
 if(!window.embedded)return new Worker(import.meta.env.BASE_URL+'stockfish-18-lite-single.js')
 if(!url){
   // An offline file has an opaque origin. Supply WASM inside the worker
   // so it does not have to fetch a second blob across that boundary.
   const [js,wasm]=window.embedded.engine
   const wrapper=`self.fetch=async()=>new Response(Uint8Array.from(atob("${wasm}"),c=>c.charCodeAt(0)),{headers:{"Content-Type":"application/wasm"}});\n`
   url=URL.createObjectURL(new Blob([wrapper,atob(js)],{type:'text/javascript'}))
 }
 return new Worker(url)
}
type Line={move:string,score:number}
class Engine{
 private engine?:Worker
 private pending?:()=>void
 private failures=0
 cancel(){
   this.pending?.()
   this.engine?.terminate()
   this.engine=undefined
 }
 search(position:string,elo=0):Promise<Line[]>{
   // Two consecutive failures switch to the built-in opponent for this session.
   if(this.failures>=2)return Promise.resolve([])
   if(this.pending)this.cancel()
   return new Promise(resolve=>{
     const lines:Line[]=[]
     const finish=(answer:Line[])=>{
       clearTimeout(timer)
       this.pending=undefined
       if(answer.length)this.failures=0
       resolve(answer)
     }
     const fail=()=>{this.failures++;this.cancel()}
     const fresh=!this.engine
     // The first search also downloads and compiles the WebAssembly engine.
     const timer=setTimeout(fail,fresh?25000:9000)
     this.pending=()=>finish([])
     try{
       const w=this.engine??=worker()
       w.onerror=fail
       w.onmessage=({data})=>{
         if(typeof data!=='string')return
         const info=data.match(/multipv (\d+) score (cp|mate) (-?\d+) .*?pv (\w+)/)
         // Bound lines are partial results from an interrupted iteration.
         if(info&&!/ (upper|lower)bound /.test(data)){
           const n=+info[3]
           lines[+info[1]-1]={move:info[4],score:info[2]==='cp'?n:n>0?100000-n:-100000-n}
         }
         if(data.startsWith('bestmove ')){
           const best=data.split(' ')[1]
           finish(elo?[{move:best,score:0}]:lines)
         }
       }
       if(fresh)w.postMessage('uci')
       w.postMessage('ucinewgame')
       w.postMessage('setoption name MultiPV value '+(elo?1:2))
       w.postMessage('setoption name UCI_LimitStrength value '+!!elo)
       if(elo)w.postMessage('setoption name UCI_Elo value '+elo)
       w.postMessage('position '+position)
       w.postMessage(elo?'go movetime '+(elo>=2200?1300:elo>=1600?710:350):'go nodes 14000')
     }catch{fail()}
   })
 }
}
export const rival=new Engine(),judge=new Engine()
// Full-strength suggestion for the side to move. Shares the judge's worker.
export async function advice(fen:string){
 const [best]=await judge.search('fen '+fen)
 return best?.move
}
export async function outstanding(move:Move){
 const [best,second]=await judge.search('fen '+move.before)
 return !!best&&!!second&&best.move===move.lan&&best.score-second.score>=150
}
