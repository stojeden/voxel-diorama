import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createMiniatureBird} from './MiniatureBird';
test('gull has a metre-scale closed silhouette and shared geometry',()=>{
  const a=createMiniatureBird(),b=createMiniatureBird();a.update(0,'glide');a.group.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(a.group);expect(bounds.getSize(new THREE.Vector3()).x).toBeGreaterThan(.85);expect(bounds.getSize(new THREE.Vector3()).x).toBeLessThan(1.2);
  expect((a.group.children[0] as THREE.Mesh).geometry).toBe((b.group.children[0] as THREE.Mesh).geometry);
  a.group.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)expect(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))).toBe(true);}});
});
test('flapping is absolute-time deterministic and wings fold for perching',()=>{
  const a=createMiniatureBird(),b=createMiniatureBird();a.update(1,'flap');a.update(2,'flap');b.update(2,'flap');expect(a.leftWing.rotation.toArray()).toEqual(b.leftWing.rotation.toArray());
  const flap=a.leftWing.rotation.z;a.update(2.1,'flap');expect(a.leftWing.rotation.z).not.toBe(flap);
  a.update(0,'perch');a.group.updateMatrixWorld(true);const folded=new THREE.Box3().setFromObject(a.group).getSize(new THREE.Vector3()).x;
  a.update(0,'glide');a.group.updateMatrixWorld(true);expect(new THREE.Box3().setFromObject(a.group).getSize(new THREE.Vector3()).x).toBeGreaterThan(folded);
  expect(()=>a.update(NaN,'flap')).toThrow();
});
test('mirrored wings rise together and both fold backwards, not into a windmill pose',()=>{
  const bird=createMiniatureBird();for(const action of ['flap','glide','perch'] as const){bird.update(.15,action);bird.group.updateMatrixWorld(true);
    const left=new THREE.Vector3(.4,0,0).applyMatrix4(bird.leftWing.matrixWorld),right=new THREE.Vector3(.4,0,0).applyMatrix4(bird.rightWing.matrixWorld);
    expect(left.x).toBeCloseTo(-right.x,6);expect(left.y).toBeCloseTo(right.y,6);expect(left.z).toBeCloseTo(right.z,6);
    if(action==='perch')expect(left.z).toBeLessThan(-.3);
  }
});
