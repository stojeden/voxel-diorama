import {estateCars} from './EstateCars';
import {BASEMENT_HEIGHT} from './RaisedGroundFloor';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createFamilyBuilding,getFamilyPlan } from './BuildingFamily';
import { createRibbonBuilding,getRibbonPlan } from './RibbonBuilding';
import { createGrocery } from './Grocery';
import { createGreenery,type GreeneryOptions } from './Greenery';
import { createScalePeople } from './ScalePeople';
import { SHOP } from './ShopLayout';
import { batchStaticBoxes } from './StaticBoxBatch';
import { QUARTER, canPlantQuarter, canPlaceQuarterTree, getQuarterEntrances, transformQuarterPoint,type QuarterBuilding,type QuarterPose,type QuarterPath,type QuarterEntrance,type QuarterParking,type QuarterBench,type QuarterPoint } from './QuarterLayout';
import { createQuarterPaving, pavingRectangle, pavingNetwork, type PavingPatch } from './QuarterPaving';
import {createPlayground} from './Playground';
import {createPlaygroundFence} from './PlaygroundFence';
import {createBuildingAddresses} from './BuildingAddresses';
import {quarterBenchParts} from './QuarterBench';

export interface QuarterSceneLayout {
  bounds:{minX:number;maxX:number;minZ:number;maxZ:number};
  buildings:readonly QuarterBuilding[];shop:QuarterPose|null;
  roads:readonly QuarterPath[];paths:readonly QuarterPath[];parking:readonly QuarterParking[];
  carSlots:readonly (QuarterPose&{id:string})[];benches:readonly QuarterBench[];
  trees:NonNullable<GreeneryOptions['trees']>;plantClusters:readonly QuarterPoint[];flowerPatches:readonly QuarterPoint[];hedges:NonNullable<GreeneryOptions['hedges']>;
  meadow:{minX:number;maxX:number;minZ:number;maxZ:number};
  playgrounds?:readonly (QuarterPose&{id:string;width:number;depth:number})[];
  crossings:readonly {x:number;z:number;rotation:number;width:number;length:number}[];
}
type View={p:readonly [number,number,number];t:readonly [number,number,number]};
export interface QuarterStudyOptions {
  raisedGroundFloor?:boolean;
  neighbourhood?:boolean;
  fittings?: (id:string)=>import('./EstateFacades').Fittings|undefined;
  rearFacade?: {id:string;build:NonNullable<Parameters<typeof createRibbonBuilding>[1]>};
  layout:QuarterSceneLayout;entrances:()=>QuarterEntrance[];
  canPlant:typeof canPlantQuarter;canPlaceTree:typeof canPlaceQuarterTree;
  name?:string;views?:Record<'garden'|'street'|'medium'|'rear',View>;withSigns?:boolean;
  /** Composed service plots share the same disjoint surface owner as estate paths. */
  extraPavingPatches?:readonly PavingPatch[];
  /** Optional integrated terrain relief; still one owner of the ground surface. */
  groundHeight?:(x:number,z:number)=>number;
}
export function quarterPavingPatches(layout:QuarterSceneLayout=QUARTER):PavingPatch[]{
  return [
    ...pavingNetwork(layout.roads.map(p=>({...p,color:0x777e78}))),
    ...layout.parking.map(p=>({id:p.id,points:pavingRectangle(p.x,p.z,p.width,p.depth,p.rotation),color:0x909082})),
    ...(layout.playgrounds??[]).map(p=>({id:p.id,points:pavingRectangle(p.x,p.z,p.width,p.depth,p.rotation),color:0xc9b98e})),
    ...pavingNetwork(layout.paths.map(p=>({...p,color:p.id.startsWith('meadow-')?0xaea17d:0xd5cbb0}))),
    ...layout.benches.map(p=>({id:p.id,points:pavingRectangle(p.x,p.z,2.4,1.9,p.rotation),color:0xd5cbb0})),
  ];
}

/** A composed, metric-scale quarter, not the final B3 geography or production world. */
export function createQuarterStudy(options?:QuarterStudyOptions){
  const layout:QuarterSceneLayout=options?.layout??QUARTER;
  const entrances=options?.entrances??getQuarterEntrances,canPlant=options?.canPlant??canPlantQuarter,canPlaceTree=options?.canPlaceTree??canPlaceQuarterTree;
  const group=new THREE.Group();group.name=options?.name??'B3 / pierwszy większy kwartał';
  const architecture=new THREE.Group();architecture.name='Quarter / static architecture';group.add(architecture);
  for(const placement of layout.buildings){
    const fit=options?.fittings?.(placement.id);
    const rear=options?.rearFacade?.id===placement.id?options.rearFacade.build:undefined;
    const lift=options?.raisedGroundFloor?BASEMENT_HEIGHT:0;
    const building=placement.kind==='ribbon'?createRibbonBuilding(placement.variant,rear,fit,lift):createFamilyBuilding(placement.variant,fit,lift);
    building.name=placement.id;building.position.set(placement.x,0,placement.z);building.rotation.y=placement.rotation;architecture.add(building);
    if(options&&options.withSigns!==false){const plan=placement.kind==='ribbon'?getRibbonPlan(placement.variant):getFamilyPlan(placement.variant);building.add(createBuildingAddresses(Number(placement.id),plan.entrances,building.userData.addressMount));}
  }
  if(layout.shop){const shop=createGrocery(options?.withSigns??true);shop.name='quarter-grocery';shop.position.set(layout.shop.x,0,layout.shop.z);shop.rotation.y=layout.shop.rotation;architecture.add(shop);}
  group.userData.batching=batchStaticBoxes(architecture);

  const palette=new Map<number,THREE.MeshStandardMaterial>();
  const material=(color:number)=>{let m=palette.get(color);if(!m){
    const paint=color===0xe2dcc7||color===0xeee5cd;
    m=new THREE.MeshStandardMaterial({color,roughness:.96,polygonOffset:paint,polygonOffsetFactor:paint?-2:0,polygonOffsetUnits:paint?-4:0});palette.set(color,m);
  }return m;};
  const b=layout.bounds,width=b.maxX-b.minX,depth=b.maxZ-b.minZ,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
  // The lawn is the sole horizontal ground owner. A near-coplanar slab cap
  // underneath it would z-fight at the much longer mobile overview distance.
  const baseGeometry=new THREE.BoxGeometry(width,.6,depth),baseIndices=baseGeometry.getIndex()!,baseNormals=baseGeometry.getAttribute('normal'),sideIndices:number[]=[];
  for(let i=0;i<baseIndices.count;i+=3)if(Math.abs(baseNormals.getY(baseIndices.getX(i)))<.5)sideIndices.push(baseIndices.getX(i),baseIndices.getX(i+1),baseIndices.getX(i+2));
  baseGeometry.setIndex(sideIndices);baseGeometry.clearGroups();
  const base=new THREE.Mesh(baseGeometry,material(0xb7ad8f));base.name='Quarter / ground sides without cap';base.position.set(cx,-.3,cz);base.receiveShadow=true;group.add(base);
  const groundGeometry=new THREE.PlaneGeometry(width,depth,100,120);groundGeometry.rotateX(-Math.PI/2);groundGeometry.translate(cx,0,cz);
  const positions=groundGeometry.getAttribute('position'),colors:number[]=[],color=new THREE.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i),noise=Math.sin(x*.12+Math.sin(z*.09))*Math.cos(z*.17+x*.025);
    if(options?.groundHeight)positions.setY(i,options.groundHeight(x,z));
    color.setHex(z<layout.meadow.maxZ?0x84964f:0x8e9b58).multiplyScalar(.96+noise*.09);colors.push(color.r,color.g,color.b);
  }
  groundGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  if(options?.groundHeight)groundGeometry.computeVertexNormals();
  const ground=new THREE.Mesh(groundGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.name='Quarter / continuous ground';ground.receiveShadow=true;group.add(ground);
  const paving=createQuarterPaving([...quarterPavingPatches(layout),...(options?.extraPavingPatches??[])]);group.add(paving);group.userData.paving=paving.userData.surfaces;
  for(const placement of layout.playgrounds??[]){
    const playground=createPlayground();playground.name=placement.id;
    const fence=createPlaygroundFence(placement.width,placement.depth);
    playground.add(fence);
    playground.position.set(placement.x,0,placement.z);playground.rotation.y=placement.rotation;group.add(playground);
  }

  const batches=new Map<number,THREE.Matrix4[]>(),dummy=new THREE.Object3D();
  const box=(finish:number,x:number,y:number,z:number,w:number,h:number,d:number,rotation=0)=>{
    dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    const list=batches.get(finish)??[];list.push(dummy.matrix.clone());batches.set(finish,list);
  };
  // Road markings are raised paint, never another full competing asphalt face.
  const mainRoad=layout.roads[0];
  const roadMinX=Math.min(...mainRoad.points.map(p=>p[0])),roadMaxX=Math.max(...mainRoad.points.map(p=>p[0]));
  for(let x=roadMinX+4;x<roadMaxX-2;x+=7)if(!layout.roads.slice(1).some(road=>Math.abs(x-road.points[0][0])<5))box(0xe2dcc7,x,.057,mainRoad.points[0][1],2.7,.012,.1);
  for(const crossing of layout.crossings){
    for(let i=0;i<6;i++){
      const offset=-crossing.length/2+(i+.5)*crossing.length/6;
      const [x,z]=transformQuarterPoint([0,offset],crossing);
      box(0xeee5cd,x,.058,z,crossing.width,.014,.46,crossing.rotation);
    }
  }
  for(const row of layout.parking){
    for(let i=0;i<=row.count;i++){
      const [x,z]=transformQuarterPoint([-row.width/2+i*row.width/row.count,0],row);
      box(0xeee5cd,x,.058,z,.07,.014,row.depth-.12,row.rotation);
    }
  }
  if(!options?.neighbourhood)for(const bench of layout.benches){
    const local=(finish:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{const [wx,wz]=transformQuarterPoint([x,z],bench);box(finish,wx,y,wz,w,h,d,bench.rotation);};
    for(const p of quarterBenchParts())local(p.finish,p.x,p.y,p.z,p.w,p.h,p.d);
  }
  const cars=layout.carSlots.filter((_,i)=>i%2===0);group.userData.cars=cars;
  if(options?.neighbourhood)group.add(estateCars(cars));
  else {
    const wheelMatrices:THREE.Matrix4[]=[],paint=[0x8b9ca0,0xc4b78c,0x8a5444,0x75816b,0xb1b8aa,0xb6a9a0];
    for(const [index,slot]of cars.entries()){
      const local=(finish:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{const [wx,wz]=transformQuarterPoint([x,z],slot);box(finish,wx,y,wz,w,h,d,slot.rotation);};
      local(paint[index%paint.length],0,.58,0,1.8,.55,4.3);local(0x4b6465,0,1.04,-.1,1.55,.48,2.2);local(paint[index%paint.length],0,1.34,-.1,1.58,.15,2.22);
      for(const x of [-.74,.74])local(paint[index%paint.length],x,1.03,-.1,.08,.52,2.22);
      for(const x of [-.6,.6]){local(0xeee5c7,x,.6,2.17,.32,.17,.03);local(0x9d6253,x,.6,-2.17,.32,.17,.03);}
      for(const x of [-.86,.86])for(const z of [-1.35,1.35]){
        const [wx,wz]=transformQuarterPoint([x,z],slot);dummy.position.set(wx,.36,wz);dummy.rotation.set(0,slot.rotation,Math.PI/2);dummy.scale.set(.31,.18,.31);dummy.updateMatrix();wheelMatrices.push(dummy.matrix.clone());
      }
    }
    const wheels=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,12),material(0x444b45),wheelMatrices.length);
    wheelMatrices.forEach((m,i)=>wheels.setMatrixAt(i,m));wheels.castShadow=wheels.receiveShadow=true;wheels.computeBoundingSphere();group.add(wheels);
  }
  const unit=new RoundedBoxGeometry(1,1,1,2,.025);
  for(const [finish,matrices]of batches){const mesh=new THREE.InstancedMesh(unit,material(finish),matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}

  for(const tree of layout.trees)if(!canPlaceTree(tree.x,tree.z,.25,tree.r))throw new Error(`Quarter tree collision: ${tree.x},${tree.z}`);
  const greenery=createGreenery({trees:layout.trees,clusters:layout.plantClusters,patchCentres:layout.flowerPatches,hedges:layout.hedges,canPlant});
  group.add(greenery.group);group.userData.planting=greenery.group.userData.planting;

  // The south field is a lightweight transition, not a second copy of MeadowStudy.
  // Keep it sparse in the distance and leave the accepted path's complete footprint clear.
  const bladeGeometry=new THREE.BufferGeometry();bladeGeometry.setAttribute('position',new THREE.Float32BufferAttribute([-.07,0,0,.07,0,0,.035,.42,.025,.035,.42,.025,-.035,.42,.025,-.07,0,0,-.035,.42,.025,.035,.42,.025,.075,.72,.06],3));bladeGeometry.computeVertexNormals();
  let seed=203107;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  const meadowMatrices:THREE.Matrix4[]=[],meadowPoints:Array<{x:number;z:number}>=[];
  for(let i=0;i<2400;i++){
    const x=b.minX+2+random()*(width-4),z=layout.meadow.minZ+2+random()*(layout.meadow.maxZ-layout.meadow.minZ-4);
    if(!canPlant(x,z,.18))continue;
    dummy.position.set(x,0,z);dummy.rotation.set(0,random()*Math.PI*2,0);dummy.scale.setScalar(.55+random()*.6);dummy.updateMatrix();meadowMatrices.push(dummy.matrix.clone());meadowPoints.push({x,z});
  }
  const field=new THREE.InstancedMesh(bladeGeometry,new THREE.MeshStandardMaterial({color:0x8fa25b,roughness:1,side:THREE.DoubleSide}),meadowMatrices.length);field.name='Quarter / south meadow grasses';
  meadowMatrices.forEach((m,i)=>field.setMatrixAt(i,m));field.instanceMatrix.setUsage(THREE.StaticDrawUsage);field.receiveShadow=true;field.computeBoundingSphere();group.add(field);group.userData.meadowGrass=meadowPoints;

  const occupied=entrances().filter((_,i)=>i%2===0);
  const people=occupied.map(e=>({x:e.x+e.normal[0]*2,z:e.z+e.normal[1]*2,heading:Math.atan2(-e.normal[0],-e.normal[1]),floorY:.045}));
  if(layout.shop){const [staffX,staffZ]=transformQuarterPoint([5.8,-3.5],layout.shop);people.push({x:staffX,z:staffZ,heading:0,floorY:SHOP.floorY+.03});}
  const residents=createScalePeople(people);
  occupied.forEach((entry,i)=>{residents.children[i].userData.entranceId=entry.id;});
  group.add(residents);
  return {
    group,update:greenery.update,
    getPlaygroundView():View|null{const p=layout.playgrounds?.[0];return p?{p:[p.x-22,40,p.z+35],t:[p.x,1,p.z]}:null;},
    getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},
    getViews(){return options?.views??{
      garden:{p:[-110,98,136],t:[0,2,0]},
      street:{p:[3,4.8,22],t:[-13,4,-7]},
      medium:{p:[8,2.6,39],t:[0,1.8,27]},
      rear:{p:[-12,4.8,-23],t:[-10,1,-78]},
    } as const;},
  };
}
