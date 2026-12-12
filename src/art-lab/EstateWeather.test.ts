import * as THREE from 'three';
import {expect,test} from 'vitest';
import {estateSurface,weatherViews} from './EstateWeather';
import {SUNNY_WATERS} from './SunnyLandscape';
import {bindSunnyEnvironmentSurfaces} from './SunnyEnvironmentSurfaces';
import type {Radians} from '../units';

test('both water views look west in the morning and stay outside the shoreline',()=>{
  const views=weatherViews();
  for(const [i,w] of SUNNY_WATERS.entries()){
    const [eye,target]=views[i+2];
    expect(eye[0]).toBeGreaterThan(w.x+w.rx);
    expect(target[0]).toBe(w.x);
    expect(target[2]).toBe(w.z);
  }
});

test('puddles reuse the surface pass and its clock, leaving dry walls alone',()=>{
  const root=new THREE.Group(),paving=new THREE.Group();
  paving.name='Quarter / disjoint paving';root.add(paving);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshStandardMaterial());
  paving.add(road);
  expect(estateSurface(road)).toBe('paving');
  expect(estateSurface(root)).toBeNull();
  const noise=new THREE.Texture(),original=road.material;
  const surfaces=bindSunnyEnvironmentSurfaces(root,noise);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <opaque_fragment>'} as unknown as Parameters<typeof road.material.onBeforeCompile>[0];
  road.material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
  expect(shader.uniforms.weatherNoise.value).toBe(noise);
  expect(shader.fragmentShader).toContain('wetPatch');
  const wind={strength:0,x:1,z:0,bearing:0 as Radians};
  surfaces.update(0,4,wind,1,.75);
  expect(shader.uniforms.weatherState.value.y).toBe(.75);
  surfaces.update(0,18,wind,.45,0);
  expect(shader.uniforms.weatherState.value.y).toBe(0);
  expect(shader.uniforms.uSunnyWet.value).toBe(.45);
  surfaces.update(0,90,wind,0,0);
  expect(shader.uniforms.uSunnyWet.value).toBe(0);
  surfaces.dispose();expect(road.material).toBe(original);
});
