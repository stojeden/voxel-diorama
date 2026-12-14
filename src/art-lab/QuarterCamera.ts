/** Keep close architectural inspection, without wasting almost all depth
 * precision before the camera when viewing a kilometre-wide estate. */
export function quarterNearPlane(orbitDistance:number,clearance=Infinity){
  if(!Number.isFinite(orbitDistance)||orbitDistance<0)throw new Error('Invalid quarter camera distance');
  // Do not clip away the ground between the lens and the bottom of the frame.
  return Math.min(Math.max(.03,clearance*.8),Math.max(.5,Math.min(8,orbitDistance*.005)));
}

// Translate the orbit as a whole so damping and zoom keep their current radius.
export function liftQuarterOrbit(eye:{y:number},target:{y:number},ground=0){
  const dy=Math.max(0,-target.y,Math.max(0,ground)+.065-eye.y);
  eye.y+=dy;
  target.y+=dy;
  return dy;
}
