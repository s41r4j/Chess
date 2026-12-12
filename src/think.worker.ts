import {choose} from './opponent'
self.onmessage=({data})=>self.postMessage(choose(data.moves,data.budget))
