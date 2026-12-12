import * as THREE from 'three';
import {createHeatingPlant,createHeatingCars,createHeatingSmoke,heatingParking,heatingPaving} from './HeatingStudy';
import {createBroadcastTower,towerPaving} from './TowerStudy';
import {createGreenery} from './Greenery';
import {createScalePeople} from './ScalePeople';
import {batchSunnyServicePeople} from './SunnyQuarterServices';
import {canPlantSunnyHub,canPlaceSunnyHubTree} from './SunnyMarketHub';
import {distanceToPolygon} from './CourtyardLayout';
import {pavingRectangle,pavingNetwork,subtractPaving,type PavingPatch} from './QuarterPaving';
import {quarterBenchParts} from './QuarterBench';

/** U4 world positions rebased by the estate origin (-180,-90), at model scale. */
export const SUNNY_INDUSTRIAL_POSES={heating:{x:550,z:212},tower:{x:510,z:60}} as const;
const walk=0xd5cbb0,road=0x747b78;
export const SUNNY_INDUSTRIAL_ROUTES=[
  {id:'industrial/heating-vehicles',width:8,color:road,points:[[568,255],[568,241]]},
  {id:'industrial/heating-pedestrians',width:2.4,color:walk,points:[[518,251],[518,241]]},
  // The loop occupies the north verge: use the opposite, uninterrupted verge
  // instead of routing pedestrians through its bus entry or docking bay.
  {id:'industrial/street-footway',width:2.4,color:walk,points:[[368,251],[368,261.2],[518,261.2],[518,251]]},
  {id:'industrial/tower-access',width:6,color:road,points:[[428,145],[550,145],[550,60],[534,60]]},
  // Follow the outside of the equipment fence before turning into its real gate.
  // A direct line from the plot edge would cut through the service building.
  {id:'industrial/tower-service-entry',width:4,color:road,points:[[534,60],[534,70],[520,70],[520,63]]},
  {id:'industrial/tower-public-walk',width:3,color:walk,points:[[510,80],[510,136.1],[386,136.1]]},
  {id:'industrial/tower-garden-crosswalk',width:2.4,color:walk,points:[[484,108],[536,108]]},
] as const;
export const SUNNY_INDUSTRIAL_CROSSINGS=[{x:368,z:255,rotation:0,width:2.4,length:8},{x:518,z:255,rotation:0,width:2.4,length:8}] as const;
export const SUNNY_INDUSTRIAL_BENCHES=[{x:506,z:96,rotation:Math.PI/2},{x:506,z:121,rotation:Math.PI/2},{x:525,z:105,rotation:0},{x:491,z:105,rotation:0}] as const;
export const SUNNY_INDUSTRIAL_TREES=[
  {x:490,z:91,h:8,r:2},{x:490,z:122,h:7.4,r:1.8},{x:490,z:130,h:7.1,r:1.9},
  {x:530,z:91,h:7.7,r:1.9},{x:530,z:123,h:8,r:2},{x:530,z:136,h:7.3,r:1.8},
  {x:497,z:67,h:7.1,r:1.8},{x:495,z:50,h:7.5,r:1.8},{x:529,z:51,h:6.4,r:1.6},
  {x:600,z:190,h:7.4,r:1.7},{x:600,z:224,h:7.2,r:1.8},{x:540,z:172,h:6.4,r:1.4},{x:580,z:172,h:6.8,r:1.4},
] as const;
export function sunnyIndustrialPaving():PavingPatch[]{
  const h=SUNNY_INDUSTRIAL_POSES.heating,t=SUNNY_INDUSTRIAL_POSES.tower;
  const foundation=Array.from({length:24},(_,i)=>[t.x+Math.sin(i*Math.PI/12)*2.45,t.z+Math.cos(i*Math.PI/12)*2.45] as const);
  // Walks precede the yard because paving partition gives first ownership.
  const surfaces=[...heatingPaving()].sort((a,b)=>Number(a.name==='yard')-Number(b.name==='yard'));
  return [
    ...surfaces.map(p=>({id:`industrial/heating-${p.name}`,color:p.finish==='pale'?walk:0x909082,points:pavingRectangle(h.x+p.x,h.z+p.z,p.w,p.d)})),
    // Foundation cap already owns its area at .045; the door approach must not
    // overlay the same plane along the last fifteen centimetres of the path.
    ...towerPaving().flatMap(p=>subtractPaving(pavingRectangle(t.x+p.x,t.z+p.z,p.w,p.d),foundation).map(points=>({id:`industrial/tower-${p.name}`,color:walk,points}))),
    ...SUNNY_INDUSTRIAL_BENCHES.map((b,i)=>({id:`industrial/bench-${i}`,color:walk,points:pavingRectangle(b.x,b.z,3,1.7,b.rotation)})),
    ...pavingNetwork(SUNNY_INDUSTRIAL_ROUTES),
    // Two short pads bridge from the north/south walk to the paired seats.
    ...[96,121].map(z=>({id:`industrial/bench-link-${z}`,color:walk,points:pavingRectangle(508,z,4,1.7)})),
    ...[491,525].map(x=>({id:`industrial/crosswalk-bench-link-${x}`,color:walk,points:pavingRectangle(x,106.5,1.8,3)})),
  ];
}
export function sunnyIndustrialBodies(){return [
  {id:'heating-yard',points:pavingRectangle(550,212,84,70)},
  {id:'tower-service',points:pavingRectangle(520,57.5,10,12)},
  {id:'tower-shaft',points:pavingRectangle(510,60,5,5)},
  {id:'guarded-parking-reserve',points:pavingRectangle(454,68,42,36)},
];}
const surfaces=sunnyIndustrialPaving(),bodies=sunnyIndustrialBodies();
export function canPlantSunnyIndustrial(x:number,z:number,r:number){return canPlantSunnyHub(x,z,r)&&surfaces.every(p=>distanceToPolygon(x,z,p.points)>r+.2)&&bodies.every(p=>distanceToPolygon(x,z,p.points)>r+.4);}
export function canPlaceSunnyIndustrialTree(x:number,z:number,trunk:number,crown:number){return canPlaceSunnyHubTree(x,z,trunk,crown)&&canPlantSunnyIndustrial(x,z,trunk)&&bodies.every(p=>distanceToPolygon(x,z,p.points)>crown*1.65+1.2);}

function createGardenBenches(){
  const group=new THREE.Group();group.name='Industrial / skwer benches';const dummy=new THREE.Object3D(),pose=new THREE.Object3D();
  const buckets=new Map<number,THREE.Matrix4[]>();
  for(const b of SUNNY_INDUSTRIAL_BENCHES){pose.position.set(b.x,.015,b.z);pose.rotation.y=b.rotation;pose.updateMatrix();for(const p of quarterBenchParts()){dummy.position.set(p.x,p.y-(p.role==='bin'?.01:0),p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();const list=buckets.get(p.finish)??[];list.push(pose.matrix.clone().multiply(dummy.matrix));buckets.set(p.finish,list);}}
  const geometry=new THREE.BoxGeometry(1,1,1);
  for(const [color,matrices]of buckets){const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.9}),matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
  return group;
}
export function createSunnyIndustrial(){
  const group=new THREE.Group();group.name='Sunny / heating and broadcast tower';
  const heating=new THREE.Group();heating.name='Sunny / heating plant';heating.position.set(550,.005,212);heating.add(createHeatingPlant());
  const cars=createHeatingCars();heating.add(cars);const smoke=createHeatingSmoke();heating.add(smoke.mesh);group.add(heating);
  const tower=createBroadcastTower();tower.name='Sunny / broadcast tower';tower.position.set(510,.005,60);group.add(tower);
  // The prepared office threshold is 6 cm above the yard. Keep that architecture
  // and connect it with a shallow real surface, not a floating door or a hidden step.
  const rampGeometry=new THREE.BufferGeometry();rampGeometry.setAttribute('position',new THREE.Float32BufferAttribute([531.6,.105,220.075,534.4,.105,220.075,534.4,.045,221.475,531.6,.045,221.475] ,3));rampGeometry.setIndex([0,2,1,0,3,2]);rampGeometry.computeVertexNormals();
  const ramp=new THREE.Mesh(rampGeometry,new THREE.MeshStandardMaterial({color:walk,roughness:1}));ramp.name='Heating / office threshold ramp';ramp.receiveShadow=true;group.add(ramp);
  const people=batchSunnyServicePeople(createScalePeople([
    {x:533,z:221.4,heading:Math.PI,floorY:.045},{x:518,z:236,heading:0,floorY:.045},{x:560,z:221,heading:Math.PI/2,floorY:.045},
    {x:509.1,z:65.6,heading:.3,floorY:.045},{x:510.9,z:68.6,heading:Math.PI,floorY:.045},{x:510.5,z:109,heading:0,floorY:.045},
  ]));people.name='Industrial / people';group.add(people,createGardenBenches());
  const greenery=createGreenery({trees:SUNNY_INDUSTRIAL_TREES,clusters:[],patchCentres:[],hedges:[],canPlant:canPlantSunnyIndustrial});group.add(greenery.group);
  group.userData.parking=heatingParking();group.userData.trees=SUNNY_INDUSTRIAL_TREES;
  return {group,update(t:number){greenery.update(t);smoke.update(t);(tower.userData.beaconMaterial as THREE.MeshStandardMaterial).emissiveIntensity=.45+.35*(.5+.5*Math.sin(t*1.6));},
    getHeatingView(){return {p:[614,52,278] as const,t:[548,12,211] as const};},
    getTowerView(){return {p:[574,58,135] as const,t:[510,25,77] as const};},
  };
}
