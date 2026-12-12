export const cast={p:'Pawn',n:'Knight',b:'Bishop',r:'Rook',q:'Queen',k:'King'}
export type Role=keyof typeof cast
export const roles=Object.keys(cast) as Role[]
export const lengths={idle:12,select:6,walk:8,ready:5,strike:5,sweep:6,guard:5,hit:5,fall:9,cheer:8}
export type Pose=keyof typeof lengths
export const poses=Object.keys(lengths) as Pose[]
