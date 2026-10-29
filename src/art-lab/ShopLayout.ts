/** The prototype's common metric scale, not a claim of building-code certification. */
export const ADULT_HEIGHT=1.75;
export const SHOP={
  center:{x:4.5,z:-2.55},width:5.5,depth:4.5,wallHeight:3.25,roofHeight:.8,
  floorY:.12,wallThickness:.15,
  door:{x:3.1,z:-.14,width:1.1,height:2.35,bottom:.12},
  awning:{width:5.8,depth:1.1,underside:2.65},
} as const;
export const SHOP_BOUNDS={
  minX:SHOP.center.x-SHOP.width/2,maxX:SHOP.center.x+SHOP.width/2,
  minZ:SHOP.center.z-SHOP.depth/2,maxZ:SHOP.center.z+SHOP.depth/2,
} as const;
export const SCALE_PEOPLE=[
  {x:SHOP.door.x,z:1.1,heading:Math.PI,floorY:.04},
  {x:-.9,z:-.3,heading:.3,floorY:.04},
  {x:5.8,z:-3.5,heading:0,floorY:SHOP.floorY+.03},
] as const;
