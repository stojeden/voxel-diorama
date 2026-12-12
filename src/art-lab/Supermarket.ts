import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';

export interface MarketRect {minX:number;maxX:number;minZ:number;maxZ:number}
export interface MarketPart {role:'wall'|'floor'|'glass'|'frame'|'furniture'|'goods'|'canopy'|'fascia';finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number}
export const MARKET={
  width:24,depth:14,front:-4,rear:-18,floorY:.12,wallHeight:4,roofPeak:5.4,
  bounds:{minX:-27,maxX:27,minZ:-25,maxZ:29},
  entrance:{x:0,z:-4,width:3,height:2.9},loading:{x:-7,z:-18,width:2.5,height:3.1},
  aisle:{minX:-27,maxX:27,minZ:5.2,maxZ:11.7},
  walk:{minX:-1.2,maxX:1.2,minZ:-4,maxZ:29},
  trees:[{x:-2.1,z:2.6,h:5.4,r:1.15},{x:2.1,z:2.6,h:5.8,r:1.2},{x:-2.1,z:14.3,h:5.6,r:1.2},{x:2.1,z:14.3,h:5.4,r:1.15},
    {x:-23.8,z:2.4,h:6.4,r:1.65},{x:23.8,z:2.4,h:6.8,r:1.65},{x:-23.8,z:14.5,h:6.7,r:1.65},{x:23.8,z:14.5,h:6.3,r:1.65},
    {x:-17,z:22,h:7,r:1.8},{x:17,z:22,h:6.5,r:1.8}],
} as const;

export function marketParking(){
  const slots:Array<MarketRect&{id:string;x:number;z:number;width:number;depth:number;accessible:boolean;rotation:number}>=[];
  for(const row of [0,1])for(const side of [-1,1]){
    let cursor=4;
    for(let i=0;i<6;i++){
      const accessible=row===0&&i===0,width=accessible?3.6:2.6;
      const x=side*(cursor+width/2),z=row===0?2.6:14.3;
      slots.push({id:`${row}-${side}-${i}`,x,z,width,depth:5.2,accessible,rotation:row===0?Math.PI:0,minX:x-width/2,maxX:x+width/2,minZ:z-2.6,maxZ:z+2.6});cursor+=width;
    }
  }
  return slots;
}
export const MARKET_CAR={width:1.86,depth:4.4,height:1.45,tyreRadius:.3,hubY:.35};
export function marketCars(){return marketParking().filter((_,i)=>[1,3,5,7,9,13,16,19,22].includes(i)).map((slot,i)=>({...slot,color:[0xb5b9a8,0x567168,0x9c6452,0xc3b89d,0x7c9199][i%5]}));}
export function marketCarParts(){
  return [
    {finish:'body',x:0,y:.68,z:0,w:1.86,h:.62,d:4.4},
    {finish:'body',x:0,y:1.12,z:-.18,w:1.62,h:.61,d:2.42},
    {finish:'glass',x:0,y:1.12,z:1.1,w:1.48,h:.45,d:.035},
    {finish:'glass',x:0,y:1.12,z:-1.43,w:1.48,h:.45,d:.035},
    ...[-.84,.84].flatMap(x=>[-1.36,1.36].map(z=>({finish:'tyre',x,y:MARKET_CAR.hubY,z,w:.14,h:.6,d:.6}))),
  ];
}

/** The same matrices build both real instances and their measured per-car bounds. */
export function createMarketCars(){
  const group=new THREE.Group();group.name='Market / statyczne samochody';
  const dummy=new THREE.Object3D(),pose=new THREE.Object3D(),unit=new THREE.BoxGeometry(1,1,1);
  const tyre=new THREE.CylinderGeometry(.5,.5,1,12);tyre.rotateZ(Math.PI/2);
  const batches=new Map<string,{geometry:THREE.BufferGeometry;material:THREE.Material;matrices:THREE.Matrix4[]}>();
  const actualCars:Array<{id:string;min:number[];max:number[]}>=[];
  for(const car of marketCars()){
    const bounds=new THREE.Box3();pose.position.set(car.x,0,car.z);pose.rotation.y=car.rotation;pose.updateMatrix();
    for(const part of marketCarParts()){
      const key=part.finish==='body'?`body-${car.color}`:part.finish;
      if(!batches.has(key))batches.set(key,{geometry:part.finish==='tyre'?tyre:unit,material:part.finish==='body'?new THREE.MeshStandardMaterial({color:car.color,roughness:.8}):getArtMaterials()[part.finish==='glass'?'glass':'dark'],matrices:[]});
      const batch=batches.get(key)!;
      dummy.position.set(part.x,part.y,part.z);dummy.scale.set(part.w,part.h,part.d);dummy.updateMatrix();
      const matrix=pose.matrix.clone().multiply(dummy.matrix);batch.matrices.push(matrix);
      batch.geometry.computeBoundingBox();bounds.union(batch.geometry.boundingBox!.clone().applyMatrix4(matrix));
    }
    actualCars.push({id:car.id,min:bounds.min.toArray(),max:bounds.max.toArray()});
  }
  for(const [key,batch]of batches){const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);mesh.name=`Car / ${key}`;batch.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}
  group.userData.cars=actualCars;return group;
}

/** Non-overlapping ground patches: the zebra is paint on asphalt, not a second walk. */
export function marketPaving(){
  return [
    {minX:-26,maxX:26,minZ:-4,maxZ:0,color:0xd5cbb0},
    {...MARKET.aisle,color:0x747b78},
    ...[0,11.7].flatMap(z=>[-1,1].map(side=>({minX:side<0?-21:3,maxX:side<0?-3:21,minZ:z,maxZ:z+5.2,color:0x747b78}))),
    {minX:-1.2,maxX:1.2,minZ:0,maxZ:5.2,color:0xd5cbb0},
    {minX:-1.2,maxX:1.2,minZ:11.7,maxZ:29,color:0xd5cbb0},
    {minX:-22,maxX:-14,minZ:-25,maxZ:-4,color:0x858b7d},
    {minX:-14,maxX:-3,minZ:-25,maxZ:-18,color:0x858b7d},
  ];
}

export function marketBuildingParts():MarketPart[]{
  const parts:MarketPart[]=[];
  const add=(role:MarketPart['role'],finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>{if(w>0&&h>0&&d>0)parts.push({role,finish,x,y,z,w,h,d});};
  const H=MARKET.wallHeight,F=MARKET.floorY,t=.18;
  add('floor','concrete',0,F/2,-11,24,F,14);
  for(const x of [-12+t/2,12-t/2])add('wall','cream',x,(H+F)/2,-11,t,H-F,14-2*t);
  // Front is a real glazed opening from floor to lintel, with a central vestibule.
  for(const side of [-1,1]){
    const left=side<0?-12:1.5,right=side<0?-1.5:12;
    add('wall','cream',(left+right)/2,(H+3.02)/2,MARKET.front-t/2,right-left,H-3.02,t);
    add('wall','green',(left+right)/2,(F+.48)/2,MARKET.front-t/2,right-left,.48-F,t);
    add('glass','glassLight',(left+right)/2,1.75,MARKET.front+.025,right-left-.25,2.45,.025);
    const jambs=side<0?[-11.85,-8,-4,-1.65]:[1.65,4,8,11.85];
    for(const x of jambs)add('frame','frame',x,1.75,MARKET.front+.09,.1,2.55,.12);
    // Close the gap above glazing without overlapping the vertical jamb faces.
    for(let i=1;i<jambs.length;i++)add('frame','frame',(jambs[i-1]+jambs[i])/2,3.02,MARKET.front+.09,jambs[i]-jambs[i-1]-.1,.1,.12);
    add('wall','cream',side*11.95,1.75,MARKET.front-t/2,.1,3.02-.48,t);
    add('frame','ochre',(left+right)/2,.48,MARKET.front+.1,right-left,.1,.22);
  }
  add('wall','cream',0,(H+3.02)/2,MARKET.front-t/2,3,H-3.02,t);
  for(const x of [-1.55,1.55])add('frame','frame',x,1.61,MARKET.front+.12,.1,2.98,.16);
  add('glass','glassLight',0,1.57,MARKET.front+.08,3,2.9,.025);
  add('frame','steel',0,1.57,MARKET.front+.13,.05,2.9,.05);
  add('frame','frame',0,3.07,MARKET.front+.12,3.2,.1,.16);
  // Rear wall, genuinely cut around the loading door.
  const loading=MARKET.loading,a=loading.x-loading.width/2,b=loading.x+loading.width/2;
  add('wall','cream',(-12+a)/2,(H+F)/2,MARKET.rear+t/2,a+12,H-F,t);
  add('wall','cream',(b+12)/2,(H+F)/2,MARKET.rear+t/2,12-b,H-F,t);
  add('wall','cream',loading.x,(H+F+loading.height)/2,MARKET.rear+t/2,loading.width,H-F-loading.height,t);
  add('frame','olive',loading.x,F+loading.height/2,MARKET.rear-.025,loading.width,loading.height,.05);
  for(const x of [a-.05,b+.05])add('frame','frame',x,F+loading.height/2,MARKET.rear-.08,.1,loading.height+.1,.1);
  add('frame','frame',loading.x,F+loading.height+.05,MARKET.rear-.08,loading.width+.2,.1,.1);
  add('fascia','green',0,3.67,MARKET.front+.15,24.3,.72,.2);
  add('frame','ochre',0,4.04,-11,24.4,.12,14.4);
  add('canopy','green',0,3.1,MARKET.front+.8,9,.15,1.6);
  add('frame','pale',0,3.015,MARKET.front+1.63,9,.17,.06);
  for(const x of [-4.3,4.3])add('frame','frame',x,1.5375,MARKET.front+1.46,.13,2.975,.13);
  // Quiet interior detail: four gondolas, a broad central aisle and two checkouts.
  for(const x of [-7,-3,3,7]){
    add('furniture','green',x,.8,-11,1.3,1.36,6.8);
    for(const y of [.42,.96,1.5]){
      add('furniture','wood',x,y,-11,1.46,.07,6.9);
      for(let i=0;i<6;i++)add('goods',i%2?'warm':'awning',x,y+.19,-13.65+i*1.05,1.13,.3,.65);
    }
  }
  for(const x of [-8,8]){add('furniture','green',x,.65,-5.7,2.4,1.06,.8);add('furniture','wood',x,1.21,-5.7,2.5,.1,.9);add('goods','steel',x+.5,1.4,-5.7,.4,.28,.35);}
  return parts;
}

function batchParts(parts:MarketPart[],group:THREE.Group){
  const shared=getArtMaterials(),glass=new THREE.MeshStandardMaterial({color:0x9fb7a6,transparent:true,opacity:.18,depthWrite:false,roughness:.22,side:THREE.DoubleSide});
  const batches=new Map<string,MarketPart[]>();
  for(const p of parts){const key=p.role==='glass'?'glazing':p.finish;if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(p);}
  const geometry=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
  for(const [key,batch]of batches){const mesh=new THREE.InstancedMesh(geometry,key==='glazing'?glass:shared[key as ArtFinish],batch.length);mesh.name=`Market / ${key}`;
    batch.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.computeBoundingSphere();mesh.castShadow=key!=='glazing';mesh.receiveShadow=true;group.add(mesh);}
}

export function createSupermarketBuilding(withSigns=true){
  const group=new THREE.Group();group.name='B3 / supermarket do osadzenia';group.userData.entrance=MARKET.entrance;group.userData.loading=MARKET.loading;
  batchParts(marketBuildingParts(),group);
  const corners=[[-12.3,-3.7],[12.3,-3.7],[12.3,-18.3],[-12.3,-18.3]],vertices:number[]=[];
  for(let i=0;i<4;i++)vertices.push(corners[i][0],4.1,corners[i][1],corners[(i+1)%4][0],4.1,corners[(i+1)%4][1],0,MARKET.roofPeak,-11);
  const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));roofGeo.computeVertexNormals();
  const roof=new THREE.Mesh(roofGeo,getArtMaterials().roof);roof.castShadow=roof.receiveShadow=true;group.add(roof);
  if(withSigns){
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=128;const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#305b49';ctx.fillRect(0,0,1536,128);ctx.strokeStyle='#d8cba6';ctx.lineWidth=4;ctx.strokeRect(6,6,1524,116);
    ctx.fillStyle='#fff1ca';ctx.font='600 74px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('SUPERMARKET',768,67);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(11,.44),new THREE.MeshStandardMaterial({map:texture,roughness:.85}));sign.position.set(0,3.78,MARKET.front+.265);group.add(sign);
  }
  return group;
}

/** Reusable accepted cart bay, without the demonstration tile or paving. */
export function createMarketCartShelter(){
  const group=new THREE.Group();group.name='Market / cart shelter';
  const batches=new Map<number,THREE.Matrix4[]>(),dummy=new THREE.Object3D();
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{
    dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    const list=batches.get(color)??[];list.push(dummy.matrix.clone());batches.set(color,list);
  };
  box(18.8,2.35,-.9,3.2,.14,1.6,0xd8b95f);
  for(const x of [17.3,20.3])box(x,1.2,-1.5,.1,2.3,.1,0x386958);
  const wheels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.08,.08,.04,8),new THREE.MeshStandardMaterial({color:0x45594d,roughness:.94}),16);
  wheels.name='Market / cart wheels';let wheelIndex=0;
  for(let i=0;i<4;i++){
    const x=17.85+i*.58;
    for(const z of [-1.27,-.57]){box(x,.65,z,.48,.055,.045,0x69776d);box(x,.95,z,.48,.045,.045,0x69776d);}
    for(const side of [-.24,.24])box(x+side,.8,-.92,.035,.32,.73,0x69776d);
    box(x,.43,-.92,.48,.05,.65,0x69776d);
    for(const side of [-.17,.17])box(x+side,.31,-.92,.035,.35,.58,0x69776d);
    for(const side of [-.18,.18])for(const z of [-1.17,-.67]){
      dummy.position.set(x+side,.13,z);dummy.rotation.set(0,0,Math.PI/2);dummy.scale.setScalar(1);dummy.updateMatrix();wheels.setMatrixAt(wheelIndex++,dummy.matrix);
    }
    for(const side of [-.24,.24])box(x+side,1,-1.3,.035,.2,.035,0x69776d);
    box(x,1.1,-1.3,.52,.045,.045,0x386958);
  }
  const unit=new THREE.BoxGeometry(1,1,1);
  for(const [color,matrices]of batches){
    const mesh=new THREE.InstancedMesh(unit,new THREE.MeshStandardMaterial({color,roughness:.94}),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  wheels.computeBoundingSphere();wheels.castShadow=wheels.receiveShadow=true;group.add(wheels);
  return group;
}

export function canPlantMarket(x:number,z:number,radius:number){
  const overlaps=(p:MarketRect)=>x+radius>p.minX&&x-radius<p.maxX&&z+radius>p.minZ&&z-radius<p.maxZ;
  if(Math.abs(x)+radius>26.8||z-radius< -24.8||z+radius>28.8)return false;
  if(overlaps({minX:-12.4,maxX:12.4,minZ:-18.4,maxZ:-1.6}))return false;
  if(marketPaving().some(overlaps)||marketParking().some(overlaps))return false;
  return true;
}

export function createSupermarketStudy(){
  const group=new THREE.Group();group.name='B3 / supermarket i zielony parking';group.add(createSupermarketBuilding());
  const site=new THREE.Group();site.name='Market / pokazowe otoczenie';group.add(site);
  const materials=new Map<number,THREE.MeshStandardMaterial>();const mat=(color:number)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.94}));return materials.get(color)!;};
  const siteBoxes=new Map<number,THREE.Matrix4[]>(),boxDummy=new THREE.Object3D();
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{
    boxDummy.position.set(x,y,z);boxDummy.scale.set(w,h,d);boxDummy.updateMatrix();
    if(!siteBoxes.has(color))siteBoxes.set(color,[]);siteBoxes.get(color)!.push(boxDummy.matrix.clone());
  };
  const base=new THREE.Mesh(new RoundedBoxGeometry(54,.6,54,2,.14),mat(0xb9ae8d));base.position.set(0,-.32,2);base.receiveShadow=true;site.add(base);
  box(0,-.006,2,53.8,.025,53.8,0x84944f);
  for(const p of marketPaving())box((p.minX+p.maxX)/2,.025,(p.minZ+p.maxZ)/2,p.maxX-p.minX,.05,p.maxZ-p.minZ,p.color);
  // Disjoint paint strokes, lifted clear of the actual asphalt top.
  const stripes:Array<{x:number;z:number;w:number;d:number;color:number}>=[];
  for(const slot of marketParking()){
    if(slot.accessible)box(slot.x,.052,slot.z,slot.width-.12,.004,slot.depth-.12,0x718d9a);
    for(const x of [slot.minX,slot.maxX])stripes.push({x,z:slot.z,w:.075,d:slot.depth-.1,color:0xe8dfc5});
    if(slot.accessible){stripes.push({x:slot.x,z:slot.z,w:.12,d:1.1,color:0xe8dfc5});stripes.push({x:slot.x,z:slot.z+.5,w:.9,d:.1,color:0xe8dfc5});}
  }
  // Duplicate shared slot boundaries are emitted only once.
  const unique=new Map(stripes.map(p=>[`${p.x.toFixed(5)}:${p.z}:${p.w}:${p.d}`,p]));
  const stripeGeo=new THREE.BoxGeometry(1,1,1),stripeMesh=new THREE.InstancedMesh(stripeGeo,mat(0xe8dfc5),unique.size+8),dummy=new THREE.Object3D();
  let n=0;for(const p of unique.values()){dummy.position.set(p.x,.061,p.z);dummy.scale.set(p.w,.008,p.d);dummy.updateMatrix();stripeMesh.setMatrixAt(n++,dummy.matrix);}
  for(let i=0;i<8;i++){dummy.position.set(0,.061,5.55+i*.8);dummy.scale.set(2.4,.008,.4);dummy.updateMatrix();stripeMesh.setMatrixAt(n++,dummy.matrix);}site.add(stripeMesh);
  site.add(createMarketCars());
  // Ramp wedges meet the store's floor at the door rather than duplicating its surface.
  const ramp=(x:number,z0:number,z1:number,w:number)=>{const a=x-w/2,b=x+w/2,geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([a,.12,z0,b,.12,z0,b,.05,z1,a,.12,z0,b,.05,z1,a,.05,z1],3));geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xc8c3ac,roughness:.9,side:THREE.DoubleSide}));mesh.receiveShadow=true;site.add(mesh);};
  ramp(0,-4,-2.6,3.4);ramp(-7,-18,-19.2,2.8);
  // Cart shelter lives to the side, leaving a continuous two-metre frontage walk.
  site.add(createMarketCartShelter());
  for(const [color,matrices]of siteBoxes){
    const mesh=new THREE.InstancedMesh(stripeGeo,mat(color),matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;site.add(mesh);
  }
  const greenery=createGreenery({trees:MARKET.trees,clusters:[[-24.2,21],[24.1,21],[-13,24],[13,24],[-25,-17],[25,-14]],patchCentres:[[-13,24],[13,24]],hedges:[],canPlant:canPlantMarket});site.add(greenery.group);
  group.add(createScalePeople([{x:-1,z:-1.8,heading:Math.PI,floorY:.05},{x:2,z:-2,heading:Math.PI,floorY:.05},{x:.5,z:18.8,heading:Math.PI,floorY:.05}]));
  group.userData.placement={entrance:MARKET.entrance,loading:MARKET.loading,parking:marketParking(),pedestrian:MARKET.walk};
  return {group,update:greenery.update,getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);}};
}
