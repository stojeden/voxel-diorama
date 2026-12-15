import * as THREE from 'three';
import {gardenDog} from './GardenDog';
import {createQueueFigure} from './Residents';
import {sunnyJourneyPath} from './SunnyJourneyTimeline';
import type {SunnyAnchor,SunnyWorldContract} from './SunnyWorldContract';

export const walks=[7*3600+50*60,12*3600+30*60,18*3600+20*60];
const {smoothstep,clamp}=THREE.MathUtils;

export function createGardenWalk(root:THREE.Group,world:SunnyWorldContract,portraits:import('./Residents').PortraitMode=false){
  const anchors:SunnyAnchor[]=[];
  function append(x:number,z:number){
    const floor=world.navigation.surfaceAt(x,z);
    if(!floor||!world.navigation.isWalkable(x,z,.28))throw new Error('Blocked garden walk at '+x+', '+z);
    anchors.push({x,y:floor.heightAt(x,z),z});
  }
  const route: [number,number][]=[[60.25,20.97],[60.25,16],[35,16],[35,17.6],[29.6,17.6],[21.5,17.6],[21.5,20.97]];
  append(...route[0]);
  let stop=0;
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i],[px,pz]=route[i-1],len=Math.hypot(x-px,z-pz);
    const count=Math.ceil(len/.15);
    for(let k=1;k<=count;k++)append(px+(x-px)*k/count,pz+(z-pz)*k/count);
    if(i<=4)stop+=len;
  }
  const path=sunnyJourneyPath(anchors,1,true);
  const walker=createQueueFigure(2,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),true,true,portraits);
  const {dog,animate}=gardenDog(),hand=new THREE.Vector3();
  const actor=walker.mesh;
  const glance=actor.morphTargetDictionary!.glance;
  const inverse=new THREE.Quaternion();
  actor.name='Garden / walker';
  root.add(actor,dog);
  // Anchor each pause to the world clock. Changing the weather never seeks the walk.
  const ramp=(u:number)=>u<=0?0:u<1?.5*u*u:u-.5;
  let previousClock=-1,previousRain=-1;
  function update(clock:number,rain:number){
    if(previousClock===clock&&previousRain===rain)return;
    previousClock=clock;previousRain=rain;
    let t=Infinity,slot=0;
    for(let i=0;i<walks.length;i++){
      if(Math.abs(clock-walks[i])<Math.abs(t)){t=clock-walks[i];slot=i;}
    }
    const noon=slot===1,evening=slot===2;
    const rest=noon?1.5:evening?4:3;
    const pace=noon?1.22:evening?.94:1.09;
    const d=stop+(noon?-1:1)*pace*(ramp(t-rest)-ramp(-t-rest));
    actor.visible=dog.visible=d>=(noon?.84:0)&&d<=path.duration-(noon?0:.84);
    if(!actor.visible)return;
    const motion=clamp(Math.abs(t)-rest,0,1);
    const pause=1-smoothstep(Math.abs(t),rest-.6,rest+.6);
    const look=pause*(-.17+.08*Math.sin(t*2));
    const p=path.sample(d);
    actor.position.set(p.x,p.y,p.z);
    actor.rotation.y=p.yaw+(noon?Math.PI:0)+look;
    walker.pose(noon?path.duration-d:d,motion,0,true);
    actor.morphTargetInfluences![glance]=pause;
    const q=path.sample(d+(noon?-.84:.84));
    if(noon)q.yaw+=Math.PI;
    dog.position.set(q.x-.25*Math.cos(q.yaw),q.y,q.z+.25*Math.sin(q.yaw));
    dog.rotation.y=q.yaw-.37*pause;
    const wet=smoothstep(rain,.08,.56);
    const shake=wet*smoothstep(t,-1.7,-1.25)*(1-smoothstep(t,-.6,-.15))*Math.sin(24*t);
    const sniff=pause*(1-wet)*(evening?.5-.45*Math.cos(2*t):.9+.09*Math.sin(t*5));
    const weights=actor.morphTargetInfluences!;
    hand.set(-.222*(portraits?.94:1),.814*.93-.028*(weights[0]+weights[1]),.099+.13*(weights[1]-weights[0]));
    actor.updateMatrix();dog.updateMatrix();
    hand.applyMatrix4(actor.matrix).sub(dog.position).applyQuaternion(inverse.copy(dog.quaternion).invert());
    animate(t,noon?path.duration-d:d,motion,sniff,shake,hand);
  }
  update(0,0);
  return {actor,dog,update};
}
