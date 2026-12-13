import {test,expect} from 'vitest';
import * as THREE from 'three';
import {createSunnyCityboundBus} from './SunnyJourneyBus';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createFilmPilot} from './FilmPilot';
import {detailInfrastructure} from './InfrastructureDetail';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {SUNNY_TERMINAL} from './SunnyMarketHub';

test('citybound trailer follows the lane, survives clock seeks and exits before disappearing',()=>{
  const {group,update}=createSunnyCityboundBus(true,false);
  const trailer=group.getObjectByName('Bus / trailer')!;
  const door=trailer.getObjectByName('Bus / rear hinge 1')!;
  const corner=new THREE.Vector3();
  let bend=0;
  for(const leaving of [false,true])for(let i=0;i<=600;i++){
    update(leaving?1:i/600,1,leaving?i/600:0);
    group.updateMatrixWorld(true);
    bend=Math.max(bend,Math.abs(trailer.rotation.y));
    if((!leaving&&i===600)||(leaving&&i===0))expect(Math.abs(door.rotation.y)).toBeGreaterThan(1);
    else expect(Math.abs(door.rotation.y)).toBe(0);
    for(const x of [-7.64,-.5])for(const z of [-1.22,1.22]){
      corner.set(x,0,z).applyMatrix4(trailer.matrixWorld);
      expect(corner.z).toBeGreaterThan(251);
      expect(corner.z).toBeLessThan(259);
      if(leaving&&i===600)expect(corner.x).toBeLessThan(SUNNY_QUARTER.bounds.minX);
    }
  }
  expect(bend).toBeGreaterThan(.005);
  expect(bend).toBeLessThan(.12);
  update(.986,0);
  const yaw=trailer.rotation.y;
  update(1,0,.8);update(.986,0);
  expect(trailer.rotation.y).toBe(yaw);
});

test('the articulated terminal vehicle fits its bay and all boarding anchors face the platform',()=>{
  const pilot=createFilmPilot(true,true,true,true,true,true,true,true);
  const study=createSunnyQuarterStudy(false,pilot,true);
  const root=study.group,beacon=root.getObjectByName('Tower / obstruction lights')!;
  detailInfrastructure(root,pilot,false);
  expect(root.getObjectByName('Tower / obstruction lights')).toBe(beacon);
  const bus=root.getObjectByName('Transit / autobus 8 m — wzorzec skali')!;
  root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(bus,true);
  expect(bounds.min.z).toBeGreaterThan(SUNNY_TERMINAL.z-9);
  expect(bounds.max.z).toBeLessThan(SUNNY_TERMINAL.z+9);
  const pt=study.getWorldContract().transport.stops.find(s=>s.id==='PT')!;
  expect(pt.doors).toHaveLength(3);
  for(const d of pt.doors){
    expect(Math.abs(d.z-SUNNY_TERMINAL.z)+d.width/2).toBeLessThan(8);
    expect(d.x).toBeCloseTo(SUNNY_TERMINAL.x+SUNNY_TERMINAL.platformNear-.1225);
  }
  for(const name of ['Sunny / heating plant','Sunny / municipal rail station','Sunny / broadcast tower']){
    const mesh=root.getObjectByName('Industrial / '+name) as THREE.InstancedMesh;
    expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  }
});
