import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createFilmPilot,pilotTrees} from './FilmPilot';
import {BLOCK_27,SUNNY_QUARTER} from './SunnyQuarterLayout';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {canPlaceSunnyCompleteTree} from './SunnyCompletion';
import {createRibbonBuilding,getRibbonPlan} from './RibbonBuilding';
import {pointSegmentDistance} from './CourtyardLayout';

test('pilot keeps the shared ribbon plan intact and the glazing behind the reveals',()=>{
  const plan=getRibbonPlan(BLOCK_27),before=JSON.stringify(plan);
  const a=createRibbonBuilding(BLOCK_27,createFilmPilot().facade);
  const b=createRibbonBuilding(BLOCK_27,createFilmPilot().facade);
  const glass=a.getObjectByName('27 / glass') as THREE.InstancedMesh;
  const openings=plan.openings.filter(o=>o.edgeId==='rear-0');
  expect(glass.count).toBe(openings.length);
  const m=new THREE.Matrix4();
  openings.forEach((o,i)=>{
    glass.getMatrixAt(i,m);
    expect(m.elements[12]).toBeCloseTo(o.along);
    expect(m.elements[13]).toBeCloseTo(o.y);
    if(o.kind==='window')expect(-m.elements[14]+m.elements[10]/2).toBeCloseTo(4.6375,5);
  });
  expect(glass.instanceColor!.array).toEqual((b.getObjectByName('27 / glass') as THREE.InstancedMesh).instanceColor!.array);
  expect(JSON.stringify(plan)).toBe(before);
  expect(createRibbonBuilding(BLOCK_27).getObjectByName('27 / glass')).toBeUndefined();
});

test('only 27 gets a replacement rear and both new trees clear estate routes',()=>{
  const {group}=createSunnyQuarterStudy(false,createFilmPilot());
  expect(group.getObjectsByProperty('name','27 / prefab').map(m=>m.parent?.name)).toEqual(['27']);
  for(const {x,z,r} of pilotTrees){
    expect(canPlaceSunnyCompleteTree(x,z,.25,r)).toBe(true);
    expect(group.userData.planting).toContainEqual({x,z,radius:.2,kind:'tree-trunk'});
  }
  for(const {x,z} of [...SUNNY_QUARTER.trees,...pilotTrees,...SUNNY_QUARTER.benches,...SUNNY_QUARTER.carSlots]){
    expect(pointSegmentDistance(x,z,[46.9,75],[59.1,62])).toBeGreaterThan(2);
  }
});
