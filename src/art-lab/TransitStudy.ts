import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createScalePeople } from './ScalePeople';
import {benchFrameParts} from './BenchFrame';
import { createGreenery } from './Greenery';

export type TransitMode='stop'|'loop';
export interface TransitPart {role:'post'|'glass'|'roof'|'bench'|'trim'|'sign';finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number}
export interface TransitRect {minX:number;maxX:number;minZ:number;maxZ:number}
export const TRANSIT={
  floor:.18,roadY:.03,roof:{minX:-3.4,maxX:3.4,minZ:3.3,maxZ:6.5,underside:2.78},
  accessible:{minX:1.3,maxX:2.7,minZ:4.8,maxZ:6.0},
  bypass:{minX:-16,maxX:16,minZ:1.0,maxZ:2.6},
  bus:{length:8,width:2.3,height:2.95,x:0,z:-1.3,tyreRadius:.45,boardingY:.45,axles:[-2.6,1.95],doorCenters:[-.8,3.25],doorWidth:.9},
  loop:{outerX:24,outerZ:17,outerRadius:8,innerX:17,innerZ:10,innerRadius:1,routeX:20.5,routeZ:13.5,routeRadius:4.5},
} as const;
export const WAITING=[
  {id:'waiting-0',x:-2.25,z:4.3,seated:false},
  {id:'waiting-1',x:-.7,z:3.85,seated:false},
  {id:'waiting-2',x:.65,z:4.75,seated:false},
  {id:'waiting-3',x:2.45,z:4.2,seated:false},
  {id:'waiting-seated',x:-1.4,z:5.65,seated:true},
] as const;

export function shelterParts():TransitPart[]{
  const parts:TransitPart[]=[];
  const add=(role:TransitPart['role'],finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>parts.push({role,finish,x,y,z,w,h,d});
  add('roof','roof',0,2.87,4.9,6.8,.18,3.2);
  for(const x of [-3.15,3.15])for(const z of [3.55,6.15])add('post','olive',x,1.48,z,.12,2.6,.12);
  add('glass','glassLight',0,1.42,6.15,6.18,2.12,.035);
  add('glass','glassLight',-3.15,1.42,4.85,.035,2.12,2.45);
  add('trim','olive',0,2.51,6.15,6.18,.07,.07);
  add('trim','olive',0,.34,6.15,6.18,.07,.07);
  add('trim','olive',-3.15,2.51,4.85,.07,.07,2.45);
  add('trim','olive',-3.15,.34,4.85,.07,.07,2.45);
  add('trim','green',0,2.8,3.24,6.8,.28,.1);
  // One continuous timber seat avoids coincident slat faces.
  add('bench','wood',-.8,.595,5.65,2.7,.07,.5);
  for(const x of [-1.75,.15])add('bench','steel',x,.37,5.65,.07,.38,.38);
  for(let i=0;i<3;i++)add('bench','wood',-.8,.91+i*.13,5.94,2.7,.09,.06);
  for(const p of benchFrameParts(-.8,5.65,[-.95,.95],.56,.29,1.215))add('bench','steel',p.x,p.y,p.z,p.w,p.h,p.d);
  add('sign','frame',2.35,1.55,6.08,.9,1.1,.06);
  add('sign','olive',4.8,1.88,.75,.07,3.4,.07);
  add('sign','frame',4.8,3.22,.75,.62,.65,.12);
  return parts;
}

/** Collision rectangles come from the same pieces consumed by the renderer. */
export function shelterColliders():Array<TransitRect&{role:string}>{
  return shelterParts().filter(p=>['post','glass','bench'].includes(p.role)).map(p=>({
    minX:p.x-p.w/2,maxX:p.x+p.w/2,minZ:p.z-p.d/2,maxZ:p.z+p.d/2,role:p.role,
  }));
}
export function personClear(x:number,z:number,radius=.3){
  return shelterColliders().every(c=>Math.hypot(Math.max(c.minX-x,0,x-c.maxX),Math.max(c.minZ-z,0,z-c.maxZ))>=radius-1e-7);
}
export function boardingPaths(){
  return WAITING.map((person,index)=>{
    const start=person.seated?{x:person.x,z:4.9}:{x:person.x,z:person.z};
    const doorX=transitBusDoors()[index%2].x;
    return {id:person.id,points:[{...start,y:TRANSIT.floor},{x:start.x,z:2.7,y:TRANSIT.floor},{x:doorX,z:2.7,y:TRANSIT.floor},{x:doorX,z:.3,y:TRANSIT.floor},{x:doorX,z:transitBusDoors()[0].z,y:TRANSIT.bus.boardingY}]};
  });
}
export function transitBusDoors(){return TRANSIT.bus.doorCenters.map(x=>({x,z:TRANSIT.bus.z+1.16+.035/2,y:TRANSIT.bus.boardingY,width:TRANSIT.bus.doorWidth,height:2.06}));}

function batch(parts:readonly TransitPart[],group:THREE.Group){
  const materials=getArtMaterials(),glass=new THREE.MeshStandardMaterial({color:0x8fae9e,transparent:true,opacity:.22,roughness:.2,depthWrite:false,side:THREE.DoubleSide});
  const batches=new Map<string,TransitPart[]>();
  for(const p of parts){const key=p.role==='glass'?'glazing':p.finish;if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(p);}
  const geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  for(const [key,items]of batches){
    const mesh=new THREE.InstancedMesh(geo,key==='glazing'?glass:materials[key as ArtFinish],items.length);mesh.name=`Transit / ${key}`;
    items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.castShadow=key!=='glazing';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
}

function label(text:string,width:number,height:number,color:string){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*height/width);const ctx=canvas.getContext('2d')!;
  ctx.fillStyle=color;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff1ca';
  let size=Math.floor(canvas.height*.57);ctx.font=`600 ${size}px sans-serif`;
  const available=canvas.width-canvas.height*.7;
  if(ctx.measureText(text).width>available){size=Math.floor(size*available/ctx.measureText(text).width);ctx.font=`600 ${size}px sans-serif`;}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,canvas.height/2);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map,roughness:.85}));
}

export function createBusShelter(withSigns=true,direction?:string){
  const group=new THREE.Group();group.name='B3 / wiata do osadzenia';batch(shelterParts(),group);
  if(withSigns){
    const title=label(direction?`SŁONECZNE · ${direction}`:'OSIEDLE SŁONECZNE',direction?3.6:2.6,.24,'#305b49');title.rotation.y=Math.PI;title.position.set(0,2.8,3.179);group.add(title);
    const flag=label('BUS',.52,.35,'#42665a');flag.position.set(4.8,3.22,.818);group.add(flag);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=640;const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#f4e8c6';ctx.fillRect(0,0,512,640);ctx.fillStyle='#305b49';ctx.font='600 58px sans-serif';ctx.fillText('SŁONECZNE',30,82);
    ctx.font='42px sans-serif';ctx.fillText('1   CENTRUM',30,165);ctx.fillText('2   ZIELONE',30,230);
    for(let i=0;i<5;i++){ctx.font='30px sans-serif';ctx.fillText(`${6+i}   05   25   45`,35,325+i*52);}
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(.78,.98),new THREE.MeshStandardMaterial({map,roughness:.9}));sheet.rotation.y=Math.PI;sheet.position.set(2.35,1.55,6.044);group.add(sheet);
  }
  group.userData.colliders=shelterColliders();return group;
}

/** Static 8 m reference, NOT a replacement for the production vehicle. */
export function transitBusParts(){
  const parts:TransitPart[]=[];
  const add=(finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>parts.push({role:'trim',finish,x,y,z,w,h,d});
  const z=TRANSIT.bus.z;
  add('warm',0,.3,z,8,.3,2.3);add('pale',0,2.7,z,8,.32,2.3);add('pale',0,2.9,z,7.7,.16,2.15);
  add('warm',0,1.495,z-1.1,8,2.09,.1);add('glass',0,1.94,z-1.16,6.9,.95,.035);
  for(const x of [-3.93,3.93]){add('warm',x,1.495,z,.14,2.09,2.1);add('glass',x*1.02,1.99,z,.035,.94,1.83);}
  // Passenger side panels leave both full-height door apertures open.
  const doors=transitBusDoors(),halfDoor=TRANSIT.bus.doorWidth/2;
  for(const [a,b]of [[-4,doors[0].x-halfDoor],[doors[0].x+halfDoor,doors[1].x-halfDoor],[doors[1].x+halfDoor,4]]){
    add('warm',(a+b)/2,1.495,z+1.1,b-a,2.09,.1);
    add('glass',(a+b)/2,1.94,z+1.16,b-a-.15,.95,.035);
  }
  for(const {x,width} of doors){
    add('glass',x,1.48,z+1.16,width,2.06,.035);
    for(const edge of [x-halfDoor-.02,x+halfDoor+.02])add('steel',edge,1.5,z+1.19,.04,2.12,.04);
    add('steel',x,1.48,z+1.195,.025,2.06,.03);
    add('steel',x,2.54,z+1.19,width,.06,.04);
  }
  for(const x of [-3.98,3.98])for(const dz of [-.75,.75])add(x>0?'pale':'warm',x,.98,z+dz,.05,.16,.26);
  return parts;
}
export function createTransitBus(){
  const group=new THREE.Group();group.name='Transit / autobus 8 m — wzorzec skali';
  batch(transitBusParts(),group);const z=TRANSIT.bus.z;
  const geo=new THREE.CylinderGeometry(.45,.45,.2,16),mat=getArtMaterials().dark;
  const wheels=new THREE.InstancedMesh(geo,mat,4),dummy=new THREE.Object3D();
  let i=0;for(const x of TRANSIT.bus.axles)for(const dz of [-1.08,1.08]){
    dummy.position.set(x,.48,z+dz);dummy.rotation.x=Math.PI/2;dummy.updateMatrix();wheels.setMatrixAt(i++,dummy.matrix);
  }
  wheels.name='Transit / tyres';wheels.castShadow=true;group.add(wheels);
  group.userData.doors=transitBusDoors();return group;
}

export function createSeatedPassenger(){
  const group=new THREE.Group();group.name='Transit / pasażer siedzący';const m=getArtMaterials();
  const jacket=new THREE.MeshStandardMaterial({color:0x9a7960,roughness:1}),skin=new THREE.MeshStandardMaterial({color:0xc5a07d,roughness:1});
  const mesh=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{const object=new THREE.Mesh(geo,mat);object.position.set(x,y,z);object.castShadow=object.receiveShadow=true;group.add(object);return object;};
  mesh(new THREE.CapsuleGeometry(.17,.38,4,8),jacket,0,.91,0);
  mesh(new THREE.SphereGeometry(.12,10,8),skin,0,1.35,0);
  const cap=mesh(new THREE.SphereGeometry(.122,10,6,0,Math.PI*2,0,Math.PI/2),m.wood,0,1.347,0);cap.scale.y=.95;
  const tube=(a:THREE.Vector3,b:THREE.Vector3,r:number,mat:THREE.Material)=>{const object=mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),6),mat,0,0,0);object.position.copy(a).add(b).multiplyScalar(.5);object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return object;};
  for(const x of [-.09,.09]){
    tube(new THREE.Vector3(x,.52,0),new THREE.Vector3(x,.52,-.45),.07,m.steel).name='seat-thigh';
    tube(new THREE.Vector3(x,.52,-.45),new THREE.Vector3(x,.1,-.47),.06,m.steel).name='seat-shin';
    mesh(new THREE.BoxGeometry(.13,.1,.24),m.steel,x,.05,-.54).name='seat-foot';
  }
  for(const x of [-.23,.23])tube(new THREE.Vector3(x,1.1,0),new THREE.Vector3(x,.64,-.25),.05,jacket);
  group.position.set(WAITING[4].x,TRANSIT.floor,WAITING[4].z);return group;
}

export function createWaitingPassengers(){
  const group=createScalePeople(WAITING.filter(p=>!p.seated).map(p=>({x:p.x,z:p.z,heading:Math.PI,floorY:TRANSIT.floor})));
  const colours=[0x78846a,0x657f89,0xb2956c,0x7b6b68],unused=new Set<THREE.Material>();
  group.children.forEach((person,i)=>{
    const torso=person.children.find(p=>p instanceof THREE.Mesh&&p.geometry instanceof THREE.CapsuleGeometry) as THREE.Mesh|undefined;
    if(!torso||Array.isArray(torso.material))return;
    const original=torso.material,jacket=new THREE.MeshStandardMaterial({color:colours[i%colours.length],roughness:1});unused.add(original);
    person.traverse(p=>{if(p instanceof THREE.Mesh&&p.material===original)p.material=jacket;});
  });
  for(const material of unused)material.dispose();
  group.name='Transit / oczekujący pod dachem';group.add(createSeatedPassenger());return group;
}

function roundedPath(hx:number,hz:number,r:number){
  const path=new THREE.Shape();path.moveTo(-hx+r,-hz);path.lineTo(hx-r,-hz);path.quadraticCurveTo(hx,-hz,hx,-hz+r);path.lineTo(hx,hz-r);path.quadraticCurveTo(hx,hz,hx-r,hz);path.lineTo(-hx+r,hz);path.quadraticCurveTo(-hx,hz,-hx,hz-r);path.lineTo(-hx,-hz+r);path.quadraticCurveTo(-hx,-hz,-hx+r,-hz);return path;
}
export function loopRoute(){return roundedPath(TRANSIT.loop.routeX,TRANSIT.loop.routeZ,TRANSIT.loop.routeRadius);}
export function loopPointOnRoad(x:number,z:number){
  const inside=(points:THREE.Vector2[])=>{
    let result=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)result=!result;
    }return result;
  };
  return inside(roundedPath(24,17,8).getPoints(16))&&!inside(roundedPath(17,10,1).getPoints(16));
}
export function canPlantTransit(mode:TransitMode,x:number,z:number,radius:number){
  const overlaps=(r:TransitRect)=>x+radius>r.minX&&x-radius<r.maxX&&z+radius>r.minZ&&z-radius<r.maxZ;
  if(mode==='stop')return Math.abs(x)+radius<=15.9&&z+radius<=13.9&&z-radius>=-7.9&&!overlaps({minX:-16,maxX:16,minZ:-6,maxZ:9});
  if(Math.abs(x)+radius>29.9||Math.abs(z)+radius>21.9)return false;
  if(overlaps({minX:-11,maxX:11,minZ:1,maxZ:10})||overlaps({minX:11,maxX:30,minZ:4.2,maxZ:5.8}))return false;
  if([-8,8].some(cx=>overlaps({minX:cx-2.75,maxX:cx+2.75,minZ:-22,maxZ:-17})))return false;
  for(let i=0;i<=16;i++){const a=i/16*Math.PI*2;if(loopPointOnRoad(x+Math.cos(a)*radius,z+Math.sin(a)*radius))return false;}
  return true;
}

function site(mode:TransitMode,withSigns:boolean){
  const group=new THREE.Group();group.name=`Transit / teren ${mode}`;
  const materials=new Map<number,THREE.MeshStandardMaterial>();const mat=(c:number)=>{if(!materials.has(c))materials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.93}));return materials.get(c)!;};
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));mesh.position.set(x,y,z);mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);return mesh;};
  const base=new THREE.Mesh(new RoundedBoxGeometry(mode==='stop'?32:60,.6,mode==='stop'?22:44,2,.12),mat(0xb9ae8d));base.position.set(0,-.32,mode==='stop'?3:0);base.receiveShadow=true;group.add(base);
  box(0,-.01,mode==='stop'?3:0,mode==='stop'?31.8:59.8,.02,mode==='stop'?21.8:43.8,0x84944f);
  const stop=new THREE.Group();stop.name='Transit / stanowisko z wiatą';
  stop.add(createBusShelter(withSigns),createWaitingPassengers(),createTransitBus());
  if(mode==='stop'){
    box(0,.015,-3,32,.03,6,0x747b78);
    box(0,.09,4.5,32,.18,9,0xd5cbb0);
    // The curb is the platform edge itself, not a coplanar overlay.
    for(let x=-14;x<15;x+=3)box(x,.039,-5.7,1.5,.014,.08,0xd8cfb7);
  }else{
    stop.position.z=10;stop.rotation.y=Math.PI;
    const shape=roundedPath(24,17,8);shape.holes.push(new THREE.Path(roundedPath(17,10,1).getPoints(16)));
    const geometry=new THREE.ShapeGeometry(shape,16);geometry.rotateX(-Math.PI/2);const road=new THREE.Mesh(geometry,mat(0x747b78));road.position.y=.03;road.receiveShadow=true;group.add(road);
    // Entry and exit terminate on the existing ring; no double road surfaces.
    for(const x of [-8,8])box(x,.015,-19.5,5.5,.03,5,0x747b78);
    box(0,.09,5.5,22,.18,9,0xd5cbb0);
    box(14,.09,5,6,.18,1.6,0xd5cbb0);
    box(27,.09,5,6,.18,1.6,0xd5cbb0);
    for(let i=0;i<9;i++)box(17.3+i*.8,.041,5,.4,.022,1.6,0xe8dfc5);
  }
  group.add(stop);
  const trees=mode==='stop'?[{x:-12,z:11,h:6.4,r:1.5},{x:12,z:11,h:6.8,r:1.5}]:[{x:-13,z:4,h:6.4,r:1.5},{x:13,z:-3,h:7,r:1.7},{x:-6,z:-5,h:6.2,r:1.5},{x:6,z:-5,h:6.6,r:1.5}];
  const greenery=createGreenery({trees,clusters:mode==='stop'?[[-14,10],[14,10]]:[[-13,-4],[13,-5]],patchCentres:[],hedges:[],canPlant:(x,z,r)=>canPlantTransit(mode,x,z,r)});group.add(greenery.group);
  return {group,update:greenery.update};
}

export function createTransitStudy(withSigns=true){
  const group=new THREE.Group();group.name='B3 / komunikacja autobusowa';
  const stop=site('stop',withSigns),loop=site('loop',withSigns);group.add(stop.group,loop.group);let active:TransitMode='stop';loop.group.visible=false;
  return {group,select(mode:TransitMode){active=mode;stop.group.visible=mode==='stop';loop.group.visible=mode==='loop';},update(t:number){(active==='stop'?stop:loop).update(t);},
    getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(active==='stop'?stop.group:loop.group);},
    getStreetView(){
      const p:[number,number,number]=[9,2.1,1.8],t:[number,number,number]=[0,1.4,4.8];
      return active==='stop'?{p,t}:{p:[-p[0],p[1],10-p[2]] as [number,number,number],t:[-t[0],t[1],10-t[2]] as [number,number,number]};
    },
  };
}
