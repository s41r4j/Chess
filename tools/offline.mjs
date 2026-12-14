// Assembles CHESS.html: the whole game in one file, including the engine, images and fonts.
import {readFileSync,writeFileSync} from 'node:fs'
const file=path=>readFileSync('dist/'+path)
const png=path=>'data:image/png;base64,'+file(path).toString('base64')
const lands=Object.fromEntries(['medieval','war','wild','samurai','robot'].map(id=>[id,[png('land-'+id+'.png'),png('top-'+id+'.png')]]))
const embedded={engine:['js','wasm'].map(ext=>file('stockfish-18-lite-single.'+ext).toString('base64')),lands}
const images=s=>s.replace(/(\.\.?\/)?(night|citadel|crest|icon-192)\.png/g,(_,__,name)=>png(name+'.png'))
const html=file('index.html').toString()
 .replace(/<script type="module" crossorigin src="\.?\/(.*?)"><\/script>/,(_,path)=>'<script>window.embedded='+JSON.stringify(embedded)+'</script><script type="module">'+images(file(path).toString()).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet" crossorigin href="\.?\/(.*?)">/,(_,path)=>'<style>'+images(file(path).toString()).replace(/url\(\.\/([\w.-]+\.woff2?)\)/g,(_,font)=>'url(data:font/'+font.split('.').pop()+';base64,'+file('assets/'+font).toString('base64')+')')+'</style>')
writeFileSync('CHESS.html',images(html.replace(/<link rel="manifest"[^>]*>/,''))+'\n<!--\n'+(file('credits.txt')+'\n'+file('stockfish.txt')).replaceAll('--','- -')+'\n-->')
writeFileSync('dist/CHESS.html',readFileSync('CHESS.html'))
