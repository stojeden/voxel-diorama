import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {batchStaticBoxes} from './StaticBoxBatch';

function boxes(material:THREE.Material,count=2){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,count);
  for(let i=0;i<count;i++)mesh.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(i*3,.5+i,2),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),i*.3),new THREE.Vector3(1+i,.8,2)));
  return mesh;
}
function worldInstances(root:THREE.Group){
  root.updateWorldMatrix(true,true);const matrices:number[][]=[];
  root.traverse(o=>{if(!(o instanceof THREE.InstancedMesh))return;for(let i=0;i<o.count;i++){const m=new THREE.Matrix4();o.getMatrixAt(i,m);matrices.push(new THREE.Matrix4().multiplyMatrices(o.matrixWorld,m).toArray());}});
  return matrices;
}
function renderedBounds(matrices:readonly number[][]){
  const result=new THREE.Box3(),unit=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
  for(const matrix of matrices)result.union(unit.clone().applyMatrix4(new THREE.Matrix4().fromArray(matrix)));
  return result;
}

describe('static architectural box consolidation',()=>{
  test('consolidates different canonical geometry objects and preserves nested world transforms and bounds',()=>{
    const material=new THREE.MeshStandardMaterial(),scene=new THREE.Group(),root=new THREE.Group();
    scene.position.set(-12,3,6);scene.rotation.y=.2;scene.add(root);root.position.set(7,0,3);root.rotation.y=.4;root.scale.set(1.2,1,1.2);
    const a=new THREE.Group(),b=new THREE.Group();a.position.set(10,0,-4);a.rotation.y=.7;b.position.set(-9,0,5);b.rotation.y=-.6;
    const x=boxes(material),y=boxes(material);x.position.y=2;y.scale.set(2,1,1);a.add(x);b.add(y);root.add(a,b);
    const matrices=worldInstances(root),bounds=renderedBounds(matrices);let disposed=0;
    x.geometry.addEventListener('dispose',()=>disposed++);y.geometry.addEventListener('dispose',()=>disposed++);material.addEventListener('dispose',()=>disposed++);
    expect(batchStaticBoxes(root)).toEqual({sourceMeshes:2,batches:1,instances:4});
    const after=worldInstances(root);expect(after).toHaveLength(4);
    for(let i=0;i<after.length;i++)for(let j=0;j<16;j++)expect(after[i][j]).toBeCloseTo(matrices[i][j],5);
    // Object-level AABBs may become looser after consolidation under a rotated
    // root; compare the actual rendered boxes, not those conservative envelopes.
    const actual=renderedBounds(after);for(const side of ['min','max'] as const)for(const axis of ['x','y','z'] as const)expect(actual[side][axis]).toBeCloseTo(bounds[side][axis],5);
    expect(x.parent).toBeNull();expect(y.parent).toBeNull();expect(disposed).toBe(0);expect(root.children.find(o=>o instanceof THREE.InstancedMesh)?.scale.toArray()).toEqual([1,1,1]);
  });
  test('keeps material identity, shadows, render order and layers separate',()=>{
    const root=new THREE.Group(),a=new THREE.MeshStandardMaterial({color:0xffffff}),b=a.clone();
    const meshes=[boxes(a,1),boxes(b,1),boxes(a,1),boxes(a,1),boxes(a,1)];
    meshes[2].castShadow=true;meshes[3].layers.set(2);meshes[4].renderOrder=5;root.add(...meshes);
    expect(batchStaticBoxes(root)).toEqual({sourceMeshes:5,batches:5,instances:5});
    const output=root.children as THREE.InstancedMesh[];expect(output.filter(m=>m.material===a)).toHaveLength(4);expect(output.filter(m=>m.material===b)).toHaveLength(1);
    expect(output.filter(m=>m.castShadow)).toHaveLength(1);expect(output.filter(m=>m.layers.mask===4)).toHaveLength(1);expect(output.filter(m=>m.renderOrder===5)).toHaveLength(1);
  });
  test('does not expose hidden geometry or change glass, per-instance colours, edited boxes and non-box shapes',()=>{
    const root=new THREE.Group(),material=new THREE.MeshStandardMaterial(),glass=boxes(new THREE.MeshStandardMaterial({transparent:true,opacity:.2}));
    const coloured=boxes(material);coloured.setColorAt(0,new THREE.Color('red'));
    const altered=boxes(material);altered.geometry.translate(.1,0,0);
    const cylinder=new THREE.InstancedMesh(new THREE.CylinderGeometry(),material,1),hidden=new THREE.Group();hidden.visible=false;hidden.add(boxes(material));
    const selected=boxes(material);selected.geometry.setDrawRange(0,6);
    root.add(glass,coloured,altered,cylinder,hidden,selected,boxes(material));
    expect(batchStaticBoxes(root)).toEqual({sourceMeshes:1,batches:1,instances:2});
    for(const child of [glass,coloured,altered,cylinder,hidden,selected])expect(child.parent).toBe(root);
    expect(hidden.children).toHaveLength(1);
  });
  test('repeating consolidation does not multiply instances',()=>{
    const root=new THREE.Group(),material=new THREE.MeshStandardMaterial();root.add(boxes(material),boxes(material));batchStaticBoxes(root);
    expect(batchStaticBoxes(root)).toEqual({sourceMeshes:1,batches:1,instances:4});expect(root.children).toHaveLength(1);
  });
});
