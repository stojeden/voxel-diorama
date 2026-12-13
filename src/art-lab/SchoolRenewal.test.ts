import {expect,test} from 'vitest';
import * as THREE from 'three';
import {joinSchoolRoof,setSchoolTime,schoolCeramics} from './SchoolRenewal';
import {createSchoolBuilding,SCHOOL} from './SchoolStudy';
import {schoolDetail} from './SchoolDetail';

test('school dial at 07:50, noon and midnight',()=>{
  const dial=new THREE.Vector2();
  setSchoolTime(dial,7*3600+50*60);
  expect(dial.x).toBeCloseTo(235*Math.PI/180);
  expect(dial.y).toBeCloseTo(300*Math.PI/180);
  for(const time of [43200,86400]){
    setSchoolTime(dial,time);
    expect(dial.toArray()).toEqual([0,0]);
  }
});

test('roofs meet without overlap and wing retains overhang',()=>{
  const building=createSchoolBuilding(false);
  joinSchoolRoof(building);
  const roofs=building.getObjectByName('School / roof') as THREE.InstancedMesh;
  const edges=new Map<number,number[]>();
  const m=new THREE.Matrix4();
  for(let i=0;i<roofs.count;i++){
    roofs.getMatrixAt(i,m);
    const e=m.elements;
    edges.set(e[12],[e[14]-e[10]/2,e[14]+e[10]/2]);
  }
  expect(edges.get(SCHOOL.main.x)![1]).toBeCloseTo(edges.get(SCHOOL.wing.x)![0],5);
  expect(edges.get(SCHOOL.wing.x)![1]).toBeCloseTo(8.22);
});

test('added ceramics leave the main doorway accessible',()=>{
  schoolCeramics((x,y,z,w,h,d)=>{
    expect(Math.min(w,h,d)).toBeGreaterThan(0);
    if(y-h/2<2.6&&z+d/2> -7.65)expect(Math.abs(x+7)-w/2).toBeGreaterThanOrEqual(1.4);
  });
  schoolDetail((x,y,z,w,h,d)=>expect(Math.min(w,h,d)).toBeGreaterThan(0),true);
});
