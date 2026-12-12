import type {Role} from './catalog'
export type Beat='bow'|'jab'|'parry'|'duck'|'taunt'|'charge'|'hop'|'slam'|'cast'|'hex'|'reflect'|'clash'|'stare'|'rush'|'spin'|'bonk'|'quake'|'feint'|'salute'
export type Exit='bounce'|'scatter'|'frog'|'lift'|'smoke'|'shrink'|'flatten'|'tumble'|'rain'|'sink'|'crown'|'ghost'
export type Score=[title:string,finish:Exit,...beats:Beat[]]
// Each row is an attacker. The last beat delivers the decisive hit.
export const scores:Record<Role,Record<Role,Score>>={
 p:{
  p:['After You','bounce','bow','bow','clash','hop','duck','jab'],
  n:['Loose Rivets','scatter','parry','duck','feint','bonk'],
  b:['Vault Service','lift','hex','hop','parry','jab'],
  r:['The Missing Brick','sink','quake','duck','jab','stare','bonk'],
  q:['Return Post','smoke','taunt','hex','reflect'],
  k:['Mind the Step','crown','bow','taunt','stare','duck','rush']},
 n:{
  p:['Shield Skip','tumble','salute','parry','spin','bonk'],
  n:['Some Assembly Required','scatter','salute','clash','parry','clash','duck','spin'],
  b:['Silence the Bell','ghost','hex','duck','charge','rush'],
  r:['Fault Line','rain','quake','clash','hop','slam'],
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
  r:['Urban Renewal','rain','taunt','quake','clash','hop','slam'],
  q:['Stone Cold','bounce','hex','charge','reflect','bonk'],
  k:['Royal Eviction','tumble','bow','taunt','charge','rush']},
 q:{
  p:['Pocket Guard','shrink','feint','duck','cast'],
  n:['Suit of Flight','lift','parry','hop','cast','spin'],
  b:['Midnight Mass','smoke','cast','hex','reflect','cast'],
  r:['Sand Castle','rain','quake','hop','charge','cast'],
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
export const duration=(score:Score)=>(score.length-2)*5+12
