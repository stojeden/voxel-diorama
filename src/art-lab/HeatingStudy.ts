import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';
import { marketCarParts } from './Supermarket';

export interface HeatingPart {name:string;finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number}
export const HEATING={
  groundY:.04,walkY:.1,tile:{w:84,d:70},
  hall:{x:-8,z:-12,w:34,d:20,h:13},annex:{x:-15,z:3,w:20,d:10,h:4.4},
  chimney:{x:-29,z:-15,height:46,bottomRadius:1.9,topRadius:1.15},
  fence:{minX:-37,maxX:37,minZ:-29,maxZ:29},vehicleGate:{x:18,z:29,width:8},pedestrianGate:{x:-32,z:29,width:2.4},
  aisle:{minX:-27,maxX:25,minZ:22.2,maxZ:28.2},
} as const;
const part=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number):HeatingPart=>({name,finish,x,y,z,w,h,d});
type PipePoint=[number,number,number];
const TANKS=[18,25] as const,PUMPS=[18,22,26] as const;
export function heatingPipeRoutes():{id:string;radius:number;points:PipePoint[]}[]{return [
  {id:'flue',radius:.65,points:[[-25,5,-15],[-29,5,-15]]},
  {id:'hall-tank',radius:.28,points:[[9,3,-14],[18,3,-14]]},
  {id:'second-tank',radius:.28,points:[[14,3,-14],[14,3,-19],[25,3,-19],[25,3,-14]]},
  {id:'pump-manifold',radius:.18,points:[[18,1.2,-14],[18,1.2,-10],[26,1.2,-10],[26,1.2,-7.8]]},
  {id:'second-tank-outlet',radius:.18,points:[[25,1.2,-14],[25,1.2,-10]]},
  ...PUMPS.slice(0,2).map(x=>({id:`pump-${x}`,radius:.18,points:[[x,1.2,-10],[x,1.2,-7.8]] as PipePoint[]})),
];}
export function heatingEntrances(){return [
  {id:'office',x:-17,z:8.075,y:HEATING.walkY,width:1.4,height:2.5},
  {id:'loading',x:3,z:-1.925,y:HEATING.groundY,width:4.5,height:5.2},
];}
export function heatingParking(){return Array.from({length:12},(_,i)=>({id:`heating-${i}`,x:-24.7+i*2.6,z:19.6,width:2.6,depth:5.2,rotation:Math.PI,minX:-26+i*2.6,maxX:-23.4+i*2.6,minZ:17,maxZ:22.2}));}
export function heatingPaving(){return [
  part('yard','concrete',0,.01,0,74,.06,58),
  part('vehicle-approach','concrete',18,.01,32,8,.06,6),
  part('pedestrian-spine','pale',-32,.07,19,2.4,.06,32),
  part('office-walk','pale',-24.4,.07,10,17.6,.06,3.8),
  part('office-threshold','pale',-17,.07,8.05,2.8,.06,.1),
];}
export function heatingParts(){
  const out:HeatingPart[]=[],add=(...args:Parameters<typeof part>)=>out.push(part(...args));
  const h=HEATING.hall,a=HEATING.annex;
  add('boiler-hall','warm',h.x,.04+h.h/2,h.z,h.w,h.h,h.d);
  add('hall-roof','concrete',h.x,13.19,h.z,h.w+.5,.3,h.d+.5);
  // Glazing owns the long sides: a solid steel box behind it competes with
  // the glass at estate-wide distances. Keep only the real opaque structure.
  for(const x of [-21.8625,5.8625])add('clerestory-end','steel',x,13.995,-12,.275,1.31,6);
  add('clerestory-rail','steel',-8,13.4325,-12,27.45,.185,6);
  add('clerestory-rail','steel',-8,14.5625,-12,27.45,.175,6);
  for(const z of [-15,-9])for(let x=-18;x<=2;x+=4)add('clerestory-post','steel',x,14,z,.55,.95,.12);
  add('clerestory-roof','roof',-8,14.78,-12,28.4,.26,6.4);
  for(const z of [-15.04,-8.96])for(let x=-20;x<=4;x+=4){
    add('clerestory-window','glassLight',x,14,z,3.45,.95,.04);
  }
  add('annex-body','cream',a.x,.04+a.h/2,a.z,a.w,a.h,a.d);
  add('annex-roof','roof',a.x,4.57,a.z,a.w+.5,.26,a.d+.5);
  // Open frames and separate panes: no opaque backplate, no glass beneath
  // the mullions. Preserve the approved outer openings and palette.
  const window=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,alongX:boolean,sign:number,mullions:readonly number[]=[])=>{
    const iw=w-.2,ih=h-.2;
    const at=(suffix:string,material:ArtFinish,u:number,v:number,n:number,uw:number,vh:number,nd:number)=>add(`${name}-${suffix}`,material,x+(alongX?u:n),y+v,z+(alongX?n:u),alongX?uw:nd,vh,alongX?nd:uw);
    for(const side of [-1,1]){
      at('frame','frame',side*(iw/2+.05),0,0,.1,h,.12);
      at('frame','frame',0,side*(ih/2+.05),0,iw,.1,.12);
    }
    const cuts=[-iw/2,...mullions.flatMap(u=>[u-.0225,u+.0225]),iw/2];
    for(let i=0;i<cuts.length-1;i+=2)at('window',finish,(cuts[i]+cuts[i+1])/2,0,sign*.079,cuts[i+1]-cuts[i],ih,.024);
    for(const u of mullions)at('mullion','frame',u,0,sign*.079,.045,ih,.025);
  };
  // Windows over the lower annex, not hidden behind its wall.
  for(const x of [-22,-16,-10,-4,3]){
    for(const side of [-1,1]){
      const z=side<0?-22.075:-1.925;
      window('hall','glass',x,9.1,z,4.15,4.25,true,side,[-.66,.66]);
    }
  }
  for(const x of [-25.075,9.075])for(const z of [-18,-12,-6]){
    const side=x<0?-1:1;
    window('end','glass',x,9.1,z,4.15,4.25,false,side,[-.66,.66]);
  }
  for(const x of [-22,-12,-8]){
    window('office','glassLight',x,2.45,8.075,2.3,1.65,true,1);
  }
  for(const e of heatingEntrances()){
    add(`${e.id}-door-frame`,'steel',e.x,e.y+e.height/2,e.z,e.width+.22,e.height+.16,.12);
    add(`${e.id}-door`,'green',e.x,e.y+e.height/2,e.z+.079,e.width,e.height,.024);
    for(let y=e.y+.5;y<e.y+e.height-.2;y+=.55)add(`${e.id}-door-rib`,'olive',e.x,y,e.z+.1,e.width-.06,.025,.025);
  }
  add('office-canopy','steel',-17,3.12,8.8,4,.16,2);
  add('loading-canopy','steel',3,5.7,-.5,6,.18,3.2);
  for(const x of [-24.7,-19,-13,-7,-.5,7.5])add('hall-pier','concrete',x,6.54,-1.85,.3,12.7,.18);
  // Only exposed front piers above the annex remain visible; nothing occupies a door.
  for(const x of [.35,5.65]){
    add('loading-bollard-base','steel',x,.08,1,.4,.08,.4);
    add('loading-bollard','ochre',x,.66,1,.24,1.08,.24);
    add('loading-bollard-band','steel',x,.93,1,.25,.14,.25);
  }
  const f=HEATING.fence;
  for(const x of [f.minX,f.maxX]){
    for(let z=f.minZ;z<=f.maxZ;z+=2)add('fence-post','olive',x,1.2,z,.08,2.32,.08);
    for(const y of [.4,1.2,2.24])add('fence-rail','olive',x,y,0,.05,.05,58);
    for(let z=-28.6;z<29;z+=.5)add('fence-picket','olive',x,1.2,z,.018,2.2,.018);
  }
  for(const [z,segments]of [[-29,[[-37,37]]],[29,[[-37,-33.2],[-30.8,14],[22,37]]]] as const)for(const [left,right]of segments){
    for(let x=left;x<=right;x+=2)add('fence-post','olive',x,1.2,z,.08,2.32,.08);
    for(const y of [.4,1.2,2.24])add('fence-rail','olive',(left+right)/2,y,z,right-left,.05,.05);
    for(let x=left+.2;x<right;x+=.5)add('fence-picket','olive',x,1.2,z,.018,2.2,.018);
  }
  for(const x of [14,22,-33.2,-30.8])add('gate-post','steel',x,1.35,29,.15,2.62,.15);
  for(let i=0;i<=12;i++)add('parking-line','pale',-26+i*2.6,.049,19.6,.065,.018,5.2);
  for(const z of [17,22.2])add('parking-line','pale',-10.4,.049,z,31.2,.018,.065);
  // A low pump manifold sits away from the loading and parking circulation.
  add('pump-base','concrete',22,.24,-12,13,.4,12);
  for(const x of PUMPS)add('pump-housing','steel',x,.99,-7.8,1.6,1.1,1.5);
  // Crossbeams touch the pipe underside; feet follow the actual slab level.
  for(const [x,z,alongX]of [[12,-14,true],[16,-14,true],[14,-18,false],[20,-19,true],[25,-17,false]] as const){
    const floor=x>=15.5&&x<=28.5&&z>=-18&&z<=-6?.44:HEATING.groundY;
    add('pipe-support-beam','steel',x,2.66,z,alongX?.14:1.2,.12,alongX?1.2:.14);
    for(const side of [-1,1])add('pipe-support-leg','steel',x+(alongX?0:side*.5),(floor+2.6)/2,z+(alongX?side*.5:0),.1,2.6-floor,.1);
  }
  return out;
}
function boxes(parts:readonly HeatingPart[],group:THREE.Group){
  const geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),m=getArtMaterials(),batches=new Map<ArtFinish,HeatingPart[]>();
  for(const p of parts){const list=batches.get(p.finish)??[];list.push(p);batches.set(p.finish,list);}
  for(const [finish,list]of batches){const mesh=new THREE.InstancedMesh(geo,m[finish],list.length);mesh.name=`Heating / ${finish}`;list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}
}
function pipe(group:THREE.Group,from:THREE.Vector3,to:THREE.Vector3,radius:number,finish:ArtFinish='steel'){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,from.distanceTo(to),10),getArtMaterials()[finish]);mesh.position.copy(from).add(to).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.clone().sub(from).normalize());mesh.castShadow=mesh.receiveShadow=true;mesh.name='Heating / pipe';group.add(mesh);return mesh;
}
export function createHeatingPlant(){
  const group=new THREE.Group();group.name='B3 / ciepłownia do osadzenia';boxes(heatingParts(),group);const m=getArtMaterials(),c=HEATING.chimney;
  const chimneyMaterial=new THREE.MeshStandardMaterial({color:0xa16d4f,roughness:.98});
  const stack=new THREE.Mesh(new THREE.CylinderGeometry(c.topRadius,c.bottomRadius,c.height-.04,32,1,true),chimneyMaterial);stack.position.set(c.x,(c.height+.04)/2,c.z);stack.name='Heating / chimney';stack.castShadow=stack.receiveShadow=true;group.add(stack);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(c.topRadius,.09,6,32),m.steel);rim.rotation.x=Math.PI/2;rim.position.set(c.x,c.height,c.z);rim.name='Heating / chimney rim';group.add(rim);
  const interior=new THREE.Mesh(new THREE.CircleGeometry(c.topRadius-.06,32),m.dark);interior.rotation.x=-Math.PI/2;interior.position.set(c.x,c.height-.14,c.z);group.add(interior);
  for(const y of [35,39,43]){const radius=c.bottomRadius+(c.topRadius-c.bottomRadius)*(y-.04)/(c.height-.04);const band=new THREE.Mesh(new THREE.CylinderGeometry(radius+.012,radius+.018,.7,32,1,true),m.pale);band.position.set(c.x,y,c.z);band.castShadow=true;group.add(band);}
  for(const route of heatingPipeRoutes()){
    const points=route.points.map(p=>new THREE.Vector3(...p));
    for(let i=1;i<points.length;i++){const segment=pipe(group,points[i-1],points[i],route.radius,route.id==='flue'?'steel':'green');segment.userData.route=route.id;}
    for(const p of points.slice(1,-1)){
      const elbow=new THREE.Mesh(new THREE.SphereGeometry(route.radius,10,8),m.green);elbow.position.copy(p);elbow.name='Heating / pipe elbow';elbow.castShadow=elbow.receiveShadow=true;group.add(elbow);
    }
  }
  for(const x of TANKS){
    const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.8,1.8,5,20),m.olive);tank.position.set(x,2.94,-14);tank.name='Heating / tank';tank.castShadow= tank.receiveShadow=true;group.add(tank);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(1.8,20,8,0,Math.PI*2,0,Math.PI/2),m.steel);cap.scale.y=.3;cap.position.set(x,5.44,-14);cap.castShadow=true;group.add(cap);
  }
  group.userData.entrances=heatingEntrances();return group;
}
export function createHeatingCars(){
  const group=new THREE.Group();group.name='Heating / cars';const dummy=new THREE.Object3D(),pose=new THREE.Object3D(),unit=new THREE.BoxGeometry(1,1,1),tyre=new THREE.CylinderGeometry(.5,.5,1,12);tyre.rotateZ(Math.PI/2);
  const batches=new Map<string,{geo:THREE.BufferGeometry;mat:THREE.Material;matrices:THREE.Matrix4[]}>(),actual:Array<{id:string;min:number[];max:number[]}> = [];
  for(const [i,slot]of heatingParking().filter((_,i)=>[0,2,4,7,9,11].includes(i)).entries()){
    const bounds=new THREE.Box3();pose.position.set(slot.x,-.01,slot.z);pose.rotation.y=slot.rotation;pose.updateMatrix();
    for(const p of marketCarParts()){
      const key=p.finish==='body'?`body-${i%3}`:p.finish;
      if(!batches.has(key))batches.set(key,{geo:p.finish==='tyre'?tyre:unit,mat:p.finish==='body'?new THREE.MeshStandardMaterial({color:[0x8b9b93,0xa17b64,0xb7b49b][i%3],roughness:.9}):getArtMaterials()[p.finish==='glass'?'glass':'dark'],matrices:[]});
      const b=batches.get(key)!;dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();const matrix=pose.matrix.clone().multiply(dummy.matrix);b.matrices.push(matrix);b.geo.computeBoundingBox();bounds.union(b.geo.boundingBox!.clone().applyMatrix4(matrix));
    }
    actual.push({id:slot.id,min:bounds.min.toArray(),max:bounds.max.toArray()});
  }
  for(const [key,b]of batches){const mesh=new THREE.InstancedMesh(b.geo,b.mat,b.matrices.length);mesh.name=`Heating car / ${key}`;b.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}
  group.userData.cars=actual;return group;
}
export function canPlantHeating(x:number,z:number,r:number){return !(x+r>-38&&x-r<38&&z+r>-30&&z-r<30)&&![HEATING.vehicleGate,HEATING.pedestrianGate].some(g=>Math.abs(x-g.x)<g.width/2+r+.2&&z+r>28);}
/** Shared by the standalone study and assembled estate; no separate weather simulation. */
export function createHeatingSmoke(){
  const c=HEATING.chimney,material=new THREE.MeshStandardMaterial({color:0xc7c7bd,transparent:true,opacity:.1,roughness:1,depthWrite:false});
  const mesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),material,18),dummy=new THREE.Object3D();mesh.name='Heating / subtle smoke';
  const update=(t:number)=>{const wind=.6+.35*Math.sin(t*.035);for(let i=0;i<18;i++){const age=(i/18+t*.035)%1;dummy.position.set(c.x+age*age*6*wind,c.height+.3+age*8,c.z+Math.sin(t*.025)*age*2);dummy.scale.setScalar(.25+age*.75);dummy.rotation.set(age*2,i*.7,age);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();};update(0);
  return {mesh,update};
}
export function createHeatingStudy(){
  const group=new THREE.Group();group.name='B3 / ciepłownia';const base=new THREE.Mesh(new RoundedBoxGeometry(84,.6,70,2,.12),new THREE.MeshStandardMaterial({color:0x84944f,roughness:1}));base.position.y=-.32;base.receiveShadow=true;group.add(base);boxes(heatingPaving(),group);group.add(createHeatingPlant(),createHeatingCars());
  const people=createScalePeople([{x:-17,z:9.4,heading:Math.PI,floorY:.1},{x:-32,z:24,heading:0,floorY:.1},{x:10,z:9,heading:Math.PI/2,floorY:.04}]);people.name='Heating / people';group.add(people);
  const greenery=createGreenery({trees:[{x:-40,z:18,h:7,r:1.5},{x:40,z:17,h:7.4,r:1.5},{x:-20,z:32,h:6.4,r:1.4},{x:4,z:32,h:6.8,r:1.4}],clusters:[[-40,-3],[39,-19],[-9,32]],patchCentres:[],hedges:[],canPlant:canPlantHeating});group.add(greenery.group);
  const c=HEATING.chimney,smoke=createHeatingSmoke();group.add(smoke.mesh);
  const update=(t:number)=>{greenery.update(t);smoke.update(t);};
  return {group,update,getBounds(){group.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(group);bounds.expandByPoint(new THREE.Vector3(c.x+8,c.height+10,c.z+4));return bounds;},getStreetView(){return {p:[-25,2,16] as [number,number,number],t:[-17,2,8] as [number,number,number]};},getPlantView(){return {p:[50,22,27] as [number,number,number],t:[14,4,-10] as [number,number,number]};}};
}
