import type {Role} from './catalog'
import type {ThemeId} from './figures'

// From shadow to specular highlight. The two armies keep distinct values,
// including when their cloth, fur and metal are different hues.
const ramps={
 silver:[0x435782,0x7193c4,0xa7c9ec,0xe3f8ff,0xffffff],
 obsidian:[0x12132e,0x262649,0x41436c,0x6f739e,0xc3caee],
 silk:[0x334993,0x366acf,0x71baff,0xcbe7ff,0xfff9df],
 wine:[0x340f2d,0x661534,0xa82142,0xe43b4a,0xff8765],
 gold:[0xc16327,0xee9734,0xffc849,0xffeb86,0xfff6b3],
 skin:[0x9a4640,0xd97754,0xffab68,0xffd491,0xffefc5],
 leather:[0x281732,0x53263b,0x884333,0xb57342,0xffc480],
 jade:[0x10304c,0x155974,0x169caa,0x4de3d4,0xc4fff5],
 violet:[0x211747,0x4d256f,0x7c39a5,0xc15ce6,0xffaff6],
 sage:[0x23374a,0x4a675e,0x879575,0xcacc93,0xffefc8],
 fur:[0x774032,0xb26d3f,0xedab58,0xffd998,0xfff3d6],
 ice:[0x1566ac,0x19cce4,0x72fcff,0xebffff,0xffffff],
 fire:[0xe21743,0xff4030,0xff8b33,0xffe770,0xffffff]
}
export function dyes(theme:ThemeId,role:Role,dark:boolean){
 const {silver,obsidian,silk,wine,gold,skin,leather,jade,violet,sage,fur,ice,fire}=ramps
 const steel=dark?obsidian:silver
 const robe=role==='b'||role==='q'
 const cloth=dark?(robe?violet:wine):theme==='war'?sage:theme==='robot'||role==='b'?jade:silk
 return {steel,cloth,trim:gold,skin,hair:dark?leather:fur,wood:leather,stone:steel,
   light:dark?fire:ice,fur:dark?leather:fur,leather,glow:dark?fire:ice,dark:[0x080b21]}
}
