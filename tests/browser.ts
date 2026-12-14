import {chromium,type Page} from 'playwright-core'
import assert from 'node:assert/strict'
import {point,overhead} from '../src/geometry.ts'
import type {Square} from 'chess.js'
import {roles,poses,lengths} from '../src/catalog.ts'
import {themes} from '../src/figures.ts'
import {duration,script} from '../src/duels.ts'
process.env.PORT??='4183'
const {server}=await import('../server.ts')
const base='http://127.0.0.1:'+process.env.PORT
import {existsSync} from 'node:fs'
// CHROMIUM_PATH overrides the browser. Otherwise use the first one installed on this machine.
const executablePath=process.env.CHROMIUM_PATH??['/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome',
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium',
 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync)
if(!executablePath)throw Error('No Chromium found. Set CHROMIUM_PATH to a Chrome or Chromium executable.')
const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']})
const errors:string[]=[]
async function open(url=base,width=1366,height=850){
 const p=await browser.newPage({viewport:{width,height}})
 p.on('pageerror',err=>{errors.push(err.message);console.log(err)})
 p.setDefaultTimeout(9000)
 await p.addInitScript(()=>{
   const orig=AudioBufferSourceNode.prototype.start
   document.addEventListener('DOMContentLoaded',()=>document.body.dataset.notes='0')
   AudioBufferSourceNode.prototype.start=function(...args){
     document.body.dataset.notes=String(Number(document.body.dataset.notes)+1)
     return orig.apply(this,args)
   }
 })
 await p.goto(url)
 await p.waitForSelector('#status svg',{state:'attached'})
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(600)
 return p
}
async function move(p:Page,from:Square,to:Square,flip=false,project=point){
 const box=(await p.locator('#board').boundingBox())!
 for(const sq of [from,to]){
   const {x,y}=project(sq,flip)
   await p.mouse.click(box.x+x*box.width/544,box.y+(y-4)*box.height/(project===point?396:468))
 }
}
async function drag(p:Page,from:Square,to:Square,flip=false){
 const box=(await p.locator('#board').boundingBox())!
 const pos=(sq:Square)=>{
   const {x,y}=point(sq,flip)
   return [box.x+x*box.width/544,box.y+(y-4)*box.height/396] as const
 }
 await p.mouse.move(...pos(from))
 await p.mouse.down()
 await p.mouse.move(...pos(to),{steps:10})
 await p.mouse.up()
}
async function solo(p:Page){
 await click(p,await p.locator('#start').isVisible()?'#start':'#new')
 await click(p,'[data-action="computer"]')
 await p.selectOption('#level','-1')
 assert.equal(await p.inputValue('#elo'),'1800')
 await p.selectOption('#level','1600')
 if(!p.url().startsWith('file'))await p.screenshot({path:'docs/computer.png'})
 await click(p,'[data-action="solo"]')
 await p.selectOption('#speed','0')
 await drag(p,'e2','e4')
 await p.waitForSelector('[data-ply="1"]')
 await wait(p,'White to move')
 assert.match(await p.locator('#mode').innerText(),/Stockfish 1600/)
 await move(p,'g1','f3')
 await p.getByText('Game',{exact:true}).click()
 await click(p,'#menus [data-action="undo"]')
 await p.waitForTimeout(1100)
 assert.equal(await p.locator('[data-ply]').count(),2)
 await wait(p,'White to move')
 assert.match(await p.locator('#mode').innerText(),/Stockfish 1600/)
 await move(p,'g1','f3')
 await p.waitForSelector('[data-ply="3"]')
 await wait(p,'White to move')
 assert.match(await p.locator('#mode').innerText(),/Stockfish 1600/)
}
async function click(p:Page,id:string){await p.locator(id).click()}
async function wait(p:Page,text:string){await p.getByText(text,{exact:true}).first().waitFor()}
try{
 const offline=await open(new URL("../CHESS.html",import.meta.url).href)
 assert.equal(await offline.title(),'CHESS')
 await solo(offline)
 await offline.close()
 console.log("Offline game passed")
 const p=await open()
 assert.equal(await p.title(),"CHESS")
 console.log("Verified HTTP at "+base)
 await p.screenshot({path:'docs/title.png'})
 assert.equal(await p.locator('#board').isVisible(),false)
 await click(p,'#start')
 await p.screenshot({path:'docs/setup.png'})
 await click(p,'[data-action="local"]')
 await p.screenshot({path:'docs/game.png'})
 await p.keyboard.press('v')
 assert.equal(await p.inputValue('#view'),'other')
 await p.keyboard.press('v')
 assert.equal(await p.inputValue('#view'),'top')
 assert.equal(await p.locator('#board').evaluate(node=>(node as HTMLCanvasElement).getContext('2d')!.getImageData(272,50,1,1).data[3]),255)
 await p.screenshot({path:'docs/top.png'})
 await p.keyboard.down('v');await p.waitForTimeout(350)
 await move(p,'e2','e4',true,overhead.point);await wait(p,'e4')
 await p.keyboard.up('v')
 await click(p,'#back')
 await p.selectOption('#view','own')
 await click(p,'#gear')
 await p.screenshot({path:'docs/settings.png'})
 await p.click('#effects')
 await p.click('#effects')
 await p.click('#motion')
 assert.equal(await p.inputValue('#speed'),'0')
 assert.ok(await p.isDisabled('#rate'))
 await p.click('#motion')
 await p.selectOption('#rate','2')
 await p.click('#battlesOn')
 await p.click('#idle')
 await p.click('#color')
 await p.reload()
 await p.click('#titleMenu [data-action=settings]')
 assert.equal(await p.inputValue('#rate'),'2')
 for(const id of ['color','idle','battlesOn']){
   assert.equal(await p.isChecked('#'+id),false)
   await p.click('#'+id)
 }
 await click(p,'dialog header [data-action="close"]')
 await click(p,'#start');await click(p,'[data-action="local"]')
 const mobile=await open(base,390,844)
 await mobile.screenshot({path:'docs/mobile-title.png'})
 await click(mobile,'#start');await click(mobile,'[data-action="local"]')
 await mobile.screenshot({path:'docs/mobile.png'})
 await drag(mobile,'e2','e4')
 await wait(mobile,'e4')
 await mobile.close()
 await p.locator('#menus').getByText('View',{exact:true}).click()
 await click(p,'[data-action="boardOnly"]')
 assert.equal(await p.locator('aside').isVisible(),false)
 await p.screenshot({path:'docs/board.png'})
 await p.locator('#menus').getByText('View',{exact:true}).click()
 await click(p,'[data-action="boardOnly"]')
 await p.selectOption('#speed','4')
 await move(p,'e2','e4');await wait(p,'e4');await p.waitForSelector('#skip',{state:'hidden'})
 await move(p,'d7','d5');await wait(p,'d5');await p.waitForSelector('#skip',{state:'hidden'})
 await p.selectOption('#speed','1')
 await move(p,'e4','d5');await wait(p,'exd5');await p.waitForTimeout(1700)
 await p.screenshot({path:'docs/capture.png'})
 await click(p,'#skip')
 await click(p,'[data-ply="2"]')
 await wait(p,'Replay · After You')
 await click(p,'#skip')
 assert.equal(await p.locator('[data-ply]').count(),3)
 await p.getByText('View',{exact:true}).filter({visible:true}).first().click()
 await click(p,'#menus [data-action="theater"]')
 await p.screenshot({path:'docs/theater.png'})
 if(await p.innerText('#pause')==='Pause')await click(p,'#pause')
 await p.evaluate("window.__name = fn => fn")
 let frames=0
 for(const {id,names} of themes){
 await p.selectOption('#world',id)
 await p.waitForFunction(name=>document.querySelector('#actor option')!.textContent!.includes(name),names.p)
 frames+=await p.evaluate(({roles,poses,lengths,durations})=>{
   const select=(id:string,v:string)=>{
     const input=document.getElementById(id) as HTMLSelectElement
     input.value=v;input.dispatchEvent(new Event('change'))
   }
   function check(n:number){
     const bar=document.getElementById('progress') as HTMLInputElement
     if(+bar.max!==n-1)throw Error('timeline mismatch')
     for(let i=0;i<n;i++){bar.value=String(i);bar.dispatchEvent(new Event('input'))}
     return n
   }
   let total=0
   for(const a of roles)for(const b of roles){
     select('actor',a);select('foe',b);total+=check(durations[a+b])
   }
   document.getElementById('sprites')!.click()
   for(const side of ['w','b'])for(const a of roles)for(const pose of poses){
     select('side',side);select('actor',a);select('pose',pose);total+=check(lengths[pose])
     if(['idle','select','walk'].includes(pose)){select('pose','rear-'+pose);total+=check(lengths[pose])}
   }
   document.getElementById('battles')!.click()
   return total
 },{roles,poses,lengths,durations:Object.fromEntries(roles.flatMap(a=>roles.map(b=>[a+b,duration(script(id,a,b))])))})
 }
 await p.selectOption("#world","medieval")
 await p.waitForFunction(()=>document.querySelector("#actor option")!.textContent!.includes("Footman"))
 console.log(frames,'theater frames visited')
 await click(p,'dialog header [data-action="close"]')
 await click(p,'#new');await click(p,'[data-action="local"]')
 await p.selectOption('#speed','0')
 for(const [from,to] of [['e2','e4'],['e7','e5'],['d1','h5'],['b8','c6'],['h5','e5']] as const)await move(p,from,to)
 const before=Number(await p.getAttribute('body','data-notes'))
 await p.selectOption('#speed','1')
 await move(p,'c6','e5')
 await wait(p,'Great Move')
 await p.waitForTimeout(1050);await p.screenshot({path:'docs/great.png'})
 assert.ok(Number(await p.getAttribute('body','data-notes'))>before+5)
 await click(p,'#skip')
 await click(p,'#new');await click(p,'[data-action="local"]')
 await p.selectOption('#speed','2')
 for(const [from,to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']] as const){
   await move(p,from,to)
   if(to!=='h4')await p.waitForSelector('#skip',{state:'hidden'})
 }
 await wait(p,'Checkmate')
 await p.waitForTimeout(470);await p.screenshot({path:'docs/mate.png'})
 await wait(p,'Black wins by checkmate')
 await click(p,'dialog header [data-action="close"]')
 await click(p,'#homeButton')
 await click(p,'#start');await click(p,'[data-action="local"]')
 await solo(p)
 await click(p,'#new');await click(p,'[data-action="online"]')
 await p.waitForFunction(()=>location.hash.length>10)
 const b=await open(p.url().replace('/#','/CHESS.html#'))
 await wait(b,'Online Game — You play Black')
 // A first-time guest names themselves; the host's card for them shows it.
 await b.fill('#joinName','Guest');await click(b,'[data-action="joinGo"]')
 await p.waitForFunction(()=>document.querySelector('#far')!.textContent!.includes('Guest'))
 await p.selectOption('#speed','0');await b.selectOption('#speed','0')
 await move(p,'e2','e4');await wait(b,'e4')
 await move(b,'d7','d5',true);await wait(p,'d5')
 await move(p,'e4','d5');await wait(b,'exd5')
 await b.reload();await wait(b,'exd5')
 await wait(b,'Online Game — You play Black')
 await b.getByText('Game',{exact:true}).click()
 await click(b,'.drop [data-action="resign"]');await click(b,'[data-action="concede"]')
 await click(p,'dialog [data-action="rematch"]')
 await click(b,'dialog [data-action="rematch"]')
 await wait(b,'Online Game — You play White')
 await wait(p,'Online Game — You play Black')
 assert.equal(await p.locator('#log').innerText(),'')
 assert.deepEqual(errors,[])
 console.log('Local, online, reconnect, rematch passed')
}finally{await browser.close();server.close()}
