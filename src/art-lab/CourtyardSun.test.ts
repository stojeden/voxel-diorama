import {expect,test} from 'vitest';
import * as THREE from 'three';
import {bindCourtyardSun,courtyardWeight} from './CourtyardSun';

test('clear morning crosses smoothly into stock night, storms and eclipse',()=>{
  expect(courtyardWeight(.574,.12,0)).toBe(1);
  for(const [alt,cloud,eclipse] of [[-.1,.12,0],[.57,.92,0],[.57,.12,1]])
    expect(courtyardWeight(alt,cloud,eclipse)).toBe(0);
  expect(courtyardWeight(.57,.48,0)).toBeGreaterThan(0);
  expect(courtyardWeight(.57,.48,0)).toBeLessThan(1);
});

test('one shared finish retains its weather hook and restores its original key',()=>{
  const mat=new THREE.MeshStandardMaterial();
  const base=(shader:Parameters<typeof mat.onBeforeCompile>[0])=>{shader.uniforms.rain={value:1};};
  mat.onBeforeCompile=base;
  const key=mat.customProgramCacheKey();
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),[mat,mat]);
  const study=bindCourtyardSun(mesh,new THREE.Texture());
  const shader={uniforms:{},fragmentShader:'#include <lights_fragment_end>'} as Parameters<typeof mat.onBeforeCompile>[0];
  mat.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
  expect(shader.fragmentShader.match(/uniform vec4 cSun/g)).toHaveLength(1);
  expect(shader.uniforms.rain.value).toBe(1);
  study.update(new THREE.Vector3(.8,.574,.09),.12,0,0);
  expect(shader.uniforms.cSun.value.w).toBe(1);
  study.dispose();
  expect(mat.onBeforeCompile).toBe(base);
  expect(mat.customProgramCacheKey()).toBe(key);
});

test('glass, concrete and foliage use distinct programs with the same moving light',()=>{
  const group=new THREE.Group();
  const objects=['27 / glass','27 / prefab','tree-crown'].map(name=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
    mesh.name=name;group.add(mesh);return mesh;
  });
  const study=bindCourtyardSun(group,new THREE.Texture());
  const shaders=objects.map(({material})=>{
    const shader={uniforms:{},fragmentShader:'#include <lights_fragment_end>'} as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
    return shader;
  });
  expect(new Set(objects.map(o=>o.material.customProgramCacheKey())).size).toBe(3);
  const sun=new THREE.Vector3(.8,.574,.09);
  study.update(sun,.12,0,10);
  const wind=shaders[0].uniforms.cWind.value.clone();
  study.update(sun,.92,0,10);
  shaders.forEach((s,i)=>{
    expect(s.fragmentShader).toContain('#define COURTYARD_'+['PANE','SLAB','LEAVES'][i]);
    expect(s.uniforms.cWind.value).toEqual(wind);
    expect(s.uniforms.cSun.value.w).toBe(0);
  });
  study.update(sun,.12,0,11);
  expect(shaders[0].uniforms.cWind.value).not.toEqual(wind);
  study.dispose();
});

test('low sun redistributes existing taps, with a wider kernel only on crowns and ground in the tree pilot',()=>{
  const root=new THREE.Group(),paving=new THREE.Group();
  paving.name='Quarter / disjoint paving';
  root.add(paving);
  const materials=['tree-crown','Quarter / continuous ground','walk','27 / prefab','27 / glass'].map(name=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
    mesh.name=name;
    (name==='walk'?paving:root).add(mesh);
    return mesh.material;
  });
  const capture=(enabled:boolean)=>{
    const study=bindCourtyardSun(root,new THREE.Texture(),new THREE.DataTexture(),undefined,true,false,'district',enabled);
    const taps=materials.map(material=>{
      const shader={uniforms:{},vertexShader:'#include <shadowmap_vertex>',fragmentShader:'#include <shadowmap_pars_fragment>'} as Parameters<typeof material.onBeforeCompile>[0];
      material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
      expect(shader.fragmentShader).toContain('smoothstep(.15,.55,cSun.y)');
      return (shader.fragmentShader.match(/texture\(\s*shadowMap,\s*vec3\(shadowCoord.xy\+/g)??[]).length;
    });
    study.dispose();
    return taps;
  };
  expect(capture(true)).toEqual([16,16,16,9,9]);
  expect(capture(false)).toEqual([9,9,9,9,9]);
});

test('garden pilot extends the canopy kernel to flower and branch receivers only',()=>{
  const root=new THREE.Group();
  const meshes=['Grove / flowers','tree-branches','Estate / glass'].map(name=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
    mesh.name=name;root.add(mesh);return mesh;
  });
  const study=bindCourtyardSun(root,new THREE.Texture(),undefined,undefined,true,true,'district','garden');
  expect(meshes.map(m=>m.material.customProgramCacheKey().includes('|foliage'))).toEqual([true,true,false]);
  study.dispose();
});
