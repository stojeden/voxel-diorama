import type {SunnyAnchor,SunnyWorldContract} from './SunnyWorldContract';

// Use the neighborhood footpaths and painted crossings, not shortest lines
// across lawns or driveways. All coordinates are estate-local metres.
export function createSunnyJourneyWalk(contract:SunnyWorldContract):readonly SunnyAnchor[]{
  const home=contract.entrances.find(e=>e.id==='21/entry-5')?.approach;
  const stop=contract.transport.stops.find(s=>s.id==='P0-city')?.doors[0];
  if(!home?.walkable||!stop)throw new Error('Sunny journey: missing 21/F or P0 approach');
  const points:readonly (readonly [number,number])[]=[
    [home.x,home.z],[home.x,-2],[-28,-2],[-28,133],[180,133], // Courtyards
    [180,217],[160,217],[160,245.1],[179.6,245.1],[179.6,239.1],[220,239.1], // Pavilion crossing
    [220,248.8],[213,248.8],[213,250.6],[stop.x,250.6], // Same-side P0 ramp, then curb
  ];
  // Follow the ramp profile instead of interpolating over the curb.
  const result:SunnyAnchor[]=[];
  const push=(x:number,z:number)=>{
    const surface=contract.navigation.surfaceAt(x,z);
    if(!surface||!contract.navigation.isWalkable(x,z,.28))throw new Error(`Sunny journey: blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    result.push({x,y:surface.heightAt(x,z),z});
  };
  push(...points[0]);
  for(let i=1;i<points.length;i++){
    const [x0,z0]=points[i-1],[x1,z1]=points[i],steps=Math.ceil(Math.hypot(x1-x0,z1-z0)/.25);
    for(let j=1;j<=steps;j++)push(x0+(x1-x0)*j/steps,z0+(z1-z0)*j/steps);
  }
  return result;
}
