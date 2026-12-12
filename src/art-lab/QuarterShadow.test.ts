import {expect,test} from 'vitest';
import * as THREE from 'three';
import {fitQuarterShadow,tuneQuarterShadowBias} from './QuarterShadow';

test.each([
  [-80,195,-100,155,36],[-260,430,-240,220,36],[-80,610,-100,275,66.205],
])('quarter shadow covers all corners without increasing resolution (%s)',(minX,maxX,minZ,maxZ,maxY)=>{
  const light=new THREE.DirectionalLight();
  light.position.set(-85,140,95);light.target.position.set(0,0,-15);
  light.shadow.mapSize.set(2048,2048);
  const direction=light.position.clone().sub(light.target.position).normalize();
  const bounds=new THREE.Box3(new THREE.Vector3(minX,-.6,minZ),new THREE.Vector3(maxX,maxY,maxZ));
  fitQuarterShadow(light,bounds);
  expect(light.position.clone().sub(light.target.position).normalize().distanceTo(direction)).toBeLessThan(1e-10);
  expect(light.shadow.mapSize.toArray()).toEqual([2048,2048]);
  for(const x of [minX,maxX])for(const y of [-.6,maxY])for(const z of [minZ,maxZ]){
    const ndc=new THREE.Vector3(x,y,z).project(light.shadow.camera);
    for(const value of ndc.toArray())expect(Math.abs(value)).toBeLessThan(1);
  }
  expect(light.shadow.camera.near).toBeGreaterThan(0);
  expect(light.shadow.camera.far).toBeGreaterThan(light.shadow.camera.near);
  expect(light.shadow.bias*(light.shadow.camera.far-light.shadow.camera.near)).toBeCloseTo(-.002,10);
  const texel=Math.max((light.shadow.camera.right-light.shadow.camera.left)/2048,(light.shadow.camera.top-light.shadow.camera.bottom)/2048);
  expect(light.shadow.normalBias).toBeCloseTo(Math.max(.025,texel*.5));expect(light.shadow.radius).toBe(1);
  light.shadow.mapSize.setScalar(1024);tuneQuarterShadowBias(light);
  expect(light.shadow.normalBias).toBeCloseTo(Math.max(.025,texel));
});
