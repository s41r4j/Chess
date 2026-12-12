const sounds={
 step:[90,42,.08,.53],clank:[740,510,.09,.38],chime:[510,1020,.14,.02],
 clash:[1670,620,.23,.55],spell:[180,1360,.42,.055],rumble:[98,25,.4,.6],
 grunt:[240,70,.23,.18],win:[620,640,.14,0],hop:[260,550,.13,0],tap:[410,210,.08,.05],
 horn:[196,197,.45,.025],bell:[780,776,.52,.025],thump:[147,41,.31,.15],spark:[2700,2200,.15,.62]
}
export type Cue=keyof typeof sounds
export class Sound{
 ctx?:AudioContext
 gain?:GainNode
 enabled=true
 volume=.72
 buffers=new Map<Cue,AudioBuffer>()
 unlock(){
   if(!this.enabled||!window.AudioContext)return
   if(!this.ctx){
     this.ctx=new AudioContext()
     this.gain=this.ctx.createGain()
     this.gain.connect(this.ctx.destination)
   }
   this.adjust()
   if(this.ctx.state==='suspended')void this.ctx.resume()
 }
 adjust(){if(this.gain)this.gain.gain.value=this.enabled?this.volume:0}
 private note(name:Cue,delay=0,rate=1){
   const ctx=this.ctx
   if(!this.enabled||!ctx)return
   const [start,end,len,noise]=sounds[name]
   let buffer=this.buffers.get(name)
   if(!buffer){
     buffer=ctx.createBuffer(1,Math.floor(11025*len),11025)
     const data=buffer.getChannelData(0)
     let phase=0
     for(let i=0;i<data.length;i++){
       const t=i/data.length
       phase+=(start+(end-start)*t)/11025
       const signal=(phase%1<.45?1:-1)*(1-noise)+noise*(Math.random()*2-1)
       data[i]=Math.round(16*signal*(1-t)**1.6)/110
     }
     this.buffers.set(name,buffer)
   }
   const node=ctx.createBufferSource();node.buffer=buffer;node.playbackRate.value=rate
   node.connect(this.gain!);node.start(ctx.currentTime+delay)
 }
 play(name:Cue){
   this.note(name)
   if(name==='win')[1.25,1.5,2].forEach((r,i)=>this.note('win',.11*(i+1),r))
   if(name==='clash'){this.note('spark');this.note('bell',.04,1.64);this.note('thump',0,1.5)}
   if(name==='spell')for(let j=1;j<=4;j++)this.note('chime',.055*j,1+j*.21)
   if(name==='rumble'){this.note('thump');this.note('step',.13,.72);this.note('step',.23,.9)}
 }
 fanfare(mate:boolean){
   this.play('rumble')
   const notes=mate?[1,1.5,2,1.89,2,2.52,3]:[1,1.5,2]
   notes.forEach((r,i)=>{
     this.note('horn',i*.145,r)
     this.note('bell',.06+i*.145,r*.5)
     if(i%2===0)this.note('thump',i*.145)
   })
 }
}
