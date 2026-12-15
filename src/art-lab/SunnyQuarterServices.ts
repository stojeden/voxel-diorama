import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {getArtMaterials} from './ArtMaterials';
import {createSchoolBuilding,schoolParts,schoolPaving,schoolCourtParts,schoolBenchParts,schoolEntrances,type SchoolPart} from './SchoolStudy';
import {createPavilion,pavilionPaving,pavilionEntrances} from './PavilionStudy';
import {createGreenery} from './Greenery';
import {createScalePeople} from './ScalePeople';
import {pavingRectangle,pavingNetwork,type PavingPatch} from './QuarterPaving';
import {distanceToPolygon} from './CourtyardLayout';
import {quarterRect,type QuarterPath} from './QuarterLayout';
import {canPlantSunnyQuarter} from './SunnyQuarterLayout';

/** U4 world centres rebased by (-180,-90), not rescaled study tiles. */
export const SUNNY_SERVICE_POSES={school:{x:-35,z:185,rotation:0},pavilion:{x:240,z:223,rotation:0}} as const;
export const SUNNY_SERVICE_ROUTES:readonly (QuarterPath&{kind:'walk'|'delivery'})[]=[
  {id:'school-estate-link',kind:'walk',width:2.4,points:[[-45,217],[9,217]]},
  {id:'pavilion-street-link',kind:'walk',width:3,points:[[220,238],[220,251]]},
  {id:'pavilion-estate-link',kind:'walk',width:2.4,points:[[160,245.1],[180,245.1],[180,240],[220,240]]},
  {id:'pavilion-delivery-access',kind:'delivery',width:3.5,points:[[190,214],[240,214]]},
];
export const SUNNY_SERVICE_CROSSINGS=[{x:190,z:240,rotation:Math.PI/2,width:2.4,length:7}] as const;
const walkColor=0xd5cbb0;
export function sunnyServicePaving():PavingPatch[]{
  const s=SUNNY_SERVICE_POSES.school,p=SUNNY_SERVICE_POSES.pavilion;
  return [
    ...schoolPaving().map(b=>({id:`school/${b.name}`,color:walkColor,points:pavingRectangle(s.x+b.x,s.z+b.z,b.w,b.d)})),
    // Carry the six-metre entrance path to the outer edge of the estate link,
    // not just its centreline: the corner should not end in a half-width notch.
    {id:'school/estate-junction',color:walkColor,points:pavingRectangle(s.x-7,s.z+32,6,2.4)},
    {id:'school/court',color:getArtMaterials().green.color.getHex(),points:pavingRectangle(s.x+19,s.z+13,28,18)},
    ...pavilionPaving().map(b=>({id:`pavilion/${b.name}`,color:b.name==='rear-delivery'?0x909082:walkColor,points:pavingRectangle(p.x+b.x,p.z+b.z,b.w,b.d)})),
    ...pavingNetwork(SUNNY_SERVICE_ROUTES.map(r=>({...r,color:r.kind==='delivery'?0x909082:walkColor}))),
  ];
}
export function sunnyServiceEntrances(){return [
  ...schoolEntrances().map(e=>({id:`school/${e.id}`,x:e.x-35,z:e.z+185,normal:[0,1] as const,level:0,kind:'customer'})),
  ...pavilionEntrances().map(e=>({...e,id:`pavilion/${e.id}`,x:e.x+240,z:e.z+223,normal:[0,e.kind==='delivery'?-1:1] as const})),
];}
/** The original pavilion floor is12cm high; a short shallow approach preserves its flush threshold. */
export function sunnyPavilionRamps(){return pavilionEntrances().filter(e=>e.level===0).map(e=>({
  id:`pavilion/ramp-${e.id}`,x:e.x+SUNNY_SERVICE_POSES.pavilion.x,z:e.z+SUNNY_SERVICE_POSES.pavilion.z,
  width:e.width+.2,depth:1.2,normal:e.kind==='delivery'?-1:1,bottom:.045,top:e.bottom,
}));}
export function sunnyServiceBodies(){
  return [
    ...schoolParts().filter(b=>b.name.endsWith('-body')||b.name==='connector-floor').map(b=>({id:`school/${b.name}`,points:quarterRect(b.x-35,b.z+185,b.w,b.d)})),
    // The gallery, stair flights, windows and canopies stay within this conservative envelope.
    {id:'pavilion/clinic-gallery-stairs',points:quarterRect(222.25,226.91,17.5,22.42)},
    {id:'pavilion/retail',points:quarterRect(247.2,223.95,32.6,10.25)},
  ];
}
const surfaces=sunnyServicePaving(),bodies=sunnyServiceBodies();
export function canPlantSunnyServices(x:number,z:number,r:number){
  return canPlantSunnyQuarter(x,z,r)&&surfaces.every(s=>distanceToPolygon(x,z,s.points)>r+.2)&&bodies.every(b=>distanceToPolygon(x,z,b.points)>r+.45);
}

/** Same approved model data, instanced by finish; no cloned school study ground. */
function schoolBoxes(parts:readonly SchoolPart[]){
  const group=new THREE.Group(),batches=new Map<string,SchoolPart[]>(),geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  for(const p of parts){const key=p.name==='court-line'?'court-line':p.finish,list=batches.get(key)??[];list.push(p);batches.set(key,list);}
  for(const [key,list] of batches){
    const paint=key==='court-line',material=paint?getArtMaterials().pale.clone():getArtMaterials()[list[0].finish];
    // Estate paving has -1/-2 depth bias. Paint must stay in front at overview
    // distances without moving the accepted court geometry or biasing the goals.
    if(paint){material.polygonOffset=true;material.polygonOffsetFactor=-2;material.polygonOffsetUnits=-4;}
    const mesh=new THREE.InstancedMesh(geo,material,list.length);mesh.name=`School grounds / ${key}`;
    list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.castShadow=!paint;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  return group;
}
export function sunnySchoolFurniture():SchoolPart[]{
  const parts=schoolBenchParts();
  for(let x=-17;x<=-12;x++){
    for(const z of [16,17.1])parts.push({name:'cycle-rack',finish:'steel',x,y:.43,z,w:.045,h:.78,d:.045});
    parts.push({name:'cycle-rack',finish:'steel',x,y:.82,z:16.55,w:.045,h:.045,d:1.14});
  }
  return parts;
}
export const SUNNY_SERVICE_TREES=[
  {x:-70,z:168,h:8,r:2},{x:-70,z:183,h:7,r:1.8},{x:-69,z:206,h:7.4,r:1.8},
  {x:-60,z:210,h:7.5,r:1.9},{x:-35,z:205,h:6.8,r:1.6},{x:-35,z:193,h:7.2,r:1.8},
  {x:2,z:197,h:7.4,r:1.6},{x:-5,z:213,h:7,r:1.6},{x:-18,z:159,h:7.5,r:1.8},{x:-49,z:159,h:7.4,r:1.7},
  {x:270,z:232,h:7,r:1.5},{x:253,z:244,h:6.3,r:1.4},{x:235,z:244,h:6.1,r:1.5},
] as const;

/** Static scale figures need four material draws here, not eleven draws per person. */
export function batchSunnyServicePeople(source:THREE.Group){
  source.updateMatrixWorld(true);
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>(),originals=new Set<THREE.BufferGeometry>(),group=new THREE.Group();
  // Keep the posed transforms before the reference meshes are baked away.
  group.userData.residentPoses=source.children.map(o=>({matrix:o.matrixWorld.clone(),seated:o.name==='Transit / pasażer siedzący'}));
  source.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return;
    const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld),list=batches.get(o.material)??[];list.push(geometry);batches.set(o.material,list);originals.add(o.geometry);
  });
  for(const [material,geometries] of batches){
    const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());if(!geometry)throw new Error('Cannot merge static service figures');
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  originals.forEach(g=>g.dispose());source.clear();return group;
}

export function createSunnyQuarterServices(withSigns=true){
  const group=new THREE.Group();group.name='Sunny / school and service pavilion';
  const school=new THREE.Group();school.name='Sunny / school';school.position.set(-35,0,185);
  school.add(createSchoolBuilding(withSigns));
  school.add(schoolBoxes([...schoolCourtParts().filter(p=>p.name!=='court-base'),...sunnySchoolFurniture()]));
  for(const x of [5.5,32.5]){const hoop=new THREE.Mesh(new THREE.TorusGeometry(.23,.025,6,16),getArtMaterials().ochre);hoop.rotation.x=Math.PI/2;hoop.position.set(x<19?x+.31:x-.31,3.05,13);hoop.castShadow=true;school.add(hoop);}
  group.add(school);
  const pavilion=createPavilion(withSigns);pavilion.name='Sunny / service pavilion';pavilion.position.set(240,0,223);group.add(pavilion);
  const rampVertices:number[]=[],rampIndices:number[]=[];
  for(const r of sunnyPavilionRamps()){
    const near=r.z+r.normal*.025,far=r.z+r.normal*r.depth,l=r.x-r.width/2,right=r.x+r.width/2;
    const offset=rampVertices.length/3;rampVertices.push(l,r.top,near,right,r.top,near,right,r.bottom,far,l,r.bottom,far);
    rampIndices.push(...(r.normal>0?[0,3,2,0,2,1]:[0,1,2,0,2,3]).map(i=>i+offset));
  }
  const rampGeometry=new THREE.BufferGeometry();rampGeometry.setAttribute('position',new THREE.Float32BufferAttribute(rampVertices,3));rampGeometry.setIndex(rampIndices);rampGeometry.computeVertexNormals();
  const ramps=new THREE.Mesh(rampGeometry,getArtMaterials().concrete);ramps.name='Pavilion / shallow entry ramps';ramps.receiveShadow=true;group.add(ramps);
  const greenery=createGreenery({trees:SUNNY_SERVICE_TREES,clusters:[],patchCentres:[],hedges:[],canPlant:canPlantSunnyServices});group.add(greenery.group);
  const people=batchSunnyServicePeople(createScalePeople([
    {x:-43,z:181,heading:Math.PI,floorY:.045},{x:-41,z:188,heading:0,floorY:.045},
    {x:-8,z:181.5,heading:Math.PI,floorY:.045},
    // Keep the gate and playing surface clear, even before residents are dressed.
    {x:-33,z:211,heading:0,floorY:.045},{x:-11,z:186,heading:Math.PI/2,floorY:.045},
    {x:220,z:228.35,heading:Math.PI,floorY:.045},{x:223,z:228,heading:0,floorY:3.72},
    {x:247.8,z:230,heading:Math.PI/2,floorY:.045},{x:227.7,z:223.1,heading:0,floorY:.12},
  ]));people.name='Sunny services / people';people.userData.count=9;group.add(people);
  group.userData.serviceTrees=SUNNY_SERVICE_TREES;
  return {group,update:greenery.update,
    getSchoolView(){return {p:[-10,35,240] as const,t:[-34,4,185] as const};},
    getPavilionView(){return {p:[238,19,274] as const,t:[237,2.3,226] as const};},
  };
}
