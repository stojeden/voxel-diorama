import * as THREE from 'three';
import {expect,test} from 'vitest';
import {createEstateFacades,household,infillBays} from './EstateFacades';
import {getRibbonPlan,createRibbonBuilding} from './RibbonBuilding';
import {getFamilyPlan,createFamilyBuilding} from './BuildingFamily';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {createFilmPilot} from './FilmPilot';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createSunnyEnvironmentLighting} from './SunnyEnvironmentLighting';

const fit=createEstateFacades({value:new THREE.Vector4()});
const sample=SUNNY_QUARTER.buildings.filter(b=>fit(b.id));
test('only the three P2 addresses receive new fittings',()=>{
  expect(sample.map(b=>b.id)).toEqual(['21','11','6']);
  expect(createFilmPilot().fittings).toBeUndefined();
});

test.each(sample)('additional bays at $id leave reveals, doors and returns clear',b=>{
  const plan=b.kind==='ribbon'?getRibbonPlan(b.variant):getFamilyPlan(b.variant);
  for(const e of plan.edges){
    const fill=infillBays(plan,e);
    for(const {x,w} of fill){
      expect(Math.min(x,e.length-x)-w/2).toBeGreaterThan(.36);
      for(const entry of plan.entrances.filter(a=>a.edgeId===e.id)){
        expect(Math.abs(entry.along-x)-w/2).toBeGreaterThan(1.24);
      }
      const openings=plan.openings.filter(o=>o.edgeId===e.id);
      const gap=Math.min(...openings.map(o=>Math.abs(o.along-x)-(w+o.width)/2));
      expect(gap).toBeGreaterThan(.31);
    }
    if(b.id==='21'&&e.role!=='end'){
      const centers=plan.openings.filter(o=>o.edgeId===e.id&&o.y>=3&&o.y<6).map(o=>o.along);
      const row=[0,...centers,...fill.map(f=>f.x),e.length].sort((a,b)=>a-b);
      expect(Math.max(...row.slice(1).map((x,i)=>x-row[i]))).toBeLessThan(3.6);
    }
  }
});

test.each(sample)('fittings for $id repeat without altering shared plans',b=>{
  const plan=b.kind==='ribbon'?getRibbonPlan(b.variant):getFamilyPlan(b.variant);
  const saved=JSON.stringify(plan);
  const build=()=>b.kind==='ribbon'?createRibbonBuilding(b.variant,undefined,fit(b.id)):createFamilyBuilding(b.variant,fit(b.id));
  const a=build(),other=build();
  for(const name of ['Estate / fittings','Estate / glass']){
    const mesh=a.getObjectByName(name) as THREE.InstancedMesh;
    const repeat=other.getObjectByName(name) as THREE.InstancedMesh;
    expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    expect(mesh.instanceColor!.array.every((v,i)=>v===repeat.instanceColor!.array[i])).toBe(true);
    expect(mesh.instanceMatrix.array.every((v,i)=>v===repeat.instanceMatrix.array[i])).toBe(true);
  }
  expect(JSON.stringify(plan)).toBe(saved);
});

test('households are keyed to the address rather than iteration order',()=>{
  const keys=['11','6','21'];
  const draw=(id:string)=>household(id,'edge-0',2.45,3,'linen');
  const first=keys.map(draw);
  expect(new Set(first).size).toBe(3);
  expect([...keys].reverse().map(draw).reverse()).toEqual(first);
});

test('new glazing participates in the existing lighting rig',()=>{
  const root=createSunnyQuarterStudy(false,createFilmPilot(true)).group;
  const rig=createSunnyEnvironmentLighting(root);
  const sources=root.getObjectsByProperty('name','Estate / glass');
  expect(sources).toHaveLength(3);
  const m=new THREE.Matrix4(),v=new THREE.Vector3();
  const centers=new Set<string>();
  const key=(v:THREE.Vector3)=>v.toArray().map(x=>x.toFixed(2)).join('/');
  for(const mesh of rig.windowMeshes)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);centers.add(key(v.setFromMatrixPosition(m)));
  }
  for(const mesh of sources){
    const building=mesh.parent!;
    const extra=building.userData.extraGlazing;
    let lit=0;
    for(const p of extra){
      const edge=building.userData.plan.edges.find((e:{id:string})=>e.id===p.edgeId);
      const lift=p.d/2+.004;
      v.set(p.x+edge.normal[0]*lift,p.y,p.z+edge.normal[1]*lift).applyMatrix4(building.matrixWorld);
      if(centers.has(key(v)))lit++;
    }
    expect(lit).toBeGreaterThan(0);
    expect(lit).toBeLessThan(extra.length);
  }
  rig.dispose();
});

test.each(sample)('oriented shadow edges follow the exterior of $id, including mitres',b=>{
  const build=createEstateFacades({value:new THREE.Vector4()},undefined,undefined,true)(b.id);
  const group=b.kind==='ribbon'?createRibbonBuilding(b.variant,undefined,build):createFamilyBuilding(b.variant,build);
  const plan=b.kind==='ribbon'?getRibbonPlan(b.variant):getFamilyPlan(b.variant);
  for(const name of ['Estate / fittings','Estate / glass']){
    const mesh=group.getObjectByName(name) as THREE.InstancedMesh;
    const attr=mesh.geometry.getAttribute('wallEdge');
    expect(attr.count).toBe(mesh.count);
    const seen=new Set<string>();
    for(let i=0;i<mesh.count;i++){
      const u=attr.getX(i)/256,v=attr.getY(i)/256,x=attr.getZ(i)/256,z=attr.getW(i)/256;
      if(u===x&&v===z)continue;
      const edge=plan.edges.find(e=>
        Math.hypot((u+x)-(e.from[0]+e.to[0]),(v+z)-(e.from[1]+e.to[1]))<.01&&
        (z-v)*e.normal[0]-(x-u)*e.normal[1]>e.length-.01);
      if(!edge)throw Error('Incorrect orientation at '+i);
      seen.add(edge.id);
    }
    expect(seen.size).toBeGreaterThan(1);
  }
});
