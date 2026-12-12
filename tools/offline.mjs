import {readFileSync,writeFileSync} from 'node:fs'
const file=path=>readFileSync('dist/'+path)
const png=path=>'data:image/png;base64,'+file(path).toString('base64')
const embedded={engine:['js','wasm'].map(ext=>file('stockfish-18-lite-single.'+ext).toString('base64')),overhead:png('overhead.png'),atlas:png('court.png'),land:png('valley.png'),meta:JSON.parse(file('court.json'))}
const html=file('index.html').toString()
 .replace(/<script type="module" crossorigin src="\/(.*?)"><\/script>/,(_,path)=>'<script>window.embedded='+JSON.stringify(embedded)+'</script><script type="module">'+file(path)+'</script>')
 .replace(/<link rel="stylesheet" crossorigin href="\/(.*?)">/,(_,path)=>'<style>'+file(path).toString().replace(/\/assets\/[\w.-]+\.woff2?/g,url=>'data:font/'+url.split('.').pop()+';base64,'+file(url.slice(1)).toString('base64'))+'</style>')
 .replaceAll('/night.png',png('night.png'))
 .replaceAll('/crest.png',png('crest.png'))
writeFileSync('CHESS.html',html+'\n<!--\n'+(file('credits.txt')+'\n'+file('stockfish.txt')).replaceAll('--','- -')+'\n-->')
writeFileSync('dist/CHESS.html',readFileSync('CHESS.html'))
