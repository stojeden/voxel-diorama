import * as THREE from 'three';
import {describe,expect,test,vi} from 'vitest';
import {Birds,type BirdsDomain} from './Birds';
import {createWorldRandom} from '../core/Random';

const domain:BirdsDomain={bounds:{minX:-80,maxX:610,minZ:-150,maxZ:310},lake:{x:357,z:-93,radiusX:38,radiusZ:31,shoreY:.18}};
const random=()=>createWorldRandom(123).stream('birds');

describe('original gull controller on an offset estate',()=>{
  test('starts across the actual rectangle and remains deterministic',()=>{
    const a=new THREE.Scene(),b=new THREE.Scene();
    const first=new Birds(a,random(),{domain}),second=new Birds(b,random(),{domain});
    const roofs=[{minX:10,maxX:20,minZ:10,maxZ:20,surfaceAt:()=>36,peak:38}];
    first.setRoofs(roofs);second.setRoofs(roofs);
    first.update(0,0,.2,0);second.update(0,0,.2,0);
    expect(a.children.map(o=>o.position.toArray())).toEqual(b.children.map(o=>o.position.toArray()));
    for(const gull of a.children){expect(gull.position.x).toBeGreaterThanOrEqual(-60);expect(gull.position.x).toBeLessThanOrEqual(590);expect(gull.position.z).toBeGreaterThanOrEqual(-130);expect(gull.position.z).toBeLessThanOrEqual(290);}
    expect(a.children.some(g=>g.position.x>160)).toBe(true);
    first.dispose();second.dispose();
  });
  test('uses the new lake for shoreline night roosts, not the old map lake',()=>{
    const scene=new THREE.Scene(),birds=new Birds(scene,random(),{domain});
    const state=birds as unknown as {gulls:{nightRoost:THREE.Vector3}[]};
    for(const index of [3,7]){
      const p=state.gulls[index].nightRoost;
      expect(((p.x-357)/40)**2+((p.z+93)/33)**2).toBeCloseTo(1);
      expect(p.y).toBe(.18);
    }
    birds.dispose();
  });
  test('allows a new silhouette without changing flight or eclipse state ownership',()=>{
    const scene=new THREE.Scene(),pose=vi.fn(),dispose=vi.fn();
    const birds=new Birds(scene,random(),{domain,createModel:()=>{
      const group=new THREE.Group(),leftWing=new THREE.Group(),rightWing=new THREE.Group();group.add(leftWing,rightWing);
      return {group,leftWing,rightWing,seat:.162,applyPose:pose,dispose};
    }});
    birds.update(1/60,2,.1,0);
    expect(pose).toHaveBeenCalledTimes(11);
    expect(pose.mock.calls[0][0]).toMatchObject({elapsed:2,roosting:false});
    birds.setEclipseState(1,'increasing');birds.update(1/60,3,.1,0);
    expect(pose).toHaveBeenCalledTimes(22);
    birds.dispose();expect(dispose).toHaveBeenCalledTimes(11);expect(scene.children).toHaveLength(0);
  });
  test('rejects invalid spatial data before allocating scene objects',()=>{
    const scene=new THREE.Scene();
    expect(()=>new Birds(scene,random(),{domain:{...domain,bounds:{...domain.bounds,maxX:NaN}}})).toThrow('finite estate bounds');
    expect(scene.children).toHaveLength(0);
  });
});
