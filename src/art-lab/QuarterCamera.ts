/** Keep close architectural inspection, without wasting almost all depth
 * precision before the camera when viewing a kilometre-wide estate. */
export function quarterNearPlane(orbitDistance:number){
  if(!Number.isFinite(orbitDistance)||orbitDistance<0)throw new Error('Invalid quarter camera distance');
  return Math.max(.5,Math.min(8,orbitDistance*.005));
}
