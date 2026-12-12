import * as THREE from 'three';
import {meadowBladePoint} from './MeadowStudy';
import {createScalePeople} from './ScalePeople';
import {batchSunnyServicePeople} from './SunnyQuarterServices';
import {createGreenery} from './Greenery';

/** U4 lake moved into the southern meadow; the smaller puddle is retained. */
export const SUNNY_WATERS=[{x:357,z:-93,rx:38,rz:31},{x:95,z:-80,rx:9,rz:5.4}] as const;
export function sunnyWaterRadius(x:number,z:number,p:typeof SUNNY_WATERS[number]){return Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz);}
export function sunnyLandscapeHeight(x:number,z:number){
  let y=0;for(const p of SUNNY_WATERS){const r=sunnyWaterRadius(x,z,p);if(r<1.4)y=Math.min(y,-.65*Math.max(0,Math.min(1,(1.4-r)/.4)));}return y;
}
export function sunnyMeadowPlacements(){
  let seed=203071;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const grass:Array<{x:number;z:number;h:number;angle:number}>=[];
  for(let i=0;i<14000;i++){const x=-77+rand()*684,z=-148+rand()*104;if(SUNNY_WATERS.some(p=>sunnyWaterRadius(x,z,p)<1.45))continue;grass.push({x,z,h:.12+rand()*.28,angle:rand()*Math.PI*2});}
  return grass;
}
export function createSunnyLandscape(){
  const group=new THREE.Group();group.name='Sunny / southern meadow and lake';
  for(const p of SUNNY_WATERS){
    const shape=new THREE.Shape();for(let i=0;i<64;i++){const a=i/64*Math.PI*2,x=p.x+Math.cos(a)*p.rx,z=p.z+Math.sin(a)*p.rz;if(i===0)shape.moveTo(x,-z);else shape.lineTo(x,-z);}shape.closePath();
    const geo=new THREE.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);geo.translate(0,-.08,0);
    const water=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:0x769d91,roughness:.19,metalness:.22,clearcoat:.7}));water.name=p.rx>20?'Sunny / meadow lake':'Sunny / meadow puddle';water.receiveShadow=true;group.add(water);
  }
  // Reuse the approved curved-blade construction rather than voxel triangles.
  const vertices:number[]=[];
  for(let blade=0;blade<4;blade++)for(let i=0;i<3;i++){
    const t0=[0,.45,.75][i],t1=[.45,.75,1][i],a=meadowBladePoint(t0,blade),b=meadowBladePoint(t1,blade),angle=blade*2.399963,cs=Math.cos(angle),sn=Math.sin(angle),w0=.052*(1-t0),w1=.052*(1-t1);
    const l=[a[0]-cs*w0,a[1],a[2]-sn*w0],r=[a[0]+cs*w0,a[1],a[2]+sn*w0],nl=[b[0]-cs*w1,b[1],b[2]-sn*w1],nr=[b[0]+cs*w1,b[1],b[2]+sn*w1];vertices.push(...l,...r,...nl);if(i<2)vertices.push(...r,...nr,...nl);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  const places=sunnyMeadowPlacements(),grass=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide}),places.length),dummy=new THREE.Object3D(),color=new THREE.Color();grass.name='Sunny / meadow grass';
  for(const [i,p]of places.entries()){dummy.position.set(p.x,0,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(.7,p.h,.7);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,color.setHex([0x768b43,0x8b994e,0x647f3d,0x9ca65c][i%4]));}grass.computeBoundingSphere();group.add(grass);
  const dew=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshPhysicalMaterial({color:0xe9f3e0,roughness:.07,clearcoat:1,transparent:true,opacity:.7,depthWrite:false}),680);dew.name='Sunny / meadow dew';
  for(let i=0;i<680;i++){const p=places[(i*17)%places.length],leaf=meadowBladePoint(.75),cs=Math.cos(p.angle),sn=Math.sin(p.angle);dummy.position.set(p.x+(leaf[0]*cs+leaf[2]*sn)*.7,p.h*.75,p.z+(-leaf[0]*sn+leaf[2]*cs)*.7);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.0035);dummy.updateMatrix();dew.setMatrixAt(i,dummy.matrix);}dew.computeBoundingSphere();group.add(dew);
  const fisherY=sunnyLandscapeHeight(313,-94),fisher=batchSunnyServicePeople(createScalePeople([{x:313,z:-94,heading:Math.PI/2,floorY:fisherY}]));group.add(fisher);
  const rodGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(313.2,fisherY+1,-94),new THREE.Vector3(315.6,fisherY+2.3,-94)]);group.add(new THREE.Line(rodGeo,new THREE.LineBasicMaterial({color:0x45594d})));
  // The cow belongs in the meadow even before its UFO scene is connected.
  const cow=new THREE.Group();cow.name='Sunny / grazing cow';const coat=new THREE.MeshStandardMaterial({color:0xe9e4cc,roughness:1}),dark=new THREE.MeshStandardMaterial({color:0x39443d,roughness:1});
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.8,.8,.7),coat);body.position.y=1;body.castShadow=true;cow.add(body);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.55,.55,.5),coat);head.position.set(1,.72,0);head.rotation.z=.35;head.castShadow=true;cow.add(head);
  for(const x of [-.6,.6])for(const z of [-.23,.23]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.16,.65,.16),dark);leg.position.set(x,.325,z);cow.add(leg);}cow.position.set(280,0,-73);group.add(cow);
  const trees=Array.from({length:22},(_,i)=>{const a=i/22*Math.PI*2;return {x:357+Math.cos(a)*57,z:-93+Math.sin(a)*47,h:6.5+i%4*.6,r:1.6+i%3*.2};});
  const greenery=createGreenery({trees,clusters:[],patchCentres:[],hedges:[],canPlant:(x,z,r)=>SUNNY_WATERS.every(p=>sunnyWaterRadius(x,z,p)>1.45)&&z+r< -39});group.add(greenery.group);
  return {group,update(t:number){greenery.update(t);},getLakeView(){return {p:[272,45,-145] as const,t:[357,-.1,-93] as const};}};
}
