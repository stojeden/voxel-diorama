import {busExtension,rearDoor} from './ArticulatedBus';
import * as THREE from 'three';
import {SUNNY_QUARTER,getSunnyQuarterEntrances} from './SunnyQuarterLayout';
import {type QuarterPoint} from './QuarterLayout';
import {SHOP} from './ShopLayout';
import {schoolEntrances} from './SchoolStudy';
import {pavilionEntrances} from './PavilionStudy';
import {heatingEntrances} from './HeatingStudy';
import {nightShopEntrances} from './NightShopStudy';
import {MARKET} from './Supermarket';
import {TRANSIT,transitBusDoors,WAITING} from './TransitStudy';
import {RAIL,railDoors,RAIL_WAITING,railStationParts} from './RailStudy';
import {towerEntrances} from './TowerStudy';
import {sunnyTerminalWaiting} from './SunnyMarketHub';
import {SUNNY_CITYBOUND_STOP} from './SunnyCompletion';
import {createSunnyWorldLandmarks} from './SunnyWorldLandmarks';
import {collectSunnyWorldLighting} from './SunnyWorldLighting';
import {createSunnyWorldNavigation} from './SunnyWorldNavigation';

export interface SunnyAnchor {x:number;y:number;z:number}
export interface SunnyEntrance extends SunnyAnchor {
  id:string;buildingId:string;normal:QuarterPoint;width:number;height:number;
  thresholdY:number;kind:'residential'|'customer'|'delivery';level:number;
}

/** Metres in estate-local coordinates, NOT the archived urban-plan world frame.
 * Built lazily after composition; never discovered again during animation.
 */
export function createSunnyWorldContract(root:THREE.Group,longBus=false){
  root.updateWorldMatrix(true,true);
  const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const model=(name:string)=>{
    const object=root.getObjectByName(name);
    if(!object)throw new Error(`Sunny world: missing model ${name}`);
    const matrix=new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld);
    return {
      point(x:number,y:number,z:number):SunnyAnchor {const p=new THREE.Vector3(x,y,z).applyMatrix4(matrix);return {x:p.x,y:p.y,z:p.z};},
      normal(x:number,z:number):QuarterPoint {const n=new THREE.Vector3(x,0,z).transformDirection(matrix);return [n.x,n.z];},
    };
  };
  const entrances:SunnyEntrance[]=getSunnyQuarterEntrances().map(e=>{
    const building=SUNNY_QUARTER.buildings.find(b=>b.id===e.buildingId);
    const ribbon=building?.kind==='ribbon',shop=e.buildingId==='grocery';
    const outward=shop?0:ribbon?.13:.27;
    return {...e,x:e.x+e.normal[0]*outward,z:e.z+e.normal[1]*outward,y:shop?SHOP.door.bottom:ribbon?0:.085,
      thresholdY:shop?SHOP.floorY:ribbon?.16:.18,
      width:shop?SHOP.door.width:ribbon?1.12:1.08,
      height:shop?SHOP.door.height:ribbon?2.42:2.25,
      level:0,kind:shop?'customer':'residential'};
  });
  const add=(buildingId:string,space:ReturnType<typeof model>,e:{id:string;x:number;z:number;width:number;height:number},y:number,normal:QuarterPoint,kind:SunnyEntrance['kind'],level=0)=>{
    const p=space.point(e.x,y,e.z);
    entrances.push({...p,id:`${buildingId}/${e.id}`,buildingId,normal:space.normal(...normal),width:e.width,height:e.height,thresholdY:p.y,kind,level});
  };
  const school=model('Sunny / school');
  for(const e of schoolEntrances())add('school',school,e,e.y,[0,1],'customer');
  const pavilion=model('Sunny / service pavilion');
  for(const e of pavilionEntrances())add('pavilion',pavilion,e,e.bottom,[0,e.kind==='delivery'?-1:1],e.kind==='delivery'?'delivery':'customer',e.level);
  const market=model('Sunny / supermarket');
  add('market',market,{id:'customer',...MARKET.entrance},MARKET.floorY,[0,1],'customer');
  add('market',market,{id:'delivery',...MARKET.loading},MARKET.floorY,[0,-1],'delivery');
  const heating=model('Sunny / heating plant');
  for(const e of heatingEntrances())add('heating',heating,e,e.y,[0,1],e.id==='office'?'customer':'delivery');
  const tower=model('Sunny / broadcast tower');
  for(const e of towerEntrances())add('tower',tower,e,e.y,[0,1],'delivery');
  const night=model('B3 / ĆMA do osadzenia');
  for(const e of nightShopEntrances())add('cma',night,e,e.bottom,[0,e.normal],e.id==='customer'?'customer':'delivery');
  const grocery=model('Sunny / grocery 06–23');
  add('grocery-main',grocery,{id:'customer',...SHOP.door},SHOP.floorY,[0,1],'customer');
  const station=model('Sunny / municipal rail station');
  const stationParts=railStationParts(),ticketDoor=stationParts.find(p=>p.name==='office-door')!,ticketFloor=stationParts.find(p=>p.name==='office-floor')!;
  add('rail-office',station,{id:'customer',x:ticketDoor.x,z:ticketDoor.z,width:ticketDoor.w,height:ticketDoor.h},ticketDoor.y-ticketDoor.h/2,[0,1],'customer');
  entrances[entrances.length-1].thresholdY=station.point(0,ticketFloor.y+ticketFloor.h/2,0).y;

  const navigation=createSunnyWorldNavigation(root);
  const approach=(e:SunnyEntrance,distance=1.4)=>{
    const x=e.x+e.normal[0]*distance,z=e.z+e.normal[1]*distance;
    const surface=navigation.surfaceAt(x,z);
    const y=surface?.heightAt(x,z)??null,supported=e.level===0;
    return {x,z,y,supported,walkable:supported&&y!==null&&Math.abs(y-e.thresholdY)<.25&&navigation.isWalkable(x,z,.28)};
  };
  const busStop=(id:string,name:string,busLift:number,doorOffset=0)=>{
    const space=model(name);
    const doors:(typeof rearDoor)[]=transitBusDoors();
    if(longBus&&id!=='P0')doors.push(rearDoor);
    const shift=longBus&&id==='PT'?busExtension/2:0;
    return {id,kind:'bus' as const,
      waiting:WAITING.map(p=>space.point(p.x,TRANSIT.floor,p.z)),
      doors:doors.map((d,index)=>({...space.point(d.x+shift,d.y+busLift,d.z+doorOffset),id:`${id}/door-${index}`,width:d.width,height:d.height,normal:space.normal(0,1)})),
      // Model front is +X; production Bus has front -Z. Adapter must convert it.
      vehicleForward:space.normal(1,0),doorSide:'model-local-positive-Z' as const,
      hasRenderedVehicle:id==='PT',
    };
  };
  const p0=busStop('P0','Sunny / main-road stop P0',0);
  // The citybound bus pulls 2.5 m closer to its curb than the studio origin.
  const p0City=busStop('P0-city',SUNNY_CITYBOUND_STOP,0,2.5);
  const pt=busStop('PT','Hub / terminal stop',.015);
  // PT shelter/waiting group is shifted independently of its bus.
  const terminalSpace=model('Hub / terminal stop');
  pt.waiting=sunnyTerminalWaiting().map(p=>terminalSpace.point(p.x,TRANSIT.floor,p.z));
  const rail={id:'rail',kind:'rail' as const,waiting:RAIL_WAITING.map(p=>station.point(p.x,RAIL.platform.y,p.z)),
    doors:railDoors().map((d,index)=>({...station.point(d.x,d.y,d.z),id:`rail/door-${index}`,width:d.width,height:d.height,normal:station.normal(0,1)})),
    vehicleForward:station.normal(1,0),doorSide:'model-local-positive-Z' as const,hasRenderedVehicle:true};
  const landmarks=createSunnyWorldLandmarks(root);
  const addressEntries=entrances.filter(e=>e.kind==='residential');
  return {
    version:1 as const,coordinateSpace:'estate-local-metres' as const,
    ...landmarks,seedScope:'landscape-only' as const,entrances:entrances.map(e=>({...e,approach:approach(e)})),
    navigation,transport:{stops:[p0,pt,rail,p0City],journeyVerified:false as const},
    // Mount intent, NOT a claim that a mailbox mesh already exists.
    mailDelivery:addressEntries.map(e=>({entranceId:e.id,state:'planned-mount' as const,
      x:e.x+e.normal[1]*(e.width/2+.35)+e.normal[0]*.2,
      y:1.2,z:e.z-e.normal[0]*(e.width/2+.35)+e.normal[1]*.2})),
    roads:SUNNY_QUARTER.roads,
    lighting:collectSunnyWorldLighting(root),
    plannedLightSites:[...SUNNY_QUARTER.roads.flatMap(road=>road.points.map((p,index)=>({id:`${road.id}/${index}`,kind:'street' as const,x:p[0],z:p[1],state:'needs-placement-and-rig' as const}))),
      {id:'P0',kind:'stop' as const,...p0.waiting[0],state:'needs-placement-and-rig' as const},
      {id:'PT',kind:'stop' as const,...pt.waiting[0],state:'needs-placement-and-rig' as const},
      {id:'rail',kind:'station' as const,...rail.waiting[0],state:'needs-placement-and-rig' as const}],
    // Archived urban-plan coordinates, not Three.js matrixWorld coordinates.
    localToPlanWorld(p:SunnyAnchor):SunnyAnchor{return {...p,x:p.x+landmarks.origin.x,z:p.z+landmarks.origin.z};},
    planWorldToLocal(p:SunnyAnchor):SunnyAnchor{return {...p,x:p.x-landmarks.origin.x,z:p.z-landmarks.origin.z};},
  };
}
export type SunnyWorldContract=ReturnType<typeof createSunnyWorldContract>;
