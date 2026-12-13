import {BASEMENT_HEIGHT} from './RaisedGroundFloor';
import {createFamilyBuilding} from './BuildingFamily';
import {createRibbonBuilding} from './RibbonBuilding';
import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createFilmPilot} from './FilmPilot';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {BLOCK_27,SUNNY_QUARTER} from './SunnyQuarterLayout';
import {estateCars} from './EstateCars';

test('C7 covers the estate while retaining the pilot at 27 and the C6 comparison',()=>{
  const previous=createFilmPilot(true,true,true,true,true,true);
  expect(previous.fittings?.('19')).toBeUndefined();
  const pilot=createFilmPilot(true,true,true,true,true,true,true);
  const scene=createSunnyQuarterStudy(false,pilot).group;
  const buildings=scene.getObjectByName('Quarter / static architecture')!;
  expect(SUNNY_QUARTER.buildings).toHaveLength(27);
  for(const {id} of SUNNY_QUARTER.buildings){
    const block=buildings.getObjectByName(id)!;
    for(const layer of id==='27'?['27 / prefab','27 / glass']:['Estate / fittings','Estate / glass']){
      const mesh=block.getObjectByName(layer) as THREE.InstancedMesh;
      expect(mesh.count).toBeGreaterThan(0);
      expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    }
  }
  expect(scene.getObjectByName('Słoneczne / benches and shop')).toBeDefined();
  expect(scene.getObjectByName('Słoneczne / painted numbers')).toBeUndefined();
});

test('both car bodies and their trim stay in the original parking slots',()=>{
  const slots=SUNNY_QUARTER.carSlots.filter((_,i)=>i%2===0);
  const cars=estateCars(slots);
  expect(cars.children).toHaveLength(4);
  const parked:string[]=[];
  for(const kind of ['Hatchback','Sedan']){
    const mesh=cars.getObjectByName(kind+' / paint') as THREE.InstancedMesh;
    const trim=cars.getObjectByName(kind+' / fittings') as THREE.InstancedMesh;
    expect(mesh.instanceMatrix.array).toEqual(trim.instanceMatrix.array);
    const m=new THREE.Matrix4();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      parked.push([m.elements[12],m.elements[14]].join());
    }
  }
  expect(parked.sort()).toEqual(slots.map(s=>[Math.fround(s.x),Math.fround(s.z)].join()).sort());
});

test('C7.1 retains the pilot rear and lights while upgrading the other sides of 27',()=>{
  const base=createFilmPilot(true,true,true,true,true,true,true);
  const next=createFilmPilot(true,true,true,true,true,true,true,true);
  const original=createRibbonBuilding(BLOCK_27,base.facade,base.fittings?.('27'),BASEMENT_HEIGHT);
  const result=createRibbonBuilding(BLOCK_27,next.facade,next.fittings?.('27'),BASEMENT_HEIGHT);
  for(const name of ['27 / prefab','27 / glass']){
    const layers=result.getObjectsByProperty('name',name) as THREE.InstancedMesh[];
    expect(layers).toHaveLength(1);
    expect(layers[0].instanceMatrix.array).toEqual((original.getObjectByName(name) as THREE.InstancedMesh).instanceMatrix.array);
    expect(layers[0].position.y).toBe(BASEMENT_HEIGHT);
  }
  expect(result.getObjectByName('Estate / fittings')).toBeDefined();
  expect(result.userData.extraGlazing.some((pane:{edgeId:string})=>pane.edgeId==='rear-0')).toBe(false);
  expect(result.getObjectByName('ribbon fittings / glass')).toBeUndefined();
});

test('C7.1 keeps canopies at street level with and without a cellar',()=>{
  for(const raised of [false,true]){
    const pilot=createFilmPilot(true,true,raised,true,true,true,true,true);
    const lift=raised?BASEMENT_HEIGHT:0;
    for(const id of ['19','27']){
      const b=SUNNY_QUARTER.buildings.find(b=>b.id===id)!;
      const model=b.kind==='family'?createFamilyBuilding(b.variant,pilot.fittings?.(id),lift):
        createRibbonBuilding(b.variant,pilot.facade,pilot.fittings?.(id),lift);
      const mesh=model.getObjectByName('Estate / fittings') as THREE.InstancedMesh;
      const m=new THREE.Matrix4(),v=new THREE.Vector3();
      let count=0;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m);
        v.setFromMatrixScale(m);
        if(Math.abs(v.x-2.04)<.001&&Math.abs(v.y-.235)<.001){
          expect(m.elements[13]+mesh.position.y).toBeCloseTo(model.userData.addressMount.height);
          count++;
        }
      }
      expect(count).toBe(id==='19'?3:5);
    }
  }
});
