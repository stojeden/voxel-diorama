import {expect,test} from 'vitest';
import {createSunnyJourneyWalk} from './SunnyJourneyWalk';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';

test('21/F reaches P0 using real walkable paths and the raised platform',()=>{
  const world=createSunnyQuarterStudy(false).getWorldContract();
  const points=createSunnyJourneyWalk(world);
  const start=world.entrances.find(e=>e.id==='21/entry-5')!.approach;
  expect(points[0]).toEqual({x:start.x,y:start.y,z:start.z});
  const end=points[points.length-1];
  expect(end).toMatchObject({x:world.transport.stops.find(s=>s.id==='P0-city')!.doors[0].x,z:250.6});
  expect(points.every(p=>p.z<251)).toBe(true);
  expect(end.y).toBeCloseTo(.18,5);
  expect(points.some(p=>world.navigation.surfaceAt(p.x,p.z)?.kind==='crossing')).toBe(true);
  expect(points.some(p=>world.navigation.surfaceAt(p.x,p.z)?.kind==='ramp')).toBe(true);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeLessThanOrEqual(.250001);
    expect(world.navigation.isWalkable((a.x+b.x)/2,(a.z+b.z)/2,.25)).toBe(true);
  }
},20000);
