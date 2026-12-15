import type {createUmbrellas} from './SunnyUmbrellas';
import * as THREE from 'three';
import {createQueueFigure} from './Residents';
import {SUNNY_CITYBOUND_P0 as dock} from './SunnyJourneyBus';
import {sunnyJourneyPath} from './SunnyJourneyTimeline';
import {TRANSIT,transitBusDoors,WAITING} from './TransitStudy';
import type {SunnyAnchor} from './SunnyWorldContract';

const {smoothstep,clamp}=THREE.MathUtils;
const platform=(x:number,z:number)=>({x,y:TRANSIT.floor,z});
const inside=(x:number,z:number)=>({x,y:TRANSIT.bus.boardingY,z});
const [entry,exit]=transitBusDoors();
const seats=[inside(1.52,-1.89),inside(.28,-1.89)];
const wait=(i:number)=>platform(WAITING[i].x,WAITING[i].z-2.5);
const curb=platform(entry.x,.6);
const aisle=inside(entry.x,-.92);
const file=platform(-.68,2.23);
const speed=.9;
const lineUp=sunnyJourneyPath([wait(2),file],.78,true);
const routes=seats.map((seat,i)=>({
  start:i?1.98:1.54,
  path:sunnyJourneyPath([...(i?[file,wait(1)]:[wait(1)]),curb,entry,aisle,inside(seat.x+.38,aisle.z),inside(seat.x+.38,seat.z)],speed,true),
}));
export const queueReady=Math.max(...routes.map(r=>r.start+r.path.duration))+.7;

function furnish(bus:THREE.Group){
  const chairs=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:0x44655b}),6);
  chairs.name='P0 / extra seats';
  const matrix=new THREE.Matrix4();
  for(const [i,{x,z}] of seats.entries()){
    chairs.setMatrixAt(3*i,matrix.makeScale(.48,.08,.49).setPosition(x,.87,z));
    chairs.setMatrixAt(3*i+1,matrix.makeScale(.08,.56,.49).setPosition(x-.235,1.17,z));
    chairs.setMatrixAt(3*i+2,matrix.makeScale(.07,.38,.32).setPosition(x,.64,z));
  }
  chairs.castShadow=chairs.receiveShadow=true;
  bus.add(chairs);
}

// Stop-relative poses are expressed in the bus frame at the dock. Once aboard,
// passengers use the moving frame. The outgoing pedestrian follows the surveyed
// approach in reverse, all the way to the entrance instead of vanishing at the ramp.
export function createStopQueue(root:THREE.Group,bus:THREE.Group,walk:readonly SunnyAnchor[],rain?:ReturnType<typeof createUmbrellas>,portraits:import('./Residents').PortraitMode=false){
  furnish(bus);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  const actors=[2,3,5].map(style=>createQueueFigure(style,material,!!rain,false,portraits));
  actors.forEach(({mesh},i)=>{mesh.name='P0 / passenger '+i;root.add(mesh);});
  // The door threshold is covered by the vehicle, even after it starts moving.
  const outside=[true,true,false];
  actors.forEach(({mesh},i)=>rain?.moving(mesh,[3,2,1][i],()=>outside[i]));
  const ramp=walk.findIndex(p=>Math.abs(p.x-213)<.001&&Math.abs(p.z-250.6)<.001);
  if(ramp<0)throw new Error('Missing P0 east ramp');
  const leaving=sunnyJourneyPath([inside(exit.x,-1.06),exit,platform(exit.x,.6),
    ...walk.slice(0,ramp+1).reverse().map(p=>({x:dock.x-p.x,y:p.y,z:dock.z-p.z}))],1.02,true);
  function place(i:number,p:SunnyAnchor,yaw:number,moving:boolean){
    const mesh=actors[i].mesh;
    if(moving){
      mesh.position.set(p.x,p.y,p.z).applyMatrix4(bus.matrix);
      mesh.rotation.y=bus.rotation.y+yaw;
    }else{
      mesh.position.set(dock.x-p.x,p.y,dock.z-p.z);
      mesh.rotation.y=Math.PI+yaw;
    }
  }
  let quiet=0;
  return (t:number)=>{
    const idle=!bus.visible&&(t<0||t>.95+leaving.duration)?Math.sign(t):0;
    if(idle&&quiet===idle)return;
    quiet=idle;
    bus.updateMatrix();
    routes.forEach(({start,path},i)=>{
      const actor=actors[i];
      outside[i]=t<start;
      actor.mesh.visible=t<0||bus.visible;
      if(!actor.mesh.visible)return;
      const elapsed=t-start;
      if(i===1&&elapsed<0){
        const u=t+2.7;
        const p=lineUp.sample(u);
        const turn=smoothstep(u,-.5,.1)*(1-smoothstep(u,lineUp.duration-.12,lineUp.duration+.48));
        place(i,p,Math.PI+turn*(p.yaw+Math.PI)-.34*smoothstep(t,-6,-4)*(1-smoothstep(t,-3.5,-2.8)),false);
        actor.pose(clamp(u,0,lineUp.duration)*.78,turn,0,true);
        return;
      }
      const p=path.sample(elapsed);
      const seated=smoothstep(elapsed,path.duration,path.duration+.65);
      const yaw=p.yaw+Math.atan2(Math.sin(Math.PI/2-p.yaw),Math.cos(Math.PI/2-p.yaw))*seated;
      p.x-=.38*seated;
      place(i,p,yaw-(i?0:.65)*smoothstep(t,-6,-3)*(1-smoothstep(t,-2,.6)),elapsed>=0);
      actor.pose(Math.max(0,elapsed)*speed,smoothstep(elapsed,0,.2),seated,p.y<=TRANSIT.floor+.001);
    });
    const elapsed=t-.95,person=actors[2];
    outside[2]=elapsed>1.75;
    person.mesh.visible=elapsed<0?bus.visible:elapsed<leaving.duration;
    if(person.mesh.visible){
      const p=leaving.sample(elapsed);
      place(2,p,p.yaw,elapsed<0);
      person.pose(Math.max(elapsed,0)*1.02,smoothstep(elapsed,0,.18),0,p.z>=.59);
    }
  };
}
