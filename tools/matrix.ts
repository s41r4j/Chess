import {writeFileSync} from 'node:fs'
import {roles,cast} from '../src/catalog.ts'
import {scores} from '../src/duels.ts'
let doc='# Battle Theater\n\nAttacker | Defender | Scene | Beats | Exit\n---|---|---|---|---\n'
for(const a of roles)for(const b of roles){
 const [title,end,...beats]=scores[a][b]
 doc+=[cast[a],cast[b],title,beats.join(' → '),end].join(' | ')+'\n'
}
writeFileSync('docs/matrix.md',doc)
