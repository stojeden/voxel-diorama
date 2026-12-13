import {createSunnyWorldContract} from './SunnyWorldContract';
import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createFilmPilot} from './FilmPilot';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {detailServices} from './ServiceDetail';
import {getArtMaterials} from './ArtMaterials';
import {bindSunnyEnvironmentSurfaces} from './SunnyEnvironmentSurfaces';

test('six sites share detail geometry without altering access, transparent windows or the global palette',()=>{
  const pilot=createFilmPilot(true,true,true,true,true,true,true,true);
  const scene=createSunnyQuarterStudy(false,pilot);
  const root=scene.group;
  const school=root.getObjectByName('School / glassLight') as THREE.InstancedMesh;
  const before=school.material;
  const entrances=scene.getWorldContract().entrances;
  expect(root.getObjectByName('Services / Sunny / school')).toBeUndefined();
  detailServices(root,pilot,false);
  const batches:THREE.InstancedMesh[]=[];
  root.traverse(o=>{if(o instanceof THREE.InstancedMesh&&o.name.startsWith('Services / '))batches.push(o);});
  expect(batches).toHaveLength(6);
  expect(new Set(batches.map(b=>b.geometry)).size).toBe(1);
  expect(new Set(batches.map(b=>b.material)).size).toBe(1);
  for(const batch of batches){
    expect(batch.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    const m=new THREE.Matrix4();
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,m);
      expect(m.determinant()).toBeGreaterThan(0);
    }
  }
  expect(before).toBe(getArtMaterials().glassLight);
  expect(school.material).not.toBe(before);
  for(const name of ['Market / glazing','Pawilon / clear/box','ĆMA / clear/box','shop / clearGlass']){
    const mesh=root.getObjectByName(name) as THREE.Mesh;
    expect((mesh.material as THREE.Material).transparent).toBe(true);
  }
  expect(createSunnyWorldContract(root).entrances).toEqual(entrances);
  const weather=bindSunnyEnvironmentSurfaces(root,pilot.grove!.grass.turf.value);
  const paving=root.getObjectByName('Quarter / disjoint paving')!.children as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[];
  const court=paving.find(m=>m.material.color.equals(getArtMaterials().green.color))!;
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>\n#include <opaque_fragment>'} as unknown as Parameters<typeof court.material.onBeforeCompile>[0];
  court.material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
  expect(shader.fragmentShader.indexOf('vec2 courtUV')).toBeGreaterThan(0);
  expect(shader.fragmentShader.indexOf('vec2 courtUV')).toBeLessThan(shader.fragmentShader.indexOf('diffuseColor.rgb = mix(diffuseColor.rgb'));
  weather.dispose();
});
