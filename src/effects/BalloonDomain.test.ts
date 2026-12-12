import * as THREE from 'three';
import {describe,expect,test} from 'vitest';
import {Balloon,planBalloonCrossingInBounds} from './Balloon';

const bounds={minX:-80,maxX:610,minZ:-150,maxZ:310};
describe('balloon on an offset rectangular estate',()=>{
  test('enters and exits the actual rectangle upwind to downwind for every bearing',()=>{
    for(let i=0;i<24;i++)for(const lateral of [-80,0,80]){
      const angle=i*Math.PI/12,dx=Math.cos(angle),dz=Math.sin(angle),p=planBalloonCrossingInBounds(dx,dz,lateral,bounds);
      expect(p.length).toBeGreaterThan(0);
      for(const [x,z]of [[p.entryX,p.entryZ],[p.exitX,p.exitZ]]){
        expect(x).toBeGreaterThanOrEqual(bounds.minX-1e-8);expect(x).toBeLessThanOrEqual(bounds.maxX+1e-8);
        expect(z).toBeGreaterThanOrEqual(bounds.minZ-1e-8);expect(z).toBeLessThanOrEqual(bounds.maxZ+1e-8);
        expect(Math.min(Math.abs(x-bounds.minX),Math.abs(x-bounds.maxX),Math.abs(z-bounds.minZ),Math.abs(z-bounds.maxZ))).toBeLessThan(1e-8);
      }
      expect((p.exitX-p.entryX)*dx+(p.exitZ-p.entryZ)*dz).toBeCloseTo(p.length);
    }
  });
  test('normalises non-unit wind and falls back safely from a degenerate one',()=>{
    expect(planBalloonCrossingInBounds(0,0,0,bounds)).toMatchObject({entryX:-80,exitX:610,entryZ:80,exitZ:80,dirX:1,dirZ:0});
    expect(planBalloonCrossingInBounds(3,0,0,bounds).length).toBe(690);
    const p=planBalloonCrossingInBounds(1,1,1e6,bounds);
    expect(Object.values(p).every(Number.isFinite)).toBe(true);expect(p.length).toBeGreaterThan(0);
  });
  test('configured flight clears tall roofs throughout entry and cruise',()=>{
    const scene=new THREE.Scene(),balloon=new Balloon(scene,()=>.5,{bounds,entryY:82,cruiseY:100});
    balloon.update(19,0,0,0,0,1,0);
    const group=scene.getObjectByName('balloon-flight')!;
    expect(group.visible).toBe(true);expect(group.position.x).toBe(-80);expect(group.position.y).toBe(82);
    for(let i=0;i<150;i++){balloon.update(1,i,0,0,0,1,0);if(group.visible)expect(group.position.y-5.1).toBeGreaterThan(66.3);}
    balloon.dispose();expect(scene.children).toHaveLength(0);
  });
  test('rejects impossible bounds before scene allocation',()=>{
    const scene=new THREE.Scene();expect(()=>new Balloon(scene,()=>.5,{bounds:{...bounds,maxX:-100}})).toThrow('finite, non-empty');expect(scene.children).toHaveLength(0);
  });
});
