import {expect,test} from 'vitest';
import * as THREE from 'three';
import {curbRuns,streetEdges,streetFinish} from './StreetFinish';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {createFilmPilot} from './FilmPilot';
import {bindSunnyEnvironmentSurfaces} from './SunnyEnvironmentSurfaces';

test('U4 crossings and parking entrances keep their full clear width',()=>{
  const runs=curbRuns();
  expect(new Set(runs.map(r=>r.z))).toEqual(new Set([42,48,82.25,87.75]));
  for(const {start,end,z} of runs){
    expect(end).toBeGreaterThan(start);
    for(const c of SUNNY_QUARTER.crossings.filter(c=>Math.abs(c.z-z)<=c.length/2)){
      expect(end<=c.x-c.width/2-.099||start>=c.x+c.width/2+.099).toBe(true);
    }
    for(const row of SUNNY_QUARTER.parking.filter(r=>Math.abs(z-r.z)<=r.depth/2)){
      expect(end<=row.x-row.width/2-.099||start>=row.x+row.width/2+.099).toBe(true);
    }
  }
});

test('one repeatable solid batch sits above the terrain and below the axle',()=>{
  const edges=streetEdges(),again=streetEdges();
  edges.computeBoundingBox();
  expect(edges.count).toBeGreaterThan(300);
  expect(edges.boundingBox!.min.y).toBeGreaterThan(0);
  expect(edges.boundingBox!.max.y).toBeLessThan(.2);
  expect(edges.instanceMatrix.array).toEqual(again.instanceMatrix.array);
});

test('C6 weather covers the street grain, leaving grass, sand and C5 intact',()=>{
  expect(streetFinish(0xc9b98e)).toBe('');
  for(const streets of [false,true]){
    const pilot=createFilmPilot(true,true,true,true,true,streets);
    const root=new THREE.Group(),paving=new THREE.Group();
    root.userData.planting=[];
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshStandardMaterial());
    ground.name='Quarter / continuous ground';
    paving.name='Quarter / disjoint paving';
    const meshes=[0x777e78,0xd5cbb0,0x909082].map(color=>new THREE.Mesh(ground.geometry,new THREE.MeshStandardMaterial({color})));
    paving.add(...meshes);root.add(ground,paving);
    pilot.dressYard(root,()=>false);
    const surfaces=bindSunnyEnvironmentSurfaces(root,pilot.grove!.grass.turf.value);
    expect(new Set(meshes.map(m=>m.material.customProgramCacheKey())).size).toBe(streets?3:1);
    for(const {material} of meshes){
      const shader={uniforms:{},vertexShader:'',fragmentShader:'#include <color_fragment>\n#include <opaque_fragment>'} as Parameters<typeof material.onBeforeCompile>[0];
      material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
      expect(shader.fragmentShader.includes('zone6')).toBe(streets);
      expect(shader.fragmentShader.indexOf('zone6')).toBeLessThan(shader.fragmentShader.indexOf('uSunnySnow * vSunnyUp'));
      expect(shader.fragmentShader).toContain('wetPatch');
    }
    surfaces.dispose();pilot.grove?.dispose();
  }
});
