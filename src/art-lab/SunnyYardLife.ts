import * as THREE from 'three';
import {createQueueFigure} from './Residents';
import {sunnyJourneyPath} from './SunnyJourneyTimeline';
import type {SunnyAnchor,SunnyWorldContract} from './SunnyWorldContract';

// Neighbours from 21/G and 21/H meet just east of the hero's route from 21/F.
export function createYardLife(root:THREE.Group,contract:SunnyWorldContract,daily=false){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  const neighbours=[6,7].map((entry,i)=>{
    const door=contract.entrances.find(e=>e.id==='21/entry-'+entry);
    const home=door?.approach;
    if(!door||!home?.walkable)throw new Error('Missing courtyard approach for 21/entry-'+entry);
    const side=i?-1:1,meetingX=35.2-side*.81,speed=i?1.06:.93;
    const points:SunnyAnchor[]=[];
    const append=(x:number,z:number)=>{
      const surface=contract.navigation.surfaceAt(x,z);
      if(!surface||!contract.navigation.isWalkable(x,z,.28))throw new Error('Blocked path at 21/entry-'+entry);
      points.push({x,y:surface.heightAt(x,z),z});
    };
    append(door.x+1.23*door.normal[0],door.z+1.23*door.normal[1]);
    for(const [x,z] of [[home.x,-2],[meetingX,-2]]){
      const start=points[points.length-1],dx=x-start.x,dz=z-start.z;
      const n=Math.ceil(Math.hypot(dx,dz)/.25);
      for(let j=1;j<=n;j++)append(start.x+dx*j/n,start.z+dz*j/n);
    }
    const route=sunnyJourneyPath(points,speed,true);
    const figure=createQueueFigure(i?4:0,material,true);
    figure.mesh.name='21 / neighbour '+(i?'H':'G');
    root.add(figure.mesh);
    return {route,figure,side,speed,arrival:i?-4:-5.5,departure:i?5:4};
  });
  const {clamp,smoothstep}=THREE.MathUtils;
  // Half-second acceleration and braking, with exact endpoints and zero speed at rest.
  const ramp=(t:number)=>t<0?0:t<.5?t*t:t-.25;
  const meetings=[8*3600,12*3600+10*60,18*3600+10*60];
  function update(seconds:number){
    let t=THREE.MathUtils.euclideanModulo(seconds+30,60)-30;
    if(daily){
      t=Infinity;
      for(const hour of meetings)if(Math.abs(seconds-hour)<Math.abs(t))t=seconds-hour;
    }
    for(const {route,figure,side,speed,arrival,departure} of neighbours){
      const length=route.duration+.5;
      const away=Math.max(arrival-t,t-departure,0);
      figure.mesh.visible=!daily||away<=length+1.6;
      if(!figure.mesh.visible)continue;
      const u=ramp(length-away);
      const progress=away<.5?route.duration-ramp(away):u;
      const p=route.sample(progress);
      const turn=smoothstep(t,departure-1.6,departure);
      const reset=smoothstep(t,departure+length,departure+length+1.6);
      const talking=smoothstep(t,arrival,arrival+.7)*(1-turn);
      figure.mesh.position.set(p.x,p.y,p.z);
      figure.mesh.rotation.y=p.yaw+side*(Math.PI*(turn-reset)+talking*(.09*Math.sin(t*1.6+side)-.12));
      const motion=clamp(Math.min(away,length-away)*2,0,1);
      figure.pose((t<arrival?progress:2*route.duration-progress)*speed,motion,0,true);
    }
  }
  update(0);
  return {actors:neighbours.map(n=>n.figure.mesh),update};
}
