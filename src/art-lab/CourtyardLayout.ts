import { getFamilyPlan, type FamilyVariant } from './BuildingFamily';
import { SHOP } from './ShopLayout';

export type CourtyardPoint=readonly [number,number];
export interface CourtyardBuilding {id:string;variant:FamilyVariant;x:number;z:number;rotation:number}
export interface CourtyardPath {id:string;width:number;points:readonly CourtyardPoint[];crossing?:boolean;surface?:'outer-walk'}
export interface CourtyardEntrance {id:string;buildingId:string;x:number;z:number;normal:CourtyardPoint}
export interface CourtyardParking {id:string;x:number;z:number;width:number;depth:number;rotation:number;count:number}
export interface CourtyardBench {id:string;x:number;z:number;rotation:number;pathId:string}
export interface CourtyardPathOutline {outer:CourtyardPoint[];holes:CourtyardPoint[][]}
export const BENCH_PAD={width:2.4,depth:1.9} as const;

function roundedWalkPoints(hx:number,hz:number,r:number):CourtyardPoint[]{
  const points:CourtyardPoint[]=[[-hx+r,-hz],[hx-r,-hz]];
  const corner=(a:CourtyardPoint,c:CourtyardPoint,b:CourtyardPoint)=>{
    for(let i=1;i<=12;i++){const t=i/12,s=1-t;points.push([s*s*a[0]+2*s*t*c[0]+t*t*b[0],s*s*a[1]+2*s*t*c[1]+t*t*b[1]]);}
  };
  corner([hx-r,-hz],[hx,-hz],[hx,-hz+r]);points.push([hx,hz-r]);
  corner([hx,hz-r],[hx,hz],[hx-r,hz]);points.push([-hx+r,hz]);
  corner([-hx+r,hz],[-hx,hz],[-hx,hz-r]);points.push([-hx,-hz+r]);
  corner([-hx,-hz+r],[-hx,-hz],[-hx+r,-hz]);
  return points;
}

const buildings:CourtyardBuilding[]=[
  {id:'north-block',variant:'long',x:-24,z:-17,rotation:0},
  {id:'south-corner',variant:'corner',x:24,z:17,rotation:Math.PI},
  {id:'west-block',variant:'short',x:-24,z:12,rotation:Math.PI/2},
];
const shop={x:-7,z:-2,offsetX:-11.5,offsetZ:.55};
const road={x:34,z:27,width:5.5,radius:5};
const parking:CourtyardParking[]=[
  {id:'north-parking',x:-12,z:-21.5,width:20,depth:5,rotation:0,count:8},
  {id:'south-parking',x:14.5,z:21.5,width:15,depth:5,rotation:0,count:6},
  {id:'west-parking',x:-28.5,z:8.75,width:7.5,depth:5,rotation:Math.PI/2,count:3},
];

/** Same Y-axis rotation as THREE.Object3D, shared by doors and footprint tests. */
export function transformCourtyardPoint(point:CourtyardPoint,pose:{x:number;z:number;rotation:number}):[number,number]{
  const c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
  return [pose.x+c*point[0]+s*point[1],pose.z-s*point[0]+c*point[1]];
}

export function courtyardEntrances():CourtyardEntrance[]{
  return buildings.flatMap(building=>getFamilyPlan(building.variant).entrances.map((entry,i)=>{
    const [x,z]=transformCourtyardPoint([entry.x,entry.z],building);
    const normal=transformCourtyardPoint(entry.normal,{...building,x:0,z:0});
    return {id:`${building.id}/entry-${i}`,buildingId:building.id,x,z,normal};
  }));
}

export function courtyardBuildingFootprints():Array<{id:string;points:CourtyardPoint[]}>{
  return buildings.map(building=>({id:building.id,points:getFamilyPlan(building.variant).outline.map(point=>transformCourtyardPoint(point,building))}));
}

const paths:CourtyardPath[]=[
  {id:'main-spine',width:1.6,points:[[-30.8,-7],[30.8,-7]]},
  {id:'left-spine',width:1.5,points:[[-15,-7],[-15,14]]},
  {id:'east-spine',width:1.5,points:[[10,-7],[10,10.6]]},
  {id:'south-front',width:1.5,points:[[6.5,10.6],[25,10.6]]},
  {id:'inner-loop',width:1.5,points:[[-25.2,-18.2],[26,-18.2],[26,18.2],[-25.2,18.2],[-25.2,-18.2]]},
  {id:'left-loop-link',width:1.5,points:[[-15,14],[-15,18.2]]},
  {id:'east-loop-link',width:1.5,points:[[25,10.6],[26,10.6]]},
  {id:'crossing-west',width:1.6,points:[[-37.25,-7],[-30.8,-7]],crossing:true},
  {id:'crossing-east',width:1.6,points:[[30.8,-7],[37.25,-7]],crossing:true},
  {id:'outer-walk',width:1,points:roundedWalkPoints(37.25,30.25,8.25),surface:'outer-walk'},
];
for(const entry of courtyardEntrances()){
  const start:CourtyardPoint=[entry.x+entry.normal[0]*.05,entry.z+entry.normal[1]*.05];
  let end:CourtyardPoint;
  if(entry.buildingId==='north-block')end=[entry.x,-7];
  else if(entry.buildingId==='west-block')end=[-15,entry.z];
  else if(entry.normal[0]>.9)end=[10,entry.z];
  else end=[entry.x,10.6];
  paths.push({id:entry.id,width:1.5,points:[start,end]});
}
const shopEntry={x:SHOP.door.x+shop.offsetX,z:SHOP.door.z+shop.offsetZ};
paths.push({id:'shop-entry',width:1.3,points:[[shopEntry.x,shopEntry.z],[shopEntry.x,3],[-15,3]]});

const benches:CourtyardBench[]=[
  {id:'garden-west',x:-10,z:9,rotation:0,pathId:'bench-west'},
  {id:'garden-east',x:-4,z:9,rotation:0,pathId:'bench-east'},
  {id:'east-seat',x:19,z:3.5,rotation:Math.PI/2,pathId:'bench-right'},
  {id:'west-seat',x:-20,z:-1,rotation:0,pathId:'bench-left'},
];
paths.push(
  {id:'bench-west',width:1,points:[[-15,8.2],[-10,8.2]]},
  {id:'bench-east',width:1,points:[[-10,8.2],[-4,8.2]]},
  {id:'bench-right',width:1,points:[[10,3.5],[18.2,3.5]]},
  {id:'bench-left',width:1,points:[[-20,-7],[-20,-1.8]]},
);

const beds=[{x:-7,z:10,rx:1.4,rz:.7},{x:-11,z:5,rx:1.7,rz:.65},{x:16,z:-2.3,rx:2,rz:1.1},{x:-23,z:-4,rx:1.4,rz:1.1}];
// Distinct garden rooms and outer groves, not an even grid of trees.
const trees=[
  {x:-28,z:-13,h:6.1,r:1.6},{x:-29,z:-9.5,h:5.6,r:1.5},
  {x:-26.5,z:-3,h:6.5,r:1.7},{x:-28,z:.5,h:5.5,r:1.5},
  {x:-13.25,z:-2,h:6.8,r:1.6},{x:-13,z:.6,h:5.8,r:1.5},
  {x:-12.2,z:12.4,h:6.5,r:1.6},{x:-8.6,z:13,h:5.4,r:1.5},{x:-5,z:13.2,h:6.3,r:1.6},
  {x:16,z:-11.8,h:7,r:1.8},{x:20,z:-10.7,h:6.5,r:1.7},{x:24,z:-11.7,h:7.2,r:1.8},
  {x:15,z:-.2,h:6,r:1.6},{x:19,z:.3,h:7,r:1.7},{x:23,z:3.5,h:6.2,r:1.6},
  {x:29,z:9,h:6.8,r:1.6},{x:28,z:14,h:6.3,r:1.5},
  {x:6,z:-20.8,h:7.5,r:1.7},{x:11,z:-21.2,h:6.5,r:1.7},{x:16,z:-20.6,h:7,r:1.8},{x:22,z:-20.8,h:6.5,r:1.7},
  {x:-19,z:22,h:6.4,r:1.7},{x:-14.5,z:22.5,h:7.1,r:1.8},{x:-10,z:22,h:6.2,r:1.7},{x:-5,z:22,h:6.8,r:1.8},{x:0,z:22,h:6.3,r:1.7},
];
const plantClusters:CourtyardPoint[]=[
  [-28,-13],[-28,-10],[-26.5,-3],[-28,.5],[-12.8,-2],[-12,1],[-11,5],[-7,10],[-12,12.4],[-8.5,13],[-5,13.2],
  [15,-11.5],[19,-11],[24,-11.5],[16,-2.3],[15,.2],[23,3.5],[23,7.5],[28,9],[28,14],
  [6,-21],[11,-21],[16,-21],[22,-21],[-19,22],[-14,22.5],[-10,22],[-5,22],[0,22],[-23,-4],
];
const flowerPatches:CourtyardPoint[]=beds.map(b=>[b.x,b.z]);
const hedges:Array<readonly [number,number,number,number]>=[];
for(const x of [-12,-11,-10,-9,-8,-7,-6,-5,-4])hedges.push([x,11.3,.48,.42]);
for(const z of [-4,-3,-2,-1,0,1])hedges.push([21.9,z,.48,.42]);
for(const x of [-23,-22,-21,-20,-19,-18])hedges.push([x,-9.4,.42,.35]);
for(const x of [13,14,15,16,17,18,19,20])hedges.push([x,-4.8,.45,.4]);

const carSlots=parking.flatMap(row=>Array.from({length:row.count},(_,index)=>{
  const along=-row.width/2+(index+.5)*(row.width/row.count);
  const [x,z]=transformCourtyardPoint([along,0],row);
  return {id:`${row.id}/bay-${index}`,x,z,rotation:row.rotation+(row.id==='south-parking'?Math.PI:0)};
}));

export const COURTYARD={bounds:{minX:-38,maxX:38,minZ:-32,maxZ:32},buildings,shop,shopEntry,road,roadEntry:{x:0,fromZ:27,toZ:32,width:5.5},parking,paths,benches,beds,trees,
  plantClusters,flowerPatches,hedges,carSlots,crossings:[{x:-34,z:-7},{x:34,z:-7}]} as const;
/** The exact polyline network drawn by the courtyard renderer. */
export const pathSamples=paths;

export function pointSegmentDistance(x:number,z:number,a:CourtyardPoint,b:CourtyardPoint):number{
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
function polygonArea(points:readonly CourtyardPoint[]):number{
  return points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-q[0]*p[1];},0)/2;
}

/** Exact finite miter polygons consumed by both rendering and planting exclusion. */
export function courtyardPathOutline(path:Pick<CourtyardPath,'points'|'width'>):CourtyardPathOutline{
  const input=path.points;
  const closed=input.length>2&&Math.hypot(input[0][0]-input[input.length-1][0],input[0][1]-input[input.length-1][1])<1e-6;
  const points=closed?input.slice(0,-1):input;
  const left:CourtyardPoint[]=[],right:CourtyardPoint[]=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],before=points[closed?(i+points.length-1)%points.length:Math.max(0,i-1)],after=points[closed?(i+1)%points.length:Math.min(points.length-1,i+1)];
    let ax=p[0]-before[0],az=p[1]-before[1],bx=after[0]-p[0],bz=after[1]-p[1];
    if(!closed&&i===0){ax=bx;az=bz;}if(!closed&&i===points.length-1){bx=ax;bz=az;}
    const al=Math.hypot(ax,az)||1,bl=Math.hypot(bx,bz)||1;ax/=al;az/=al;bx/=bl;bz/=bl;
    let nx=-az-bz,nz=ax+bx;const length=Math.hypot(nx,nz)||1;nx/=length;nz/=length;
    const dot=nx*(-bz)+nz*bx,scale=Math.min(path.width,path.width/(2*Math.max(.5,dot)));
    left.push([p[0]+nx*scale,p[1]+nz*scale]);right.push([p[0]-nx*scale,p[1]-nz*scale]);
  }
  if(!closed)return {outer:[...left,...right.reverse()],holes:[]};
  return Math.abs(polygonArea(left))>Math.abs(polygonArea(right))?{outer:left,holes:[right]}:{outer:right,holes:[left]};
}
export function pointInPolygon(x:number,z:number,polygon:readonly CourtyardPoint[]):boolean{
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,az]=polygon[i],[bx,bz]=polygon[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}
export function distanceToPolygon(x:number,z:number,polygon:readonly CourtyardPoint[]):number{
  if(pointInPolygon(x,z,polygon))return 0;
  return Math.min(...polygon.map((p,i)=>pointSegmentDistance(x,z,p,polygon[(i+1)%polygon.length])));
}
export function distanceToPathSurface(x:number,z:number,path:Pick<CourtyardPath,'points'|'width'>):number{
  return distanceToPathOutline(x,z,courtyardPathOutline(path));
}
function distanceToPathOutline(x:number,z:number,{outer,holes}:CourtyardPathOutline):number{
  if(pointInPolygon(x,z,outer)&&!holes.some(hole=>pointInPolygon(x,z,hole)))return 0;
  return Math.min(...[outer,...holes].flatMap(ring=>ring.map((p,i)=>pointSegmentDistance(x,z,p,ring[(i+1)%ring.length]))));
}
function rectPoints(x:number,z:number,width:number,depth:number,rotation=0):CourtyardPoint[]{
  return [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]].map(p=>transformCourtyardPoint(p as [number,number],{x,z,rotation}));
}
export const courtyardShopFootprint=rectPoints(shop.x,shop.z,SHOP.width+.35,SHOP.depth+.35);
export const courtyardParkingFootprints=parking.map(p=>({id:p.id,points:rectPoints(p.x,p.z,p.width,p.depth,p.rotation)}));
export const courtyardBenchFootprints=benches.map(p=>({id:p.id,points:rectPoints(p.x,p.z,2.4,2.6,p.rotation)}));
export const benchPadFootprints=benches.map(p=>({id:p.id,points:rectPoints(p.x,p.z,BENCH_PAD.width,BENCH_PAD.depth,p.rotation)}));
const buildingFootprints=courtyardBuildingFootprints();
const solidFootprints=[...buildingFootprints.map(f=>f.points),courtyardShopFootprint,...courtyardParkingFootprints.map(f=>f.points),...courtyardBenchFootprints.map(f=>f.points)];
// Spatial data is static for this study; do not rebuild every miter for every grass tuft.
const plantingPathOutlines=pathSamples.map(courtyardPathOutline);

export function canPlantCourtyard(x:number,z:number,radius:number):boolean{
  const margin=.12,b=COURTYARD.bounds;
  if(x-radius<b.minX+.15||x+radius>b.maxX-.15||z-radius<b.minZ+.15||z+radius>b.maxZ-.15)return false;
  for(const polygon of solidFootprints)
    if(distanceToPolygon(x,z,polygon)<radius+margin+.35)return false;
  // Conservative road strips also reserve the rounded junction envelopes.
  const edge=road.width/2;
  if(Math.abs(Math.abs(x)-road.x)<edge+radius+margin&&Math.abs(z)<road.z+edge+radius)return false;
  if(Math.abs(Math.abs(z)-road.z)<edge+radius+margin&&Math.abs(x)<road.x+edge+radius)return false;
  const entry=COURTYARD.roadEntry;
  if(x+radius>entry.x-entry.width/2-margin&&x-radius<entry.x+entry.width/2+margin&&z+radius>entry.fromZ-margin&&z-radius<entry.toZ+margin)return false;
  for(const path of plantingPathOutlines)if(distanceToPathOutline(x,z,path)<radius+margin)return false;
  return true;
}

/** Crowns may overhang paths, but must not grow through buildings or shop roofs. */
export function canPlaceCourtyardTree(x:number,z:number,trunkRadius:number,crownRadius:number):boolean{
  if(!canPlantCourtyard(x,z,trunkRadius))return false;
  return [...buildingFootprints.map(f=>f.points),courtyardShopFootprint].every(poly=>distanceToPolygon(x,z,poly)>crownRadius*1.65+.45);
}

/** The renderer cannot silently lose half the planned planting through a generic filter. */
export function courtyardTreesForRendering(){
  for(const tree of trees)if(!canPlaceCourtyardTree(tree.x,tree.z,.25,tree.r))throw new Error(`Courtyard tree intersects a protected footprint: ${tree.x},${tree.z}`);
  return trees;
}
