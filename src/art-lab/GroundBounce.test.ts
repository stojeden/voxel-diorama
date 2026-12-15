import {createCanopy} from './Canopy';
import * as THREE from 'three';
import {expect,test} from 'vitest';
import {declinationForDayOfYear} from '../environment/sky';
import type {Clock01} from '../units';
import {bounceTile,createGroundBounce,sunMask} from './GroundBounce';

const bounds=new THREE.Box3(new THREE.Vector3(46,0,22.5),new THREE.Vector3(94,37,31.5));
const block={points:[[46,22.5],[94,22.5],[94,31.5],[46,31.5]] as const,height:37};
const pixel=(row:number,col=32)=>4*(row*64+col);

test('the roof limits the cast shadow and the sun can pass beside the gable',()=>{
  const visible=sunMask([block],new THREE.Vector3(0,1,1));
  expect(visible(70,-14)).toBe(0);
  expect(visible(70,-15)).toBe(1);
  expect(visible(95,21)).toBe(1);
  expect(visible(70,32)).toBe(1);
  expect(sunMask([],new THREE.Vector3(0,0,1))(70,32)).toBe(0);
});

test('one bounce distinguishes pavement from lawn, loses energy with height and respects self shadow',()=>{
  const bake=bounceTile([{id:'walk',points:[[68,0],[72,0],[72,22.5],[68,22.5]],color:0xff0000}],[block],bounds,0x00ff00);
  const data=new Uint8Array(64*40*4);
  bake(new THREE.Vector3(0,1,-1),data);
  expect(data[pixel(0)]).toBeGreaterThan(200);
  expect(data[pixel(0,8)+1]).toBeGreaterThan(200);
  expect(data[pixel(0)+2]).toBe(0);
  expect(data[pixel(19)+3]).toBeLessThan(data[pixel(0)+3]);
  expect(data[pixel(20)+3]).toBe(0);
  bake(new THREE.Vector3(0,1,1),data);
  expect(data[pixel(0)+3]).toBe(0);
  expect(data[pixel(20)+1]).toBeGreaterThan(200);
});

test('only the expired tile turns over at a quarter hour, weather changes energy immediately',()=>{
  const root=new THREE.Group(),sun=new THREE.DirectionalLight();
  root.userData.paving=[];
  const lab=createGroundBounce(root);
  const {groundA:a,groundB:b,groundBlend:blend,groundBeam:beam}=lab.uniforms;
  function sample(minutes:number,day=172){
    lab.update((minutes/1440) as Clock01,declinationForDayOfYear(day),sun);
    return [a.value.version,b.value.version];
  }
  expect(sample(720)).toEqual([1,1]);
  sun.intensity=0;
  expect(sample(734.99)).toEqual([1,1]);
  expect(beam.value.r).toBe(0);
  expect(blend.value).toBeCloseTo(1);
  expect(sample(735)).toEqual([2,1]);
  expect(blend.value).toBeCloseTo(1);
  expect(sample(735,355)).toEqual([3,2]);
  sample(0,355);
  expect(a.value.image.data!.some(Boolean)).toBe(false);
  expect(a.value.image.data!.byteLength+b.value.image.data!.byteLength).toBe(20480);
  lab.dispose();
});

test('crown layers follow the rising ray, interpolate texels and ignore root contact',()=>{
  const canopy=createCanopy(true),root=new THREE.Group();
  root.userData.planting=[{kind:'shrub',x:60.25,z:41.25,radius:1}];
  const crown=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),3);
  crown.name='tree-crown';
  for(const [i,y] of [5,9.5,15].entries())crown.setMatrixAt(i,new THREE.Matrix4().makeTranslation(0,y,0));
  const pivot=new THREE.Group();
  pivot.position.set(70.25,0,40.25);pivot.add(crown);root.add(pivot);
  canopy.capture(root);
  const shade=canopy.crownShade;
  expect(shade(60.25,41.25,0,0)).toBe(0);
  expect(shade(70.25,40.25,0,0)).toBeCloseTo(215/255);
  for(const h of [5,9.5,15])expect(shade(70.25-h,40.25,1,0)).toBeCloseTo(215/255);
  expect(shade(65.25,40.25,-1,0)).toBe(0);
  expect(shade(70.5,40.25,0,0)).toBeCloseTo((shade(70.25,40.25,0,0)+shade(70.75,40.25,0,0))/2);
  expect(shade(-300,0,1,1)).toBe(0);
  canopy.dispose();crown.geometry.dispose();crown.material.dispose();
});

test('fractional shade scales pavement, lawn and snow but never lights the lee side',()=>{
  const bake=bounceTile([], [block],bounds,0xffffff);
  const full=new Uint8Array(64*40*4),half=full.slice();
  const sun=new THREE.Vector3(0,1,1).normalize();
  bake(sun,full);
  bake(sun,half,(_x,z,_sx,sz)=>z>31.5&&sz===1?.5:0);
  for(let k=0;k<4;k++){
    expect(half[pixel(0)+k]).toBe(0);
    expect(full[pixel(20)+k]).toBeGreaterThan(200);
    expect(Math.abs(half[pixel(20)+k]-.5*full[pixel(20)+k])).toBeLessThanOrEqual(1);
  }
});

test('C and D reuse both slots, restore the original and do not rebake during a camera move',()=>{
  const root=new THREE.Group(),sun=new THREE.DirectionalLight();
  root.userData.paving=[];
  const lab=createGroundBounce(root,()=>.75);
  const a=lab.uniforms.groundA.value,b=lab.uniforms.groundB.value;
  const sample=(minutes:number)=>lab.update((minutes/1440) as Clock01,declinationForDayOfYear(172),sun);
  sample(720);
  const first=a.image.data!.slice();
  expect(first.some(Boolean)).toBe(true);
  lab.setCanopyEnabled(false);sample(720);
  expect(a.image.data!.some((x,i)=>x>first[i])).toBe(true);
  lab.setCanopyEnabled(true);sample(720);
  expect(a.image.data).toEqual(first);
  lab.setCanopyEnabled(true);sample(734.99);
  expect([a.version,b.version]).toEqual([3,3]);
  const shared=b.image.data!.slice();
  sample(735);
  expect([a.version,b.version]).toEqual([4,3]);
  expect(b.image.data).toEqual(shared);
  lab.dispose();
});
