import { getFamilyPlan, type FamilyVariant, type FamilyDefinition } from './BuildingFamily';
import { getRibbonPlan, type RibbonVariant, type RibbonDefinition } from './RibbonBuilding';
import { SHOP } from './ShopLayout';
import { courtyardPathOutline, distanceToPolygon, pointInPolygon, pointSegmentDistance, type CourtyardPoint } from './CourtyardLayout';

export type QuarterPoint=CourtyardPoint;
export interface QuarterPose {x:number;z:number;rotation:number}
export type QuarterBuilding=QuarterPose&{id:string}&(
  {kind:'ribbon';variant:RibbonVariant|RibbonDefinition}|{kind:'family';variant:FamilyVariant|FamilyDefinition});
export interface QuarterPath {id:string;width:number;points:readonly QuarterPoint[]}
export interface QuarterEntrance {id:string;buildingId:string;x:number;z:number;normal:QuarterPoint}
export interface QuarterFootprint {id:string;kind:'building'|'shop';points:QuarterPoint[]}
export interface QuarterParking extends QuarterPose {id:string;width:number;depth:number;count:number}
export interface QuarterBench extends QuarterPose {id:string;pathId:string}

/** Same handedness as Object3D.rotation.y. No second, approximate entrance map. */
export function transformQuarterPoint(point:QuarterPoint,pose:QuarterPose):[number,number]{
  const c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
  return [pose.x+c*point[0]+s*point[1],pose.z-s*point[0]+c*point[1]];
}
export function quarterRect(x:number,z:number,width:number,depth:number,rotation=0):QuarterPoint[]{
  return ([[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]] as QuarterPoint[])
    .map(point=>transformQuarterPoint(point,{x,z,rotation}));
}

const buildings:QuarterBuilding[]=[
  {id:'meadow-ribbon',kind:'ribbon',variant:'low',x:-36,z:-12,rotation:0},
  // Its entrance side looks west into the courtyard; the back looks beyond B3.
  {id:'east-block',kind:'family',variant:'long',x:53,z:0,rotation:-Math.PI/2},
];
// Model coordinates intentionally retain SHOP's accepted dimensions and door.
const shop:QuarterPose={x:-SHOP.center.x,z:30,rotation:0};
const bounds={minX:-65,maxX:78,minZ:-100,maxZ:72};

export function getQuarterEntrances():QuarterEntrance[]{
  const entries=buildings.flatMap(building=>{
    const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
    return plan.entrances.map((entry,index)=>{
      const [x,z]=transformQuarterPoint([entry.x,entry.z],building);
      const normal=transformQuarterPoint(entry.normal,{...building,x:0,z:0});
      return {id:`${building.id}/entry-${index}`,buildingId:building.id,x,z,normal};
    });
  });
  const [x,z]=transformQuarterPoint([SHOP.door.x,SHOP.door.z],shop);
  entries.push({id:'grocery/entry',buildingId:'grocery',x,z,normal:transformQuarterPoint([0,1],{...shop,x:0,z:0})});
  return entries;
}

export function getQuarterFootprints():QuarterFootprint[]{
  const footprints:QuarterFootprint[]=buildings.map(building=>{
    const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
    return {id:building.id,kind:'building',points:plan.outline.map(point=>transformQuarterPoint(point,building))};
  });
  // Reserve the roof overhang, front canvas and side display, not merely walls.
  const local=quarterRect(SHOP.center.x,SHOP.center.z+.45,SHOP.width+.8,SHOP.depth+1.7);
  footprints.push({id:'grocery',kind:'shop',points:local.map(point=>transformQuarterPoint(point,shop))});
  return footprints;
}

const roads:QuarterPath[]=[
  {id:'estate-road',width:6.5,points:[[bounds.minX,55],[bounds.maxX,55]]},
  {id:'quarter-access',width:5.5,points:[[-49,55],[-49,39]]},
  {id:'service-loop',width:5.5,points:[[-49,39],[-49,9.5],[39,9.5],[39,39],[-49,39]]},
];
const parking:QuarterParking[]=[
  {id:'ribbon-west-parking',x:-21,z:14.75,width:20,depth:5,rotation:0,count:8},
  {id:'ribbon-east-parking',x:20,z:14.75,width:12.5,depth:5,rotation:0,count:5},
  {id:'shop-parking',x:-23,z:33.75,width:12.5,depth:5,rotation:0,count:5},
];
const paths:QuarterPath[]=[
  {id:'ribbon-front',width:1.8,points:[[-43.5,3.5],[44,3.5]]},
  {id:'west-walk',width:1.8,points:[[-43.5,3.5],[-43.5,49]]},
  {id:'east-walk',width:1.8,points:[[44,-3],[44,49]]},
  // South of the parking row, then north of the shop's solid front wall.
  // Width matters: a centreline at z=30 alone would cut 0.6 m into the shop.
  {id:'shop-walk',width:1.8,points:[[-43.5,30],[-8,30],[-5,31.3],[5,31.3],[8,30],[44,30]]},
  {id:'estate-walk',width:2,points:[[-61,49],[74,49]]},
  {id:'garden-west',width:1.4,points:[[-43.5,23.5],[-12,23.5],[-12,30]]},
  {id:'garden-east',width:1.4,points:[[44,25.5],[17,25.5],[17,30]]},
  // The meadow is behind the buildings, reached around the western end.
  {id:'meadow-walk',width:1.6,points:[[-43.5,3.5],[-43.5,-26],[-27,-39],[-10,-62],[6,-93]]},
];
for(const entry of getQuarterEntrances()){
  const start:QuarterPoint=[entry.x+entry.normal[0]*.04,entry.z+entry.normal[1]*.04];
  const clear:QuarterPoint=[entry.x+entry.normal[0]*1.5,entry.z+entry.normal[1]*1.5];
  const end:QuarterPoint=entry.buildingId==='meadow-ribbon'?[clear[0],3.5]:entry.buildingId==='east-block'?[44,clear[1]]:[clear[0],31.3];
  // The shop opens directly onto its walk; do not overshoot north into parking
  // and double back merely to reuse the deeper residential entry approach.
  paths.push({id:entry.id,width:1.5,points:entry.buildingId==='grocery'?[start,end]:[start,clear,end]});
}
const benches:QuarterBench[]=[
  {id:'garden-west-seat',x:-24,z:24.5,rotation:0,pathId:'garden-west'},
  {id:'garden-east-seat',x:25,z:26.5,rotation:0,pathId:'garden-east'},
  {id:'meadow-seat',x:-39,z:-30,rotation:-Math.PI/4,pathId:'meadow-seat-walk'},
];
const meadowSeatJunction:QuarterPoint=[-43.5+16.5*.23,-26-13*.23];
paths.push({id:'meadow-seat-walk',width:1.2,points:[meadowSeatJunction,[-39,-30.8]]});
const carSlots=parking.flatMap(row=>Array.from({length:row.count},(_,index)=>{
  const along=-row.width/2+(index+.5)*row.width/row.count;
  const [x,z]=transformQuarterPoint([along,0],row);
  return {id:`${row.id}/bay-${index}`,x,z,rotation:row.rotation+(row.id==='shop-parking'?Math.PI:0)};
}));

const trees=[
  {x:-57,z:-23,h:8.5,r:2.1},{x:-52,z:-31,h:7.4,r:1.9},{x:-47,z:-43,h:8.2,r:2},
  {x:-30,z:-29,h:7.1,r:1.8},{x:-18,z:-27,h:7.8,r:2},{x:3,z:-27,h:8.5,r:2.2},
  {x:27,z:-27,h:7.8,r:2.1},{x:43,z:-29,h:8.3,r:2},{x:58,z:-25,h:7.5,r:1.9},
  {x:-36,z:27,h:7,r:1.8},{x:-30,z:27.5,h:6.2,r:1.6},{x:-20,z:27.5,h:6.8,r:1.7},
  {x:11,z:20.8,h:7.5,r:1.8},{x:29,z:27.8,h:7.1,r:1.8},{x:32,z:22,h:6.5,r:1.6},
  {x:-35,z:45,h:7.4,r:1.8},{x:-15,z:44.5,h:6.7,r:1.7},{x:8,z:44.5,h:7.4,r:1.9},{x:29,z:44.5,h:6.9,r:1.7},
  {x:62,z:9,h:7.3,r:1.8},{x:63,z:20,h:7.8,r:2},{x:59,z:35,h:7.2,r:1.8},
  {x:-51,z:64,h:7.1,r:1.8},{x:-28,z:64,h:7.4,r:1.8},{x:0,z:64,h:7.6,r:1.9},{x:25,z:64,h:7.2,r:1.8},{x:51,z:64,h:7.5,r:1.9},
];
const plantClusters:QuarterPoint[]=[[-37,21],[-34,27.8],[-25,28],[-17,20],[10,21],[30,22],[31,27.8],[57,30],[-31,-24],[-19,-24],[7,-25],[26,-25],[43,-32]];
const flowerPatches:QuarterPoint[]=[[-35,21],[-16,27],[13,27.8],[30,21]];
const hedges:Array<readonly[number,number,number,number]>=[];
for(let x=-32;x<=-17;x+=1.2)hedges.push([x,20.2,.5,.38]);
for(let z=21;z<=28.2;z+=1.2)hedges.push([32.8,z,.38,.5]);

export const QUARTER={
  bounds,buildings,shop,roads,paths,parking,carSlots,benches,trees,plantClusters,flowerPatches,hedges,
  meadow:{minX:bounds.minX,maxX:bounds.maxX,minZ:bounds.minZ,maxZ:-23},
  crossings:[
    {x:-43.5,z:9.5,rotation:0,width:1.8,length:5.5},
    {x:-43.5,z:39,rotation:0,width:1.8,length:5.5},
    {x:39,z:30,rotation:Math.PI/2,width:1.8,length:5.5},
    {x:39,z:25.5,rotation:Math.PI/2,width:1.4,length:5.5},
    {x:-49,z:49,rotation:Math.PI/2,width:2,length:5.5},
  ],
} as const;

const footprints=getQuarterFootprints();
const roadOutlines=roads.map(courtyardPathOutline),pathOutlines=paths.map(courtyardPathOutline);
function distanceToOutline(x:number,z:number,{outer,holes}:ReturnType<typeof courtyardPathOutline>):number{
  if(pointInPolygon(x,z,outer)&&!holes.some(hole=>pointInPolygon(x,z,hole)))return 0;
  return Math.min(...[outer,...holes].flatMap(ring=>ring.map((point,index)=>pointSegmentDistance(x,z,point,ring[(index+1)%ring.length]))));
}
const reserved=[...footprints.map(footprint=>footprint.points),...parking.map(row=>quarterRect(row.x,row.z,row.width,row.depth,row.rotation)),...benches.map(bench=>quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation))];

/** Exclusion uses complete footprints and the same miter polygons as the renderer. */
export function canPlantQuarter(x:number,z:number,radius:number):boolean{
  if(x-radius<bounds.minX+.3||x+radius>bounds.maxX-.3||z-radius<bounds.minZ+.3||z+radius>bounds.maxZ-.3)return false;
  if(reserved.some(polygon=>distanceToPolygon(x,z,polygon)<radius+.45))return false;
  if(roadOutlines.some(outline=>distanceToOutline(x,z,outline)<radius+.35))return false;
  if(pathOutlines.some(outline=>distanceToOutline(x,z,outline)<radius+.2))return false;
  return true;
}
export function canPlaceQuarterTree(x:number,z:number,trunkRadius:number,crownRadius:number):boolean{
  return canPlantQuarter(x,z,trunkRadius)&&footprints.every(footprint=>distanceToPolygon(x,z,footprint.points)>crownRadius*1.65+1.35);
}
