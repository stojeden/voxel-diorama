import {articulate,busExtension,joint,rearAxle} from './ArticulatedBus';
import * as THREE from 'three';
import {getArtMaterials} from './ArtMaterials';
import {SUNNY_STOP_POSE,SUNNY_TERMINAL} from './SunnyMarketHub';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {createTransitBus,TRANSIT,transitBusDoors,transitBusParts} from './TransitStudy';

export const SUNNY_JOURNEY_P0={x:208,y:0,z:258.8,rotation:0} as const;
// Keep the front corner out of the platform during the final steering arc.
export const SUNNY_JOURNEY_PT={...SUNNY_STOP_POSE,x:SUNNY_STOP_POSE.x-.45,y:.015} as const;
export const SUNNY_JOURNEY_BUS_SEAT={x:-1.63,y:TRANSIT.bus.boardingY,z:-1.89,rotation:Math.PI/2} as const;
export const SUNNY_JOURNEY_BUS_BOARDING=[
  {x:transitBusDoors()[0].x,y:TRANSIT.bus.boardingY,z:-.82},
  {x:transitBusDoors()[0].x,y:TRANSIT.bus.boardingY,z:SUNNY_JOURNEY_BUS_SEAT.z},
  SUNNY_JOURNEY_BUS_SEAT,
] as const;

const point=(x:number,z:number)=>new THREE.Vector3(x,0,z);
const line=(a:THREE.Vector3,b:THREE.Vector3)=>new THREE.LineCurve3(a,b);
const bend=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3)=>new THREE.CubicBezierCurve3(a,b,c,d);
const {x:tx,z:tz,radius}=SUNNY_TERMINAL;
const lateral=-TRANSIT.bus.z;
const start=point(SUNNY_JOURNEY_P0.x,SUNNY_JOURNEY_P0.z-lateral);
const stop=point(SUNNY_JOURNEY_PT.x-lateral,SUNNY_JOURNEY_PT.z);
const ringAngle=70*Math.PI/180;
const ringStart=point(tx+radius*Math.cos(ringAngle),tz+radius*Math.sin(ringAngle));
const ringEndAngle=56*Math.PI/180;
const ringEnd=point(tx+radius*Math.cos(ringEndAngle),tz+radius*Math.sin(ringEndAngle));
const arcControl=(4/3)*radius*Math.tan((ringAngle-ringEndAngle)/4);
const turnStart=point(tx-7,255);
const lane=point(start.x+26,255);
const dockThird=(ringEnd.z-stop.z)/3;
const drive=new THREE.CurvePath<THREE.Vector3>();
// Vehicle centre follows the pavement; its model origin is 1.3 m toward the doors.
// Every junction matches tangents, including the curved approach to the straight dock.
drive.add(bend(start,point(start.x+9,start.z),point(lane.x-9,lane.z),lane));
drive.add(line(lane,turnStart));
drive.add(bend(turnStart,point(tx-2.5,turnStart.z),
  ringStart.clone().addScaledVector(point(-Math.sin(ringAngle),Math.cos(ringAngle)),7),ringStart));
drive.add(bend(ringStart,ringStart.clone().addScaledVector(point(Math.sin(ringAngle),-Math.cos(ringAngle)),arcControl),
  ringEnd.clone().addScaledVector(point(-Math.sin(ringEndAngle),Math.cos(ringEndAngle)),arcControl),ringEnd));
drive.add(bend(ringEnd,point(ringEnd.x+Math.tan(ringEndAngle)*dockThird,ringEnd.z-dockThird),
  point(stop.x,stop.z+dockThird),stop));
export const SUNNY_JOURNEY_BUS_LENGTH=drive.getLength();

export function sunnyJourneyBusPose(progress:number){
  if(progress<=0)return SUNNY_JOURNEY_P0;
  if(progress>=1)return SUNNY_JOURNEY_PT;
  const distance=progress*SUNNY_JOURNEY_BUS_LENGTH;
  const p=drive.getPoint(progress)!;
  const tangent=drive.getTangent(progress);
  const rotation=Math.atan2(-tangent.z,tangent.x);
  const lift=THREE.MathUtils.smoothstep(distance,turnStart.x-start.x,turnStart.x-start.x+16);
  return {x:p.x+Math.sin(rotation)*lateral,y:SUNNY_JOURNEY_PT.y*lift,z:p.z+Math.cos(rotation)*lateral,rotation};
}

export const SUNNY_CITYBOUND_P0={x:208,y:0,z:251.2,rotation:Math.PI} as const;
const cityLaneZ=253;
const cityDock=point(SUNNY_CITYBOUND_P0.x,SUNNY_CITYBOUND_P0.z+lateral);
const cityApproachStart=point(SUNNY_QUARTER.bounds.maxX+TRANSIT.bus.length/2+1,cityLaneZ);
const cityApproachTurn=point(cityDock.x+20,cityLaneZ);
const cityDepartureTurn=point(cityDock.x-25,cityLaneZ);
const cityExit=point(SUNNY_QUARTER.bounds.minX-TRANSIT.bus.length/2-1,cityLaneZ);
const cityApproach=new THREE.CurvePath<THREE.Vector3>();
cityApproach.add(line(cityApproachStart,cityApproachTurn));
cityApproach.add(bend(cityApproachTurn,point(cityApproachTurn.x-7,cityLaneZ),point(cityDock.x+7,cityDock.z),cityDock));
const cityDeparture=new THREE.CurvePath<THREE.Vector3>();
cityDeparture.add(bend(cityDock,point(cityDock.x-8,cityDock.z),point(cityDepartureTurn.x+8,cityLaneZ),cityDepartureTurn));
cityDeparture.add(line(cityDepartureTurn,cityExit));
export const SUNNY_CITYBOUND_APPROACH_LENGTH=cityApproach.getLength();
export const SUNNY_CITYBOUND_DEPARTURE_LENGTH=cityDeparture.getLength();

/** The east approach and west exit are separate so the bus can dwell at P0. */
export function sunnyCityboundBusPose(approachProgress:number,departureProgress=0){
  if(approachProgress>=1&&departureProgress<=0)return SUNNY_CITYBOUND_P0;
  const departing=departureProgress>0;
  const curve=departing?cityDeparture:cityApproach;
  const t=THREE.MathUtils.clamp(departing?departureProgress:approachProgress,0,1);
  const p=curve.getPoint(t)!;
  const tangent=curve.getTangent(t);
  // Unwrap around west so the angle stays continuous on both sides of PI.
  const rotation=Math.PI+Math.atan2(tangent.z,-tangent.x);
  return {x:p.x+Math.sin(rotation)*lateral,y:0,z:p.z+Math.cos(rotation)*lateral,rotation};
}

function filterBatch(batch:THREE.InstancedMesh,remove:(x:number,y:number,z:number)=>boolean){
  const matrix=new THREE.Matrix4();
  let keep=0;
  for(let i=0;i<batch.count;i++){
    batch.getMatrixAt(i,matrix);
    if(remove(matrix.elements[12],matrix.elements[13],matrix.elements[14]))continue;
    if(keep!==i)batch.setMatrixAt(keep,matrix);
    keep++;
  }
  batch.count=keep;
  batch.instanceMatrix.needsUpdate=true;
  batch.computeBoundingSphere();
}

/** Remove only the original door glazing and centre mullions; leave the jambs. */
function clearFixedLeaves(group:THREE.Group){
  const doors=transitBusDoors();
  for(const name of ['glass','steel']){
    const batch=group.getObjectByName(`Transit / ${name}`);
    if(!(batch instanceof THREE.InstancedMesh))continue;
    const leafZ=TRANSIT.bus.z+(name==='glass'?1.16:1.195);
    filterBatch(batch,(x,y,z)=>Math.abs(y-1.48)<1e-5&&Math.abs(z-leafZ)<1e-5&&doors.some(door=>Math.abs(x-door.x)<1e-5));
  }
}

/** The static reference has painted-on windows; the moving bus has a visible interior. */
function openWindowApertures(group:THREE.Group){
  const onSide=(y:number,z:number)=>Math.abs(y-1.495)<1e-5&&Math.abs(Math.abs(z-TRANSIT.bus.z)-1.1)<1e-5;
  const warm=group.getObjectByName('Transit / warm'),glass=group.getObjectByName('Transit / glass');
  if(!(warm instanceof THREE.InstancedMesh)||!(glass instanceof THREE.InstancedMesh))return;
  const parts=transitBusParts();
  const panels=parts.filter(p=>p.finish==='warm'&&onSide(p.y,p.z));
  filterBatch(warm,(_x,y,z)=>onSide(y,z));
  const surrounds=new THREE.InstancedMesh(warm.geometry,warm.material,4*panels.length);
  surrounds.name='Sunny journey / window surrounds';
  const dummy=new THREE.Object3D();
  let i=0;
  for(const p of panels){
    const glazing=parts.find(g=>g.finish==='glass'&&g.y===1.94&&g.x===p.x&&Math.sign(g.z-TRANSIT.bus.z)===Math.sign(p.z-TRANSIT.bus.z))!;
    const sill=glazing.y-glazing.h/2,head=glazing.y+glazing.h/2;
    const bottom=p.y-p.h/2,top=p.y+p.h/2;
    const jamb=(p.w-glazing.w)/2;
    for(const [x,y,w,h] of [
      [p.x,(bottom+sill)/2,p.w,sill-bottom],[p.x,(top+head)/2,p.w,top-head],
      [p.x-(p.w-jamb)/2,glazing.y,jamb,glazing.h],[p.x+(p.w-jamb)/2,glazing.y,jamb,glazing.h],
    ]){
      dummy.position.set(x,y,p.z);
      dummy.scale.set(w,h,p.d);
      dummy.updateMatrix();
      surrounds.setMatrixAt(i++,dummy.matrix);
    }
  }
  surrounds.castShadow=surrounds.receiveShadow=true;
  surrounds.computeBoundingSphere();
  group.add(surrounds);
  glass.material=new THREE.MeshStandardMaterial({color:0x86a6a5,transparent:true,opacity:.25,depthWrite:false,roughness:.34});
  glass.castShadow=false;
}

function createOperatingBus(){
  const group=createTransitBus(),mat=getArtMaterials();
  group.name='Sunny journey / operating bus';
  clearFixedLeaves(group);
  openWindowApertures(group);
  const doors=transitBusDoors().map((door,i)=>{
    const leaves=[-1,1].map(side=>{
      const hinge=new THREE.Group();
      hinge.name=`Sunny journey / door ${i+1} hinge ${side}`;
      hinge.position.set(door.x+side*door.width/2,door.y,door.z-.0175);
      group.add(hinge);
      const leaf=new THREE.Mesh(new THREE.BoxGeometry(door.width/2-.008,door.height,.035),mat.glass);
      leaf.position.set(-side*door.width/4,door.height/2,0);
      const trim=new THREE.Mesh(new THREE.BoxGeometry(.012,door.height,.028),mat.steel);
      trim.position.set(-side*(door.width/2-.008),door.height/2,.033);
      leaf.castShadow=leaf.receiveShadow=trim.castShadow=trim.receiveShadow=true;
      hinge.add(leaf,trim);
      return {hinge,side};
    });
    return leaves;
  });
  const anchor=SUNNY_JOURNEY_BUS_SEAT;
  const seat=new THREE.Object3D();
  seat.name='Sunny journey / seated rider anchor';
  seat.position.set(anchor.x,anchor.y,anchor.z);
  seat.rotation.y=anchor.rotation;
  group.add(seat);
  const seatPart=(x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  };
  seatPart(anchor.x,.87,anchor.z,.48,.08,.49,mat.green);
  seatPart(anchor.x-.235,1.17,anchor.z,.08,.56,.49,mat.green);
  seatPart(anchor.x,.64,anchor.z,.07,.38,.32,mat.steel);
  function setPose(pose:{x:number;y:number;z:number;rotation:number},doorOpen:number){
    group.position.set(pose.x,pose.y,pose.z);
    group.rotation.y=pose.rotation;
    const openness=THREE.MathUtils.clamp(doorOpen,0,1);
    for(const leaves of doors)for(const {hinge,side} of leaves)hinge.rotation.y=-side*openness*Math.PI*.48;
  }
  return {group,seat,setPose};
}

export function createSunnyJourneyBus(){
  const {group,seat,setPose}=createOperatingBus();
  const update=(progress:number,doorOpen:number)=>setPose(sunnyJourneyBusPose(progress),doorOpen);
  update(0,0);
  return {group,seat,update};
}

// Integrate a no-side-slip rear axle along the actual hinge path. A lookup by
// route progress makes a clock seek agree with uninterrupted playback.
function trailerCurve(depart:boolean,initial:number){
  const count=1024,angles=new Float32Array(count+1);
  let yaw=initial,px=0,pz=0;
  for(let i=0;i<=count;i++){
    const pose=depart?extendedPose(1,i/count):sunnyCityboundBusPose(i/count);
    const c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
    const x=pose.x+joint*c+TRANSIT.bus.z*s,z=pose.z-joint*s+TRANSIT.bus.z*c;
    if(i)yaw-=((x-px)*Math.sin(yaw)+(z-pz)*Math.cos(yaw))/Math.abs(rearAxle);
    angles[i]=yaw-pose.rotation;px=x;pz=z;
  }
  return {yaw,sample(t:number){
    const u=THREE.MathUtils.clamp(t,0,1)*count,i=Math.min(count-1,Math.floor(u));
    return THREE.MathUtils.lerp(angles[i],angles[i+1],u-i);
  }};
}

function extendedPose(approach:number,departure:number){
  const progress=departure*(1+busExtension/SUNNY_CITYBOUND_DEPARTURE_LENGTH);
  const pose=sunnyCityboundBusPose(approach,Math.min(1,progress));
  return progress<=1?pose:{...pose,x:pose.x-(progress-1)*SUNNY_CITYBOUND_DEPARTURE_LENGTH};
}

export function createSunnyCityboundBus(longBus=false,withSigns=true){
  const {group,seat,setPose}=createOperatingBus();
  group.name='Sunny journey / citybound bus';
  const bend=longBus?articulate(group,true,withSigns):null;
  const incoming=longBus?trailerCurve(false,Math.PI):null;
  const outgoing=incoming?trailerCurve(true,incoming.yaw):null;
  const update=(approachProgress:number,doorOpen:number,departureProgress=0)=>{
    const dwelling=approachProgress>=1&&departureProgress<=0;
    const open=dwelling?THREE.MathUtils.clamp(doorOpen,0,1):0;
    setPose((longBus?extendedPose:sunnyCityboundBusPose)(approachProgress,departureProgress),open);
    if(bend&&incoming&&outgoing)bend(departureProgress>0?outgoing.sample(departureProgress):incoming.sample(approachProgress),open);
  };
  update(0,0);
  return {group,seat,update};
}
