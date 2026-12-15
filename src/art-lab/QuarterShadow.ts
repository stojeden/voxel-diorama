import * as THREE from 'three';

export type ShadowStudy=boolean|'district';

/** Offset follows the actual shadow texel footprint, including the Low profile. */
export function tuneQuarterShadowBias(light:THREE.DirectionalLight){
  const c=light.shadow.camera,texel=Math.max((c.right-c.left)/light.shadow.mapSize.x,(c.top-c.bottom)/light.shadow.mapSize.y);
  light.shadow.bias=-.002/(c.far-c.near);
  light.shadow.normalBias=Math.max(.025,texel*.5);
  // A three-texel PCF radius covered metres on the full estate and sampled
  // through thin roofs. Keep the filter footprint consistent with this bias.
  light.shadow.radius=1;
}

/** Keep the existing sun direction, but cover the complete growing preview.
 * Resolution is unchanged: this is a coverage fix, not another shadow map. */
export function fitQuarterShadow(light:THREE.DirectionalLight,bounds:THREE.Box3,padding=3,grid?:ReturnType<typeof createShadowGrid>,focus?:THREE.Vector3){
  if(bounds.isEmpty())throw new Error('Cannot fit shadows to an empty quarter');
  const direction=light.position.clone().sub(light.target.position).normalize();
  if(direction.lengthSq()===0)throw new Error('Quarter sun needs a direction');
  const center=bounds.getCenter(new THREE.Vector3()),span=bounds.getSize(new THREE.Vector3());
  light.target.position.copy(center);
  light.position.copy(center).addScaledVector(direction,span.length()+padding);
  light.updateMatrixWorld(true);light.target.updateMatrixWorld(true);
  const camera=light.shadow.camera;
  // Three's lookAt perturbs a vertical ray if up is parallel to it.
  if(grid){
    if(Math.hypot(direction.x,direction.z)<1e-6)camera.up.set(0,0,-1);
    else camera.up.set(0,1,0);
  }
  light.shadow.updateMatrices(light);
  const basis=grid?.basis(direction);
  const view=camera.matrixWorldInverse;
  const box=bounds.clone().applyMatrix4(basis?new THREE.Matrix4().multiplyMatrices(basis,view):view);
  if(basis){
    // Hold scale fixed over the usual range of daytime elevations.
    box.max.x=Math.max(box.max.x,-box.min.x,.5*(span.x+span.y*1.6));box.min.x=-box.max.x;
    box.max.y=Math.max(box.max.y,-box.min.y,.5*(span.z+span.y*1.1));box.min.y=-box.max.y;
  }
  Object.assign(light.shadow.camera,{
    left:box.min.x-padding,right:box.max.x+padding,
    bottom:box.min.y-padding,top:box.max.y+padding,
    near:Math.max(.1,-box.max.z-padding),far:-box.min.z+padding,
  });
  if(grid&&focus)grid(light,focus);
  camera.updateProjectionMatrix();
  if(basis){
    camera.projectionMatrix.multiply(basis);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  // Bias is normalised shadow depth, unlike normalBias (world metres). The
  // small-study value -.0002 became tens of centimetres after fitting a whole
  // estate and pulled the comparison into flat roofs, causing moving stripes.
  // Preserve a 2 mm depth offset regardless of the fitted world size.
  tuneQuarterShadowBias(light);
  light.shadow.updateMatrices(light);light.shadow.needsUpdate=true;
}

// Keep the shadow texel phase at the viewed surface as the sun moves.
// Reproject the current focus in BOTH grids: walking the camera with the
// clock stopped must never drag the grid across a stationary building.
export function createShadowGrid(planar=false){
  const previous=new THREE.Matrix4(),old=new THREE.Vector3(),now=new THREE.Vector3();
  const transform=new THREE.Matrix4();
  let ready=false;
  const snap=(light:THREE.DirectionalLight,focus:THREE.Vector3)=>{
    const {camera:c,mapSize:size}=light.shadow;
    const dx=(c.right-c.left)/size.x,dy=(c.top-c.bottom)/size.y;
    now.copy(focus).applyMatrix4(c.matrixWorldInverse).applyMatrix4(transform);
    if(ready)old.copy(focus).applyMatrix4(previous);
    const x=(now.x-c.left)/dx-old.x,y=(now.y-c.bottom)/dy-old.y;
    const sx=(x-Math.round(x))*dx,sy=(y-Math.round(y))*dy;
    c.left+=sx;c.right+=sx;c.bottom+=sy;c.top+=sy;
    previous.set(1/dx,0,0,-c.left/dx,0,1/dy,0,-c.bottom/dy,0,0,1,0,0,0,0,1).multiply(transform).multiply(c.matrixWorldInverse);
    ready=true;
  };
  return Object.assign(snap,{basis(dir:THREE.Vector3){
    const h=Math.hypot(dir.x,dir.z);
    if(!planar||h<1e-6){transform.identity();return;}
    // Rotate the light's right/up basis back onto world X/-Z. Scaling
    // its up axis by 1/sin(elevation) cancels foreshortening of the ground
    // plane. Bound the stretch at 4x near the horizon. Keep light depth
    // intact so occluders and receivers on a single ray still coincide.
    const x=dir.x/h,z=dir.z/h,k=Math.max(.25,dir.y);
    return transform.set(z,-x/k,0,0,x,z/k,0,0,0,0,1,0,0,0,0,1);
  }});
}

// Thin, shallow trim can occupy a whole texel or disappear on the next
// rasterisation. Keep the actual mesh for colour, contact and sky shading.
// Deep balcony slabs, canopies and tall panels still cast directional shadows.
export function filterFacadeCasters(root:THREE.Object3D,fine=false){
  const stems=new THREE.MeshDepthMaterial();
  stems.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      if(length(instanceMatrix[0].xyz)<.03)gl_Position=vec4(2.,2.,2.,1.);
    `);
  };
  const contactOnly:THREE.Mesh[]=[];
  const depth=new THREE.MeshDepthMaterial();
  depth.customProgramCacheKey=()=>fine?'estate-depth-fine':'estate-depth';
  depth.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      if(${fine?'size.z<.06 || ':''}(size.z<.58 && min(size.x,size.y)<.29))gl_Position=vec4(2.,2.,2.,1.);
    `);
  };
  const meshes:THREE.InstancedMesh[]=[];
  root.traverse(o=>{
    if(!(o instanceof THREE.InstancedMesh)||!o.castShadow||o.customDepthMaterial)return;
    if(fine&&(o.name.startsWith('playground fence / ')||o.name==='Grove / edging')){
      o.castShadow=false;contactOnly.push(o);
    }else if(fine&&o.name==='Grove / stems'){
      o.customDepthMaterial=stems;meshes.push(o);
    }else if(o.name==='Estate / fittings'||o.name==='27 / prefab'){
      o.customDepthMaterial=depth;
      meshes.push(o);
    }
  });
  return ()=>{
    for(const mesh of meshes)mesh.customDepthMaterial=undefined;
    for(const mesh of contactOnly)mesh.castShadow=true;
    stems.dispose();depth.dispose();
  };
}
