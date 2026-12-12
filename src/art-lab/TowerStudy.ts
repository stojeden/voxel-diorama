import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';
import {benchFrameParts} from './BenchFrame';

export interface TowerPart {name:string;finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number}
export const TOWER={
  groundY:.04,height:66.2,shaft:{bottom:.04,top:44,bottomRadius:2.25,topRadius:1.25},
  pod:{radius:6.3,glassBottom:45.3,glassTop:48.1,top:52,segments:32},
  service:{x:10,z:-4,w:8,d:6,h:3.2},gate:{x:10,z:3,width:4},tile:{w:48,d:40},
} as const;
export function towerProfiles(){return [
  {name:'pod-lower',finish:'pale' as ArtFinish,points:[[1.25,42],[2.5,42.5],[4.5,43.5],[5.75,44.5],[6.3,45.3]] as [number,number][]},
  {name:'pod-glass',finish:'glass' as ArtFinish,points:[[6.3,45.3],[6.3,48.1]] as [number,number][]},
  {name:'pod-upper',finish:'cream' as ArtFinish,points:[[6.3,48.1],[5.8,49],[4.6,50.2],[2.8,51.3],[.9,52]] as [number,number][]},
];}
export function towerEntrances(){return [
  {id:'tower',x:0,z:2.31,y:TOWER.groundY,width:1.5,height:2.5},
  {id:'service',x:TOWER.service.x,z:-.91,y:TOWER.groundY,width:1.25,height:2.4},
];}
const part=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number):TowerPart=>({name,finish,x,y,z,w,h,d});
export function towerParts(){
  const out:TowerPart[]=[],add=(...args:Parameters<typeof part>)=>out.push(part(...args)),s=TOWER.service;
  add('service-body','cream',s.x,.04+s.h/2,s.z,s.w,s.h,s.d);
  add('service-roof','roof',s.x,3.39,s.z,8.5,.3,6.5);
  for(const x of [7.5,12.5]){
    // Open frame: no opaque plate competing with the pane at distant zoom.
    for(const sign of [-1,1]){
      add('service-window-frame','frame',x+sign*.76,1.9,-.94,.08,1.4,.1);
      add('service-window-frame','frame',x,1.9+sign*.66,-.94,1.44,.08,.1);
    }
    add('service-window','glass',x,1.9,-.876,1.44,1.24,.022);
  }
  for(const e of towerEntrances()){
    add(`${e.id}-door-frame`,'frame',e.x,e.y+e.height/2,e.z,e.width+.18,e.height+.16,.15);
    add(`${e.id}-door`,'green',e.x,e.y+e.height/2,e.z+.09,e.width,e.height,.024);
    add(`${e.id}-door-glass`,'glassLight',e.x,e.y+1.75,e.z+.115,e.width-.22,.95,.018);
    add(`${e.id}-door-handle`,'steel',e.x+e.width*.3,e.y+1.12,e.z+.138,.035,.26,.02);
  }
  add('entry-canopy','roof',0,3.05,3.3,4.5,.16,2.8);
  for(const x of [-2,2])add('entry-post','olive',x,1.505,4.4,.1,2.93,.1);
  // Service fence separates the equipment yard from the staff entrance approach.
  for(const x of [5.3,14.7]){
    for(let z=-8;z<=3;z+=1.8)add('fence-post','olive',x,1.09,z,.06,2.1,.06);
    for(const y of [.3,1.1,2.1])add('fence-rail','olive',x,y,-2.5,.045,.045,11);
  }
  for(const [z,spans] of [[-8,[[5.3,14.7]]],[3,[[5.3,8],[12,14.7]]]] as const)for(const [a,b]of spans){
    for(const y of [.3,1.1,2.1])add('fence-rail','olive',(a+b)/2,y,z,b-a,.045,.045);
    for(let x=a;x<=b;x+=1.4)add('fence-post','olive',x,1.09,z,.06,2.1,.06);
  }
  for(const x of [8,12])add('gate-post','green',x,1.16,3,.12,2.24,.12);
  for(const z of [10,15]){
    add('bench-seat','wood',-5,.455,z,2.6,.07,.5);
    for(const dx of [-.85,.85])add('bench-leg','steel',-5+dx,.24,z,.07,.4,.35);
    for(let i=0;i<3;i++)add('bench-back','wood',-5,.78+i*.13,z+.29,2.6,.09,.06);
    for(const p of benchFrameParts(-5,z,[-.85,.85],.42,.29,1.085))add('bench-support','steel',p.x,p.y,p.z,p.w,p.h,p.d);
  }
  return out;
}
export function towerPaving(){return [
  part('public-walk','concrete',0,.02,11.15,4.5,.04,17.7),
  part('public-crossing','concrete',2.25,.02,18.5,19,.04,3),
  part('service-drive','concrete',10,.02,9.7,4,.04,21.4),
  part('service-yard','concrete',10,.02,-2.5,9.4,.04,11),
  ...[10,15].flatMap(z=>[part('bench-pad','concrete',-5,.02,z,3.1,.04,1.6),part('bench-access','concrete',-2.8,.02,z,1.4,.04,1.6)]),
];}
function boxes(parts:readonly TowerPart[],group:THREE.Group){
  const geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),materials=getArtMaterials();
  const buckets=new Map<ArtFinish,TowerPart[]>();
  for(const p of parts){const list=buckets.get(p.finish)??[];list.push(p);buckets.set(p.finish,list);}
  for(const [finish,list]of buckets){
    const mesh=new THREE.InstancedMesh(geo,materials[finish],list.length);mesh.name=`Tower / ${finish}`;
    list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
}
function rod(group:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,finish:ArtFinish='steel'){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),6),getArtMaterials()[finish]);
  mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());mesh.castShadow=true;group.add(mesh);return mesh;
}
function ring(group:THREE.Group,radius:number,y:number,tube:number,finish:ArtFinish){
  const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,6,32),getArtMaterials()[finish]);mesh.rotation.x=Math.PI/2;mesh.position.y=y;mesh.castShadow=true;group.add(mesh);return mesh;
}
/** Each pane owns only the opening between the metal bars, not their backing. */
function crownGlazing(){
  const vertices:number[]=[],{radius,segments,glassBottom,glassTop}=TOWER.pod;
  for(let i=0;i<segments;i++){
    const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;
    const start=new THREE.Vector2(Math.sin(a)*radius,Math.cos(a)*radius),end=new THREE.Vector2(Math.sin(b)*radius,Math.cos(b)*radius);
    const trim=.04/start.distanceTo(end),left=start.clone().lerp(end,trim),right=start.clone().lerp(end,1-trim);
    const lo=glassBottom+.07,hi=glassTop-.07;
    vertices.push(left.x,lo,left.y,right.x,lo,right.y,left.x,hi,left.y,right.x,lo,right.y,right.x,hi,right.y,left.x,hi,left.y);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();return geometry;
}
/** Independent landmark. Inspired by broadcast-tower typologies, not a scale replica. */
export function createBroadcastTower(){
  const group=new THREE.Group();group.name='B3 / wieża Miasta do osadzenia';const m=getArtMaterials();
  // This station predates the estate: local finishes must not recolour the approved buildings.
  const rawConcrete=new THREE.MeshStandardMaterial({color:0xb8b5a8,roughness:.98});
  const shellConcrete=new THREE.MeshStandardMaterial({color:0xc6c3b6,roughness:.96});
  const stationSteel=new THREE.MeshStandardMaterial({color:0x555f59,roughness:.9,metalness:.06});
  const stationGlass=new THREE.MeshStandardMaterial({color:0x4e6663,roughness:.52,metalness:.08});
  const foundation=new THREE.Mesh(new THREE.CylinderGeometry(2.45,2.45,.1,24),m.concrete);foundation.position.y=-.01;foundation.name='Tower / foundation';foundation.receiveShadow=true;group.add(foundation);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(TOWER.shaft.topRadius,TOWER.shaft.bottomRadius,TOWER.shaft.top-TOWER.shaft.bottom,24,1),rawConcrete);
  shaft.name='Tower / shaft';shaft.position.y=(TOWER.shaft.top+TOWER.shaft.bottom)/2;shaft.castShadow=shaft.receiveShadow=true;group.add(shaft);
  for(const p of towerProfiles()){
    const geo=p.name==='pod-glass'?crownGlazing():new THREE.LatheGeometry(p.points.map(([r,y])=>new THREE.Vector2(r,y)),TOWER.pod.segments);
    const mesh=new THREE.Mesh(geo,p.name==='pod-glass'?stationGlass:shellConcrete);mesh.name=`Tower / ${p.name}`;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  for(const y of [TOWER.pod.glassBottom,TOWER.pod.glassTop])ring(group,6.31,y,.065,'ochre');
  for(let i=0;i<TOWER.pod.segments;i++){
    const a=i/TOWER.pod.segments*Math.PI*2;
    const mullion=rod(group,new THREE.Vector3(Math.sin(a)*6.32,45.38,Math.cos(a)*6.32),new THREE.Vector3(Math.sin(a)*6.32,48.02,Math.cos(a)*6.32),.035,'frame');
    mullion.name='Tower / crown mullion';
    // A 7cm sash is below a shadow texel in the estate-wide map. Its moving
    // sampled shadow crawled over the glass; solid crown/roof shadows stay on.
    mullion.castShadow=false;
  }
  // A small engineering gallery and dishes keep the object a broadcaster, not a water tower.
  const gallery=new THREE.Mesh(new THREE.CylinderGeometry(3.15,3.15,.16,24),stationSteel);gallery.position.y=34;gallery.name='Tower / service gallery';gallery.castShadow=true;group.add(gallery);
  ring(group,3.07,35.05,.035,'olive');
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;rod(group,new THREE.Vector3(Math.sin(a)*3.07,34.08,Math.cos(a)*3.07),new THREE.Vector3(Math.sin(a)*3.07,35.05,Math.cos(a)*3.07),.025,'olive');}
  const dishGeometry=new THREE.LatheGeometry([[0,0],[.4,.035],[.8,.14],[1.15,.3]].map(([r,y])=>new THREE.Vector2(r,y)),16);
  const dishMaterial=m.pale.clone();dishMaterial.side=THREE.DoubleSide;
  for(const [a,y]of [[.2,36.6],[Math.PI*.9,38.3],[Math.PI*1.5,36.9]]){
    const outward=new THREE.Vector3(Math.sin(a),.12,Math.cos(a)).normalize(),dish=new THREE.Mesh(dishGeometry,dishMaterial);
    dish.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),outward);dish.position.set(outward.x*2.7,y,outward.z*2.7);dish.name='Tower / microwave dish';dish.castShadow=true;group.add(dish);
    rod(group,new THREE.Vector3(outward.x*1.4,y,outward.z*1.4),dish.position,.055);
    rod(group,dish.position,dish.position.clone().addScaledVector(outward,.65),.035);
  }
  // A modest triangular lattice carries the upper striped radome; this is a working
  // 1960s/70s broadcaster rather than a new visitor-attraction spire.
  const carrier=new THREE.Group();carrier.name='Tower / aerial lattice';group.add(carrier);
  const carrierPoint=(side:number,y:number)=>{const a=side/3*Math.PI*2,r=THREE.MathUtils.lerp(.72,.37,(y-52)/8);return new THREE.Vector3(Math.sin(a)*r,y,Math.cos(a)*r);};
  for(let side=0;side<3;side++){
    rod(carrier,carrierPoint(side,52),carrierPoint(side,60),.045,'olive');
    for(let y=52;y<=60;y+=2)rod(carrier,carrierPoint(side,y),carrierPoint((side+1)%3,y),.035,'steel');
    for(let y=52;y<60;y+=2)rod(carrier,carrierPoint(side,y),carrierPoint((side+1)%3,y+2),.025,'steel');
  }
  for(let i=4;i<7;i++){
    const geo=new THREE.CylinderGeometry(.18+(6-i)*.045,.18+(7-i)*.045,2,12),mesh=new THREE.Mesh(geo,i%2===0?m.pale:new THREE.MeshStandardMaterial({color:0xa95041,roughness:.8}));
    mesh.position.y=53+i*2;mesh.name='Tower / aerial';mesh.castShadow=true;group.add(mesh);
  }
  const beaconMaterial=new THREE.MeshStandardMaterial({color:0xa94231,emissive:0xff3e24,emissiveIntensity:.45,roughness:.5});
  const beacons=new THREE.Group();beacons.name='Tower / obstruction lights';
  for(const [x,y,z,r]of [[0,66.1,0,.1],[6.36,48.18,0,.085],[-6.36,48.18,0,.085],[0,48.18,6.36,.085],[0,48.18,-6.36,.085]]){
    const light=new THREE.Mesh(new THREE.SphereGeometry(r,8,6),beaconMaterial);light.position.set(x,y,z);beacons.add(light);
  }
  group.add(beacons);boxes(towerParts(),group);
  group.userData.beaconMaterial=beaconMaterial;group.userData.entrances=towerEntrances();return group;
}
export function canPlantTower(x:number,z:number,radius:number){
  if(Math.hypot(x,z)<3.3+radius)return false;
  const s=TOWER.service,obstacles=[...towerPaving(),part('service','cream',s.x,0,s.z,s.w,0,s.d)];
  return obstacles.every(p=>Math.hypot(Math.max(p.x-p.w/2-x,0,x-p.x-p.w/2),Math.max(p.z-p.d/2-z,0,z-p.z-p.d/2))>radius+.2);
}
export function createTowerStudy(){
  const group=new THREE.Group();group.name='B3 / wieża RTV';
  const base=new THREE.Mesh(new RoundedBoxGeometry(48,.6,40,2,.12),new THREE.MeshStandardMaterial({color:0x84944f,roughness:1}));base.position.y=-.32;base.receiveShadow=true;group.add(base);
  boxes(towerPaving(),group);const tower=createBroadcastTower();group.add(tower);
  const people=createScalePeople([{x:-.9,z:5.6,heading:Math.PI,floorY:.04},{x:.9,z:8.6,heading:0,floorY:.04},{x:10,z:5.5,heading:Math.PI,floorY:.04}]);people.name='Tower / ludzie';group.add(people);
  const greenery=createGreenery({trees:[{x:-13,z:9,h:7.1,r:1.8},{x:-15,z:-10,h:7.5,r:1.8},{x:19,z:9,h:6.4,r:1.6},{x:-12,z:16,h:6.3,r:1.7}],clusters:[[-13,4],[-14,15],[18,15],[-10,-12]],patchCentres:[],hedges:[],canPlant:canPlantTower});group.add(greenery.group);
  return {group,update(t:number){greenery.update(t);(tower.userData.beaconMaterial as THREE.MeshStandardMaterial).emissiveIntensity=.45+.35*(.5+.5*Math.sin(t*1.6));},
    getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},
    getStreetView(){return {p:[11,2.05,16] as [number,number,number],t:[0,3,2.4] as [number,number,number]};},
    getCrownView(){return {p:[18,49,22] as [number,number,number],t:[0,47,0] as [number,number,number]};},
  };
}
