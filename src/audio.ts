const sounds={
 step:[90,42,.08,.53],clank:[740,510,.09,.38],chime:[510,1020,.14,.02],
 clash:[1670,620,.23,.55],spell:[180,1360,.42,.055],rumble:[98,25,.4,.6],
 grunt:[240,70,.23,.18],win:[620,640,.14,0],hop:[260,550,.13,0],tap:[410,210,.08,.05],
 horn:[196,197,.45,.025],bell:[780,776,.52,.025],thump:[147,41,.31,.15],spark:[2700,2200,.15,.62],
 // Theme voices
 shot:[900,90,.16,.92],boom:[70,18,.7,.82],whistle:[1500,420,.5,.02],ricochet:[2600,900,.16,.25],
 roar:[150,80,.55,.72],growl:[110,70,.3,.6],trill:[1900,2300,.06,.05],
 shing:[3100,2700,.32,.28],pluck:[440,436,.32,0],
 zap:[1900,180,.17,.12],laser:[2400,260,.2,0],bleep:[880,1320,.07,0],servo:[260,420,.12,.12]
}
export type Voice='medieval'|'war'|'wild'|'samurai'|'robot'
// Each theme replaces some cues with its own sounds; the rest are shared.
const voices:Record<Voice,Partial<Record<string,[Cue,number,number][]>>>={
 medieval:{},
 war:{clash:[['shot',0,1],['thump',0,1.4],['ricochet',.07,1]],clank:[['ricochet',0,1]],spell:[['whistle',0,1],['boom',.42,1]],rumble:[['boom',0,1],['thump',.1,.8]],grunt:[['growl',0,1.6]],step:[['step',0,.8]]},
 wild:{clash:[['roar',0,1],['thump',0,1.2]],clank:[['growl',0,1.3]],spell:[['trill',0,1],['trill',.07,1.2],['trill',.14,1.1],['trill',.21,1.35]],grunt:[['growl',0,1]],hop:[['hop',0,1.3]]},
 samurai:{clash:[['shing',0,1],['bell',.03,2],['thump',0,1.5]],clank:[['shing',0,1.3]],spell:[['pluck',0,1],['pluck',.09,9/8],['pluck',.18,5/4],['pluck',.27,3/2],['pluck',.36,5/3]],tap:[['pluck',0,2]]},
 robot:{clash:[['zap',0,1],['spark',0,1.2],['thump',0,1.6]],clank:[['bleep',0,1],['bleep',.08,.75]],spell:[['laser',0,1],['laser',.1,1.2],['laser',.2,.9]],step:[['servo',0,1]],grunt:[['bleep',0,.5],['bleep',.09,.4]],chime:[['bleep',0,1],['bleep',.07,1.5]]}
}
const fanfares:Record<Voice,number[]>={medieval:[1,1.5,2,1.89,2,2.52,3],war:[1,1.33,1.66,2,1.66,2,2.66],wild:[1,1.25,1.5,1.25,1.5,2,2.5],samurai:[1,9/8,3/2,5/3,3/2,2,9/4],robot:[1,2,1.5,3,2,4,3]}
export type Cue=keyof typeof sounds
// Background for each battlefield: how loud its wind is, and the distant sounds that drift in
// now and then as [cue, lowest rate, highest rate].
const beds:Record<Voice,{wind:number,cutoff:number,hum?:number,chance:number,far:[Cue,number,number][]}>={
 medieval:{wind:.11,cutoff:520,chance:.22,far:[['trill',.45,.6],['bell',.25,.3],['horn',.5,.5]]},
 war:{wind:.08,cutoff:380,chance:.3,far:[['boom',.45,.7],['shot',.35,.55],['whistle',.5,.7]]},
 wild:{wind:.06,cutoff:700,chance:.42,far:[['trill',.8,1.3],['trill',.6,.9],['growl',.55,.75]]},
 samurai:{wind:.1,cutoff:600,chance:.24,far:[['pluck',.5,1],['pluck',.75,.75],['bell',.5,.5]]},
 robot:{wind:.035,cutoff:280,hum:.03,chance:.32,far:[['bleep',.4,.8],['servo',.55,.9],['zap',.3,.4]]}
}
export class Sound{
 ctx?:AudioContext
 gain?:GainNode
 enabled=true
 volume=.72
 voice:Voice='medieval'
 buffers=new Map<Cue,AudioBuffer>()
 ambience=false
 private bed?:{voice:Voice,stop():void}
 private noise?:AudioBuffer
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
 adjust(){
   if(this.gain)this.gain.gain.value=this.enabled?this.volume:0
   this.setAmbience(this.ambience)
 }
 // Starts, swaps or stops the background for the current battlefield. It fades in and out,
 // and falls silent while the page is in the background.
 setAmbience(on:boolean){
   this.ambience=on
   const ctx=this.ctx,want=on&&this.enabled&&!!ctx
   if(this.bed&&(!want||this.bed.voice!==this.voice)){this.bed.stop();this.bed=undefined}
   if(!want||this.bed)return
   const bed=beds[this.voice],out=ctx.createGain(),t=ctx.currentTime
   out.gain.value=0;out.gain.setTargetAtTime(document.hidden?0:1,t,1.2);out.connect(this.gain!)
   if(!this.noise){
     // Four seconds of brown noise whose ends are crossfaded, so the loop has no seam.
     const rate=ctx.sampleRate,len=rate*4,fade=rate/4
     const buffer=ctx.createBuffer(1,len+fade,rate),d=buffer.getChannelData(0)
     let b=0
     for(let i=0;i<d.length;i++){b=.985*b+.015*(Math.random()*2-1);d[i]=b*4}
     for(let i=0;i<fade;i++)d[i]=d[i]*(i/fade)+d[len+i]*(1-i/fade)
     this.noise=ctx.createBuffer(1,len,rate);this.noise.copyToChannel(d.subarray(0,len),0)
   }
   const wind=ctx.createBufferSource();wind.buffer=this.noise;wind.loop=true
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=bed.cutoff
   const gust=ctx.createOscillator(),depth=ctx.createGain();gust.frequency.value=.06;depth.gain.value=bed.cutoff*.55
   gust.connect(depth);depth.connect(filter.frequency)
   const level=ctx.createGain();level.gain.value=bed.wind
   wind.connect(filter);filter.connect(level);level.connect(out)
   const sources:AudioScheduledSourceNode[]=[wind,gust]
   if(bed.hum)for(const f of [55,110.4]){
     const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter()
     o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=180;g.gain.value=bed.hum
     o.connect(lp);lp.connect(g);g.connect(out);sources.push(o)
   }
   for(const s of sources)s.start()
   const far=ctx.createGain();far.gain.value=.13;far.connect(out)
   const timer=window.setInterval(()=>{
     if(document.hidden||Math.random()>bed.chance)return
     const [cue,lo,hi]=bed.far[Math.floor(Math.random()*bed.far.length)]
     this.note(cue,0,lo+(hi-lo)*Math.random(),far)
   },1600)
   const hide=()=>out.gain.setTargetAtTime(document.hidden?0:1,ctx.currentTime,.4)
   document.addEventListener('visibilitychange',hide)
   this.bed={voice:this.voice,stop(){
     clearInterval(timer);document.removeEventListener('visibilitychange',hide)
     out.gain.setTargetAtTime(0,ctx.currentTime,.25)
     setTimeout(()=>{for(const s of sources)try{s.stop()}catch{};out.disconnect()},1500)
   }}
 }
 private note(name:Cue,delay=0,rate=1,to?:AudioNode){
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
   node.connect(to??this.gain!);node.start(ctx.currentTime+delay)
 }
 play(name:Cue){
   const own=voices[this.voice][name]
   if(own){for(const [cue,delay,rate] of own)this.note(cue,delay,rate);return}
   this.note(name)
   if(name==='win')[1.25,1.5,2].forEach((r,i)=>this.note('win',.11*(i+1),r))
   if(name==='clash'){this.note('spark');this.note('bell',.04,1.64);this.note('thump',0,1.5)}
   if(name==='spell')for(let j=1;j<=4;j++)this.note('chime',.055*j,1+j*.21)
   if(name==='rumble'){this.note('thump');this.note('step',.13,.72);this.note('step',.23,.9)}
 }
 fanfare(mate:boolean){
   this.play('rumble')
   const all=fanfares[this.voice],notes=mate?all:all.slice(0,3)
   notes.forEach((r,i)=>{
     this.note(this.voice==='robot'?'bleep':this.voice==='samurai'?'pluck':'horn',i*.145,this.voice==='robot'?r*.5:r)
     this.note('bell',.06+i*.145,r*.5)
     if(i%2===0)this.note('thump',i*.145)
   })
 }
}
