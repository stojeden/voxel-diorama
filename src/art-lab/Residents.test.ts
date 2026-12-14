import {expect,test} from 'vitest';
import * as THREE from 'three';
import {dressResidents} from './Residents';
import {batchSunnyServicePeople} from './SunnyQuarterServices';
import {createScalePeople} from './ScalePeople';
import {createWaitingPassengers} from './TransitStudy';
import {createRailStation,createRailTrain} from './RailStudy';

test('baked stop keeps its platform offset, seated passenger and footprint',()=>{
  const waiting=createWaitingPassengers();
  waiting.position.z=-3;
  const before=new THREE.Box3().setFromObject(waiting,true);
  const batch=batchSunnyServicePeople(waiting);
  expect(batch.userData.residentPoses.filter((p:{seated:boolean})=>p.seated)).toHaveLength(1);
  dressResidents(batch);
  const after=new THREE.Box3().setFromObject(batch,true);
  expect(after.min.y).toBeCloseTo(before.min.y,4);
  expect(after.getCenter(new THREE.Vector3()).z).toBeCloseTo(before.getCenter(new THREE.Vector3()).z,0);
  expect(batch.children).toHaveLength(1);
});

test('one opaque batch per platform group, no change to wheels or door anchors',()=>{
  const station=createRailStation(false);station.add(createRailTrain());
  const wheels=station.getObjectByName('Rail / wheels')!;
  const train=wheels.parent!,doors=train.userData.doors;
  dressResidents(station);
  expect(station.getObjectByName('Rail / wheels')).toBe(wheels);
  expect(train.userData.doors).toBe(doors);
  expect(station.getObjectByName('Rail / oczekujący')!.children).toHaveLength(1);
});

test('standing poses keep soles on the ground and breathing off the feet',()=>{
  const crowd=createScalePeople([{x:0,z:0,floorY:.75,heading:Math.PI}]);
  dressResidents(crowd);
  const mesh=crowd.children[0] as THREE.Mesh;
  const v=mesh.geometry.getAttribute('position'),b=mesh.geometry.getAttribute('breath');
  expect(new THREE.Box3().setFromObject(crowd,true).min.y).toBeCloseTo(.75,5);
  for(let i=0;i<v.count;i++)if(v.getY(i)<1.1)expect(b.getX(i)).toBe(0);
});

test('only the citybound stop has animated neck pivots, with a single crowd mesh',()=>{
  const root=new THREE.Group();
  const stops=['Sunny / main-road stop P0 citybound','Sunny / main-road stop P0'].map(name=>{
    const stop=new THREE.Group();stop.name=name;root.add(stop);
    const group=batchSunnyServicePeople(createWaitingPassengers());stop.add(group);
    return group;
  });
  dressResidents(root,true);
  const [city,other]=stops.map(group=>{
    expect(group.children).toHaveLength(1);
    return group.children[0] as THREE.Mesh;
  });
  expect(other.geometry.hasAttribute('neck')).toBe(false);
  const neck=city.geometry.getAttribute('neck'),position=city.geometry.getAttribute('position');
  expect(neck.count).toBe(position.count);
  const heads=new Set<string>();
  for(let i=0;i<neck.count;i++)if(neck.getW(i)!==0){
    if(position.getY(i)<1)throw new Error('Movement below neck');
    heads.add([neck.getX(i),neck.getZ(i)].join('/'));
  }
  expect(heads.size).toBe(5);
});
