import type {createUmbrellas} from './SunnyUmbrellas';
import {createStopQueue,queueReady} from './SunnyStopQueue';
import {morningPassenger} from './MorningPassenger';
import {busExtension} from './ArticulatedBus';
import * as THREE from 'three';
import {createMiniaturePerson} from './MiniaturePeople';
import {createSunnyCityboundBus,SUNNY_CITYBOUND_APPROACH_LENGTH,SUNNY_CITYBOUND_DEPARTURE_LENGTH,SUNNY_JOURNEY_BUS_BOARDING,SUNNY_JOURNEY_BUS_SEAT} from './SunnyJourneyBus';
import {createSunnyJourneyWalk} from './SunnyJourneyWalk';
import {sunnyJourneyPath,sunnyJourneyTimeline} from './SunnyJourneyTimeline';
import {transitBusDoors} from './TransitStudy';
import type {SunnyWorldContract} from './SunnyWorldContract';

const {clamp,smoothstep}=THREE.MathUtils;
const turn=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
/** Ease braking/acceleration without slowing the entire run or bending its path. */
const easeIn=(u:number)=>u<.15?u*u/(.3*.925):(u-.075)/.925;

export function createSunnyJourney(root:THREE.Group,contract:SunnyWorldContract,longBus=false,smoothTurns=false,livingStop=false,queue=false,rain?:ReturnType<typeof createUmbrellas>,portraits:import('./Residents').PortraitMode=false){
  const points=createSunnyJourneyWalk(contract),walk=sunnyJourneyPath(points,1.05,smoothTurns);
  const bus=createSunnyCityboundBus(longBus),rider=createMiniaturePerson('hero',livingStop);
  const contact=livingStop?morningPassenger(rider,portraits):null;
  const door=transitBusDoors()[0],boarding=SUNNY_JOURNEY_BUS_BOARDING,seat=SUNNY_JOURNEY_BUS_SEAT;
  bus.update(1,0);
  const curb=bus.group.worldToLocal(new THREE.Vector3().copy(points[points.length-1]));
  const board=sunnyJourneyPath([curb,door,...boarding],.76,smoothTurns);
  const crowd=queue?createStopQueue(root,bus.group,points,rain,portraits):null;
  const hold=crowd?Math.max(0,queueReady-(.85+board.duration+.65)):0;
  const timeline=sunnyJourneyTimeline(walk.duration,board.duration,SUNNY_CITYBOUND_APPROACH_LENGTH/8,(SUNNY_CITYBOUND_DEPARTURE_LENGTH+(longBus?busExtension:0))/8,hold);
  const busStart=8*3600-timeline.approach;
  const endClock=timeline.startClock+timeline.duration;
  const joints=Object.values(rider.joints),point=new THREE.Vector3();
  // The boarding stride is shorter. Sample its exact endpoint before blending to the seat.
  const boardingTime=(seconds:number)=>seconds*.76/1.05;
  if(livingStop)rider.update(boardingTime(board.duration),'walk');
  const standingHeight=rider.joints.body.position.y;
  const standing=joints.map(j=>j.quaternion.clone());
  rider.update(0,'sit');
  const sitting=joints.map(j=>j.quaternion.clone());
  root.add(bus.group,rider.group);
  let phase:'inactive'|ReturnType<typeof timeline.sample>['phase']='inactive';
  let lastClock=-1;
  rain?.moving(rider.group,0,()=>phase==='walk'||phase==='wait',v=>{if(v)rider.holdUmbrella?.();});
  function update(clockSeconds:number){
    if(clockSeconds===lastClock)return;
    lastClock=clockSeconds;
    const time=clockSeconds-timeline.startClock;
    const visible=clockSeconds>=timeline.startClock&&clockSeconds<endClock;
    bus.group.visible=clockSeconds>=busStart&&clockSeconds<endClock;
    rider.group.visible=visible;
    if(!visible&&!bus.group.visible){phase='inactive';crowd?.(clockSeconds-28800);return;}
    const s=timeline.sample(time);
    phase=visible?s.phase:'inactive';
    const {progress:u}=s,v=phase==='sit'?smoothstep(s.seconds,0,.65):smoothstep(u,0,1);
    const approaching=clamp((clockSeconds-busStart)/timeline.approach,0,1);
    const doorOpen=phase==='open'?v:phase==='close'?1-v:phase==='board'||phase==='sit'?1:0;
    bus.update(1-easeIn(1-approaching),doorOpen,phase==='ride'?easeIn(u):0);
    crowd?.(clockSeconds-28800);
    if(!visible)return;
    const yaw=bus.group.rotation.y;
    if(contact)contact.visible=phase==='walk'||phase==='wait'||phase==='open';
    if(phase==='walk'||phase==='wait'||phase==='open'){
      const p=walk.sample(phase==='walk'?s.seconds:walk.duration);
      rider.group.position.set(p.x,p.y,p.z);
      rider.group.rotation.y=phase==='walk'?p.yaw:turn(p.yaw,board.sample(0).yaw+Math.PI,phase==='wait'?v:1);
      rider.update(time,phase==='walk'&&time>0?'walk':'wait');
      if(livingStop&&phase==='wait'){
        // His eyes find the approaching bus before his shoulders turn.
        rider.joints.head.rotation.y+=.86*Math.sin(Math.PI*u);
      }
    }else if(phase==='board'){
      const p=board.sample(s.seconds);
      rider.group.position.copy(bus.group.localToWorld(point.set(p.x,p.y,p.z)));
      rider.group.rotation.y=p.yaw+yaw;
      rider.update(livingStop?boardingTime(s.seconds):time,'walk');
    }else{
      rider.group.position.copy(bus.group.localToWorld(point.set(seat.x,seat.y,seat.z)));
      rider.group.rotation.y=yaw+(phase==='sit'?turn(board.sample(board.duration).yaw,seat.rotation,v):seat.rotation);
      rider.update(time,'sit');
      if(phase==='sit'){
        joints.forEach((j,i)=>j.quaternion.slerpQuaternions(standing[i],sitting[i],v));
        rider.joints.body.position.y=standingHeight*(1-v)-.39*v;
      }
    }
  }
  update(0);
  return {update,startClock:timeline.startClock,endClock,position:rider.group.position,getPhase:()=>phase};
}
