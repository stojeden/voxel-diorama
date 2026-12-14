import {createFilmPilot} from './FilmPilot';
import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createUmbrellas,rainShelter} from './SunnyUmbrellas';
import {createYardLife} from './SunnyYardLife';

test('cover respects rotated and translated shelters, entrances, roofs and both gallery levels',()=>{
  const pilot=createFilmPilot(true,true,true,true,true,true,true,true,true);
  const study=createSunnyQuarterStudy(false,pilot,true,true,true),world=study.getWorldContract();
  const sheltered=rainShelter(study.group,world);
  for(const stop of world.transport.stops){
    for(const p of stop.waiting)expect(sheltered(p.x,p.y,p.z),stop.id+' '+p.x+', '+p.z).toBe(true);
  }
  expect(sheltered(208.8,.18,250.6)).toBe(false);
  expect(sheltered(223,.045,228)).toBe(true);
  expect(sheltered(223,3.72,228)).toBe(false);
  expect(sheltered(247,.045,228)).toBe(true);
  expect(sheltered(313,.12,119)).toBe(true);
  for(const e of world.entrances.filter(e=>e.id==='21/entry-6'||e.id==='21/entry-7')){
    const [nx,nz]=e.normal;
    expect(sheltered(e.x+nx,e.y,e.z+nz)).toBe(true);
    expect(sheltered(e.x+2*nx,e.y,e.z+2*nz)).toBe(false);
  }
  const yard=createYardLife(study.group,world),gear=createUmbrellas(study.group,world);
  const [a,b]=yard.actors;
  yard.actors.forEach((m,i)=>gear.moving(m,i));
  const umbrellas=gear.finish();
  umbrellas.update(0,0,.05);
  expect(umbrellas.count()).toBe(0);
  umbrellas.update(1,.01,.05);
  expect(a.morphTargetInfluences![5]).toBeGreaterThan(0);
  expect(a.morphTargetInfluences![5]).toBeLessThan(1);
  const batch=study.group.getObjectByName('Rain / umbrellas') as THREE.InstancedMesh;
  expect(batch.morphTexture!.image.height).toBe(2);
  let min=Infinity;
  for(let i=0;i<1200;i++){
    const t=i*.05;
    yard.update(t);
    min=Math.min(min,a.position.distanceTo(b.position));
    umbrellas.update(1,t,.05);
    if(i===600)expect(umbrellas.count()).toBe(0);
  }
  expect(min).toBeCloseTo(1.62,3);
  expect(umbrellas.count()).toBe(2);
  expect(a.morphTargetInfluences![5]).toBe(1);
  a.position.set(208,.18,249);
  umbrellas.update(1,60,.05);
  expect(umbrellas.count()).toBe(1);
  expect(a.morphTargetInfluences![5]).toBe(0);
  for(let i=1;i<=10;i++)umbrellas.update(0,60+i*.05,.05);
  expect(umbrellas.count()).toBe(0);
  expect(b.morphTargetInfluences![5]).toBe(0);
},15000);
