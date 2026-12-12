import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createScalePeople } from './ScalePeople';
import { createGreenery } from './Greenery';
import { createSeatedPassenger } from './TransitStudy';
import {benchFrameParts} from './BenchFrame';

export interface RailPart {name:string;finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number}
export const RAIL={
  track:{z:-3,gauge:1.435,railTop:.2},
  platform:{minX:-24,maxX:24,minZ:-1.5,maxZ:5.5,y:.75},
  canopy:{minX:-14,maxX:14,minZ:.2,maxZ:4.6,underside:3.55},
  train:{carCenters:[-8.1,8.1],carLength:15.5,width:2.8,floor:.75,doorOffsets:[-2.8,2.8],doorWidth:1.2,axleOffsets:[-4.8,4.8],wheelRadius:.36},
  ramp:{x:17,width:2.4,nearZ:5.5,farZ:14.5},
  office:{x:7,z:10.5,w:6,d:4,height:3.1},
} as const;
export const RAIL_WAITING=[
  {x:-10,z:1.2},{x:-7.3,z:1.7},{x:-1.8,z:1.3},{x:3.8,z:1.5},{x:9.5,z:1.1},
] as const;
export function railDoors(){return RAIL.train.carCenters.flatMap(car=>RAIL.train.doorOffsets.map(offset=>({x:car+offset,z:RAIL.track.z+RAIL.train.width/2,y:RAIL.train.floor,width:RAIL.train.doorWidth,height:2.1})));}
export function rampHeight(z:number){return .02+THREE.MathUtils.clamp((RAIL.ramp.farZ-z)/(RAIL.ramp.farZ-RAIL.ramp.nearZ),0,1)*(RAIL.platform.y-.02);}

function addPart(parts:RailPart[],name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number){parts.push({name,finish,x,y,z,w,h,d});}
function boxes(parts:readonly RailPart[],group:THREE.Group){
  const materials=getArtMaterials(),geometry=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  const byFinish=new Map<ArtFinish,RailPart[]>();
  for(const part of parts){const items=byFinish.get(part.finish)??[];items.push(part);byFinish.set(part.finish,items);}
  for(const [finish,items] of byFinish){
    const mesh=new THREE.InstancedMesh(geometry,materials[finish],items.length);mesh.name=`Rail / ${finish}`;
    items.forEach((part,i)=>{dummy.position.set(part.x,part.y,part.z);dummy.scale.set(part.w,part.h,part.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
}
function rod(group:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),6),getArtMaterials().steel);
  mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());mesh.castShadow=true;group.add(mesh);
}
function textPanel(text:string,w:number,h:number,bg='#305b49',ink='#f4e8c6'){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
  const ctx=canvas.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  let size=Math.floor(canvas.height*.59);ctx.font=`600 ${size}px sans-serif`;
  const available=canvas.width-canvas.height*.7;
  if(ctx.measureText(text).width>available){size=Math.floor(size*available/ctx.measureText(text).width);ctx.font=`600 ${size}px sans-serif`;}
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,canvas.height/2);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.9}));
}

export function railStationParts(){
  const parts:RailPart[]=[],add=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>addPart(parts,name,finish,x,y,z,w,h,d);
  const p=RAIL.platform;
  add('platform','concrete',0,p.y/2,2,48,p.y,7);
  // Safety strip has its own raised surface; it does not share the platform plane.
  add('safety-line','roof',0,p.y+.008,-.94,47.6,.016,.12);
  for(let x=-23.4;x<24;x+=.6)add('edge-paver','pale',x,p.y+.012,-1.29,.55,.024,.28);
  add('canopy','roof',0,3.65,2.4,28.8,.2,4.8);
  for(const x of [-12,-6,0,6,12]){
    add('canopy-post','olive',x,2.12,3.95,.14,2.74,.14);
    add('canopy-beam','green',x,3.49,2.4,.12,.12,4.4);
  }
  add('fascia','green',0,3.56,.025,28.6,.3,.08);
  for(const x of [-8,0,8]){
    add('bench-seat','wood',x,1.165,3.35,2.6,.07,.5);
    for(const leg of [-.9,.9])add('bench-leg','steel',x+leg,.955,3.35,.07,.34,.35);
    for(let i=0;i<3;i++)add('bench-back','wood',x,1.49+i*.13,3.63,2.6,.09,.06);
    for(const p of benchFrameParts(x,3.35,[-.9,.9],1.13,.28,1.795))add('bench-support','steel',p.x,p.y,p.z,p.w,p.h,p.d);
  }
  // Perimeter railing leaves a wide, direct ramp landing at x17.
  for(const [a,b] of [[-24,15.8],[18.2,24]]){
    add('rear-rail','olive',(a+b)/2,1.8,5.4,b-a,.06,.06);
    for(let x=a;x<=b;x+=2)add('rear-post','olive',x,1.29,5.4,.06,1.08,.06);
  }
  const o=RAIL.office;
  add('office-rear','cream',o.x,o.height/2,8.59,o.w,o.height,.18);
  for(const x of [4.09,9.91])add('office-side','cream',x,o.height/2,o.z,.18,o.height,3.64);
  for(const [a,b] of [[4,4.875],[7.125,8.375],[9.425,10]])add('office-front','cream',(a+b)/2,1.55,12.41,b-a,3.1,.18);
  add('office-front-below','cream',6,.6,12.41,2.25,1.2,.18);
  add('office-front-above','cream',6,2.7,12.41,2.25,.8,.18);
  add('office-door-lintel','cream',8.9,2.67,12.41,1.05,.86,.18);
  add('office-floor','wood',7,.02,10.5,5.64,.04,3.64);
  // Plinth sides preserve the real window/door apertures instead of filling the room.
  for(const x of [3.97,10.03])add('office-plinth','warm',x,.18,o.z,.08,.36,4.1);
  add('office-plinth-rear','warm',7,.18,8.47,6.1,.36,.08);
  add('office-roof','roof',o.x,3.2,o.z,6.65,.2,4.65);
  add('office-fascia','green',o.x,2.88,12.54,5.9,.34,.12);
  add('ticket-window','glass',6,1.75,12.515,2.25,1.1,.03);
  add('ticket-counter','wood',6,1.16,12.7,2.5,.09,.45);
  add('office-door','green',8.9,1.12,12.526,1.05,2.24,.05);
  add('office-door-glass','glassLight',8.9,1.65,12.556,.78,.76,.015);
  add('door-handle','steel',9.27,1.12,12.584,.035,.24,.025);
  for(const x of [4.86,7.14])add('ticket-frame','frame',x,1.75,12.54,.07,1.2,.06);
  for(const y of [1.23,2.32])add('ticket-frame','frame',6,y,12.54,2.21,.05,.06);
  add('office-side-window','glass',3.985,1.8,10.3,.03,1.05,1.65);
  // Station-name boards flank the roof rather than obscuring the whole platform.
  for(const x of [-19,19]){
    for(const dx of [-1.6,1.6])add('name-post','olive',x+dx,1.85,.35,.07,2.2,.07);
    add('name-board','green',x,2.6,.35,3.7,.5,.08);
  }
  add('timetable','frame',13.5,1.78,4.68,.9,1.25,.1);
  add('timetable-post','olive',13.5,1.35,4.7,.07,1.2,.07);
  return parts;
}

export function railTrainParts(){
  const parts:RailPart[]=[],add=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>addPart(parts,name,finish,x,y,z,w,h,d);
  const z=RAIL.track.z;
  for(const center of RAIL.train.carCenters){
    add('chassis','steel',center,.64,z,15.2,.14,2.45);
    add('floor','warm',center,.72,z,15.5,.06,2.8);
    add('roof','pale',center,3.39,z,15.5,.3,2.8);
    add('roof-top','cream',center,3.58,z,14.7,.08,2.5);
    for(const side of [-1,1]){
      const doorCenters=RAIL.train.doorOffsets.map(x=>center+x),half=.6;
      const intervals=[[-7.75+center,doorCenters[0]-half],[doorCenters[0]+half,doorCenters[1]-half],[doorCenters[1]+half,center+7.75]];
      for(const [a,b] of intervals){
        add('side-panel','warm',(a+b)/2,1.28,z+side*1.34,b-a,1,.12);
        add('window-band','glass',(a+b)/2,2.33,z+side*1.34,b-a,1.1,.12);
        add('upper-panel','cream',(a+b)/2,3.06,z+side*1.34,b-a,.36,.12);
        for(let x=a+.9;x<b-.3;x+=1.25)add('window-mullion','frame',x,2.33,z+side*1.411,.045,1.1,.022);
      }
      for(const x of doorCenters){
        add('door','green',x,1.8,z+side*1.37,1.2,2.1,.06);
        add('door-window','glassLight',x,2.17,z+side*1.409,.95,1.12,.018);
        add('door-seam','steel',x,1.8,z+side*1.426,.025,2.1,.016);
      }
    }
    for(const dx of [-7.68,7.68]){
      add('car-end','cream',center+dx,2.025,z,.14,2.43,2.52);
      if(Math.sign(dx)===Math.sign(center)){
        add('windscreen','glass',center+Math.sign(dx)*7.761,2.42,z,.022,.92,2.05);
        for(const dz of [-.9,.9])add('headlight','pale',center+Math.sign(dx)*7.78,1.19,z+dz,.04,.16,.28);
      }
    }
    for(const offset of RAIL.train.axleOffsets)add('bogie','dark',center+offset,.47,z,1.65,.24,1.1);
  }
  add('coupler','steel',0,.64,z,.8,.18,.25);
  add('gangway','dark',0,1.9,z,.7,2.2,1.8);
  return parts;
}

export function createRailTrain(){
  const group=new THREE.Group();group.name='Rail / kolejka miejska — wzorzec statyczny';boxes(railTrainParts(),group);
  const geometry=new THREE.CylinderGeometry(RAIL.train.wheelRadius,RAIL.train.wheelRadius,.12,16),wheel=new THREE.InstancedMesh(geometry,getArtMaterials().dark,16),dummy=new THREE.Object3D();
  let i=0;
  for(const center of RAIL.train.carCenters)for(const offset of RAIL.train.axleOffsets)for(const dx of [-.48,.48])for(const side of [-1,1]){
    dummy.position.set(center+offset+dx,RAIL.track.railTop+RAIL.train.wheelRadius,RAIL.track.z+side*RAIL.track.gauge/2);dummy.rotation.x=Math.PI/2;dummy.updateMatrix();wheel.setMatrixAt(i++,dummy.matrix);
  }
  wheel.name='Rail / wheels';wheel.castShadow=true;group.add(wheel);
  for(const x of RAIL.train.carCenters){
    const bottom=new THREE.Vector3(x,3.63,-3),left=new THREE.Vector3(x-.6,4.4,-3),right=new THREE.Vector3(x+.6,4.4,-3),top=new THREE.Vector3(x,5.16,-3);
    for(const [a,b] of [[bottom,left],[bottom,right],[left,top],[right,top]])rod(group,a,b,.035);
    rod(group,new THREE.Vector3(x-.4,5.18,-3),new THREE.Vector3(x+.4,5.18,-3),.025);
  }
  group.userData.doors=railDoors();return group;
}

function ramp(){
  const {x,width,nearZ,farZ}=RAIL.ramp,y=RAIL.platform.y;
  // Closed wedge, not a thin sloping plane laid over a horizontal slab.
  const shape=new THREE.Shape();shape.moveTo(nearZ,0);shape.lineTo(farZ,0);shape.lineTo(farZ,.02);shape.lineTo(nearZ,y);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false});
  // local X is world Z; local extrusion Z is world X.
  const transform=new THREE.Matrix4().set(0,0,-1,x+width/2,0,1,0,0,1,0,0,0,0,0,0,1);geometry.applyMatrix4(transform);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,getArtMaterials().concrete);mesh.name='Rail / access ramp';mesh.castShadow=mesh.receiveShadow=true;return mesh;
}

export function createRailStation(withSigns=true){
  const group=new THREE.Group();group.name='B3 / przystanek kolejki do osadzenia';
  const parts=railStationParts();boxes(parts.filter(p=>p.name!=='ticket-window'),group);group.add(ramp());
  const window=parts.find(p=>p.name==='ticket-window')!;
  const glass=new THREE.Mesh(new THREE.BoxGeometry(window.w,window.h,window.d),new THREE.MeshStandardMaterial({color:0x91b3ad,transparent:true,opacity:.25,roughness:.25,depthWrite:false}));glass.position.set(window.x,window.y,window.z);group.add(glass);
  group.add(createScalePeople([{x:6,z:11.5,heading:0,floorY:.04}]));
  for(const side of [-1,1]){
    const x=RAIL.ramp.x+side*(RAIL.ramp.width/2+.07);
    rod(group,new THREE.Vector3(x,rampHeight(5.5)+1,5.5),new THREE.Vector3(x,rampHeight(14.5)+1,14.5),.035);
    for(const z of [5.5,10,14.5])rod(group,new THREE.Vector3(x,rampHeight(z),z),new THREE.Vector3(x,rampHeight(z)+1,z),.035);
  }
  const people=createScalePeople(RAIL_WAITING.map(p=>({...p,heading:Math.PI,floorY:RAIL.platform.y})));people.name='Rail / oczekujący';
  for(const x of [-8,8]){const seated=createSeatedPassenger();seated.position.set(x,RAIL.platform.y,3.35);people.add(seated);}group.add(people);
  const forecourtPeople=createScalePeople([{x:6,z:13.7,heading:Math.PI,floorY:.02},{x:17,z:15.7,heading:Math.PI,floorY:.02}]);group.add(forecourtPeople);
  if(withSigns){
    for(const x of [-19,19]){const board=textPanel('OSIEDLE SŁONECZNE',3.6,.42);board.position.set(x,2.6,.396);group.add(board);}
    const fascia=textPanel('KOLEJ MIEJSKA',3.7,.25);fascia.position.set(0,3.56,.069);group.add(fascia);
    const ticket=textPanel('BILETY',2.6,.26);ticket.position.set(7,2.88,12.607);group.add(ticket);
    const open=textPanel('KASA',.7,.18,'#e9e4cc','#305b49');open.position.set(6,2.5,12.52);group.add(open);
    const timetable=textPanel('CENTRUM  →',.8,.24,'#e9e4cc','#305b49');timetable.position.set(13.5,2.14,4.736);group.add(timetable);
  }
  return group;
}

export function createRailStudy(withSigns=true){
  const group=new THREE.Group();group.name='B3 / przystanek kolejki miejskiej';
  const terrainMat=new THREE.MeshStandardMaterial({color:0x84944f,roughness:1}),ballastMat=new THREE.MeshStandardMaterial({color:0x8c8879,roughness:1});
  const base=new THREE.Mesh(new RoundedBoxGeometry(56,.6,26,2,.12),terrainMat);base.position.set(0,-.32,5);base.receiveShadow=true;group.add(base);
  const parts:RailPart[]=[],add=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>addPart(parts,name,finish,x,y,z,w,h,d);
  const ballast=new THREE.Mesh(new THREE.BoxGeometry(56,.1,4),ballastMat);ballast.position.set(0,.03,-3);ballast.receiveShadow=true;group.add(ballast);
  for(let x=-27.6;x<28;x+=.65)add('sleeper','wood',x,.1,-3,.2,.08,2.5);
  for(const side of [-1,1])add('rail','steel',0,.17,-3+side*RAIL.track.gauge/2,56,.06,.075);
  for(const x of [-22,0,22]){
    add('catenary-pole','olive',x,2.7,-6.4,.14,5.4,.14);
    add('catenary-arm','steel',x,5.35,-4.65,.09,.09,3.5);
    add('insulator','pale',x,5.25,-3,.16,.14,.16);
  }
  rod(group,new THREE.Vector3(-28,5.2,-3),new THREE.Vector3(28,5.2,-3),.018);
  add('forecourt','concrete',6,.01,11.8,30,.02,12.4);
  add('approach','concrete',17,.01,16.25,2.4,.02,3.5);
  boxes(parts,group);group.add(createRailStation(withSigns),createRailTrain());
  const greenery=createGreenery({trees:[{x:-23,z:12,h:6.3,r:1.8},{x:-16,z:14,h:7,r:1.8},{x:24,z:12,h:6.6,r:1.5}],clusters:[[-24,9],[-19,14],[24,15]],patchCentres:[],hedges:[],canPlant:(x,z,r)=>z-r>7&&(x+r<-10||x-r>22)});group.add(greenery.group);
  return {group,update(t:number){greenery.update(t);},getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},getStreetView(){return {p:[20,2.65,5.3] as [number,number,number],t:[0,1.9,-.8] as [number,number,number]};}};
}
