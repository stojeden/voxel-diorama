import {expect,test} from 'vitest';
import * as THREE from 'three';
import {courtyardGarden} from './CourtyardGarden';
import {pointInPolygon,pointSegmentDistance} from './CourtyardLayout';
import {quarterPavingPatches} from './QuarterStudy';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';

test('pilot keeps wind pivots and restores original foliage on removal',()=>{
  const root=new THREE.Group(),pivot=new THREE.Group();
  pivot.position.set(53,4,73);
  const geometry=new THREE.IcosahedronGeometry(),material=new THREE.MeshStandardMaterial();
  const crown=new THREE.InstancedMesh(geometry,material,1);
  crown.name='tree-crown';root.add(pivot);pivot.add(crown);
  const garden=courtyardGarden(root,20260722);
  expect(crown.parent).toBe(pivot);
  expect(crown.geometry).not.toBe(geometry);
  expect(crown.geometry.attributes.color.count).toBe(crown.geometry.attributes.position.count);
  garden.dispose();
  expect(crown.geometry).toBe(geometry);
  expect(crown.material).toBe(material);
  expect(root.children).toEqual([pivot]);
});

test('both batches leave the shortcut and paved areas open',()=>{
  const root=new THREE.Group(),garden=courtyardGarden(root,20260722);
  const patches=quarterPavingPatches(SUNNY_QUARTER).map(({points,id})=>{
    const box=new THREE.Box2();
    for(const [x,z] of points)box.expandByPoint(new THREE.Vector2(x,z));
    return {points,id,box};
  });
  const point=new THREE.Vector2(),matrix=new THREE.Matrix4();
  const batches=root.getObjectByName('27 / verge')!.children as THREE.InstancedMesh[];
  expect(batches).toHaveLength(2);
  for(const batch of batches){
    expect(batch.count).toBeGreaterThan(0);
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix);
      const x=matrix.elements[12],z=matrix.elements[14];
      point.set(x,z);
      if(pointSegmentDistance(x,z,[46.9,75],[59.1,62])<1.37)throw Error('shortcut');
      for(const {points,id,box} of patches)
        if(box.containsPoint(point)&&pointInPolygon(x,z,points))throw Error(id+' '+x+','+z);
    }
  }
  garden.dispose();
});
