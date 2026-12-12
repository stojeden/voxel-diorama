import * as THREE from 'three';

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
export function fitQuarterShadow(light:THREE.DirectionalLight,bounds:THREE.Box3,padding=3){
  if(bounds.isEmpty())throw new Error('Cannot fit shadows to an empty quarter');
  const direction=light.position.clone().sub(light.target.position).normalize();
  if(direction.lengthSq()===0)throw new Error('Quarter sun needs a direction');
  const center=bounds.getCenter(new THREE.Vector3());
  light.target.position.copy(center);
  light.position.copy(center).addScaledVector(direction,bounds.getSize(new THREE.Vector3()).length()+padding);
  light.updateMatrixWorld(true);light.target.updateMatrixWorld(true);
  light.shadow.updateMatrices(light);
  const box=bounds.clone().applyMatrix4(light.shadow.camera.matrixWorldInverse);
  Object.assign(light.shadow.camera,{
    left:box.min.x-padding,right:box.max.x+padding,
    bottom:box.min.y-padding,top:box.max.y+padding,
    near:Math.max(.1,-box.max.z-padding),far:-box.min.z+padding,
  });
  light.shadow.camera.updateProjectionMatrix();
  // Bias is normalised shadow depth, unlike normalBias (world metres). The
  // small-study value -.0002 became tens of centimetres after fitting a whole
  // estate and pulled the comparison into flat roofs, causing moving stripes.
  // Preserve a2mm depth offset regardless of the fitted world size.
  tuneQuarterShadowBias(light);
  light.shadow.updateMatrices(light);light.shadow.needsUpdate=true;
}
