import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';
import {benchFrameParts,type BenchFramePart} from './BenchFrame';

type Finish=ArtFinish|'brick'|'bread';
export interface ServicePart {unit:string;role:'wall'|'frame'|'glass'|'floor'|'awning'|'sign-board'|'furniture'|'goods';finish:Finish;x:number;y:number;z:number;w:number;h:number;d:number;rx?:number}
export const SERVICE_PLACE={
  front:-1,wallHeight:3.25,floorY:.12,wallThickness:.15,
  units:[
    {id:'grocery',label:'SKLEP SPOŻYWCZY',x:-6.5,width:5.5,depth:4.5,finish:'green',canopy:'awning'},
    {id:'bakery',label:'PIEKARNIA',x:0,width:5.8,depth:5.3,finish:'cream',canopy:'brick'},
    {id:'bicycle',label:'SERWIS ROWEROWY',x:6.5,width:6,depth:5.5,finish:'pale',canopy:'olive'},
  ],
  pedestrian:{minX:-11.8,maxX:11.8,minZ:-1,maxZ:9.3},
  delivery:{minX:-12.8,maxX:12.8,minZ:-10.5,maxZ:-6.5},
  sideAccess:{minX:-13.5,maxX:-11,minZ:-10.5,maxZ:9.3},
  benches:[{x:-6.5,z:6.2},{x:6.5,z:6.2}],
  trees:[{x:-10.25,z:6.1,h:6.4,r:1.6},{x:10.25,z:6.1,h:6.8,r:1.7},{x:-14.8,z:-1,h:7,r:1.6},{x:14.8,z:-2,h:6.2,r:1.6}],
} as const;

export function serviceBenchParts():(BenchFramePart&{role:'seat'|'back'|'leg'|'support';color:number})[]{
  return SERVICE_PLACE.benches.flatMap(bench=>[
    ...Array.from({length:4},(_,i)=>({role:'seat' as const,color:0x987650,x:bench.x,y:.49,z:bench.z-.2+i*.12,w:1.8,h:.07,d:.105})),
    ...Array.from({length:4},(_,i)=>({role:'back' as const,color:0x987650,x:bench.x,y:.78+i*.105,z:bench.z-.27,w:1.8,h:.085,d:.065})),
    ...[-.66,.66].map(dx=>({role:'leg' as const,color:0x45594d,x:bench.x+dx,y:.28,z:bench.z,w:.065,h:.5,d:.45})),
    ...benchFrameParts(bench.x,bench.z,[-.66,.66],.455,-.27,1.1375).map(p=>({...p,role:'support' as const,color:0x45594d})),
  ]);
}

/** One owner per paved patch. Adjacent materials share edges, never surface area. */
export function servicePaving(){
  const {pedestrian:p,delivery:d,sideAccess:s}=SERVICE_PLACE;
  return [
    {...p,color:0xd5cbb0}, {...d,color:0x8a8d7e},
    {minX:s.minX,maxX:d.minX,minZ:s.minZ,maxZ:d.maxZ,color:0xc8c3ac},
    {minX:s.minX,maxX:s.maxX,minZ:d.maxZ,maxZ:p.minZ,color:0xc8c3ac},
    {minX:s.minX,maxX:p.minX,minZ:p.minZ,maxZ:s.maxZ,color:0xc8c3ac},
    {minX:-2.2,maxX:2.2,minZ:p.maxZ,maxZ:12.9,color:0xd5cbb0},
    {minX:-17,maxX:s.minX,minZ:d.minZ,maxZ:d.maxZ,color:0x8a8d7e},
  ];
}

export function serviceEntrances(){
  return SERVICE_PLACE.units.flatMap(unit=>[
    {unit:unit.id,kind:'customer' as const,x:unit.x-unit.width/2+.9,z:SERVICE_PLACE.front,width:1.1,height:2.35,bottom:.12,normal:1},
    {unit:unit.id,kind:'delivery' as const,x:unit.x+unit.width/2-.85,z:SERVICE_PLACE.front-unit.depth,width:1.1,height:2.35,bottom:.12,normal:-1},
  ]);
}

/** The exact boxes rendered below, not a parallel architectural sketch. */
export function serviceParts():ServicePart[]{
  const parts:ServicePart[]=[];
  const add=(unit:string,role:ServicePart['role'],finish:Finish,x:number,y:number,z:number,w:number,h:number,d:number,rx=0)=>{
    // The floor owns the plinth/threshold. Walls begin at its top, not inside it.
    if(role==='wall'&&y-h/2<SERVICE_PLACE.floorY){
      const top=y+h/2;h=top-SERVICE_PLACE.floorY;y=(top+SERVICE_PLACE.floorY)/2;
    }
    if(w>0&&h>0&&d>0)parts.push({unit,role,finish,x,y,z,w,h,d,rx});
  };
  const {front,wallHeight:H,floorY,wallThickness:t}=SERVICE_PLACE;
  for(const unit of SERVICE_PLACE.units){
    const left=unit.x-unit.width/2,right=unit.x+unit.width/2,rear=front-unit.depth;
    const door=serviceEntrances().find(e=>e.unit===unit.id&&e.kind==='customer')!;
    add(unit.id,'floor','concrete',unit.x,floorY/2,(front+rear)/2,unit.width,floorY,unit.depth);
    for(const x of [left+t/2,right-t/2])add(unit.id,'wall',unit.finish,x,H/2,(front+rear)/2,t,H,unit.depth-2*t);
    const openings=[{left:door.x-.55,right:door.x+.55,bottom:.12,top:2.47,door:true},
      {left:left+1.75,right:right-.3,bottom:.58,top:2.47,door:false}];
    let cursor=left;
    for(const opening of openings){
      const x=(opening.left+opening.right)/2,w=opening.right-opening.left;
      add(unit.id,'wall',unit.finish,(cursor+opening.left)/2,H/2,front-t/2,opening.left-cursor,H,t);
      add(unit.id,'wall',unit.finish,x,opening.bottom/2,front-t/2,w,opening.bottom,t);
      add(unit.id,'wall',unit.finish,x,(opening.top+H)/2,front-t/2,w,H-opening.top,t);
      add(unit.id,'glass','glassLight',x,(opening.bottom+opening.top)/2,front+.025,w,opening.top-opening.bottom,.02);
      for(const edge of [opening.left-.035,opening.right+.035])add(unit.id,'frame','frame',edge,(opening.bottom+opening.top)/2,front+.06,.07,opening.top-opening.bottom+.1,.1);
      add(unit.id,'frame','frame',x,opening.top+.035,front+.06,w+.1,.07,.1);
      if(opening.door){
        add(unit.id,'frame','steel',opening.right-.1,1.2,front+.13,.035,.3,.055);
        add(unit.id,'frame',unit.finish,x,.22,front+.06,w,.19,.06);
      }else{
        add(unit.id,'frame','ochre',x,opening.bottom-.045,front+.12,w+.16,.09,.25);
        add(unit.id,'frame','frame',x,1.53,front+.07,.055,1.9,.08);
      }
      cursor=opening.right;
    }
    add(unit.id,'wall',unit.finish,(cursor+right)/2,H/2,front-t/2,right-cursor,H,t);
    const back=serviceEntrances().find(e=>e.unit===unit.id&&e.kind==='delivery')!,a=back.x-.55,b=back.x+.55;
    add(unit.id,'wall',unit.finish,(left+a)/2,H/2,rear+t/2,a-left,H,t);
    add(unit.id,'wall',unit.finish,(right+b)/2,H/2,rear+t/2,right-b,H,t);
    add(unit.id,'wall',unit.finish,back.x,(H+2.47)/2,rear+t/2,1.1,H-2.47,t);
    add(unit.id,'wall',unit.finish,back.x,.06,rear+t/2,1.1,.12,t);
    add(unit.id,'frame','olive',back.x,1.295,rear-.02,1.1,2.35,.06);
    for(const x of [a-.035,b+.035])add(unit.id,'frame','frame',x,1.3,rear-.07,.07,2.42,.08);
    add(unit.id,'frame','frame',back.x,2.505,rear-.07,1.17,.07,.08);
    add(unit.id,'frame','steel',back.x-.4,1.2,rear-.09,.04,.22,.055);
    add(unit.id,'sign-board',unit.finish,unit.x,3.13,front+.09,unit.width+.1,.4,.13);
    add(unit.id,'frame','ochre',unit.x,H+.025,(front+rear)/2,unit.width+.28,.12,unit.depth+.28);
    for(let i=0;i<12;i++){
      const w=(unit.width+.25)/12,x=left-.125+(i+.5)*w;
      add(unit.id,'awning',i%3?unit.canopy:'pale',x,2.84,front+.72,w,.055,1.25,.12);
      add(unit.id,'awning',i%3?unit.canopy:'pale',x,2.735,front+1.34,w,.17,.04);
    }
    // Door lanes are kept at the left (customer) and rear-right (delivery).
    const shelfX=unit.x-.65;
    if(unit.id==='grocery'||unit.id==='bakery'){
      for(const y of [.5,1.1,1.7]){
        add(unit.id,'furniture','wood',shelfX,y,rear+.55,unit.width-2.6,.08,.48);
        for(let i=0;i<7;i++)add(unit.id,'goods',unit.id==='bakery'?'bread':i%2?'warm':'awning',shelfX-(unit.width-3.1)/2+i*(unit.width-3.1)/6,y+.16,rear+.55,.27,.24,.26);
      }
      add(unit.id,'furniture',unit.id==='bakery'?'brick':'green',unit.x+.7,.65,front-2.1,2.1,1,.6);
      add(unit.id,'furniture','wood',unit.x+.7,1.2,front-2.1,2.2,.1,.72);
      if(unit.id==='bakery')for(let i=0;i<4;i++)add(unit.id,'goods','bread',unit.x+.05+i*.4,1.32,front-2.1,.28,.16,.26);
    }else{
      add(unit.id,'furniture','wood',unit.x-.25,1.03,rear+1.0,2.4,.15,.8);
      for(const x of [unit.x-1.2,unit.x+.7])add(unit.id,'furniture','steel',x,.55,rear+1,.09,.95,.58);
      add(unit.id,'furniture','olive',unit.x-.25,1.8,rear+.2,2.4,1.0,.1);
      for(let i=0;i<6;i++)add(unit.id,'goods','steel',unit.x-1.15+i*.36,1.85,rear+.29,.06,.35,.08);
    }
  }
  return parts;
}

export function canPlantService(x:number,z:number,radius:number){
  const inside=(b:{minX:number;maxX:number;minZ:number;maxZ:number})=>x+radius>b.minX&&x-radius<b.maxX&&z+radius>b.minZ&&z-radius<b.maxZ;
  if(Math.abs(x)+radius>16.7||Math.abs(z)+radius>12.7)return false;
  if(SERVICE_PLACE.units.some(u=>inside({minX:u.x-u.width/2-.25,maxX:u.x+u.width/2+.25,minZ:SERVICE_PLACE.front-u.depth-.25,maxZ:.5})))return false;
  if(inside(SERVICE_PLACE.delivery)||inside(SERVICE_PLACE.sideAccess))return false;
  for(const door of serviceEntrances())if(inside({minX:door.x-.75,maxX:door.x+.75,minZ:door.kind==='delivery'?-6.75:door.z,maxZ:door.kind==='delivery'?door.z:door.z+.9}))return false;
  // The plaza's central and lateral walking bands remain genuinely walkable.
  if(inside({minX:-2.2,maxX:2.2,minZ:-1,maxZ:12.8})||inside({minX:-12,maxX:12,minZ:-1,maxZ:4.3}))return false;
  if(SERVICE_PLACE.benches.some(b=>inside({minX:b.x-1.3,maxX:b.x+1.3,minZ:b.z-.55,maxZ:b.z+1.8})))return false;
  return true;
}

/** Reusable building asset, deliberately separate from the presentation site's ground. */
export function createServicePavilions(withSigns=true){
  const group=new THREE.Group();group.name='Usługi / pawilony do osadzenia';
  group.userData.entrances=serviceEntrances();
  const shared=getArtMaterials();
  const materials:Record<Finish,THREE.Material>={...shared,brick:new THREE.MeshStandardMaterial({color:0xa77860,roughness:.9}),bread:new THREE.MeshStandardMaterial({color:0xd5ac64,roughness:.95})};
  const glass=new THREE.MeshStandardMaterial({color:0x9fb7a6,roughness:.2,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide});
  const batches=new Map<string,ServicePart[]>();
  for(const part of serviceParts()){
    const key=part.role==='glass'?'glazing':part.finish;
    if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(part);
  }
  const unitBox=new THREE.BoxGeometry(1,1,1),loaf=new THREE.SphereGeometry(.5,10,6),dummy=new THREE.Object3D();
  for(const [key,parts]of batches){
    const mesh=new THREE.InstancedMesh(key==='bread'?loaf:unitBox,key==='glazing'?glass:materials[key as Finish],parts.length);
    mesh.name=`Usługi / ${key}`;mesh.castShadow=key!=='glazing';mesh.receiveShadow=true;
    parts.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx??0,0,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.computeBoundingSphere();group.add(mesh);
  }
  for(const unit of SERVICE_PLACE.units){
    const half=unit.width/2+.2,front=SERVICE_PLACE.front+.2,rear=SERVICE_PLACE.front-unit.depth-.2,y=3.35,peak=unit.id==='grocery'?4.05:3.85;
    const corners=[[unit.x-half,front],[unit.x+half,front],[unit.x+half,rear],[unit.x-half,rear]],vertices:number[]=[];
    for(let i=0;i<4;i++)vertices.push(corners[i][0],y,corners[i][1],corners[(i+1)%4][0],y,corners[(i+1)%4][1],unit.x,peak,(front+rear)/2);
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
    const roof=new THREE.Mesh(geometry,shared.roof);roof.castShadow=roof.receiveShadow=true;group.add(roof);
    if(withSigns){
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;
      const ctx=canvas.getContext('2d')!;ctx.fillStyle=unit.id==='grocery'?'#305b49':unit.id==='bakery'?'#9a705a':'#74775a';ctx.fillRect(0,0,1024,96);
      ctx.strokeStyle='#d8cba6';ctx.lineWidth=3;ctx.strokeRect(5,5,1014,86);
      ctx.font='600 59px sans-serif';ctx.fillStyle='#fff1ca';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(unit.label,512,50,970);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(unit.width-.2,.28),new THREE.MeshStandardMaterial({map:texture,roughness:.85}));
      sign.name=`szyld / ${unit.id}`;sign.position.set(unit.x,3.17,SERVICE_PLACE.front+.17);group.add(sign);
    }
  }
  // A full-size bicycle in the service display; wheel bottoms stand on the shop floor.
  const bike=new THREE.Group();bike.name='Serwis / rower w witrynie';
  const tyre=new THREE.TorusGeometry(.34,.035,6,24),frame=materials.steel;
  for(const x of [-.6,.6]){const wheel=new THREE.Mesh(tyre,materials.dark);wheel.position.set(x,.375,0);wheel.castShadow=true;bike.add(wheel);}
  const tube=(a:THREE.Vector3,b:THREE.Vector3)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,a.distanceTo(b),6),frame);
    mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());mesh.castShadow=true;bike.add(mesh);
  };
  const points=[[-.6,.375],[0,.4],[-.2,.9],[.4,.95],[.6,.375]];
  for(const [a,b]of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]])tube(new THREE.Vector3(points[a][0],points[a][1],0),new THREE.Vector3(points[b][0],points[b][1],0));
  tube(new THREE.Vector3(-.2,.9,0),new THREE.Vector3(-.2,1.03,0));tube(new THREE.Vector3(.4,.95,0),new THREE.Vector3(.4,1.12,0));
  const saddle=new THREE.Mesh(new THREE.BoxGeometry(.3,.07,.18),materials.dark);saddle.position.set(-.2,1.02,0);bike.add(saddle);
  bike.position.set(7.1,.12,-2.0);group.add(bike);
  return group;
}

export function createServicePlace(){
  const group=new THREE.Group();group.name='B3 / mały plac usługowy';
  const pavilions=createServicePavilions();group.add(pavilions);
  const site=new THREE.Group();site.name='Usługi / otoczenie demonstracyjne — osobno od assetu';group.add(site);
  const materials=new Map<number,THREE.MeshStandardMaterial>();
  const mat=(color:number)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.94}));return materials.get(color)!;};
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,bevel=0)=>{
    const mesh=new THREE.Mesh(bevel?new RoundedBoxGeometry(w,h,d,2,bevel):new THREE.BoxGeometry(w,h,d),mat(color));
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;site.add(mesh);return mesh;
  };
  box(0,-.32,0,34,.6,26,0xb9ae8d,.12);
  box(0,-.005,0,33.8,.025,25.8,0x84944f);
  const rect=(r:{minX:number;maxX:number;minZ:number;maxZ:number},color:number)=>box((r.minX+r.maxX)/2,.025,(r.minZ+r.maxZ)/2,r.maxX-r.minX,.05,r.maxZ-r.minZ,color);
  for(const patch of servicePaving())rect(patch,patch.color);
  for(const door of serviceEntrances()){
    const length=door.kind==='customer'?.9:Math.abs(-6.5-door.z)+.45;
    const end=door.kind==='customer'?door.z+.9:-6.75;
    const x=door.x,w=1.5,z0=door.z,z1=end;
    // A shallow threshold ramp joins paving to the 12 cm shop floor.
    const geo=new THREE.BufferGeometry();const a=x-w/2,b=x+w/2;
    geo.setAttribute('position',new THREE.Float32BufferAttribute([a,.12,z0,b,.12,z0,b,.05,z1,a,.12,z0,b,.05,z1,a,.05,z1],3));
    geo.computeVertexNormals();const ramp=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xc8c3ac,roughness:.9,side:THREE.DoubleSide}));ramp.receiveShadow=true;site.add(ramp);
    if(door.kind==='delivery')box(x,.033,(door.z-6.5)/2,1.5,.015,length,0xc8c3ac);
  }
  // Large paving joints remain quiet from afar, unlike a noisy miniature checkerboard.
  const joints=new THREE.InstancedMesh(new THREE.BoxGeometry(.014,.003,10.3),mat(0xbdb59d),23),dummy=new THREE.Object3D();
  for(let i=0;i<23;i++){dummy.position.set(-11+i,.053,4.15);dummy.updateMatrix();joints.setMatrixAt(i,dummy.matrix);}site.add(joints);
  for(const p of serviceBenchParts())box(p.x,p.y,p.z,p.w,p.h,p.d,p.color);
  for(const tree of SERVICE_PLACE.trees.slice(0,2)){
    const bed=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.08,40),mat(0x7a7454));bed.position.set(tree.x,.065,tree.z);site.add(bed);
    const edge=new THREE.Mesh(new THREE.TorusGeometry(1.5,.05,6,40),mat(0xbdb08c));edge.rotation.x=-Math.PI/2;edge.position.set(tree.x,.1,tree.z);site.add(edge);
  }
  const greenery=createGreenery({trees:SERVICE_PLACE.trees,clusters:[[-10.4,5.3],[-10.4,7.1],[10.3,5.25],[10.4,7.1],[-5,10.6],[5,10.6],[-15,2.5],[15,2]],patchCentres:[[-5,10.8],[5,10.8]],hedges:[],canPlant:canPlantService});
  site.add(greenery.group);
  const entrances=serviceEntrances().filter(e=>e.kind==='customer');
  group.add(createScalePeople(entrances.map(e=>({x:e.x,z:e.z+1.8,heading:Math.PI,floorY:.05}))));
  group.userData.placement={buildings:'Usługi / pawilony do osadzenia',entrances:serviceEntrances(),pedestrian:SERVICE_PLACE.pedestrian,delivery:SERVICE_PLACE.delivery};
  return {group,update:greenery.update,getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);}};
}
