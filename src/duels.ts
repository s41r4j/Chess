import type {ThemeId} from './figures'
import type {Role} from './catalog'
export type Beat='bow'|'jab'|'parry'|'duck'|'taunt'|'charge'|'hop'|'slam'|'cast'|'hex'|'reflect'|'clash'|'stare'|'rush'|'spin'|'bonk'|'quake'|'feint'|'salute'
export type Exit='bounce'|'scatter'|'frog'|'lift'|'smoke'|'shrink'|'flatten'|'tumble'|'rain'|'sink'|'crown'|'ghost'
export type Score=[title:string,finish:Exit,...beats:Beat[]]
// Each row is an attacker. The last beat delivers the decisive hit.
export const scores:Record<Role,Record<Role,Score>>={
 p:{
  p:['After You','bounce','bow','clash','hop','duck','jab'],
  n:['Loose Rivets','scatter','parry','duck','feint','bonk'],
  b:['Vault Service','lift','hex','hop','parry','jab'],
  r:['The Missing Brick','sink','duck','jab','stare','bonk'],
  q:['Return Post','smoke','taunt','hex','reflect'],
  k:['Mind the Step','crown','bow','taunt','stare','duck','rush']},
 n:{
  p:['Shield Skip','tumble','salute','parry','spin','bonk'],
  n:['Some Assembly Required','scatter','salute','clash','parry','clash','duck','spin'],
  b:['Silence the Bell','ghost','hex','duck','charge','rush'],
  r:['Fault Line','rain','clash','hop','slam'],
  q:['The Mirror Blade','lift','salute','hex','reflect','spin'],
  k:['A Short Reign','shrink','bow','parry','feint','jab']},
 b:{
  p:['A Small Blessing','frog','bow','parry','charge','cast'],
  n:['Heavy Conscience','sink','duck','bonk','stare','quake'],
  b:['Double Vision','ghost','bow','cast','hex','reflect'],
  r:['The Last Trumpet','scatter','quake','charge','bonk','cast'],
  q:['Counterspell','shrink','hex','reflect','hex','charge','cast'],
  k:['Divine Right','lift','taunt','bow','spin','bonk']},
 r:{
  p:['Mind the Mortar','flatten','stare','parry','hop','slam'],
  n:['Castle Crush','scatter','clash','charge','rush','hop','slam'],
  b:['Foundation Trouble','sink','hex','stare','quake'],
  r:['Urban Renewal','rain','taunt','clash','hop','slam'],
  q:['Stone Cold','bounce','hex','charge','reflect','bonk'],
  k:['Royal Eviction','tumble','bow','taunt','charge','rush']},
 q:{
  p:['Pocket Guard','shrink','feint','duck','cast'],
  n:['Suit of Flight','lift','parry','hop','cast','spin'],
  b:['Midnight Mass','smoke','cast','hex','reflect','cast'],
  r:['Sand Castle','rain','hop','charge','cast'],
  q:['A Familiar Face','frog','taunt','cast','hex','reflect','charge','cast'],
  k:['Crown Jewel','crown','bow','charge','stare','cast']},
 k:{
  p:['Kneel, Please','flatten','taunt','parry','stare','bonk'],
  n:['Old School','tumble','salute','duck','parry','spin'],
  b:['King’s Pardon','ghost','hex','feint','rush'],
  r:['Eminent Domain','sink','stare','bonk','quake','slam'],
  q:['Royal Decree','smoke','bow','hex','reflect','jab'],
  k:['Succession','crown','salute','bow','clash','parry','feint','spin']}
}
export type Special='fire'|'bayonet'|'grenade'|'incoming'|'shell'|'advance'
 |'bite'|'pounce'|'tussle'|'stomp'|'roar'|'headbutt'|'stampede'
 |'iai'|'lock'|'whirl'|'leap'|'wind'|'dash'
 |'rocket'|'blink'|'saber'|'shield'|'emp'|'boost'
export type Finish=Exit|'blast'|'flee'|'slice'|'glitch'
export type Action=Beat|Special
export type Script=[title:string,finish:Finish,...actions:Action[]]
type Plan=[title:string,finish:Finish,approach:Action,...attack:Action[]]
type Army=Record<Role,Plan>
type World=Exclude<ThemeId,'medieval'>

// A plan belongs to one character, with a response inserted at the point
// when the defender sees the approach. Each move drives its own stage action.
const plans:Record<World,Army>={
 war:{
   p:['Close Quarters','tumble','advance','fire','bayonet'],
   n:['Breakthrough','scatter','salute','advance','rush','spin'],
   b:['Signal Flare','blast','stare','charge','shell'],
   r:['Rolling Thunder','blast','advance','fire','fire'],
   q:['Under Cover','smoke','feint','grenade'],
   k:['The Last Order','rain','taunt','shell','advance','fire']
 },
 wild:{
   p:['Rabbit Hole','sink','hop','hop','headbutt'],
   n:['Unbridled','tumble','stampede','headbutt','stomp'],
   b:['Night Flight','lift','stare','hop','wind'],
   r:['Heavy Footsteps','flatten','stomp','stampede','stomp'],
   q:['Stalking Shadow','scatter','feint','pounce','tussle'],
   k:['King of the Pride','flee','taunt','bite','roar']
 },
 samurai:{
   p:['Reed in the Wind','tumble','bow','feint','jab'],
   n:['One Breath','slice','salute','stare','iai'],
   b:['Bell of the Temple','ghost','bow','whirl','wind'],
   r:['Falling Eaves','rain','stare','quake','slam'],
   q:['Fan of Petals','slice','wind','dash','whirl'],
   k:['The Crescent Moon','crown','taunt','lock','leap']
 },
 robot:{
   p:['Return to Sender','scatter','shield','rocket'],
   n:['Afterimage','slice','boost','blink','saber'],
   b:['Closed Circuit','glitch','stare','charge','emp'],
   r:['Target Lock','blast','charge','cast','cast'],
   q:['System Override','shrink','blink','shield','emp'],
   k:['Orbital Drop','glitch','salute','rocket','boost','slam']
 }
}
// Response beats animate both sides. A fast counter forces the attacker
// to evade, a heavy unit holds ground, and a leader challenges the advance.
const responses:Record<World,Record<Role,Action[]>>={
 war:{p:['incoming'],n:['duck'],b:['incoming','hop'],r:['incoming','incoming'],q:['parry'],k:['salute','incoming']},
 wild:{p:['duck'],n:['parry'],b:['stare','duck'],r:['hop','duck'],q:['tussle'],k:['stare','parry']},
 samurai:{p:['parry'],n:['lock'],b:['duck'],r:['hop','lock'],q:['lock','duck'],k:['bow','parry']},
 robot:{p:['parry'],n:['saber'],b:['hex'],r:['duck','hex'],q:['shield'],k:['saber','shield']}
}
export function script(theme:ThemeId,a:Role,b:Role):Script{
 if(theme==='medieval')return scores[a][b]
 const [title,exit,approach,...attack]=plans[theme][a]
 return [title,exit,approach,...responses[theme][b],...attack]
}
export const duration=(score:Script)=>(score.length-2)*5+12
