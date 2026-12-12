import * as THREE from 'three';
import {describe,expect,test,vi} from 'vitest';
import {bindSunnyEnvironmentSurfaces} from './SunnyEnvironmentSurfaces';
import {getArtMaterials} from './ArtMaterials';
import type {Radians} from '../units';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createSunnyEnvironmentLighting} from './SunnyEnvironmentLighting';

const breeze=(x:number,z:number,strength:number)=>({x,z,strength,bearing:Math.atan2(z,x) as Radians});
const calm=breeze(1,0,0);
function mesh(material:THREE.MeshStandardMaterial,name='wall'){
  const item=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),material);item.name=name;return item;
}
function shader(){return {uniforms:{},vertexShader:'#include <defaultnormal_vertex>',fragmentShader:'#include <color_fragment>\n#include <roughnessmap_fragment>'} as unknown as Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0];}

describe('Sunny per-world environmental surface adapter',()=>{
  test('clones ordinary shared materials once per world and restores originals',()=>{
    const material=new THREE.MeshStandardMaterial({color:0x887766}),before=material.color.clone();
    const root=new THREE.Group(),a=mesh(material),b=mesh(material);root.add(a,b);
    const binding=bindSunnyEnvironmentSurfaces(root);
    expect(binding.materialCount).toBe(1);
    expect(a.material).not.toBe(material);expect(a.material).toBe(b.material);
    expect(material.color.equals(before)).toBe(true);expect(material.emissiveIntensity).toBe(1);
    const dispose=vi.spyOn(a.material as THREE.MeshStandardMaterial,'dispose');binding.dispose();
    expect(a.material).toBe(material);expect(b.material).toBe(material);expect(dispose).toHaveBeenCalledOnce();
  });
  test('snow patches the normal-facing surface with one shared uniform, preserving original compile hook',()=>{
    const original=new THREE.MeshStandardMaterial({color:0xbba988}),callback=vi.fn();original.onBeforeCompile=callback;
    const root=new THREE.Group(),a=mesh(original);root.add(a);const binding=bindSunnyEnvironmentSurfaces(root),compiled=shader();
    const clone=a.material as THREE.MeshStandardMaterial;clone.onBeforeCompile(compiled,{} as THREE.WebGLRenderer);
    expect(callback).toHaveBeenCalledOnce();expect(compiled.uniforms.uSunnySnow).toBe(binding.snow);
    expect(compiled.vertexShader).toContain('vSunnyUp');expect(compiled.vertexShader).toContain('inverseTransformDirection');
    expect(compiled.fragmentShader).toContain('uSunnySnow * vSunnyUp');
    expect(compiled.fragmentShader).toContain('uSunnyWet');
    expect(compiled.fragmentShader).toContain('roughnessFactor = mix');
    binding.update(0,0,calm,2);expect(compiled.uniforms.uSunnyWet.value).toBe(1);
    binding.update(0,0,calm,-1);expect(compiled.uniforms.uSunnyWet.value).toBe(0);
    binding.update(2,0,calm);expect(binding.snow.value).toBe(1);
    binding.update(-1,0,calm);expect(binding.snow.value).toBe(0);
    expect(clone.customProgramCacheKey()).toContain('sunny-snow-v1');binding.dispose();
  });
  test('never changes glazed panes, transparent materials, luminous fixtures or population',()=>{
    const palette=getArtMaterials(),root=new THREE.Group();
    const glass=mesh(palette.glass,'quarter / glass'),glassLight=mesh(palette.glassLight,'quarter / glassLight');
    const transparentMaterial=new THREE.MeshStandardMaterial({transparent:true,opacity:.5}),clear=mesh(transparentMaterial);
    const lampMaterial=new THREE.MeshStandardMaterial({emissive:0xffaa00,emissiveIntensity:1}),lamp=mesh(lampMaterial);
    const personMaterial=new THREE.MeshStandardMaterial({color:0x668899}),person=mesh(personMaterial),people=new THREE.Group();people.name='Sunny / waiting passengers';people.add(person);
    root.add(glass,glassLight,clear,lamp,people);const binding=bindSunnyEnvironmentSurfaces(root);
    expect(glass.material).toBe(palette.glass);expect(glassLight.material).toBe(palette.glassLight);
    expect(clear.material).toBe(transparentMaterial);expect(lamp.material).toBe(lampMaterial);expect(person.material).toBe(personMaterial);
    binding.update(1,1,breeze(1,0,1));expect(palette.glass.emissive.getHex()).toBe(0);binding.dispose();
  });
  test('tree crowns lean with both signs of the one wind vector and calm returns them upright',()=>{
    const root=new THREE.Group(),crown=new THREE.Group(),leaves=mesh(new THREE.MeshStandardMaterial());leaves.name='tree-crown';crown.add(leaves);root.add(crown);
    const binding=bindSunnyEnvironmentSurfaces(root);expect(binding.crownCount).toBe(1);
    binding.update(0,0,breeze(1,0,1));expect(crown.rotation.z).toBeLessThan(0);expect(crown.rotation.x).toBe(0);
    binding.update(0,0,breeze(-1,0,1));expect(crown.rotation.z).toBeGreaterThan(0);
    binding.update(0,0,breeze(0,1,1));expect(crown.rotation.x).toBeGreaterThan(0);
    binding.update(0,0,breeze(0,-1,1));expect(crown.rotation.x).toBeLessThan(0);
    binding.update(0,0,calm);expect(Math.abs(crown.rotation.x)+Math.abs(crown.rotation.z)).toBe(0);binding.dispose();
  });
  test('real mounted rig preserves every controller material handle and draws the lit window materials',()=>{
    const root=createSunnyQuarterStudy(false).group,rig=createSunnyEnvironmentLighting(root);root.add(rig.group);
    const hooked=new Set<THREE.Material>([
      ...rig.hooks.windowGlowMaterials.map(s=>s.material),...rig.hooks.busStopGlowMaterials,
      ...rig.hooks.stationGlowMaterials,rig.hooks.streetGlowMaterial,rig.hooks.stationGlowMaterial,
    ]);
    const drawn:{mesh:THREE.Mesh;material:THREE.Material|THREE.Material[]}[]=[];
    rig.group.traverse(object=>{if(object instanceof THREE.Mesh&&(Array.isArray(object.material)?object.material.some(m=>hooked.has(m)):hooked.has(object.material)))drawn.push({mesh:object,material:object.material});});
    expect(drawn.length).toBeGreaterThanOrEqual(rig.windowMeshes.length+4);
    const binding=bindSunnyEnvironmentSurfaces(root);
    for(const {mesh,material}of drawn)expect(mesh.material).toBe(material);
    for(const [i,schedule]of rig.hooks.windowGlowMaterials.entries()){
      // These writes are the original DayNightCycle's writes. The material
      // actually rendered by each cohort must be the exact same object.
      schedule.activity=1;schedule.material.emissive.copy(schedule.litColor);schedule.material.emissiveIntensity=1.23;
      expect(rig.windowMeshes[i].material).toBe(schedule.material);
    }
    rig.update(1);binding.update(1,1,breeze(1,0,1));
    for(const [i,window]of rig.windowMeshes.entries()){
      expect(window.visible).toBe(true);
      const material=window.material as THREE.MeshStandardMaterial;
      expect(material.emissive.equals(rig.hooks.windowGlowMaterials[i].litColor)).toBe(true);
      expect(material.emissiveIntensity).toBe(1.23);
    }
    binding.dispose();rig.dispose();
  });
});
