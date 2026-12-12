import * as THREE from 'three';
import {describe,expect,it} from 'vitest';
import {createWorldRandom} from '../core/Random';
import {Weather,cloudEntryPoint,cloudHasLeftTheSky,type WeatherSpatialDomain} from './Weather';
import type {WindUniforms} from '../world/WorldGenerator';

const domain:WeatherSpatialDomain={centerX:265,centerZ:80,halfX:345,halfZ:230,precipitationTop:80,cloudMinY:86,cloudMaxY:104,fogDensityScale:.35};
function build(spatial?:WeatherSpatialDomain){
  const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xffffff,.003);
  const uniforms:WindUniforms={uTime:{value:0},uWind:{value:0},uWindDir:{value:new THREE.Vector2(1,0)}};
  const streams=createWorldRandom(203071),random=streams.stream('weather');let draws=0;
  const weather=new Weather(scene,uniforms,()=>{draws++;return random();},streams.stream('storm'),spatial);
  const rain=scene.children.find(o=>o instanceof THREE.LineSegments) as THREE.LineSegments;
  const snow=scene.children.find(o=>o instanceof THREE.Points) as THREE.Points;
  const clouds=scene.children.find(o=>o instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
  return {scene,weather,uniforms,rain,snow,clouds,draws:()=>draws};
}

describe('Weather metric spatial domain',()=>{
  it('extends the authored sky without multiplying particles or consuming another random draw',()=>{
    const old=build(),large=build(domain);
    expect(large.draws()).toBe(old.draws());
    for(const name of ['rain','snow','clouds'] as const){
      expect(large[name].geometry.getAttribute('position').count).toBe(old[name].geometry.getAttribute('position').count);
    }
    expect(large.clouds.count).toBe(old.clouds.count);
    expect(large.rain.position.toArray()).toEqual([265,0,80]);
    expect(large.clouds.position.toArray()).toEqual([265,0,80]);
    large.weather.debugSetImmediate('cloudy');large.weather.update(0,.05);
    const matrix=new THREE.Matrix4();let minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity;
    for(let i=0;i<large.clouds.count;i++){
      large.clouds.getMatrixAt(i,matrix);minY=Math.min(minY,matrix.elements[13]);maxY=Math.max(maxY,matrix.elements[13]);
      minX=Math.min(minX,matrix.elements[12]);maxX=Math.max(maxX,matrix.elements[12]);
    }
    expect(minY).toBeGreaterThan(80);expect(maxY).toBeLessThan(107);
    expect(maxX-minX).toBeGreaterThan(400);
    old.weather.dispose();large.weather.dispose();
  });
  it('follows a finite observation point by transform only and keeps the sky stationary',()=>{
    const {weather,rain,snow,clouds,draws}=build(domain);
    const rainBuffer=rain.geometry.getAttribute('position').array.slice(),snowBuffer=snow.geometry.getAttribute('position').array.slice(),count=draws();
    weather.setFocus(550,200);
    expect(rain.position.toArray()).toEqual([550,0,200]);expect(snow.position.toArray()).toEqual([550,0,200]);
    expect(clouds.position.toArray()).toEqual([265,0,80]);
    expect(rain.geometry.getAttribute('position').array).toEqual(rainBuffer);
    expect(snow.geometry.getAttribute('position').array).toEqual(snowBuffer);expect(draws()).toBe(count);
    weather.setFocus(9999,-9999);expect(rain.position.toArray()).toEqual([610,0,-150]);
    weather.setFocus(NaN,Infinity);expect(rain.position.toArray()).toEqual([610,0,-150]);weather.dispose();
  });
  it('respawns rain and snow above the 66m tower while preserving wind coupling',()=>{
    const a=build(domain),b=build(domain);
    for(const {weather} of [a,b]){weather.debugSetImmediate('rain');weather.update(0,5);}
    const rain=a.rain.geometry.getAttribute('position');
    expect(Array.from({length:rain.count/2},(_,i)=>rain.getY(i*2))).toContain(80);
    expect(a.rain.geometry.getAttribute('position').array).toEqual(b.rain.geometry.getAttribute('position').array);
    expect(a.uniforms.uWindDir.value.toArray()).toEqual(b.uniforms.uWindDir.value.toArray());
    a.weather.debugSetImmediate('snow');a.weather.update(0,40);
    const snow=a.snow.geometry.getAttribute('position');expect(Array.from({length:snow.count},(_,i)=>snow.getY(i))).toContain(80);
    a.weather.dispose();b.weather.dispose();
  });
  it('calibrates fog distance explicitly without changing the default weather target',()=>{
    const a=build(),b=build(domain);a.weather.update(0,.1);b.weather.update(0,.1);
    expect((b.scene.fog as THREE.FogExp2).density/(a.scene.fog as THREE.FogExp2).density).toBeCloseTo(.35);
    expect(b.weather.getCloudCover()).toBe(a.weather.getCloudCover());
    expect(b.weather.getWindVector()).toEqual(a.weather.getWindVector());a.weather.dispose();b.weather.dispose();
  });
  it('keeps recycled entries inside the selected sky radius for every bearing',()=>{
    const radius=Math.hypot(345,230)*1.02;
    for(let i=0;i<16;i++)for(const cross of [-1,-.5,0,.5,1]){
      const a=i*Math.PI/8,p=cloudEntryPoint(Math.cos(a),Math.sin(a),cross,radius);
      expect(cloudHasLeftTheSky(p.x,p.z,radius)).toBe(false);
      expect(p.x*Math.cos(a)+p.z*Math.sin(a)).toBeLessThan(0);
    }
  });
  it('concentrates existing precipitation around the camera without allocating new buffers',()=>{
    const a=build(domain),b=build({...domain,precipitationHalfWidth:40});
    expect(a.draws()).toBe(b.draws());
    for(const key of ['rain','snow'] as const){
      const local=b[key].geometry.getAttribute('position'),wide=a[key].geometry.getAttribute('position');
      expect(local.count).toBe(wide.count);
      expect(local.getX(0)).toBeCloseTo(wide.getX(0)*40/150);
      expect(local.getZ(0)).toBeCloseTo(wide.getZ(0)*40/150);
      expect(local.getY(0)).toEqual(wide.getY(0));
      b.weather.setFocus(32,18);
      expect(b[key].geometry.getAttribute('position')).toBe(local);
    }
    a.weather.dispose();b.weather.dispose();
  });
  it('fades rain beyond the roofs and restores it on return, even while paused',()=>{
    const {weather,rain}=build({...domain,precipitationTop:49});
    weather.debugSetImmediate('rain');weather.update(0,0);
    const m=rain.material as THREE.LineBasicMaterial;
    weather.setOrbitPrecipitation(-130,18,24,80);
    expect(rain.position.x).toBe(-130);
    const initial=m.opacity;
    expect(initial).toBeGreaterThan(0);
    weather.setOrbitPrecipitation(-130,40,24,80);
    expect(m.opacity).toBeLessThan(initial);
    weather.setOrbitPrecipitation(-130,50,24,80);
    expect(m.opacity).toBe(0);
    weather.setOrbitPrecipitation(-130,18,24,80);
    expect(m.opacity).toBe(initial);
    weather.dispose();
  });
  it('rejects invalid domains atomically before touching geometry',()=>{
    const {weather,rain}=build(),before=rain.geometry.getAttribute('position').array.slice();
    for(const patch of [{halfX:0},{halfZ:NaN},{precipitationTop:-1},{precipitationHalfWidth:0},{precipitationHalfWidth:NaN},{cloudMinY:110},{fogDensityScale:Infinity}]){
      expect(()=>weather.setSpatialDomain({...domain,...patch})).toThrow(RangeError);
    }
    expect(rain.geometry.getAttribute('position').array).toEqual(before);expect(rain.position.toArray()).toEqual([0,0,0]);weather.dispose();
  });
});
