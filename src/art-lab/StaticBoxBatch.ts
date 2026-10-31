import * as THREE from 'three';

export interface StaticBoxBatchResult {
  sourceMeshes:number;
  batches:number;
  instances:number;
}

const unitBox=new THREE.BoxGeometry(1,1,1);

/** Parameters alone are insufficient: callers may have edited a BoxGeometry buffer. */
function isCanonicalBox(geometry:THREE.BufferGeometry):boolean{
  let same=geometry instanceof THREE.BoxGeometry&&geometry.drawRange.start===0&&geometry.drawRange.count===Infinity&&Object.keys(geometry.morphAttributes).length===0;
  if(same){
    const names=Object.keys(geometry.attributes);
    same=names.length===3&&['position','normal','uv'].every(name=>{
      const a=geometry.getAttribute(name),b=unitBox.getAttribute(name);
      if(!a||a.itemSize!==b.itemSize||a.count!==b.count)return false;
      for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)if(a.getComponent(i,j)!==b.getComponent(i,j))return false;
      return true;
    });
    const a=geometry.index,b=unitBox.index!;
    same=same&&!!a&&a.count===b.count;
    if(same)for(let i=0;i<b.count;i++)if(a!.getX(i)!==b.getX(i)){same=false;break;}
  }
  return same;
}

/**
 * Consolidate static architectural box fittings across placed assets, not foliage.
 * The caller supplies only a static architecture subtree. Original shared resources
 * are neither mutated nor disposed; transparent and non-canonical geometry stays put.
 */
export function batchStaticBoxes(group:THREE.Group):StaticBoxBatchResult{
  group.updateWorldMatrix(true,true);
  if(Math.abs(group.matrixWorld.determinant())<1e-12)throw new Error('Cannot batch architecture under a singular transform');
  const inverse=group.matrixWorld.clone().invert(),instance=new THREE.Matrix4();
  type Batch={material:THREE.Material;castShadow:boolean;receiveShadow:boolean;layers:number;renderOrder:number;frustumCulled:boolean;matrices:THREE.Matrix4[]};
  const batches=new Map<string,Batch>(),sources:THREE.InstancedMesh[]=[];
  group.traverse(object=>{
    if(!(object instanceof THREE.InstancedMesh)||Array.isArray(object.material)||object.material.transparent||object.instanceColor||object.morphTexture||object.customDepthMaterial||object.customDistanceMaterial||object.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||object.onAfterRender!==THREE.Object3D.prototype.onAfterRender||!isCanonicalBox(object.geometry))return;
    // Moving hidden descendants to the visible root would accidentally reveal them.
    for(let ancestor:THREE.Object3D|null=object;ancestor;ancestor=ancestor.parent){if(!ancestor.visible)return;if(ancestor!==object&&ancestor!==group&&ancestor instanceof THREE.Group&&ancestor.renderOrder!==0)return;if(ancestor===group)break;}
    if(object.count===0)return;
    const key=[object.material.uuid,object.castShadow,object.receiveShadow,object.layers.mask,object.renderOrder,object.frustumCulled].join('/');
    let batch=batches.get(key);
    if(!batch){batch={material:object.material,castShadow:object.castShadow,receiveShadow:object.receiveShadow,layers:object.layers.mask,renderOrder:object.renderOrder,frustumCulled:object.frustumCulled,matrices:[]};batches.set(key,batch);}
    const transform=new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld);
    for(let i=0;i<object.count;i++){object.getMatrixAt(i,instance);batch.matrices.push(new THREE.Matrix4().multiplyMatrices(transform,instance));}
    sources.push(object);
  });
  // Do not modify parent.children during traversal.
  for(const source of sources)source.removeFromParent();
  let instances=0;
  for(const batch of batches.values()){
    const mesh=new THREE.InstancedMesh(unitBox,batch.material,batch.matrices.length);
    mesh.name=`quarter / static boxes / ${batch.material.name||batch.material.type}`;
    batch.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.castShadow=batch.castShadow;mesh.receiveShadow=batch.receiveShadow;mesh.layers.mask=batch.layers;
    mesh.renderOrder=batch.renderOrder;mesh.frustumCulled=batch.frustumCulled;
    mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);instances+=mesh.count;
  }
  const result={sourceMeshes:sources.length,batches:batches.size,instances};
  group.userData.staticBoxBatch=result;return result;
}
