import * as THREE from 'three';
import {beforeAll,describe,expect,test,vi} from 'vitest';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createSunnyEnvironmentLighting,sunnyStreetLampSites} from './SunnyEnvironmentLighting';
import {canPlantSunnyComplete} from './SunnyCompletion';
import {getArtMaterials} from './ArtMaterials';
import {WINDOW_COHORT_COUNT,residentialWindowActivityAt} from '../environment/CityRhythm';
import type {WallClock01} from '../units';
import {DayNightCycle} from '../environment/DayNightCycle';
import {QUALITY_PROFILES} from '../performance/QualityManager';
import {clock01,radians} from '../units.testing';

vi.mock('three',async(original)=>{
  const actual=await original<typeof import('three')>();
  return {...actual,PMREMGenerator:class{
    fromScene(){return new actual.WebGLRenderTarget(1,1);}
    dispose(){}
  }};
});

describe('mounted Sunny hooks for original day/night controller',()=>{
  let root:THREE.Group,rig:ReturnType<typeof createSunnyEnvironmentLighting>;
  beforeAll(()=>{root=createSunnyQuarterStudy(false).group;rig=createSunnyEnvironmentLighting(root);});
  test('has real nonempty street/stop/station fixtures without unbounded physical lights',()=>{
    expect(rig.streetSites.length).toBeGreaterThan(10);
    expect(rig.hooks.streetLights.length).toBeLessThanOrEqual(4);
    expect(rig.hooks.busStopLights).toHaveLength(2);expect(rig.hooks.stationLights).toHaveLength(2);
    expect(rig.hooks.windowLights).toHaveLength(0);
    expect(rig.hooks.streetGlowMesh.count).toBe(rig.streetSites.length+2);
    expect(rig.hooks.stationGlowMesh.count).toBe(2);
    for(const site of rig.streetSites)expect(canPlantSunnyComplete(site.x,site.z,.16)).toBe(true);
    expect(sunnyStreetLampSites()).toEqual(rig.streetSites);
  });
  test('uses actual rotated terminal canopy and raised rail canopy heights',()=>{
    rig.update(0,{x:208,z:261.2});
    expect(rig.hooks.busStopLights[0].position.y).toBeCloseTo(2.64);
    expect(rig.hooks.busStopLights[0].position.z).toBeCloseTo(261.2);
    expect(rig.hooks.busStopLights[1].position.z).toBeCloseTo(248.8);
    rig.update(0,{x:485,z:229});
    expect(rig.hooks.busStopLights[0].position.x).toBeCloseTo(485);
    expect(rig.hooks.busStopLights[0].position.z).toBeCloseTo(229);
    expect(rig.hooks.stationLights[0].position.y).toBeCloseTo(3.425);
  });
  test('independent household cohorts never mutate shared palette or doors',()=>{
    const palette=getArtMaterials();
    expect(rig.windowCount).toBeGreaterThan(1000);
    expect(rig.hooks.windowGlowMaterials).toHaveLength(WINDOW_COHORT_COUNT);
    expect(rig.windowMeshes.every(mesh=>mesh.count>0&&!mesh.visible)).toBe(true);
    for(const schedule of rig.hooks.windowGlowMaterials){
      expect(schedule.material).not.toBe(palette.glass);expect(schedule.material).not.toBe(palette.glassLight);
      expect(schedule.material.polygonOffset).toBe(true);expect(schedule.material.emissiveIntensity).toBe(0);
    }
    expect(palette.glass.emissiveIntensity).toBe(1);expect(palette.glass.emissive.getHex()).toBe(0);
    // Original CityRhythm, not an alternate schedule living inside the adapter.
    for(const s of rig.hooks.windowGlowMaterials)s.activity=residentialWindowActivityAt((21/24) as WallClock01,s.cohort);
    rig.update(1,{x:220,z:255});expect(rig.windowMeshes.every(mesh=>mesh.visible)).toBe(true);
    rig.update(0);expect(rig.windowMeshes.every(mesh=>!mesh.visible)).toBe(true);
    for(const s of rig.hooks.windowGlowMaterials)s.activity=0;
    rig.update(1);expect(rig.windowMeshes.every(mesh=>!mesh.visible)).toBe(true);
  });
  test('pools are horizontal, depth-safe, bounded and compatible with uNight hooks',()=>{
    const m=new THREE.Matrix4(),normal=new THREE.Vector3();
    for(const mesh of [rig.hooks.streetGlowMesh,rig.hooks.stationGlowMesh]){
      for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);normal.set(0,0,1).transformDirection(m);expect(Math.abs(normal.y)).toBeCloseTo(1);}
      const material=mesh.material as THREE.ShaderMaterial;
      expect(material.uniforms.uNight.value).toBe(0);expect(material.depthWrite).toBe(false);
      expect(material.blending).toBe(THREE.AdditiveBlending);
    }
  });
  test('focus reuses the same physical-light objects instead of spawning new ones',()=>{
    const lights=[...rig.hooks.streetLights];rig.update(1,{x:-40,z:30});const positions=lights.map(l=>l.position.clone());
    rig.update(1,{x:550,z:255});expect(rig.hooks.streetLights).toEqual(lights);
    expect(lights.some((l,i)=>l.position.distanceTo(positions[i])>8)).toBe(true);
    expect(rig.group.children.filter(o=>o instanceof THREE.PointLight)).toHaveLength(8);
  });
  test('footway lanterns share instances and illuminate the actual approaches on the original night clock',()=>{
    const local=createSunnyEnvironmentLighting(root),scene=new THREE.Scene();
    scene.add(local.group);
    const cycle=new DayNightCycle(scene,{} as THREE.WebGLRenderer,local.hooks,()=>.5,()=>.5);
    try{
      cycle.setQuality(QUALITY_PROFILES.high);
      const fixtures=local.group.getObjectByName('Sunny / street luminaires') as THREE.InstancedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
      expect(fixtures.count).toBe(local.streetSites.length);
      const m=new THREE.Matrix4(),center=new THREE.Vector3();
      for(const [id,x,z] of [['21-f-approach',21.04,-8.5],['p0-estate-approach',220,247],['p0-shelter-approach',220,259.7]] as const){
        const i=local.streetSites.findIndex(s=>s.id===id&&s.kind==='footway');
        expect(i).toBeGreaterThanOrEqual(0);
        local.hooks.streetGlowMesh.getMatrixAt(i,m);center.setFromMatrixPosition(m);
        expect(Math.hypot(center.x-x,center.z-z)).toBeLessThan(1.5);
        fixtures.getMatrixAt(i,m);center.setFromMatrixPosition(m);
        expect(center.y).toBeCloseTo(3.915);
      }
      const sample=(clock:number,focus={x:21,z:-8.5})=>{
        cycle.snapLightingOnNextUpdate();
        const {night}=cycle.update(clock01(clock),0,0,radians(0),0,0);
        local.update(night,focus);
        return night;
      };
      expect(sample(.5)).toBe(0);
      expect(local.hooks.streetGlowMesh.visible).toBe(false);
      expect(local.hooks.streetLights.every(light=>!light.visible&&light.intensity===0)).toBe(true);
      expect(fixtures.material.emissiveIntensity).toBe(0);
      expect(sample(0)).toBe(1);
      expect(local.hooks.streetGlowMesh.visible).toBe(true);
      expect(local.hooks.streetGlowMaterial.uniforms.uNight.value).toBe(1);
      expect(fixtures.material.emissiveIntensity).toBeGreaterThan(0);
      const nearest=local.hooks.streetLights[0];
      expect(nearest.visible).toBe(true);
      expect(nearest.position.y).toBeCloseTo(3.755);
      expect(nearest.distance).toBe(16);
      expect(nearest.intensity).toBeCloseTo(56.7);
      local.update(1,{x:220,z:259.7});
      expect(nearest.position.x).toBeCloseTo(218.52);
      expect(nearest.position.z).toBeCloseTo(259.7);
      const visibleShelters=()=>local.hooks.busStopLights.filter(l=>l.visible).map(l=>Math.round(l.position.z));
      sample(0,{x:208,z:248.8});
      expect(visibleShelters()).toEqual([249,261]);
      cycle.setQuality(QUALITY_PROFILES.low);
      sample(0,{x:208,z:248.8});
      expect(visibleShelters()).toEqual([249]);
      expect(sample(.5)).toBe(0);
      expect(visibleShelters()).toEqual([]);
      expect(local.hooks.streetGlowMesh.visible).toBe(false);
      expect(fixtures.material.emissiveIntensity).toBe(0);
    }finally{
      cycle.dispose();local.dispose();
    }
  });
});
