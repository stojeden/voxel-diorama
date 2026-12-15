import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createShadowGrid,filterFacadeCasters,fitQuarterShadow,tuneQuarterShadowBias} from './QuarterShadow';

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

test.each([1024,2048])('the viewed surface keeps its subtexel phase at %i through sun and camera motion',size=>{
  const light=new THREE.DirectionalLight(),grid=createShadowGrid();
  light.shadow.mapSize.setScalar(size);
  const bounds=new THREE.Box3(new THREE.Vector3(-80,-.6,-100),new THREE.Vector3(610,66.205,275));
  const focus=new THREE.Vector3(71.65,11.85,22.1);
  const coords=(point:THREE.Vector3)=>point.clone().applyMatrix4(light.shadow.matrix).multiplyScalar(size);
  function fit(angle:number){
    light.position.set(Math.cos(angle),.5,Math.sin(angle)).add(light.target.position);
    fitQuarterShadow(light,bounds,3,grid,focus);
  }
  fit(0);
  for(let i=1;i<=180;i++){
    focus.x+=.1;
    const before=coords(focus);
    fit(i*.002);
    const delta=coords(focus).sub(before);
    for(const n of [delta.x,delta.y])expect(n).toBeCloseTo(Math.round(n),7);
    for(const corner of [bounds.min,bounds.max]){
      const point=coords(corner);
      for(const value of point.toArray())expect(value>0&&value<size).toBe(true);
    }
  }
  const building=new THREE.Vector3(140,12,60),old=coords(building);
  focus.set(280,5,157);
  fit(.36);
  expect(coords(building).distanceTo(old)).toBeLessThan(1e-7);
});

test('the depth filter only affects opaque fittings and restores their original state',()=>{
  const root=new THREE.Group(),paint=new THREE.MeshStandardMaterial(),box=new THREE.BoxGeometry();
  const meshes=['Estate / fittings','27 / prefab','27 / glass','continuous-body'].map(name=>{
    const mesh=new THREE.InstancedMesh(box,paint,1);
    mesh.name=name;mesh.castShadow=true;root.add(mesh);return mesh;
  });
  const restore=filterFacadeCasters(root);
  expect(meshes[0].customDepthMaterial).toBeInstanceOf(THREE.MeshDepthMaterial);
  expect(meshes[1].customDepthMaterial).toBe(meshes[0].customDepthMaterial);
  expect(meshes[2].customDepthMaterial).toBeUndefined();
  expect(meshes[3].customDepthMaterial).toBeUndefined();
  restore();
  for(const mesh of meshes){
    expect(mesh.customDepthMaterial).toBeUndefined();
    expect(mesh.material).toBe(paint);
  }
});

test.each([1024,2048])('district grid holds ground spacing and covers all corners through the day at %i',size=>{
  const light=new THREE.DirectionalLight(),grid=createShadowGrid(true);
  light.shadow.mapSize.setScalar(size);
  const bounds=new THREE.Box3(new THREE.Vector3(-80,-.6,-100),new THREE.Vector3(610,66.205,275));
  const focus=new THREE.Vector3(67,11,68);
  const point=new THREE.Vector3(289,11,-52);
  let previous:THREE.Vector3|undefined;
  const uv=(p:THREE.Vector3)=>p.clone().applyMatrix4(light.shadow.matrix);
  for(const [x,y,z] of [[.7,.65,.25],[.5,.75,.43],[0,.88,.47],[-.7,.65,.25],[-.9,.18,-.4],[-1,.001,-.6],[0,1,0]]){
    const dir=new THREE.Vector3(x,y,z).normalize();
    light.position.copy(light.target.position).addScaledVector(dir,100);
    fitQuarterShadow(light,bounds,3,grid,focus);
    for(const i of [bounds.min.x,bounds.max.x])for(const j of [bounds.min.y,bounds.max.y])for(const k of [bounds.min.z,bounds.max.z]){
      const corner=new THREE.Vector3(i,j,k),projected=uv(corner);
      for(const value of projected.toArray())expect(value>0&&value<1).toBe(true);
      const roundTrip=corner.clone().project(light.shadow.camera).unproject(light.shadow.camera);
      expect(roundTrip.distanceTo(corner)).toBeLessThan(1e-7);
    }
    const a=uv(focus),b=uv(focus.clone().addScaledVector(dir,50));
    expect(a.x).toBeCloseTo(b.x,9);
    expect(a.y).toBeCloseTo(b.y,9);
    if(y>=.65&&y<1){
      const offset=uv(point).sub(a);
      if(previous){
        expect(offset.x).toBeCloseTo(previous.x,9);
        expect(offset.y).toBeCloseTo(previous.y,9);
      }
      previous=offset;
    }
  }
});

test('fine shadows retain trunk depth, leave foreign depth materials alone and restore casters',()=>{
  const root=new THREE.Group();
  const meshes=['Grove / stems','Grove / edging','playground fence / green','Estate / fittings','Grove / stems'].map(name=>{
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial(),1);
    mesh.castShadow=true;mesh.name=name;root.add(mesh);return mesh;
  });
  const own=new THREE.MeshDepthMaterial();
  meshes[4].customDepthMaterial=own;
  const restore=filterFacadeCasters(root,true);
  expect(meshes.map(m=>m.castShadow)).toEqual([true,false,false,true,true]);
  expect(meshes[0].customDepthMaterial).toBeInstanceOf(THREE.MeshDepthMaterial);
  expect(meshes[0].customDepthMaterial).not.toBe(meshes[3].customDepthMaterial);
  expect(meshes[4].customDepthMaterial).toBe(own);
  restore();
  expect(meshes.every(m=>m.castShadow)).toBe(true);
  expect(meshes.slice(0,4).every(m=>!m.customDepthMaterial)).toBe(true);
  expect(meshes[4].customDepthMaterial).toBe(own);
});
