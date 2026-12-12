import {expect,test} from 'vitest';
import * as THREE from 'three';
import {beyondGeometry,northSkyline,outsideRelief} from './CityBeyond';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {weatherViews} from './EstateWeather';

test('the meadow remains open and every future block is north of U4',()=>{
  const north=northSkyline();
  expect(north.length).toBeGreaterThan(10);
  expect(north).toEqual(northSkyline());
  for(const block of north)expect(block.z-block.depth/2).toBeGreaterThan(SUNNY_QUARTER.bounds.maxZ);
});
test('both asphalt strips meet the street and neither route disappears under the relief',()=>{
  const {minX,maxX}=SUNNY_QUARTER.bounds;
  const {asphalt,g}=beyondGeometry();
  for(const [i,strip] of asphalt.entries()){
    const b=new THREE.Box3().setFromBufferAttribute(strip.getAttribute('position') as THREE.BufferAttribute);
    expect(i===0?b.max.x:b.min.x).toBe(i===0?minX:maxX);
    expect([b.min.z,b.max.z]).toEqual([251,259]);
    expect(b.min.y).toBeCloseTo(.045);
    for(let x=b.min.x;x<=b.max.x;x+=5){
      const d=Math.max(minX-x,x-maxX);
      for(const z of [251,259,283,287])expect(Math.abs(outsideRelief(x,z,d))).toBe(0);
    }
    strip.dispose();
  }
  g.dispose();
});
test('preview targets stay in the mapped quarter',()=>{
  const b=SUNNY_QUARTER.bounds;
  for(const [,target] of weatherViews()){
    expect(target[0]).toBeGreaterThanOrEqual(b.minX);
    expect(target[0]).toBeLessThanOrEqual(b.maxX);
    expect(target[2]).toBeGreaterThanOrEqual(b.minZ);
    expect(target[2]).toBeLessThanOrEqual(b.maxZ);
  }
});
