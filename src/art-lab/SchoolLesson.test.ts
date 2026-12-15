import {expect,test} from 'vitest';
import * as THREE from 'three';
import {SCHOOL} from './SchoolStudy';
import {createSunnyQuarterServices,SUNNY_SERVICE_POSES} from './SunnyQuarterServices';
import {createSchoolLesson,lessonStart} from './SchoolLesson';

test('adults at service sites stay off the fenced court and out of its gate',()=>{
  const {group}=createSunnyQuarterServices(false);
  const poses=group.getObjectByName('Sunny services / people')!.userData.residentPoses;
  expect(poses).toHaveLength(9);
  const {minX,maxX,minZ,maxZ}=SCHOOL.court;
  for(const {matrix} of poses){
    const x=matrix.elements[12]-SUNNY_SERVICE_POSES.school.x,z=matrix.elements[14]-SUNNY_SERVICE_POSES.school.z;
    expect(x>=minX-1&&x<=maxX+1&&z>=minZ-1&&z<=maxZ+1).toBe(false);
    expect(x>=17&&x<=21&&z>maxZ&&z<26).toBe(false);
  }
});

test('outdoor PE uses world time and a dry pitch, including after precipitation',()=>{
  const dry=(t:number)=>lessonStart(t,'clear',0,0,0);
  for(const start of [32400,39600]){
    expect(dry(start-1)).toBeUndefined();
    expect(dry(start)).toBe(start);
    expect(dry(start+2699)).toBe(start);
    expect(dry(start+2700)).toBeUndefined();
    for(const kind of ['snow','rain'] as const)expect(lessonStart(start,kind,0,0,0)).toBeUndefined();
    for(const [rain,wet,snow] of [[.1,0,0],[0,.3,0],[0,0,.2]])expect(lessonStart(start,'cloudy',rain,wet,snow)).toBeUndefined();
  }
});

test('pupils stay in bounds and separated throughout the lap, seeking restores the run',()=>{
  const root=new THREE.Group();
  root.name='Sunny / school';
  const {group,update}=createSchoolLesson(root);
  const seek=(t:number)=>update(t,'clear',0,0,0);
  expect(group.visible).toBe(false);
  seek(32400);
  const pupils=group.children.slice(1) as THREE.Mesh[];
  expect(pupils).toHaveLength(6);
  const initial=pupils.map(p=>p.position.clone());
  expect(new Set(pupils.map(p=>p.geometry)).size).toBe(2);
  expect(pupils[0].morphTargetInfluences).not.toEqual(pupils[2].morphTargetInfluences);
  for(let i=1;i<=200;i++){
    seek(32400+i/5);
    for(const [j,p] of pupils.entries()){
      if(Math.abs(p.position.x)>11||Math.abs(p.position.z)>6)throw Error('court boundary');
      for(const q of pupils.slice(0,j))if(p.position.distanceTo(q.position)<1)throw Error('overlap');
    }
  }
  update(32400,'rain',.6,.4,0);
  expect(group.visible).toBe(false);
  seek(32400);
  expect(group.visible).toBe(true);
  expect(pupils.map(p=>p.position)).toEqual(initial);
});
