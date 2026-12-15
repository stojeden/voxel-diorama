import * as THREE from 'three';
import type {WeatherKind} from '../environment/Weather';
import {SCHOOL} from './SchoolStudy';
import {createQueueFigure} from './Residents';

// Recurring school hours in the diorama's day, without a weekday calendar.
export const peStarts=[9*3600,11*3600];
export function lessonStart(clock:number,weather:WeatherKind,rain:number,wetness:number,snow:number){
  if(weather==='rain'||weather==='snow'||rain>.01||wetness>.15||snow>.01)return;
  return peStarts.find(start=>clock>=start&&clock<start+45*60);
}

// A stadium curve, parameterised in metres so pace is steady on the bends.
const straight=11,radius=5,bend=Math.PI*radius,lap=2*(straight+bend);
function run(mesh:THREE.Object3D,distance:number){
  const half=straight+bend;
  const along=distance%half,sign=distance%lap<half?1:-1;
  const a=Math.max(0,along-straight)/radius;
  const x=Math.min(straight,along)-straight/2+radius*Math.sin(a);
  mesh.position.set(sign*x,SCHOOL.groundY+.005,-sign*radius*Math.cos(a));
  mesh.rotation.y=sign*Math.PI/2-a;
}

export function createSchoolLesson(root:THREE.Group,portraits:import('./Residents').PortraitMode=true){
  const school=root.getObjectByName('Sunny / school');
  if(!school)throw Error('Missing school for PE');
  const group=new THREE.Group(),court=SCHOOL.court;
  group.name='School / PE';
  group.position.set((court.minX+court.maxX)/2,0,(court.minZ+court.maxZ)/2);
  group.visible=false;
  school.add(group);
  const kit=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98});
  const teams=[0,2].map(style=>createQueueFigure(style,kit,false,false,portraits,'lesson'));
  const coach=createQueueFigure(4,kit,false,false,portraits,'lesson').mesh;
  coach.name='School / coach';
  coach.position.set(-1.5,SCHOOL.groundY+.005,1);
  group.add(coach);
  const pupils=[.79,.84,.75,.81,.78,.85].map((scale,i)=>{
    const team=teams[i%2];
    const mesh=i<2?team.mesh:team.mesh.clone();
    mesh.scale.set(scale*.94,scale,scale);
    mesh.name='School / pupil '+i;
    group.add(mesh);
    return {mesh,team,scale,offset:[0,3.8,7.1,22.9,27.1,31.2][i]};
  });
  let previous=-1;
  function update(clock:number,weather:WeatherKind,rain:number,wetness:number,snow:number){
    const start=lessonStart(clock,weather,rain,wetness,snow);
    group.visible=start!==undefined;
    if(start===undefined||clock===previous)return;
    previous=clock;
    const distance=(clock-start)*1.48;
    coach.rotation.y=.6*Math.sin(distance*.19);
    for(const {mesh,team,scale,offset} of pupils){
      const d=distance+offset;
      run(mesh,d);
      team.pose(d/scale,1,0,true,mesh);
    }
  }
  return {group,update};
}
