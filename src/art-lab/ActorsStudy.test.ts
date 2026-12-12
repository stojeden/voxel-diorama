import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createActorsStudy,ACTOR_ROLES} from './ActorsStudy';
test('actor lab exposes all six roles and every motion view without changing the estate',()=>{
  expect(ACTOR_ROLES).toHaveLength(6);const study=createActorsStudy();
  for(const role of ACTOR_ROLES){study.selectRole(role);for(const view of ['garden','street','medium','rear','plan']){study.selectView(view);study.update(1.2);expect(study.getBounds().isEmpty()).toBe(false);for(const v of Object.values(study.getViews()))expect([...v.p,...v.t].every(Number.isFinite)).toBe(true);}}
  study.selectRole(null);study.selectView('garden');study.update(2);
  expect(study.getBounds().getSize(new THREE.Vector3()).x).toBeGreaterThan(20);
  expect(study.group.getObjectByName('Miniature / animated people batches')).toBeTruthy();
});
test('animation reuses the same geometry and attributes across posing and role selection',()=>{
  const study=createActorsStudy(),before=new Set<THREE.BufferGeometry>();study.group.traverse(o=>{if(o instanceof THREE.Mesh)before.add(o.geometry);});
  study.selectRole('student');study.selectView('medium');study.update(3);study.selectView('rear');study.update(4);study.selectView('plan');study.update(5);
  const after=new Set<THREE.BufferGeometry>();study.group.traverse(o=>{if(o instanceof THREE.Mesh)after.add(o.geometry);});expect(after).toEqual(before);
});
