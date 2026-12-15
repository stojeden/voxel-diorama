import {radians} from '../units.testing';
import {expect,test} from 'vitest';
import * as THREE from 'three';
import {courtyardGarden} from './CourtyardGarden';
import {pointInPolygon,pointSegmentDistance} from './CourtyardLayout';
import {quarterPavingPatches} from './QuarterStudy';
import {SUNNY_QUARTER,canPlantSunnyQuarter} from './SunnyQuarterLayout';

test('pilot keeps wind pivots and restores original foliage on removal',()=>{
  const root=new THREE.Group(),pivot=new THREE.Group();
  pivot.position.set(53,4,73);
  const geometry=new THREE.IcosahedronGeometry(),material=new THREE.MeshStandardMaterial();
  const crown=new THREE.InstancedMesh(geometry,material,1);
  crown.name='tree-crown';root.add(pivot);pivot.add(crown);
  const garden=courtyardGarden(root,20260722);
  expect(crown.parent).toBe(pivot);
  expect(crown.geometry).not.toBe(geometry);
  expect(crown.geometry.attributes.color.count).toBe(crown.geometry.attributes.position.count);
  garden.dispose();
  expect(crown.geometry).toBe(geometry);
  expect(crown.material).toBe(material);
  expect(root.children).toEqual([pivot]);
});

test.each([false,true])('planting leaves the shortcut and paving open, natural=%s',natural=>{
  const root=new THREE.Group(),garden=courtyardGarden(root,20260722,canPlantSunnyQuarter,natural);
  const patches=quarterPavingPatches(SUNNY_QUARTER).map(({points,id})=>{
    const box=new THREE.Box2();
    for(const [x,z] of points)box.expandByPoint(new THREE.Vector2(x,z));
    return {points,id,box};
  });
  const point=new THREE.Vector2(),matrix=new THREE.Matrix4();
  const batches=root.getObjectByName('27 / verge')!.children as THREE.InstancedMesh[];
  expect(batches).toHaveLength(4);
  for(const batch of batches){
    expect(batch.count).toBeGreaterThan(0);
    expect(batch.geometry.attributes.position.count).toBe(batch.geometry.attributes.color.count);
    let yard=0;
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix);
      const x=matrix.elements[12],z=matrix.elements[14];
      if(z<27)yard++;
      point.set(x,z);
      if(pointSegmentDistance(x,z,[46.9,75],[59.1,62])<1.37)throw Error('shortcut');
      for(const {points,id,box} of patches)
        if(box.containsPoint(point)&&pointInPolygon(x,z,points))throw Error(id+' '+x+','+z);
    }
    if(batches.indexOf(batch)>=2)expect(yard).toBe(batch.count);
  }
  garden.dispose();
});

test('privet detail follows the camera and leaves the original bushes intact',()=>{
  const root=new THREE.Group(),source=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(),new THREE.MeshStandardMaterial(),2);
  source.name='courtyard-hedge';
  for(let i=0;i<2;i++){
    source.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i*100,0,0));
    source.setColorAt(i,new THREE.Color(0x887744));
  }
  root.add(source);
  const garden=courtyardGarden(root,42,()=>false);
  const detail=root.getObjectByName('Garden / privet') as THREE.InstancedMesh;
  const move=(x:number)=>garden.update(0,{x:1,z:0,strength:0,bearing:radians(0)},new THREE.Vector3(x,1,0));
  move(0);
  expect(detail.count).toBe(1);
  move(50);
  expect(detail.visible).toBe(false);
  move(100);
  expect(detail.instanceMatrix.array[12]).toBe(100);
  expect(source.count).toBe(2);
  garden.dispose();
  expect(root.children).toEqual([source]);
});

test('the shadow pass uses the closed core, restoring the full spray for every colour pass',()=>{
  const root=new THREE.Group(),pivot=new THREE.Group();
  pivot.position.set(53,4,73);
  const crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(),new THREE.MeshStandardMaterial(),1);
  crown.name='tree-crown';crown.castShadow=true;root.add(pivot);pivot.add(crown);
  const {onBeforeShadow,onAfterShadow}=crown;
  const garden=courtyardGarden(root,42,undefined,true,true);
  const range=crown.geometry.drawRange,full={...range};
  const args=[] as unknown as Parameters<typeof crown.onBeforeShadow>;
  crown.onBeforeShadow(...args);
  expect(range.count).toBe(60);
  expect(crown.geometry.attributes.position.count).toBeGreaterThan(range.count);
  crown.onAfterShadow(...args);
  expect(range).toEqual(full);
  garden.dispose();
  expect(crown.onBeforeShadow).toBe(onBeforeShadow);
  expect(crown.onAfterShadow).toBe(onAfterShadow);
});

test('grass interpolates the covered MSAA sample in both shader stages and keeps close highlights',()=>{
  const root=new THREE.Group(),garden=courtyardGarden(root,42,undefined,true,true);
  const blade=root.getObjectByName('27 / verge')!.children[0] as THREE.InstancedMesh;
  const mat=blade.material as THREE.MeshStandardMaterial;
  const shader={...THREE.ShaderLib.standard,uniforms:{}} as Parameters<typeof mat.onBeforeCompile>[0];
  mat.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
  for(const source of [shader.vertexShader,shader.fragmentShader])
    expect(source).toContain('centroid varying vec4 vColor;');
  expect(shader.fragmentShader).toContain('smoothstep(12.,45.,vViewPosition.z)');
  expect(shader.fragmentShader).toContain('#include <opaque_fragment>');
  garden.dispose();
});
