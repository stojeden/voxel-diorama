export interface BenchFramePart {x:number;y:number;z:number;w:number;h:number;d:number}

/** Rear uprights attach to the seat's underframe, not merely to thin air behind its legs. */
export function benchFrameParts(x:number,z:number,legOffsets:readonly number[],seatBottom:number,backOffset:number,backTop:number):BenchFramePart[]{
  const rear=backOffset+Math.sign(backOffset)*.04,top=backTop+.015;
  return legOffsets.flatMap(dx=>[
    {x:x+dx,y:(seatBottom-.08+top)/2,z:z+rear,w:.06,h:top-(seatBottom-.08),d:.06},
    {x:x+dx,y:seatBottom-.015,z:z+rear/2,w:.065,h:.06,d:Math.abs(rear)+.15},
  ]);
}
