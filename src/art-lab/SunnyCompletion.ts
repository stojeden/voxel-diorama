import * as THREE from 'three';
import {createNightShop,nightShopEntrances,NIGHT_SHOP} from './NightShopStudy';
import {createRailStation,createRailTrain,RAIL} from './RailStudy';
import {createScalePeople} from './ScalePeople';
import {batchSunnyServicePeople} from './SunnyQuarterServices';
import {canPlantSunnyIndustrial,canPlaceSunnyIndustrialTree} from './SunnyIndustrial';
import {transformQuarterPoint,quarterRect} from './QuarterLayout';
import {pavingNetwork,pavingRectangle,subtractPaving,type PavingPatch} from './QuarterPaving';
import {distanceToPolygon} from './CourtyardLayout';
import {marketCarParts} from './Supermarket';
import {getArtMaterials} from './ArtMaterials';
import {createGrocery} from './Grocery';
import {SHOP} from './ShopLayout';
import {createGreenery} from './Greenery';
import {createBusShelter,createWaitingPassengers} from './TransitStudy';
import {SUNNY_WATERS,sunnyWaterRadius} from './SunnyLandscape';

export const SUNNY_NIGHT_POSE={x:313,z:119,rotation:Math.PI/2} as const;
export const SUNNY_RAIL_POSE={x:190,z:282,rotation:Math.PI} as const;
export const SUNNY_GUARDED={x:454,z:68,width:42,depth:36,gateX:454,gateZ:86} as const;
export const SUNNY_CITYBOUND_STOP='Sunny / main-road stop P0 citybound';
const walk=0xd5cbb0,asphalt=0x777e78;
const nightPoint=(x:number,z:number)=>transformQuarterPoint([x,z],SUNNY_NIGHT_POSE);
export function sunnyCompletionPaving():PavingPatch[]{
  const nightFloor=quarterRect(313,119,8,6,Math.PI/2);
  const night=[
    {id:'cma/forecourt',points:quarterRect(0,5.5,13,5).map(p=>transformQuarterPoint(p,SUNNY_NIGHT_POSE)),color:walk},
    {id:'cma/rear',points:quarterRect(0,-4.2,11,2.4).map(p=>transformQuarterPoint(p,SUNNY_NIGHT_POSE)),color:0xa7a494},
    {id:'cma/side',points:quarterRect(-4.8,0,1.6,6).map(p=>transformQuarterPoint(p,SUNNY_NIGHT_POSE)),color:walk},
  ].flatMap(p=>subtractPaving(p.points,nightFloor).map(points=>({...p,points})));
  return [...night,
    ...pavingNetwork([
      {id:'cma/road-access',points:[[321,119],[325,119]],width:3.5,color:asphalt},
      {id:'cma/estate-walk',points:[[294,103.65],[302,103.65],[302,125],[318,125]],width:1.8,color:walk},
      {id:'guarded/access',points:[[428,145],[454,145],[454,86]],width:5.5,color:asphalt},
      {id:'guarded/public-walk',points:[[474,136.1],[477,136.1],[477,90],[461,90],[461,84]],width:2,color:walk},
      {id:'rail/approach',points:[[173,255],[173,267.5]],width:3,color:walk},
      {id:'rail/forecourt',points:[[173,267.5],[184,267.5]],width:10,color:walk},
      {id:'rail/stop-footway',points:[[173,267.5],[173,261.2],[197.5,261.2]],width:2.4,color:walk},
      {id:'main-stop/estate-link',points:[[220,251],[220,261.2],[218.5,261.2]],width:2.4,color:walk},
      {id:'main-stop/citybound-approach',points:[[220,248.8],[218.5,248.8]],width:2.4,color:walk},
      {id:'grocery/street-walk',points:[[298.6,230.41],[298.6,247],[300,247],[300,251]],width:2,color:walk},
      {id:'grocery/estate-walk',points:[[220,240],[298.6,240]],width:2,color:walk},
      {id:'meadow/lake-walk',points:[[84,-62],[130,-62],[200,-52],[280,-48],[310,-48]],width:1.6,color:0xaea17d},
    ]),
    {id:'grocery/forecourt',points:pavingRectangle(300,232.8,10,4.8),color:walk},
    {id:'guarded/yard',points:pavingRectangle(454,68,42,36),color:0x909082},
    {id:'rail/ballast',points:pavingRectangle(265,285,690,4),color:0x8c8879},
  ];
}
const nightEnvelope=quarterRect(313,119,16,14),groceryEnvelope=quarterRect(300,228,16,14);
const surfaces=sunnyCompletionPaving();
export function canPlantSunnyComplete(x:number,z:number,r:number){return SUNNY_WATERS.every(p=>sunnyWaterRadius(x,z,p)>1.45)&&canPlantSunnyIndustrial(x,z,r)&&[nightEnvelope,groceryEnvelope].every(p=>distanceToPolygon(x,z,p)>r+.4)&&surfaces.every(p=>distanceToPolygon(x,z,p.points)>r+.2)&&!(x+r>163&&x-r<217&&z+r>263&&z-r<290);}
export function canPlaceSunnyCompleteTree(x:number,z:number,trunk:number,crown:number){return canPlaceSunnyIndustrialTree(x,z,trunk,crown)&&canPlantSunnyComplete(x,z,trunk)&&[nightEnvelope,groceryEnvelope].every(p=>distanceToPolygon(x,z,p)>crown*1.65+1.2);}
type Part={x:number;y:number;z:number;w:number;h:number;d:number;color:number;rotation?:number};
function batches(parts:readonly Part[],name:string){
  const group=new THREE.Group();group.name=name;const buckets=new Map<number,Part[]>(),dummy=new THREE.Object3D(),geometry=new THREE.BoxGeometry(1,1,1);
  for(const p of parts){const list=buckets.get(p.color)??[];list.push(p);buckets.set(p.color,list);}
  for(const [color,list]of buckets){const paint=color===0xeee5cd,material=new THREE.MeshStandardMaterial({color,roughness:.9,polygonOffset:paint,polygonOffsetFactor:paint?-2:0,polygonOffsetUnits:paint?-4:0});const mesh=new THREE.InstancedMesh(geometry,material,list.length);for(const [i,p]of list.entries()){dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.rotation??0,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.castShadow=!paint;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}
  return group;
}
export function sunnyNightRamps(){return nightShopEntrances().map(e=>{const [x,z]=nightPoint(e.x,e.z);return {x,z,normal:e.normal,top:.12,bottom:.045,width:e.width+.2,depth:1.2};});}
function nightRamps(){
  const group=new THREE.Group();group.name='ĆMA / threshold ramps';
  for(const r of sunnyNightRamps()){
    const v:number[]=[],dx=r.normal*r.depth,a=r.width/2;
    for(const p of [[r.x,r.top,r.z-a],[r.x+dx,r.bottom,r.z-a],[r.x,r.top,r.z+a],[r.x+dx,r.bottom,r.z-a],[r.x+dx,r.bottom,r.z+a],[r.x,r.top,r.z+a]])v.push(...p);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:walk,roughness:1,side:THREE.DoubleSide}));mesh.receiveShadow=true;group.add(mesh);
  }return group;
}
function createGuardedParking(){
  const parts:Part[]=[],add=(x:number,y:number,z:number,w:number,h:number,d:number,color=0x45594d)=>parts.push({x,y,z,w,h,d,color});
  // Perimeter, with separate pedestrian gate and six-metre vehicle opening.
  for(const x of [433,475]){for(let z=50;z<=86;z+=3)add(x,1.05,z,.08,2,.08);for(const y of [.55,1.7])add(x,y,68,.055,.055,36);}
  for(const [z,spans]of [[50,[[433,475]]],[86,[[433,451],[457,460],[462,475]]]] as const)for(const [a,b]of spans){for(let x=a;x<=b;x+=2.5)add(x,1.05,z,.08,2,.08);for(const y of [.55,1.7])add((a+b)/2,y,z,b-a,.055,.055);}
  // Small attended booth beside, not in, the vehicle aisle.
  add(465,1.3,82,3,2.5,3,0xcba76d);add(465,2.65,82,3.4,.2,3.4,0x386958);
  add(465,1.75,83.53,2.2,1.1,.035,0x527a7d);
  add(451,1,85.5,.2,1.9,.2,0xeee5ce);add(453.8,1.88,85.5,5.4,.1,.1,0xe9e4cc);
  // Two banks of bays facing a wide central aisle; the north end stays open.
for(const x of [437,449,455,471])for(let i=0;i<=8;i++)add(x,.065,52+i*3.5,6,.025,.07,0xeee5cd);
  const cars:Part[]=[];for(const x of [437,449,455,471])for(let i=0;i<8;i++){if(i%3===1)continue;const z=53.75+i*3.5,pose={x,z,rotation:x<454?Math.PI/2:-Math.PI/2};for(const p of marketCarParts()){if(p.finish==='tyre')continue;const q=transformQuarterPoint([p.x,p.z],pose);cars.push({x:q[0],y:p.y-.005,z:q[1],w:p.w,h:p.h,d:p.d,rotation:pose.rotation,color:p.finish==='body'?[0x8b9b93,0xa17b64,0xb7b49b][i%3]:p.finish==='glass'?0x527a7d:0x293d40});}}
  const group=batches(parts,'Sunny / guarded parking');group.add(batches(cars,'Guarded / parked cars'));
  // Reuse proper tyre geometry rather than square wheels.
const wheels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.3,.3,.14,12),getArtMaterials().dark,96),dummy=new THREE.Object3D();let index=0;
  for(const x of [437,449,455,471])for(let i=0;i<8;i++){if(i%3===1)continue;const pose={x,z:53.75+i*3.5,rotation:x<454?Math.PI/2:-Math.PI/2};for(const [u,v]of [[-.84,-1.36],[.84,-1.36],[-.84,1.36],[.84,1.36]]){const q=transformQuarterPoint([u,v],pose);dummy.position.set(q[0],.345,q[1]);dummy.rotation.set(Math.PI/2,0,0);dummy.updateMatrix();wheels.setMatrixAt(index++,dummy.matrix);}}
  wheels.count=index;wheels.castShadow=true;wheels.computeBoundingSphere();group.add(wheels);group.userData.bays=32;return group;
}
function createRailCorridor(){
  const parts:Part[]=[],add=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>parts.push({x,y,z,w,h,d,color});
  for(let x=-79.5;x<610;x+=.8)add(x,.1,285,.22,.08,2.5,0x886440);
  for(const side of [-1,1])add(265,.195,285+side*RAIL.track.gauge/2,690,.06,.075,0x4b5650);
  for(let x=-65;x<610;x+=35){add(x,2.7,288.4,.14,5.4,.14,0x76785b);add(x,5.35,286.65,.09,.09,3.5,0x4b5650);}
  const group=batches(parts,'Sunny / municipal rail corridor');
  const cable=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-80,5.2,285),new THREE.Vector3(610,5.2,285)]),new THREE.LineBasicMaterial({color:0x4b5650}));group.add(cable);return group;
}
export function createSunnyCompletion(withSigns=true){
  const group=new THREE.Group();group.name='Sunny / final service assembly';
  const night=createNightShop(withSigns);night.position.set(313,0,119);night.rotation.y=Math.PI/2;group.add(night,nightRamps());
  const grocery=createGrocery(withSigns);grocery.name='Sunny / grocery 06–23';grocery.position.set(300-SHOP.center.x,0,228-SHOP.center.z);group.add(grocery);
  // A short sloping threshold preserves the reusable grocery's12cm floor.
  const gx=300-SHOP.center.x+SHOP.door.x,gz=228-SHOP.center.z+SHOP.door.z;
  const rampGeometry=new THREE.BufferGeometry();rampGeometry.setAttribute('position',new THREE.Float32BufferAttribute([gx-.7,.12,gz,gx+.7,.12,gz,gx+.7,.045,gz+1.2,gx-.7,.045,gz+1.2],3));rampGeometry.setIndex([0,2,1,0,3,2]);rampGeometry.computeVertexNormals();const groceryRamp=new THREE.Mesh(rampGeometry,new THREE.MeshStandardMaterial({color:walk,roughness:1}));groceryRamp.name='Grocery / threshold ramp';group.add(groceryRamp);
  const seller=nightPoint(NIGHT_SHOP.seller.x,NIGHT_SHOP.seller.z),customer=nightPoint(.8,1.4),visitor=nightPoint(-2.55,4.5);
  const people=batchSunnyServicePeople(createScalePeople([{x:seller[0],z:seller[1],floorY:.12,heading:Math.PI/2},{x:customer[0],z:customer[1],floorY:.12,heading:-Math.PI/2},{x:visitor[0],z:visitor[1],floorY:.045,heading:-Math.PI/2},{x:461,z:88,floorY:.045,heading:Math.PI}]));group.add(people);
  const station=new THREE.Group();station.name='Sunny / municipal rail station';station.position.set(190,.025,282);station.rotation.y=Math.PI;station.add(createRailStation(withSigns),createRailTrain());group.add(station,createRailCorridor(),createGuardedParking());
  for(const direction of [1,-1]){
    const citybound=direction<0,stop=new THREE.Group(),mirror=(z:number)=>255+direction*(z-255);
    stop.name=citybound?SUNNY_CITYBOUND_STOP:'Sunny / main-road stop P0';
    stop.position.set(208,0,mirror(256.3));stop.rotation.y=citybound?Math.PI:0;
    const shelter=createBusShelter(withSigns,citybound?'DO CENTRUM':'DO PĘTLI');
    const matrix=new THREE.Matrix4();
    shelter.traverse(o=>{
      if(o instanceof THREE.InstancedMesh){
        let moved=false;
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix);
          if(Math.abs(matrix.elements[12]-4.8)<.01&&Math.abs(matrix.elements[14]-.75)<.01){
            matrix.elements[14]+=2.15;o.setMatrixAt(i,matrix);moved=true;
          }
        }
        if(moved){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
      }else if(Math.abs(o.position.x-4.8)<.01&&Math.abs(o.position.z-.818)<.01)o.position.z+=2.15;
    });
    stop.add(shelter,batchSunnyServicePeople(createWaitingPassengers()));group.add(stop);
    group.add(batches([{x:208,y:.09,z:mirror(261),w:18,h:.18,d:4,color:0xb2ac99}], 'Sunny / raised P0 platform'));
    for(const side of [-1,1]){
      const edge=208+side*9,outer=edge+side*1.5,z0=mirror(260),z1=mirror(262.4),geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute([edge,.18,z0,edge,.18,z1,outer,.045,z1,outer,.045,z0],3));
      geo.setIndex(side*direction>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);geo.computeVertexNormals();
      const ramp=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:walk,roughness:1,side:THREE.DoubleSide}));
      ramp.name='P0 / accessible approach';group.add(ramp);
    }
  }
  const greenery=createGreenery({trees:[{x:307,z:242,h:7,r:1.8},{x:287,z:225,h:6.8,r:1.8},{x:424,z:72,h:7,r:1.8},{x:484,z:70,h:7.4,r:1.8},{x:420,z:100,h:7,r:1.8},{x:219,z:267,h:7.1,r:1.8},{x:159,z:269,h:7.3,r:1.8}],clusters:[],patchCentres:[],hedges:[],canPlant:canPlantSunnyComplete});group.add(greenery.group);
  return {group,update(t:number){greenery.update(t);},getNightShopView(){return {p:[337,25,124] as const,t:[313,1.8,119] as const};},getRailView(){return {p:[145,22,240] as const,t:[190,1.5,280] as const};},getParkingView(){return {p:[491,30,110] as const,t:[454,1,68] as const};}};
}
