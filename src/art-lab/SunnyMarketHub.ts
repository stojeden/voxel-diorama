import * as THREE from 'three';
import approved from '../../docs/superpowers/specs/assets/2026-11-02-sloneczne-urban-plan-u4.json';
import {createSupermarketBuilding,createMarketCars,createMarketCartShelter,MARKET,marketParking,marketPaving} from './Supermarket';
import {createBusShelter,createTransitBus,createWaitingPassengers,TRANSIT,WAITING} from './TransitStudy';
import {createGreenery} from './Greenery';
import {createScalePeople} from './ScalePeople';
import {getArtMaterials} from './ArtMaterials';
import {batchSunnyServicePeople,canPlantSunnyServices} from './SunnyQuarterServices';
import {SUNNY_QUARTER_ORIGIN,canPlaceSunnyQuarterTree} from './SunnyQuarterLayout';
import {transformQuarterPoint,quarterRect,type QuarterPoint} from './QuarterLayout';
import {distanceToPolygon} from './CourtyardLayout';
import {pavingRectangle,pavingNetwork,subtractPaving,type PavingPatch} from './QuarterPaving';

const rebase=([x,z]:readonly number[]):QuarterPoint=>[x-SUNNY_QUARTER_ORIGIN.x,z-SUNNY_QUARTER_ORIGIN.z];
export const SUNNY_MARKET_POSE={x:approved.hub.marketPose.x-SUNNY_QUARTER_ORIGIN.x,z:approved.hub.marketPose.z-SUNNY_QUARTER_ORIGIN.z,rotation:approved.hub.marketPose.rotation};
/** Parking stays put; only the shop turns to face Słoneczna (+Z).
 * The four-metre westward adjustment preserves a full three-metre side passage. */
export const SUNNY_MARKET_BUILDING_POSE={x:368,z:233,rotation:0};
const marketBody=()=>quarterRect(0,-11,MARKET.width,MARKET.depth).map(p=>transformQuarterPoint(p,SUNNY_MARKET_BUILDING_POSE));
export const SUNNY_TERMINAL={x:approved.busLoop.x-SUNNY_QUARTER_ORIGIN.x,z:approved.busLoop.z-SUNNY_QUARTER_ORIGIN.z,radius:approved.busLoop.radius,width:approved.busLoop.roadWidth,platformNear:21.1,platformFar:25,platformHalfLength:8} as const;
export const SUNNY_STOP_POSE={x:SUNNY_TERMINAL.x+SUNNY_TERMINAL.platformNear,z:SUNNY_TERMINAL.z,rotation:Math.PI/2};
/** Waiting anchors in terminal-stop coordinates, including the shelter shift. */
export function sunnyTerminalWaiting(){return WAITING.map((p,i)=>({...p,x:p.seated?p.x:[-3.1,-2.5,.9,3.05][i],z:(p.seated?p.z:5.7)-3}));}
const grey=0x747b78,walk=0xd5cbb0;
export const SUNNY_HUB_ROUTES=[
  {id:'hub/customer-access',width:5.5,color:grey,points:[[145,94],[211.45,94],[211.45,105]].map(rebase)},
  {id:'hub/customer-north-exit',width:6.5,color:grey,points:[[211.45,159],[211.45,165]].map(rebase)},
  {id:'hub/delivery-access',width:3.5,color:0x858b7d,points:[[325,229],[352,229],[352,210],[361,210],[361,215]]},
  {id:'hub/terminal-access',width:7,color:grey,points:[[282,165],[282,157]].map(rebase)},
  // Enter at the end of the platform, not through the shelter's rear glazing.
  {id:'hub/customer-walk',width:2,color:walk,points:[[368,229],[368,232],[381.5,232],[381.5,222],...approved.hub.customerWalk.points.slice(1,-1).map(rebase),[486,221]]},
  {id:'hub/front-street-walk',width:2.4,color:walk,points:[[368,232],[368,251]]},
  // Join the shop's existing trunk instead of creating a second, almost
  // parallel diagonal with a long needle of lawn trapped between the paths.
  {id:'hub/terminal-walk',width:2,color:walk,points:[[129,100],...approved.terminalWalk.points.slice(0,3),[250,110],[306,110],[306,131]].map(rebase)},
] as const;
export const SUNNY_HUB_PLATFORM_WALK={width:1.2,points:[[306,131],[304.4,131],[304.4,139]].map(rebase)};
export function sunnyTerminalEntryCurve(){const t=SUNNY_TERMINAL;return new THREE.CubicBezierCurve3(new THREE.Vector3(t.x,.045,254.5),new THREE.Vector3(t.x,.045,251),new THREE.Vector3(t.x+6,.045,246),new THREE.Vector3(t.x+10,.045,244));}

export function sunnyHubPaving(longBus=false):PavingPatch[]{
  const t=SUNNY_TERMINAL,patches:PavingPatch[]=[];
  for(const [i,r]of marketPaving().entries()){
    if(i>=8)continue; // The former west-facing loading apron is obsolete.
    const points=quarterRect((r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2,r.maxX-r.minX,r.maxZ-r.minZ).map(p=>transformQuarterPoint(p,SUNNY_MARKET_POSE));
    for(const fragment of subtractPaving(points,marketBody()))patches.push({id:`hub/market-surface-${i}`,color:r.color,points:fragment});
  }
  patches.push({id:'hub/front-forecourt',color:walk,points:quarterRect(369,231,28,4)});
  patches.push({id:'hub/rear-loading-apron',color:0x858b7d,points:quarterRect(361,211,8,8)});
  // Convex sectors participate in the same disjoint-area partition as streets.
  // An opaque circle would erase the planted centre of the loop.
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,b=(i+1)*Math.PI/32,inner=t.radius-t.width/2,outer=t.radius+t.width/2;
    patches.push({id:`hub/loop-${i}`,color:grey,points:[[inner*Math.cos(a)+t.x,inner*Math.sin(a)+t.z],[outer*Math.cos(a)+t.x,outer*Math.sin(a)+t.z],[outer*Math.cos(b)+t.x,outer*Math.sin(b)+t.z],[inner*Math.cos(b)+t.x,inner*Math.sin(b)+t.z]]});
  }
  // Straight docking edge over the circular pavement; bus remains metric scale.
  patches.push({id:'hub/stop-bay',color:grey,points:pavingRectangle(t.x+19.3,t.z,3.6,longBus?18:10)});
  patches.push({id:'hub/terminal-entry-flare',color:grey,points:[[t.x-3.5,255],[t.x+3.5,255],[t.x+9,247],[t.x-9,247]]});
  return [...patches,...pavingNetwork(SUNNY_HUB_ROUTES)];
}
export function sunnyHubBodies(){return [
  {id:'market',points:quarterRect(0,-11,24.8,14.8).map(p=>transformQuarterPoint(p,SUNNY_MARKET_BUILDING_POSE))},
  {id:'terminal-platform',points:quarterRect(SUNNY_TERMINAL.x+(SUNNY_TERMINAL.platformNear+SUNNY_TERMINAL.platformFar)/2,SUNNY_TERMINAL.z,SUNNY_TERMINAL.platformFar-SUNNY_TERMINAL.platformNear,16)},
];}
const paving=sunnyHubPaving(),bodies=sunnyHubBodies();
export function canPlantSunnyHub(x:number,z:number,r:number){return canPlantSunnyServices(x,z,r)&&paving.every(p=>distanceToPolygon(x,z,p.points)>r+.2)&&bodies.every(p=>distanceToPolygon(x,z,p.points)>r+.4);}
export function canPlaceSunnyHubTree(x:number,z:number,trunk:number,crown:number){return canPlaceSunnyQuarterTree(x,z,trunk,crown)&&canPlantSunnyHub(x,z,trunk)&&bodies.every(p=>distanceToPolygon(x,z,p.points)>crown*1.65+1.2);}
export const SUNNY_HUB_TREES=[
  ...MARKET.trees.map(t=>{const [x,z]=transformQuarterPoint([t.x,t.z],SUNNY_MARKET_POSE);return {...t,x,z};}),
  {x:SUNNY_TERMINAL.x-7,z:SUNNY_TERMINAL.z-5,h:7,r:1.7},{x:SUNNY_TERMINAL.x+5,z:SUNNY_TERMINAL.z+5,h:6.8,r:1.6},
  {x:SUNNY_TERMINAL.x-6,z:SUNNY_TERMINAL.z+6,h:6.5,r:1.5},
] as const;

/** Rendered ramp vertices are also the acceptance surface; no overlapping cap. */
export function sunnyMarketRamps(){return [
  {x:0,z0:-4,z1:-2.6,width:3.4},{x:-7,z0:-18,z1:-19.2,width:2.8},
].map(r=>({...r,points:[[r.x-r.width/2,.12,r.z0],[r.x+r.width/2,.12,r.z0],[r.x+r.width/2,.045,r.z1],[r.x-r.width/2,.045,r.z1]] as const}));}

export function createSunnyMarketHub(withSigns=true){
  const group=new THREE.Group();group.name='Sunny / market and bus terminal';
  const market=new THREE.Group();market.name='Sunny / supermarket site';market.position.set(SUNNY_MARKET_POSE.x,0,SUNNY_MARKET_POSE.z);market.rotation.y=SUNNY_MARKET_POSE.rotation;
  market.add(createMarketCars());group.add(market);
  const building=new THREE.Group();building.name='Sunny / supermarket';building.position.set(SUNNY_MARKET_BUILDING_POSE.x,0,SUNNY_MARKET_BUILDING_POSE.z);building.rotation.y=SUNNY_MARKET_BUILDING_POSE.rotation;
  building.add(createSupermarketBuilding(withSigns));group.add(building);
  const carts=createMarketCartShelter();carts.position.y=-.005;market.add(carts);
  const paint=getArtMaterials().pale.clone();paint.polygonOffset=true;paint.polygonOffsetFactor=-2;paint.polygonOffsetUnits=-4;
  const marks:Array<{x:number;z:number;w:number;d:number}>=[],unique=new Set<string>();
  for(const slot of marketParking())for(const x of [slot.minX,slot.maxX]){const key=`${x.toFixed(5)}/${slot.z}`;if(!unique.has(key)){unique.add(key);marks.push({x,z:slot.z,w:.075,d:slot.depth-.1});}}
  for(let i=0;i<8;i++)marks.push({x:0,z:5.55+i*.8,w:2.4,d:.4});
  for(const slot of marketParking().filter(s=>s.accessible)){
    marks.push({x:slot.x,z:slot.z,w:.12,d:1.1},{x:slot.x,z:slot.z+.5,w:.9,d:.1});
  }
  const dummy=new THREE.Object3D(),markMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),paint,marks.length);markMesh.name='Hub / parking and pedestrian paint';
  marks.forEach((p,i)=>{dummy.position.set(p.x,.058,p.z);dummy.scale.set(p.w,.008,p.d);dummy.updateMatrix();markMesh.setMatrixAt(i,dummy.matrix);});markMesh.receiveShadow=true;markMesh.computeBoundingSphere();market.add(markMesh);
  const accessible=marketParking().filter(s=>s.accessible),blue=paint.clone();blue.color.setHex(0x718d9a);blue.polygonOffsetFactor=-1.5;blue.polygonOffsetUnits=-3;
  const blueBays=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),blue,accessible.length);blueBays.name='Hub / accessible parking';accessible.forEach((p,i)=>{dummy.position.set(p.x,.052,p.z);dummy.scale.set(p.width-.12,.004,p.depth-.12);dummy.updateMatrix();blueBays.setMatrixAt(i,dummy.matrix);});blueBays.computeBoundingSphere();blueBays.receiveShadow=true;market.add(blueBays);
  const rampVertices:number[]=[],rampIndices:number[]=[];
  for(const r of sunnyMarketRamps()){const offset=rampVertices.length/3;for(const p of r.points)rampVertices.push(...p);const front=r.z1>r.z0;for(const i of front?[0,2,1,0,3,2]:[0,1,2,0,2,3])rampIndices.push(offset+i);}
  const rampGeometry=new THREE.BufferGeometry();rampGeometry.setAttribute('position',new THREE.Float32BufferAttribute(rampVertices,3));rampGeometry.setIndex(rampIndices);rampGeometry.computeVertexNormals();const ramps=new THREE.Mesh(rampGeometry,getArtMaterials().concrete);ramps.name='Hub / market threshold ramps';ramps.receiveShadow=true;building.add(ramps);
  const t=SUNNY_TERMINAL,platform=new THREE.Mesh(new THREE.BoxGeometry(t.platformFar-t.platformNear,.18,16),getArtMaterials().concrete);platform.name='Hub / raised terminal platform';platform.position.set(t.x+(t.platformNear+t.platformFar)/2,.09,t.z);platform.receiveShadow=true;platform.castShadow=true;group.add(platform);
  const crossing=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),paint,16);crossing.name='Hub / pedestrian access crossings';for(const [row,cx,width]of [[0,325,6],[1,391.45,5.5]])for(let i=0;i<8;i++){dummy.position.set(cx-width/2+(i+.5)*width/8,.058,190);dummy.scale.set(.4,.008,2);dummy.updateMatrix();crossing.setMatrixAt(row*8+i,dummy.matrix);}crossing.computeBoundingSphere();crossing.receiveShadow=true;group.add(crossing);
  const stop=new THREE.Group();stop.name='Hub / terminal stop';stop.position.set(SUNNY_STOP_POSE.x,0,SUNNY_STOP_POSE.z);stop.rotation.y=SUNNY_STOP_POSE.rotation;
  const shelter=createBusShelter(withSigns);
  // The broad shelter moves inward to fit U4. Its separate stop pole must not
  // follow the roof into the carriageway: keep that flag on the platform.
  shelter.traverse(o=>{
    if(o instanceof THREE.InstancedMesh){const m=new THREE.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);if(Math.abs(m.elements[12]-4.8)<1e-5&&Math.abs(m.elements[14]-.75)<1e-5){m.elements[14]+=2.7;o.setMatrixAt(i,m);}}o.computeBoundingSphere();}
    else if(o instanceof THREE.Mesh&&Math.abs(o.position.x-4.8)<1e-5)o.position.z+=2.7;
  });
  shelter.position.z=-3;stop.add(shelter);
  const waiting=createWaitingPassengers();
  const terminalWaiting=sunnyTerminalWaiting();
  waiting.children.filter(p=>p.name.startsWith('adult-')).forEach((p,i)=>{p.position.x=terminalWaiting[i].x;p.position.z=terminalWaiting[i].z+3;});
  waiting.position.z=-3;const staticPeople=batchSunnyServicePeople(waiting);staticPeople.name='Hub / waiting passengers';stop.add(staticPeople);
  const bus=createTransitBus();bus.position.y=.015;stop.add(bus);group.add(stop);
  // A gently sloping approach reaches the raised platform around the shelter end.
  const top=SUNNY_TERMINAL.z-8,near=t.x+t.platformNear,far=t.x+t.platformFar,approach=new THREE.BufferGeometry();approach.setAttribute('position',new THREE.Float32BufferAttribute([near,.045,top-2.4,far,.045,top-2.4,far,.18,top,near,.18,top],3));approach.setIndex([0,2,1,0,3,2]);approach.computeVertexNormals();const approachMesh=new THREE.Mesh(approach,getArtMaterials().concrete);approachMesh.name='Hub / terminal accessible approach';approachMesh.receiveShadow=true;group.add(approachMesh);
  const customers=createScalePeople([{x:367,z:231.2,heading:Math.PI,floorY:.045},{x:370,z:231,heading:Math.PI,floorY:.045},{x:401.8,z:221.5,heading:0,floorY:.045}]);const customerBatch=batchSunnyServicePeople(customers);customerBatch.name='Hub / market customers';group.add(customerBatch);
  const greenery=createGreenery({trees:SUNNY_HUB_TREES,clusters:[],patchCentres:[],hedges:[],canPlant:canPlantSunnyHub});group.add(greenery.group);
  group.userData.parking=marketParking();group.userData.trees=SUNNY_HUB_TREES;
  return {group,update:greenery.update,
    getMarketView(){return {p:[422,32,270] as const,t:[375,2,226] as const};},
    getTerminalView(){return {p:[525,40,275] as const,t:[467,1.5,229] as const};},
  };
}
