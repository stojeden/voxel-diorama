import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createQueueFigure,dressResidents} from './Residents';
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

test.each([true,'estate'] as const)('portrait poses keep one topology across steps, seating, gaze and rain (%s)',mode=>{
  const material=new THREE.MeshStandardMaterial();
  for(let style=0;style<6;style++){
    const actor=createQueueFigure(style,material,true,true,mode);
    const {geometry:g,morphTargetDictionary:targets}=actor.mesh;
    expect(g.getAttribute('textile').count).toBe(g.getAttribute('position').count);
    expect(targets!.umbrella).toBe(5);
    expect(targets!.glance).toBe(6);
    for(const key of ['position','normal'] as const){
      const base=g.getAttribute(key);
      for(const pose of g.morphAttributes[key]!){
        expect(pose.count).toBe(base.count);
        expect(pose.array.every(Number.isFinite)).toBe(true);
      }
    }
    for(let i=0;i<32;i++){
      actor.pose(i*.047,1,.25,true);
      const weights=actor.mesh.morphTargetInfluences!;
      expect(weights.every(w=>w>=0)).toBe(true);
      expect(weights.reduce((a,b)=>a+b,0)).toBeCloseTo(1);
    }
  }
});

test.each([true,'estate'] as const)('seated reader retains a single batch and a ground contact (%s)',mode=>{
  const group=batchSunnyServicePeople(createWaitingPassengers());
  const before=new THREE.Box3().setFromObject(group,true);
  dressResidents(group,true,false,undefined,mode);
  const batch=group.children[0] as THREE.Mesh;
  expect(group.children).toHaveLength(1);
  expect(batch.children.map(c=>c.name)).toEqual(['Residents / contact']);
  expect(new THREE.Box3().setFromObject(group,true).min.y).toBeCloseTo(before.min.y,4);
});

test.each(['conversation','painted','estate'] as const)('expressions and umbrella preserve face, arm and bag topology in %s',activity=>{
  for(const style of [0,4]){
    const actor=createQueueFigure(style,new THREE.MeshStandardMaterial(),true,false,activity==='estate'?'estate':true,activity==='estate'?'painted':activity);
    const mesh=actor.mesh;
    const g=mesh.geometry;
    expect(g.getAttribute('textile').count).toBe(g.attributes.position.count);
    expect(g.index!.array.every(i=>i<g.attributes.position.count)).toBe(true);
    for(const target of g.morphAttributes.position!)expect(target.count).toBe(g.attributes.position.count);
    for(const name of ['blink','nod','speak','gesture','umbrella']){
      const index=mesh.morphTargetDictionary![name];
      const pose=g.morphAttributes.position![index];
      expect(pose.count).toBe(g.attributes.position.count);
      expect(pose.array.every(Number.isFinite)).toBe(true);
      expect(pose.array.some((v,i)=>Math.abs(v-g.attributes.position.array[i])>.001)).toBe(true);
    }
  }
});

test('school pupils and coach share valid running poses in the estate style',()=>{
  for(const style of [0,2,4]){
    const {mesh}=createQueueFigure(style,new THREE.MeshStandardMaterial(),false,false,'estate','lesson');
    for(const attr of mesh.geometry.morphAttributes.position!){
      expect(attr.count).toBe(mesh.geometry.attributes.position.count);
      expect(attr.array.every(Number.isFinite)).toBe(true);
    }
  }
});
