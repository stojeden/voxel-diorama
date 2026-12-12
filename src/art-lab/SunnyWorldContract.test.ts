import {beforeAll,describe,expect,test} from 'vitest';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import type {SunnyWorldContract} from './SunnyWorldContract';
import {getSunnyQuarterEntrances} from './SunnyQuarterLayout';

describe('Sunny world integration contract',()=>{
  let study:ReturnType<typeof createSunnyQuarterStudy>,world:SunnyWorldContract;
  beforeAll(()=>{study=createSunnyQuarterStudy(false);world=study.getWorldContract();});
  test('is explicit, cached, local and leaves visible resources unchanged',()=>{
    const children=study.group.children.length;
    expect(study.getWorldContract()).toBe(world);
    expect(study.group.children.length).toBe(children);
    expect(world.coordinateSpace).toBe('estate-local-metres');
    const p={x:123,y:.775,z:282};
    expect(world.planWorldToLocal(world.localToPlanWorld(p))).toEqual(p);
    expect(world.transport.journeyVerified).toBe(false);
  });
  test('preserves every actual staircase and differentiates doors from thresholds',()=>{
    const ids=new Set(world.entrances.map(e=>e.id));
    expect(ids.size).toBe(world.entrances.length);
    for(const e of getSunnyQuarterEntrances())expect(ids.has(e.id)).toBe(true);
    expect(world.heroEntrance.id).toBe('21/entry-5');
    expect(world.entrances.find(e=>e.id==='21/entry-5')).toMatchObject({thresholdY:.16,width:1.12,kind:'residential'});
    for(const e of world.entrances){
      expect([e.x,e.y,e.z,e.width,e.height,e.thresholdY].every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...e.normal)).toBeCloseTo(1);
    }
    expect(world.mailDelivery).toHaveLength(world.entrances.filter(e=>e.kind==='residential').length);
    expect(world.mailDelivery.every(m=>m.state==='planned-mount')).toBe(true);
  });
  test('service anchors follow assembled models including rotation and height',()=>{
    expect(world.entrances.find(e=>e.id==='market/customer')).toMatchObject({x:368,z:229,thresholdY:.12});
    const night=world.entrances.find(e=>e.id==='cma/customer')!;
    expect(night.x).toBeCloseTo(316);expect(night.z).toBeCloseTo(121.55);
    expect(night.normal[0]).toBeCloseTo(1);expect(night.normal[1]).toBeCloseTo(0);
    expect(world.entrances.find(e=>e.id==='pavilion/club-front')).toMatchObject({level:1,thresholdY:3.72});
    expect(world.entrances.find(e=>e.id==='pavilion/club-front')?.approach).toMatchObject({supported:false,walkable:false});
    expect(world.entrances.find(e=>e.id==='heating/office')?.thresholdY).toBeCloseTo(.105);
  });
  test('bus and train doors face their platforms, not wheels or opposite sides',()=>{
    const [p0,pt,rail,city]=world.transport.stops;
    expect(p0.hasRenderedVehicle).toBe(false);expect(pt.hasRenderedVehicle).toBe(true);
    expect(p0.doors).toHaveLength(2);expect(rail.doors).toHaveLength(4);
    for(const d of p0.doors){expect(d.normal[1]).toBeCloseTo(1);expect(d.y).toBeCloseTo(.45);}
    expect(city.id).toBe('P0-city');
    expect(city.vehicleForward[0]).toBeCloseTo(-1);
    expect(city.doors[0].x).toBeCloseTo(208.8);
    expect(city.doors[0].z).toBeCloseTo(251.3225,5);
    for(const d of city.doors){expect(d.normal[1]).toBeCloseTo(-1);expect(d.y).toBeCloseTo(.45);}
    for(const d of pt.doors){expect(d.normal[0]).toBeCloseTo(1);expect(d.y).toBeCloseTo(.465);}
    for(const d of rail.doors){expect(d.normal[1]).toBeCloseTo(-1);expect(d.y).toBeCloseTo(.775);}
    expect(pt.waiting[0].x).toBeCloseTo(485.8);
    expect(pt.waiting[0].z).toBeCloseTo(232.1);
    expect(rail.waiting.every(p=>Math.abs(p.y-.775)<1e-8)).toBe(true);
  });
  test('does not fake finished night lighting or mailboxes',()=>{
    expect(world.lighting.dayNightReadiness.ready).toBe(false);
    expect(world.lighting.dayNightReadiness.missingHooks).toContain('streetGlowMesh');
    expect(world.lighting.nightShopLights).toHaveLength(1);
    expect(world.plannedLightSites.every(p=>p.state==='needs-placement-and-rig')).toBe(true);
  });
});
