import { SplineCurve, Vector2 } from 'three';
import { SHOP, SHOP_BOUNDS } from './ShopLayout';

/** Ground-plane contracts shared by paths, doors, furniture and actual planting. */
export const ENTRY = { x: -1.45, z: -1.86 } as const;
export const KIOSK_ENTRY = { x: SHOP.door.x, z: SHOP.door.z } as const;
export const BENCH = { x: 3.6, z: 3.8, width: 1.65 } as const;
export const BEDS = [{x:6.1,z:3.4,rx:.8,rz:.6},{x:-6.1,z:3.25,rx:1.35,rz:.55}] as const;
export const PATHS = [
  {id:'klatka',width:1.5,points:[[ENTRY.x,ENTRY.z],[ENTRY.x,-.3],[ENTRY.x,2.4],[ENTRY.x,4.55]]},
  {id:'sklepik',width:1.3,points:[[ENTRY.x,2.5],[.4,2.5],[2.7,1.8],[KIOSK_ENTRY.x,KIOSK_ENTRY.z]]},
  {id:'lawka',width:.9,points:[[1.1,2.4],[2.2,3.05],[BENCH.x,3.1]]},
] as const;

export const sampledPaths = PATHS.map(path=>({
  ...path,
  samples:new SplineCurve(path.points.map(([x,z])=>new Vector2(x,z))).getPoints(160),
}));

export function distanceToSegment(x:number,z:number,a:Vector2,b:Vector2):number {
  const dx=b.x-a.x,dz=b.y-a.y;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.y)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-dx*t,z-a.y-dz*t);
}

const occupied = [
  {x0:-7.15,x1:1.15,z0:-7.15,z1:-1.95}, // facade and plinth
  {x0:SHOP_BOUNDS.minX-.16,x1:SHOP_BOUNDS.maxX+.16,z0:SHOP_BOUNDS.minZ-.16,z1:SHOP.door.z+.05},
  {x0:BENCH.x-1.15,x1:BENCH.x+1.15,z0:2.6,z1:4.4}, // seat + knees + approach
];

export function canPlant(x:number,z:number,radius:number):boolean {
  const margin=.1;
  if(Math.abs(x)+radius>7.9||z-radius< -7.9||z+radius>4.4)return false;
  for(const rect of occupied){
    const dx=Math.max(rect.x0-x,0,x-rect.x1),dz=Math.max(rect.z0-z,0,z-rect.z1);
    if(Math.hypot(dx,dz)<radius+margin)return false;
  }
  for(const path of sampledPaths)for(let i=1;i<path.samples.length;i++){
    if(distanceToSegment(x,z,path.samples[i-1],path.samples[i])<path.width/2+radius+margin)return false;
  }
  return true;
}
