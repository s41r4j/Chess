import {writeFileSync} from 'node:fs'
import {roles} from '../src/catalog.ts'
import {themes} from '../src/figures.ts'
import {script} from '../src/duels.ts'

let doc='# Battle Theater\n\nKing defenders appear only in exhibitions.\n'
for(const {name,names,id} of themes){
 doc+='\n## '+name+'\n\nAttacker | Defender | Scene | Beats | Exit\n---|---|---|---|---\n'
 for(const a of roles)for(const b of roles){
   const [title,end,...beats]=script(id,a,b)
   doc+=[names[a],names[b],title,beats.join(' → '),end].join(' | ')+'\n'
 }
}
writeFileSync('docs/matrix.md',doc)
