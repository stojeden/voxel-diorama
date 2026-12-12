import {expect,test} from 'vitest';
import * as THREE from 'three';
import {PLAYGROUND,createPlayground,playgroundParts,playgroundPartMatrix} from './Playground';

test('equipment safety zones are separate and contained in the reserved playground',()=>{
  const b=PLAYGROUND.bounds;
  for(const {bounds:a}of PLAYGROUND.safety){expect(a.minX).toBeGreaterThanOrEqual(b.minX);expect(a.maxX).toBeLessThanOrEqual(b.maxX);expect(a.minZ).toBeGreaterThanOrEqual(b.minZ);expect(a.maxZ).toBeLessThanOrEqual(b.maxZ);}
  for(let i=0;i<PLAYGROUND.safety.length;i++)for(let j=i+1;j<PLAYGROUND.safety.length;j++){
    const a=PLAYGROUND.safety[i].bounds,b=PLAYGROUND.safety[j].bounds;
    expect(a.maxX<=b.minX||b.maxX<=a.minX||a.maxZ<=b.minZ||b.maxZ<=a.minZ).toBe(true);
  }
});
test('two seats hang from actual crossbar with chains terminating at the seat tops',()=>{
  const parts=playgroundParts(),bar=parts.find(p=>p.id==='crossbar')!;
  expect(parts.filter(p=>p.id.startsWith('seat-'))).toHaveLength(2);
  const chains=parts.filter(p=>p.id.startsWith('chain-'));expect(chains).toHaveLength(4);
  for(const chain of chains){expect(chain.from[1]).toBe(bar.from[1]);expect(chain.from[2]).toBe(bar.from[2]);expect(chain.to[1]).toBe(.56);expect(parts.some(p=>p.id.startsWith('seat-')&&Math.abs(p.from[0]-chain.to[0])<.325&&Math.abs(p.to[1]-chain.to[1])<1e-8)).toBe(true);}
});
test('ladder rungs touch both real side beams and slide begins on the raised deck',()=>{
  const parts=playgroundParts(),rungs=parts.filter(p=>p.id.startsWith('rung-'));
  expect(rungs).toHaveLength(5);
  for(const rung of rungs)for(const end of [rung.from,rung.to]){
    const side=parts.find(p=>p.id===`ladder-side-${end[0]}`)!;
    const a=new THREE.Vector3(...side.from),b=new THREE.Vector3(...side.to),p=new THREE.Vector3(...end);
    expect(new THREE.Line3(a,b).closestPointToPoint(p,true,new THREE.Vector3()).distanceTo(p)).toBeLessThan(1e-8);
  }
  const chute=parts.find(p=>p.id==='chute')!,deck=parts.find(p=>p.id==='deck')!;
  expect(chute.from[2]).toBeCloseTo(deck.from[2]+.75);expect(chute.from[1]-deck.to[1]).toBeLessThan(.03);
});
test('rendered geometry is finite, bounded, and uses a small static batch set',()=>{
  const group=createPlayground();group.updateMatrixWorld(true);
  expect(group.children.length).toBeLessThanOrEqual(10);
  const b=new THREE.Box3().setFromObject(group);
  expect(b.min.x).toBeGreaterThan(PLAYGROUND.bounds.minX);expect(b.max.x).toBeLessThan(PLAYGROUND.bounds.maxX);
  expect(b.min.z).toBeGreaterThan(PLAYGROUND.bounds.minZ);expect(b.max.z).toBeLessThan(PLAYGROUND.bounds.maxZ);expect(b.max.y).toBeLessThan(3);
  for(const p of playgroundParts())expect(playgroundPartMatrix(p).elements.every(Number.isFinite)).toBe(true);
  group.traverse(o=>{if(o instanceof THREE.InstancedMesh)expect(Array.from(o.instanceMatrix.array).every(Number.isFinite)).toBe(true);});
});
test('actual rendered part bounds fit their declared safety envelopes, including corner seats',()=>{
  for(const part of playgroundParts()){
    const envelope=PLAYGROUND.safety.find(s=>s.id===part.equipment)!.bounds;
    const geometry=part.shape==='box'?new THREE.BoxGeometry(1,1,1):new THREE.CylinderGeometry(1,1,1,8);
    const mesh=new THREE.Mesh(geometry);mesh.matrixAutoUpdate=false;mesh.matrix.copy(playgroundPartMatrix(part));mesh.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(mesh);
    expect(b.min.x,part.id).toBeGreaterThanOrEqual(envelope.minX);expect(b.max.x,part.id).toBeLessThanOrEqual(envelope.maxX);
    expect(b.min.z,part.id).toBeGreaterThanOrEqual(envelope.minZ);expect(b.max.z,part.id).toBeLessThanOrEqual(envelope.maxZ);
    geometry.dispose();
  }
});
test('two-seat seesaw is supported by a real axle and seats/handles touch the board',()=>{
  const parts=playgroundParts(),board=parts.find(p=>p.id==='seesaw-board')!,axle=parts.find(p=>p.id==='seesaw-axle')!;
  expect(board.shape).toBe('box');expect(axle.shape).toBe('rod');
  if(board.shape!=='box'||axle.shape!=='rod')throw new Error('Invalid seesaw parts');
  expect(board.to[0]-board.from[0]).toBeCloseTo(4.8);
  expect(axle.from[0]).toBe(-.5);expect(axle.from[1]).toBe(.65);
  expect(axle.from[1]+axle.radius).toBeGreaterThan(board.from[1]-board.width/2);
  const seats=parts.filter(p=>p.id.startsWith('seesaw-seat-'));
  expect(seats).toHaveLength(2);
  for(const seat of seats){
    expect(seat.from[1]).toBeCloseTo(board.from[1]+board.width/2);
    expect(seat.from[0]).toBeGreaterThan(board.from[0]);expect(seat.from[0]).toBeLessThan(board.to[0]);
  }
  const handles=parts.filter(p=>p.id.startsWith('seesaw-handle-post-'));expect(handles).toHaveLength(2);
  for(const handle of handles)expect(handle.from[1]).toBeCloseTo(board.from[1]+board.width/2);
  const legs=parts.filter(p=>p.id.startsWith('seesaw-leg-'));expect(legs).toHaveLength(4);
  for(const leg of legs){expect(leg.to[0]).toBe(axle.from[0]);expect(leg.to[1]).toBe(axle.from[1]);expect(Math.abs(leg.to[2]+3)).toBeCloseTo(.3);}
  expect(parts.filter(p=>p.id.startsWith('seesaw-stop-')).every(p=>p.from[1]===.045)).toBe(true);
});
