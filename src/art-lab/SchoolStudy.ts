import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';
import {benchFrameParts} from './BenchFrame';

export interface SchoolPart {name:string;finish:ArtFinish;x:number;y:number;z:number;w:number;h:number;d:number}
export const SCHOOL={
  groundY:.04,storeys:3,floorHeight:3.6,
  main:{x:-8,z:-14,w:40,d:12,h:10.8},wing:{x:-22,z:0,w:12,d:16,h:10.8},
  gym:{x:27,z:-13,w:20,d:14,h:6.5},connector:{minX:12,maxX:17,minZ:-16,maxZ:-10,h:3.4},court:{minX:5,maxX:33,minZ:4,maxZ:22},
  gate:{x:19,z:23,width:4},tile:{w:84,d:64},
} as const;
export function schoolEntrances(){return [
  {id:'main',x:-7,z:-7.84,y:SCHOOL.groundY,width:2.8,height:2.6},
  {id:'wing',x:-22,z:8.16,y:SCHOOL.groundY,width:1.3,height:2.4},
  {id:'gym',x:SCHOOL.gym.x,z:-5.84,y:SCHOOL.groundY,width:1.8,height:2.5},
];}
const part=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number):SchoolPart=>({name,finish,x,y,z,w,h,d});

/** Source boxes also define the exclusion and geometry acceptance checks. */
export function schoolParts(){
  const out:SchoolPart[]=[],add=(...args:Parameters<typeof part>)=>out.push(part(...args));
  for(const [name,b] of [['main',SCHOOL.main],['wing',SCHOOL.wing],['gym',SCHOOL.gym]] as const){
    add(`${name}-body`,'cream',b.x,SCHOOL.groundY+b.h/2,b.z,b.w,b.h,b.d);
    for(const [side,x] of [[-1,b.x-b.w/2-.035],[1,b.x+b.w/2+.035]]){
      // Omit plinth only where the lower glazed connector meets each wing.
      const spans=(name==='main'&&side===1)||(name==='gym'&&side===-1)?[[b.z-b.d/2,SCHOOL.connector.minZ],[SCHOOL.connector.maxZ,b.z+b.d/2]]:[[b.z-b.d/2,b.z+b.d/2]];
      for(const [a,c]of spans)add(`${name}-plinth-side`,'warm',x,.26,(a+c)/2,.07,.4,c-a);
    }
    if(name!=='wing')add(`${name}-plinth-back`,'warm',b.x,.26,b.z-b.d/2-.035,b.w,.4,.07);
    const entrance=schoolEntrances().find(e=>e.id===name||(name==='main'&&e.id==='main'))!;
    for(const [a,c] of [[name==='main'?-16:b.x-b.w/2,entrance.x-entrance.width/2-.08],[entrance.x+entrance.width/2+.08,b.x+b.w/2]])add(`${name}-plinth-front`,'warm',(a+c)/2,.26,b.z+b.d/2+.035,c-a,.4,.07);
    add(`${name}-roof`,'roof',b.x,SCHOOL.groundY+b.h+.14,b.z,b.w+.44,.28,b.d+.44);
  }
  const c=SCHOOL.connector,cx=(c.minX+c.maxX)/2,cz=(c.minZ+c.maxZ)/2,cw=c.maxX-c.minX,cd=c.maxZ-c.minZ;
  add('connector-floor','concrete',cx,.02,cz,cw,.04,cd);
  add('connector-roof','roof',cx,c.h+.16,cz,cw+.1,.24,cd+.3);
  for(const z of [c.minZ,c.maxZ]){
    add('connector-base','warm',cx,.37,z,cw,.66,.12);
    add('connector-lintel','green',cx,3.29,z,cw,.3,.12);
    add('connector-glass','glassLight',cx,1.92,z,cw-.18,2.36,.06);
    for(const x of [c.minX+.055,cx,c.maxX-.055])add('connector-mullion','frame',x,1.92,z+.045,.055,2.3,.06);
  }
  const window=(name:string,x:number,y:number,z:number,w:number,h:number,side:'front'|'back'|'left'|'right')=>{
    const front=side==='front'||side==='back',sign=side==='back'||side==='left'?-1:1;
    // A real open frame, not an opaque plate a few centimetres behind the glass.
    // At estate-wide zoom that plate competed with the pane in the depth buffer.
    for(const offset of [-1,1]){
      add(`${name}-frame`,'frame',x+(front?offset*(w/2+.04):0),y,z+(front?0:offset*(w/2+.04)),front?.08:.1,h+.16,front?.1:.08);
      add(`${name}-frame`,'frame',x,y+offset*(h/2+.04),z,front?w:.1,.08,front?.1:w);
    }
    // The centre bar owns its projected strip as well; no full pane behind it.
    for(const offset of [-1,1])add(`${name}-${offset<0?'left':'right'}-window`,'glassLight',x+(front?offset*(w+.055)/4:sign*.061),y,z+(front?sign*.061:offset*(w+.055)/4),front?(w-.055)/2:.025,h,front?.025:(w-.055)/2);
    add(`${name}-mullion`,'frame',x+(front?0:sign*.081),y,z+(front?sign*.081:0),front?.055:.022,h,front?.022:.055);
    add(`${name}-sill`,'pale',x,y-h/2-.12,z,front?w+.24:.25,.08,front?.25:w+.24);
  };
  for(let floor=0;floor<SCHOOL.storeys;floor++){
    const y=1.9+floor*SCHOOL.floorHeight;
    for(const x of [-25,-20,-15,-10,-5,0,5,10]){
      window(`main-back-${floor}-${x}`,x,y,-20.065,2.5,1.65,'back');
      // Leave a solid return at the inner L corner: no window may cross the wing.
      if(x>-14&&(x<-10||x>-4))window(`main-front-${floor}-${x}`,x,y,-7.935,2.5,1.65,'front');
    }
    for(const z of [-17,-11])for(const side of ['left','right'] as const){
      const covered=side==='right'&&y-1.65/2<c.h+.28&&z+1.08>c.minZ&&z-1.08<c.maxZ;
      if(covered)continue;
      window(`main-${side}-${floor}-${z}`,side==='left'?-28.065:12.065,y,z,2,1.65,side);
    }
    for(const z of [-5,0,5])for(const side of ['left','right'] as const)window(`wing-${side}-${floor}-${z}`,side==='left'?-28.065:-15.935,y,z,2.3,1.65,side);
    for(const x of [-25,-19])window(`wing-end-${floor}-${x}`,x,y,8.065,2.3,1.65,'front');
    // The entrance axis is a glazed stair landing, not a classroom window at the door.
    if(floor>0)window(`stair-${floor}`,-7,y,-7.935,3.5,2.05,'front');
  }
  for(const dx of [-8,-4,0,4,8])for(const side of ['front','back'] as const){const x=SCHOOL.gym.x+dx;window(`gym-${side}-${x}`,x,4.65,side==='front'?-5.935:-20.065,2.2,1.5,side);}
  for(const z of [-17,-12,-8])window(`gym-end-${z}`,SCHOOL.gym.x+SCHOOL.gym.w/2+.065,4.65,z,2.2,1.5,'right');
  for(const e of schoolEntrances()){
    add(`${e.id}-door-frame`,'frame',e.x,e.y+e.height/2,e.z,e.width+.2,e.height+.15,.14);
    add(`${e.id}-door`,'green',e.x,e.y+e.height/2,e.z+.086,e.width,e.height,.025);
    add(`${e.id}-door-glass`,'glass',e.x,e.y+1.72,e.z+.109,e.width-.24,1.12,.016);
    add(`${e.id}-door-seam`,'frame',e.x,e.y+e.height/2,e.z+.128,.045,e.height,.016);
  }
  add('entry-canopy','roof',-7,3.13,-6.9,7.2,.2,2.8);
  for(const x of [-10.3,-3.7])add('entry-post','olive',x,1.55,-5.7,.13,3.02,.13);
  add('school-sign','green',-7,3.68,-7.67,8,.62,.12);
  // Vertical ochre piers and a taller stair axis break the long classroom facade.
  for(const x of [-12.4,-2.3,7.5])add('front-pier','ochre',x,5.4,-7.89,.35,10.7,.16);
  for(const x of [-9.2,-4.8])add('stair-pier','olive',x,5.4,-7.82,.17,10.7,.14);
  return out;
}

export function schoolPaving(){return [
  part('entrance-walk','concrete',-7,.02,12,6,.04,40),
  part('wing-walk','concrete',-22,.02,11.75,3,.04,7.5),
  part('wing-connection','concrete',-13.75,.02,14,19.5,.04,3),
  part('gym-walk','concrete',SCHOOL.gym.x,.02,-1.75,3,.04,8.5),
  // Branches meet the far edge of each perpendicular path, not its centreline.
  part('gym-connection','concrete',(SCHOOL.gym.x+1.5-4)/2,.02,1,SCHOOL.gym.x+1.5+4,.04,3),
  part('court-connection','concrete',8.5,.02,26,25,.04,3),
  part('court-gate-walk','concrete',19,.02,24.75,4,.04,5.5),
  part('cycle-pad','concrete',-14.5,.02,16.675,7,.04,2.65),
  // One shared sitting court, flush with the main path, replaces three fingers.
  part('seating-court','concrete',-16,.02,23,12,.04,10),
];}

function boxes(parts:readonly SchoolPart[],group:THREE.Group){
  const geo=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),materials=getArtMaterials();
  const batches=new Map<ArtFinish,SchoolPart[]>();
  for(const p of parts){const list=batches.get(p.finish)??[];list.push(p);batches.set(p.finish,list);}
  for(const [finish,list]of batches){
    const mesh=new THREE.InstancedMesh(geo,materials[finish],list.length);mesh.name=`School / ${finish}`;
    list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
}
function text(text:string,w:number,h:number){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#386958';ctx.fillRect(0,0,canvas.width,canvas.height);let size=Math.floor(canvas.height*.6);ctx.font=`600 ${size}px sans-serif`;
  if(ctx.measureText(text).width>950){size=Math.floor(size*950/ctx.measureText(text).width);ctx.font=`600 ${size}px sans-serif`;}
  ctx.fillStyle='#f4e8c6';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,canvas.height/2);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.9}));
}
export function createSchoolBuilding(withSigns=true){
  const group=new THREE.Group();group.name='B3 / szkoła do osadzenia';boxes(schoolParts(),group);
  if(withSigns){const sign=text('SZKOŁA PODSTAWOWA',7.7,.52);sign.position.set(-7,3.68,-7.603);group.add(sign);
    const gym=text('SALA GIMNASTYCZNA',5.2,.4);gym.position.set(SCHOOL.gym.x,3.25,-5.86);group.add(gym);}
  group.userData.entrances=schoolEntrances();return group;
}

export function schoolCourtParts(){
  const out:SchoolPart[]=[],add=(...args:Parameters<typeof part>)=>out.push(part(...args));
  // Court surface is kept separate from paths and landscaping.
  add('court-base','green',19,.02,13,28,.04,18);
  const line=(x:number,z:number,w:number,d:number)=>add('court-line','pale',x,.052,z,w,.024,d);
  for(const x of [6,32])line(x,13,.08,16);for(const z of [5,21])line(19,z,26,.08);line(19,13,.08,16);
  for(const x of [9,29]){line(x,13,.08,7);for(const z of [9.5,16.5])line(x<19?7.5:30.5,z,3,.08);}
  for(const x of [5.5,32.5]){
    for(const z of [11.5,14.5])add('goal-post','pale',x,1.1,z,.08,2.12,.08);
    add('goal-bar','pale',x,2.2,13,.08,.08,3.08);
    const back=x<19?4.7:33.3;
    for(let z=11.5;z<=14.5;z+=.3)add('goal-net','frame',back,1.1,z,.018,2.12,.018);
    for(let y=.2;y<=2.1;y+=.3)add('goal-net','frame',back,y,13,.018,.018,3);
    add('basket-pole','olive',back,1.97,13,.1,3.86,.1);
    add('basket-arm','steel',(back+x)/2,3.6,13,Math.abs(back-x),.06,.06);
    add('basket-board','pale',x,3.53,13,.08,1.05,1.8);
  }
  for(const x of [4,34]){
    for(let z=3;z<=23;z+=2)add('fence-post','olive',x,1.55,z,.07,3.02,.07);
    for(let z=3.2;z<23;z+=.4)add('fence-wire','olive',x,1.55,z,.012,3,.012);
    for(const y of [.3,1,1.7,2.4,3.03])add('fence-wire','olive',x,y,13,.012,.012,20);
  }
  for(const [z,segments]of [[3,[[4,34]]],[23,[[4,17],[21,34]]]] as const)for(const [a,b]of segments){
    for(let x=a;x<=b;x+=2)add('fence-post','olive',x,1.55,z,.07,3.02,.07);
    for(let x=a+.2;x<b;x+=.4)add('fence-wire','olive',x,1.55,z,.012,3,.012);
    for(const y of [.3,1,1.7,2.4,3.03])add('fence-wire','olive',(a+b)/2,y,z,b-a,.012,.012);
  }
  for(const x of [17,21])add('gate-post','green',x,1.55,23,.1,3.02,.1);
  return out;
}
function hoop(group:THREE.Group,x:number){
  const geo=new THREE.TorusGeometry(.23,.025,6,16),mesh=new THREE.Mesh(geo,getArtMaterials().ochre);mesh.rotation.x=Math.PI/2;mesh.position.set(x<19?x+.31:x-.31,3.05,13);mesh.castShadow=true;group.add(mesh);
}
export function canPlantSchool(x:number,z:number,radius:number){
  const c=SCHOOL.connector,boxes=[...schoolPaving(),SCHOOL.main,SCHOOL.wing,SCHOOL.gym,{x:(c.minX+c.maxX)/2,z:(c.minZ+c.maxZ)/2,w:c.maxX-c.minX,d:c.maxZ-c.minZ}];
  if(x+radius>3.8&&x-radius<34.2&&z+radius>2.8&&z-radius<23.2)return false;
  return boxes.every(p=>Math.hypot(Math.max(p.x-p.w/2-x,0,x-p.x-p.w/2),Math.max(p.z-p.d/2-z,0,z-p.z-p.d/2))>radius+.15);
}
export const SCHOOL_BENCHES=[
  {x:-17,z:20,quarterTurn:2},
  {x:-17,z:26,quarterTurn:0},
  {x:-21,z:23,quarterTurn:3},
] as const;
export function schoolBenchParts():SchoolPart[]{
  const furniture:SchoolPart[]=[];
  for(const bench of SCHOOL_BENCHES){
    const c=[1,0,-1,0][bench.quarterTurn],s=[0,1,0,-1][bench.quarterTurn];
    const add=(name:string,finish:ArtFinish,x:number,y:number,z:number,w:number,h:number,d:number)=>furniture.push(part(name,finish,bench.x+c*x+s*z,y,bench.z-s*x+c*z,s?d:w,h,s?w:d));
    add('bench-seat','wood',0,.455,0,2.6,.07,.5);
    for(const dx of [-.85,.85])add('bench-leg','steel',dx,.24,0,.07,.4,.35);
    for(let i=0;i<3;i++)add('bench-back','wood',0,.78+i*.13,.29,2.6,.09,.06);
    for(const p of benchFrameParts(0,0,[-.85,.85],.42,.29,1.085))add('bench-support','steel',p.x,p.y,p.z,p.w,p.h,p.d);
  }
  return furniture;
}
export function createSchoolStudy(withSigns=true){
  const group=new THREE.Group();group.name='B3 / szkoła i boisko';
  const base=new THREE.Mesh(new RoundedBoxGeometry(84,.6,64,2,.12),new THREE.MeshStandardMaterial({color:0x84944f,roughness:1}));base.position.y=-.32;base.receiveShadow=true;group.add(base);
  boxes(schoolPaving(),group);group.add(createSchoolBuilding(withSigns));
  const sports=new THREE.Group();sports.name='School / boisko';boxes(schoolCourtParts(),sports);hoop(sports,5.5);hoop(sports,32.5);group.add(sports);
  const furniture:SchoolPart[]=schoolBenchParts();
  // Parking hoops for cycles stand off the main entrance path.
  for(let x=-17;x<=-12;x+=1){
    for(const z of [16,17.1])furniture.push(part('cycle-rack','steel',x,.43,z,.045,.78,.045));
    furniture.push(part('cycle-rack','steel',x,.82,16.55,.045,.045,1.14));
  }
  boxes(furniture,group);
  const people=createScalePeople([{x:-8,z:-4,heading:Math.PI,floorY:.04},{x:-6,z:3,heading:0,floorY:.04},{x:-21.7,z:10,heading:Math.PI,floorY:.04},{x:SCHOOL.gym.x,z:-3.5,heading:Math.PI,floorY:.04},{x:18,z:25,heading:0,floorY:.04},{x:24,z:11,heading:Math.PI/2,floorY:.04}]);people.name='School / ludzie';group.add(people);
  const trees=[{x:-35,z:-17,h:8,r:2},{x:-35,z:-2,h:7,r:1.8},{x:-34,z:21,h:7.4,r:1.8},{x:-25,z:25,h:7.5,r:1.9},{x:0,z:20,h:6.8,r:1.6},{x:0,z:8,h:7.2,r:1.8},{x:37,z:12,h:7.4,r:1.6},{x:30,z:28,h:7,r:1.6},{x:17,z:-26,h:7.5,r:1.8},{x:-14,z:-26,h:7.4,r:1.7}];
  const greenery=createGreenery({trees,clusters:[[-34,15],[-26,26],[0,19],[37,22],[-35,-10]],patchCentres:[],hedges:[],canPlant:canPlantSchool});group.add(greenery.group);
  return {group,update:greenery.update,getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},getStreetView(){return {p:[-1,2.05,7] as [number,number,number],t:[-7,3,-8] as [number,number,number]};}};
}
