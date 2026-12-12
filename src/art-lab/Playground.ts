import * as THREE from 'three';
import {getArtMaterials,type ArtFinish} from './ArtMaterials';

type Point=readonly [number,number,number];
type Equipment='swing'|'slide'|'sandbox'|'seesaw';
interface PartBase {id:string;equipment:Equipment;finish:ArtFinish}
export type PlaygroundPart=PartBase&(
  {shape:'box';from:Point;to:Point;width:number;depth:number}|
  {shape:'rod';from:Point;to:Point;radius:number}
);
export const PLAYGROUND={
  bounds:{minX:-15,maxX:15,minZ:-7,maxZ:7},
  safety:[
    {id:'swing',bounds:{minX:-13,maxX:-5,minZ:-4,maxZ:2}},
    {id:'slide',bounds:{minX:4,maxX:10,minZ:-5,maxZ:2.4}},
    {id:'sandbox',bounds:{minX:-1.8,maxX:3.8,minZ:2.2,maxZ:5.8}},
    {id:'seesaw',bounds:{minX:-4,maxX:3,minZ:-5.8,maxZ:.8}},
  ],
} as const;

/** Endpoints are shared by the actual geometry and connection checks. Metres. */
export function playgroundParts():PlaygroundPart[]{
  const parts:PlaygroundPart[]=[];
  const rod=(equipment:Equipment,id:string,finish:ArtFinish,from:Point,to:Point,radius=.055)=>parts.push({equipment,id,finish,shape:'rod',from,to,radius});
  const beam=(equipment:Equipment,id:string,finish:ArtFinish,from:Point,to:Point,width:number,depth:number)=>parts.push({equipment,id,finish,shape:'box',from,to,width,depth});
  const box=(equipment:Equipment,id:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>beam(equipment,id,finish,[x,y-h/2,z],[x,y+h/2,z],w,d);

  // A modest tubular two-seat swing: A frames, one continuous crossbar and four chains.
  for(const x of [-12,-6]){
    for(const z of [-2.5,.5]){
      box('swing',`foot-${x}-${z}`,'concrete',x,.095,z,.32,.1,.32);
      rod('swing',`leg-${x}-${z}`,'green',[x,.145,z],[x,2.8,-1],.07);
    }
    rod('swing',`brace-${x}`,'green',[x,1.1,-1.96],[x,1.1,-.04],.045);
  }
  rod('swing','crossbar','ochre',[-12,2.8,-1],[-6,2.8,-1],.085);
  for(const [i,x]of [-10.8,-7.2].entries()){
    box('swing',`seat-${i}`,'wood',x,.505,-1,.65,.11,.45);
    for(const side of [-1,1])rod('swing',`chain-${i}-${side}`,'steel',[x+side*.24,2.8,-1],[x+side*.24,.56,-1],.018);
  }

  // Raised slide deck, four grounded supports, guardrails, a sloped chute and ladder.
  box('slide','deck','wood',7,1.56,-2,1.5,.18,1.5);
  for(const x of [6.32,7.68])for(const z of [-2.68,-1.32]){
    rod('slide',`post-${x}-${z}`,'olive',[x,.045,z],[x,2.3,z],.065);
  }
  for(const x of [6.32,7.68]){
    rod('slide',`side-rail-${x}`,'ochre',[x,2.3,-2.68],[x,2.3,-1.32],.045);
    rod('slide',`side-mid-${x}`,'ochre',[x,1.96,-2.68],[x,1.96,-1.32],.035);
  }
  beam('slide','chute','pale',[7,1.67,-1.25],[7,.22,2.1],1.1,.09);
  for(const x of [6.45,7.55]){
    rod('slide',`chute-side-${x}`,'ochre',[x,1.77,-1.25],[x,.32,2.1],.055);
    rod('slide',`chute-support-${x}`,'olive',[x,.045,1.9],[x,.3,1.9],.045);
  }
  box('slide','landing','concrete',7,.095,2.1,1.3,.1,.35);
  const ladderBottom:Point=[7,.12,-4.5],ladderTop:Point=[7,1.65,-2.75];
  for(const x of [6.35,7.65]){
    rod('slide',`ladder-side-${x}`,'green',[x,ladderBottom[1],ladderBottom[2]],[x,ladderTop[1],ladderTop[2]],.05);
    box('slide',`ladder-foot-${x}`,'concrete',x,.095,-4.5,.24,.1,.24);
    rod('slide',`ladder-handrail-${x}`,'ochre',[x,.8,-4.5],[x,2.3,-2.68],.04);
    for(const t of [0,.55]){
      const y=.12+(1.65-.12)*t,z=-4.5+1.75*t;
      rod('slide',`ladder-rail-post-${x}-${t}`,'ochre',[x,y,z],[x,y+.68,z],.035);
    }
  }
  for(let i=1;i<=5;i++){
    const t=i/6,y=.12+1.53*t,z=-4.5+1.75*t;
    rod('slide',`rung-${i}`,'steel',[6.35,y,z],[7.65,y,z],.04);
  }

  // Open sandbox: only timber edging; the shared sand surface below is owned by paving.
  for(const z of [2.5,5.5])box('sandbox',`long-edge-${z}`,'wood',1,.22,z,5.3,.35,.22);
  for(const x of [-1.5,3.5])box('sandbox',`short-edge-${x}`,'wood',x,.22,4,.22,.35,2.78);
  for(const x of [-1.5,3.5])for(const z of [2.5,5.5])box('sandbox',`corner-seat-${x}-${z}`,'ochre',x,.425,z,.55,.06,.55);

  // Traditional two-seat seesaw. The central axle is held by two triangular
  // frames; seats and handholds connect directly to the continuous timber board.
  const pivotX=-.5,pivotZ=-3;
  for(const z of [pivotZ-.3,pivotZ+.3]){
    for(const x of [pivotX-.42,pivotX+.42]){
      box('seesaw',`seesaw-foot-${x}-${z}`,'concrete',x,.095,z,.25,.1,.25);
      rod('seesaw',`seesaw-leg-${x}-${z}`,'green',[x,.145,z],[pivotX,.65,z],.055);
    }
    rod('seesaw',`seesaw-base-${z}`,'green',[pivotX-.42,.145,z],[pivotX+.42,.145,z],.045);
  }
  rod('seesaw','seesaw-axle','steel',[pivotX,.65,pivotZ-.38],[pivotX,.65,pivotZ+.38],.09);
  beam('seesaw','seesaw-board','wood',[pivotX-2.4,.77,pivotZ],[pivotX+2.4,.77,pivotZ],.12,.38);
  for(const side of [-1,1]){
    const seatX=pivotX+side*2.05,handleX=pivotX+side*1.55;
    box('seesaw',`seesaw-seat-${side}`,'ochre',seatX,.89,pivotZ,.65,.12,.48);
    rod('seesaw',`seesaw-handle-post-${side}`,'green',[handleX,.83,pivotZ],[handleX,1.2,pivotZ],.035);
    rod('seesaw',`seesaw-handle-bar-${side}`,'green',[handleX,1.2,pivotZ-.25],[handleX,1.2,pivotZ+.25],.035);
    // Grounded bump stops remain below the level board until it tips down.
    rod('seesaw',`seesaw-stop-${side}`,'steel',[seatX,.045,pivotZ],[seatX,.28,pivotZ],.16);
  }
  return parts;
}

const unitBox=new THREE.BoxGeometry(1,1,1),unitRod=new THREE.CylinderGeometry(1,1,1,8);
export function playgroundPartMatrix(part:PlaygroundPart):THREE.Matrix4{
  const from=new THREE.Vector3(...part.from),to=new THREE.Vector3(...part.to),delta=to.clone().sub(from);
  const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
  const scale=part.shape==='box'?new THREE.Vector3(part.width,delta.length(),part.depth):new THREE.Vector3(part.radius,delta.length(),part.radius);
  return new THREE.Matrix4().compose(from.add(to).multiplyScalar(.5),rotation,scale);
}
export function createPlayground():THREE.Group{
  const group=new THREE.Group();group.name='Quarter / playground';
  const parts=playgroundParts(),batches=new Map<string,PlaygroundPart[]>(),materials=getArtMaterials();
  for(const part of parts){const key=`${part.shape}/${part.finish}`,list=batches.get(key)??[];list.push(part);batches.set(key,list);}
  for(const list of batches.values()){
    const part=list[0],mesh=new THREE.InstancedMesh(part.shape==='box'?unitBox:unitRod,materials[part.finish],list.length);
    mesh.name=`playground / ${part.shape} / ${part.finish}`;
    list.forEach((p,i)=>mesh.setMatrixAt(i,playgroundPartMatrix(p)));
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  group.userData.parts=parts;return group;
}
