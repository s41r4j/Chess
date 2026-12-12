import {copyFileSync,writeFileSync,readFileSync} from 'node:fs'
const root='node_modules/stockfish/'
for(const ext of ['js','wasm']){
 const name='stockfish-18-lite-single.'+ext
 copyFileSync(root+'bin/'+name,'public/'+name)
}
writeFileSync('public/stockfish.txt',`Stockfish 18 Lite WASM by the Stockfish developers
Stockfish.js (c) 2026 Chess.com LLC. Unmodified npm release 18.0.8.
Source and build instructions https://github.com/nmrugg/stockfish.js/tree/93c994592dcf3b4b21052ab925e9b534df9c0918
https://github.com/nmrugg/stockfish.js
`+readFileSync(root+'Copying.txt','utf8'))
