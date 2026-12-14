import type * as THREE from 'three';
import {estateCars} from './EstateCars';
import {HEATING,heatingParking} from './HeatingStudy';
import {SUNNY_INDUSTRIAL_BENCHES,SUNNY_INDUSTRIAL_POSES} from './SunnyIndustrial';
import {SUNNY_MARKET_POSE,SUNNY_MARKET_BUILDING_POSE} from './SunnyMarketHub';
import {MARKET,marketCars} from './Supermarket';
import {SUNNY_SERVICE_POSES} from './SunnyQuarterServices';
import {SCHOOL} from './SchoolStudy';
import {PAVILION} from './PavilionStudy';
import {SHOP} from './ShopLayout';
import {NIGHT_SHOP} from './NightShopStudy';
import {TOWER} from './TowerStudy';
import {quarterRect,transformQuarterPoint,type QuarterPose} from './QuarterLayout';

// Actual walls rather than the larger planning reserves for stairs, fences and truck access.
export function serviceWalls(){
  const {school,pavilion}=SUNNY_SERVICE_POSES,{heating,tower}=SUNNY_INDUSTRIAL_POSES;
  const wall=(origin:{x:number;z:number},b:{x:number;z:number;w:number;d:number})=>
    quarterRect(origin.x+b.x,origin.z+b.z,b.w,b.d);
  const c=SCHOOL.connector;
  return [
    ...[SCHOOL.main,SCHOOL.wing,SCHOOL.gym].map(b=>wall(school,b)),
    quarterRect(school.x+(c.minX+c.maxX)/2,school.z+(c.minZ+c.maxZ)/2,c.maxX-c.minX,c.maxZ-c.minZ),
    quarterRect(pavilion.x-16,pavilion.z-1.5,14,11),
    quarterRect(pavilion.x-9+PAVILION.units.length*2.7,pavilion.z,PAVILION.units.length*5.4,8),
    quarterRect(SUNNY_MARKET_BUILDING_POSE.x,SUNNY_MARKET_BUILDING_POSE.z-11,MARKET.width,MARKET.depth),
    quarterRect(313,119,NIGHT_SHOP.depth,NIGHT_SHOP.width),quarterRect(300,228,SHOP.width,SHOP.depth),
    wall(heating,HEATING.hall),wall(heating,HEATING.annex),wall(tower,TOWER.service),
    quarterRect(465,82,3,3),
  ];
}

export function marketWorldCars(){
  return marketCars().map(p=>{
    const [x,z]=transformQuarterPoint([p.x,p.z],SUNNY_MARKET_POSE);
    return {x,z,rotation:p.rotation+SUNNY_MARKET_POSE.rotation};
  });
}

// Preserve the cached navigation snapshot. Both visual models and shadow stamps
// use the same occupied slots, including the rotated supermarket parking lot.
export function finishServiceGround(root:THREE.Group){
  const guarded=root.getObjectByName('Sunny / guarded parking')!;
  const parked:QuarterPose[]=guarded.userData.occupied;
  const market=marketWorldCars();
  root.getObjectByName('Market / statyczne samochody')!.removeFromParent();
  guarded.getObjectByName('Guarded / parked cars')!.removeFromParent();
  guarded.getObjectByName('Guarded / wheels')!.removeFromParent();
  root.add(estateCars([...market,...parked]));
  const heating=root.getObjectByName('Heating / cars')!;
  const ids=new Set(heating.userData.cars.map((p:{id:string})=>p.id));
  const h=SUNNY_INDUSTRIAL_POSES.heating;
  const yard=heatingParking().filter(slot=>ids.has(slot.id)).map(p=>({x:h.x+p.x,z:h.z+p.z,rotation:p.rotation}));
  return {cars:[...market,...parked,...yard],walls:serviceWalls(),benches:SUNNY_INDUSTRIAL_BENCHES};
}
