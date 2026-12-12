import {expect,test} from 'vitest';
import * as THREE from 'three';
import {PLAYGROUND_GATE,createPlaygroundFence,fenceParts} from './PlaygroundFence';

test('fence surrounds all four sides while keeping both 1.8 m entrances clear',()=>{
  const parts=fenceParts(36,18,true);
  expect(parts.filter(p=>p.role==='latch')).toHaveLength(2);
  for(const p of parts){
    expect(p.y-p.h/2).toBeGreaterThanOrEqual(.045-1e-8);
    // Every part near either gate lies outside the central pedestrian strip.
    if(Math.abs(p.x)>14.5&&Math.abs(p.z)<2)expect(p.z+p.d/2<=-PLAYGROUND_GATE.walkWidth/2||p.z-p.d/2>=PLAYGROUND_GATE.walkWidth/2,p.id).toBe(true);
  }
  for(const z of [-9,9])expect(parts.some(p=>p.role==='rail'&&p.z===z&&p.w===36)).toBe(true);
  for(const x of [-18,18]){
    expect(parts.some(p=>p.role==='post'&&p.x===x&&Math.abs(p.z+1.1)<1e-8)).toBe(true);
    expect(parts.some(p=>p.role==='post'&&p.x===x&&Math.abs(p.z-1.1)<1e-8)).toBe(true);
    expect(parts.filter(p=>p.role==='rail'&&p.x===x).every(p=>p.z+p.d/2<=-1.1+1e-8||p.z-p.d/2>=1.1-1e-8)).toBe(true);
  }
});
test('closed-panel rails and open gate rails meet actual grounded supports or hinges',()=>{
  const parts=fenceParts(36,18,true),posts=parts.filter(p=>p.role==='post'),hinges=parts.filter(p=>p.role==='hinge');
  for(const p of parts.filter(p=>p.role==='rail')){
    const ends=p.w>p.d?[[p.x-p.w/2,p.z],[p.x+p.w/2,p.z]]:[[p.x,p.z-p.d/2],[p.x,p.z+p.d/2]];
    for(const [x,z]of ends)expect(posts.some(post=>Math.hypot(post.x-x,post.z-z)<1e-8),p.id).toBe(true);
  }
  for(const rail of parts.filter(p=>p.role==='gate-rail'))expect(hinges.some(h=>Math.abs(h.y-rail.y)<1e-8&&Math.abs(h.x-rail.x)<rail.w/2+.1&&h.z===rail.z),rail.id).toBe(true);
});
test('picket spacing is tight, geometry finite and fence stays bounded with three static batches',()=>{
  const group=createPlaygroundFence(36,18);group.updateMatrixWorld(true);
  expect(group.children).toHaveLength(3);
  const b=new THREE.Box3().setFromObject(group);
  expect(b.min.x).toBeGreaterThan(-18.1);expect(b.max.x).toBeLessThan(18.1);
  expect(b.min.z).toBeGreaterThan(-9.1);expect(b.max.z).toBeLessThan(9.1);expect(b.max.y).toBeLessThan(1.1);
  const picks=fenceParts(36,18).filter(p=>p.id.startsWith('north-picket'));
  for(let i=1;i<picks.length;i++)expect(picks[i].x-picks[i-1].x-picks[i].w).toBeLessThan(.11);
  group.traverse(o=>{if(o instanceof THREE.InstancedMesh)expect(Array.from(o.instanceMatrix.array).every(Number.isFinite)).toBe(true);});
});
test('invalid or impossibly small dimensions fail before geometry allocation',()=>{
  for(const [w,d]of [[NaN,18],[36,Infinity],[5,18],[36,0]])expect(()=>fenceParts(w,d)).toThrow();
});
test('default gates close both openings and their latches reach the opposite actual posts',()=>{
  const parts=fenceParts(36,18),posts=parts.filter(p=>p.role==='post');
  for(const x of [-18,18]){
    const rails=parts.filter(p=>p.role==='gate-rail'&&p.x===x);
    expect(rails).toHaveLength(2);
    for(const rail of rails){
      expect(rail.z-rail.d/2).toBeCloseTo(-1.06);
      expect(rail.z+rail.d/2).toBeCloseTo(1.06);
    }
    const latch=parts.find(p=>p.role==='latch'&&p.x===x)!;
    expect(posts.some(p=>Math.abs(p.x-latch.x)<(p.w+latch.w)/2&&Math.abs(p.z-latch.z)<(p.d+latch.d)/2)).toBe(true);
    const hinge=parts.find(p=>p.role==='hinge'&&p.x===x)!;
    expect(hinge.z).toBe(-PLAYGROUND_GATE.postZ);
    expect(rails[0].z-rails[0].d/2-hinge.z).toBeLessThan(hinge.d/2);
  }
  expect(createPlaygroundFence(36,18).userData.parts).toEqual(parts);
});
