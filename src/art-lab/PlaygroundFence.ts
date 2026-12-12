import * as THREE from 'three';
import {getArtMaterials,type ArtFinish} from './ArtMaterials';

export const PLAYGROUND_GATE={postZ:1.1,clearWidth:2.12,walkWidth:1.8,openAngle:Math.PI/2} as const;
export interface PlaygroundFencePart {
  id:string;role:'post'|'rail'|'picket'|'gate-rail'|'gate-picket'|'hinge'|'latch';
  finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number;
}

/** Closed, latched gates keep the dog barrier continuous by default.
 * The optional open state exposes the actual clear pedestrian approach. */
export function fenceParts(width:number,depth:number,gateOpen=false):PlaygroundFencePart[]{
  if(!Number.isFinite(width)||!Number.isFinite(depth)||width<6||depth<6)throw new Error('Playground fence needs finite dimensions of at least 6 m');
  const parts:PlaygroundFencePart[]=[],posts=new Set<string>();
  const add=(id:string,role:PlaygroundFencePart['role'],x:number,y:number,z:number,w:number,h:number,d:number,finish:ArtFinish='green')=>parts.push({id,role,finish,x,y,z,w,h,d});
  const post=(x:number,z:number)=>{
    const key=`${x.toFixed(6)}/${z.toFixed(6)}`;if(posts.has(key))return;posts.add(key);
    add(`post-${key}`,'post',x,.565,z,.08,1.04,.08);
  };
  const panel=(id:string,ax:number,az:number,bx:number,bz:number)=>{
    const length=Math.hypot(bx-ax,bz-az),alongX=Math.abs(bx-ax)>.001;
    const spans=Math.ceil(length/2);
    for(let i=0;i<=spans;i++){const t=i/spans;post(ax+(bx-ax)*t,az+(bz-az)*t);}
    for(const y of [.29,.89])add(`${id}-rail-${y}`,'rail',(ax+bx)/2,y,(az+bz)/2,alongX?length:.055,.055,alongX?.055:length);
    const count=Math.max(1,Math.ceil(length/.14));
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;
      add(`${id}-picket-${i}`,'picket',ax+(bx-ax)*t,.5675,az+(bz-az)*t,.035,.895,.035);
    }
  };
  panel('south',-width/2,-depth/2,width/2,-depth/2);
  panel('north',-width/2,depth/2,width/2,depth/2);
  for(const side of [-1,1]){
    const x=side*width/2;
    panel(`side-${side}-south`,x,-depth/2,x,-PLAYGROUND_GATE.postZ);
    panel(`side-${side}-north`,x,PLAYGROUND_GATE.postZ,x,depth/2);
    // The leaf spans the clear opening when closed. Rotating the same leaf
    // inward by 90 degrees puts it along Z=-1.1, outside the clear walk strip.
    const onLeaf=(t:number):readonly[number,number]=>gateOpen?[x-side*t,-PLAYGROUND_GATE.postZ]:[x,-PLAYGROUND_GATE.postZ+t];
    const [centerX,centerZ]=onLeaf(.04+PLAYGROUND_GATE.clearWidth/2);
    const [freeX,freeZ]=onLeaf(.04+PLAYGROUND_GATE.clearWidth);
    for(const y of [.29,.89])add(`gate-${side}-rail-${y}`,'gate-rail',centerX,y,centerZ,gateOpen?PLAYGROUND_GATE.clearWidth:.055,.055,gateOpen?.055:PLAYGROUND_GATE.clearWidth);
    const count=Math.ceil(PLAYGROUND_GATE.clearWidth/.14);
    for(let i=0;i<=count;i++){
      const [gx,gz]=onLeaf(.04+PLAYGROUND_GATE.clearWidth*i/count);
      add(`gate-${side}-picket-${i}`,'gate-picket',gx,.5675,gz,.035,.895,.035);
    }
    for(const y of [.29,.89])add(`gate-${side}-hinge-${y}`,'hinge',x,y,-PLAYGROUND_GATE.postZ,.13,.11,.13,'steel');
    add(`gate-${side}-latch`,'latch',freeX,.81,freeZ,gateOpen?.11:.085,.12,gateOpen?.085:.11,'ochre');
  }
  return parts;
}

const unitBox=new THREE.BoxGeometry(1,1,1);
export function createPlaygroundFence(width:number,depth:number,gateOpen=false):THREE.Group{
  const group=new THREE.Group();group.name='Quarter / playground fence';
  const parts=fenceParts(width,depth,gateOpen),batches=new Map<ArtFinish,PlaygroundFencePart[]>(),materials=getArtMaterials(),dummy=new THREE.Object3D();
  for(const part of parts){const list=batches.get(part.finish)??[];list.push(part);batches.set(part.finish,list);}
  for(const [finish,list]of batches){
    const mesh=new THREE.InstancedMesh(unitBox,materials[finish],list.length);mesh.name=`playground fence / ${finish}`;
    list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  group.userData.parts=parts;group.userData.gates=[{x:-width/2,z:0},{x:width/2,z:0}];
  return group;
}
