import {describe,test,expect} from 'vitest';
import * as THREE from 'three';
import {SUNNY_NIGHT_POSE,SUNNY_RAIL_POSE,createSunnyCompletion,sunnyCompletionPaving,sunnyNightRamps,canPlantSunnyComplete} from './SunnyCompletion';
import {SUNNY_WATERS,sunnyLandscapeHeight,sunnyMeadowPlacements,createSunnyLandscape,sunnyWaterRadius} from './SunnyLandscape';
import {transformQuarterPoint} from './QuarterLayout';
import {distanceToPolygon} from './CourtyardLayout';
import {nightShopEntrances} from './NightShopStudy';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {quarterPavingPatches} from './QuarterStudy';
const paving=()=>[...quarterPavingPatches(SUNNY_QUARTER),...sunnyCompletionPaving()];
const covers=(x:number,z:number)=>paving().some(p=>distanceToPolygon(x,z,p.points)<1e-5);
describe('complete U4 composition, without production simulation migration',()=>{
  test('Cma occupies its accepted plot, faces the collector and has both real thresholds connected',()=>{
    expect(SUNNY_NIGHT_POSE).toEqual({x:313,z:119,rotation:Math.PI/2});
    for(const e of nightShopEntrances()){const [x,z]=transformQuarterPoint([e.x,e.z],SUNNY_NIGHT_POSE);expect(covers(x,z)).toBe(true);}
    expect(sunnyNightRamps()).toHaveLength(2);
    for(const r of sunnyNightRamps()){expect(r.bottom).toBe(.045);expect(r.top).toBe(.12);expect(covers(r.x+r.normal*r.depth,r.z)).toBe(true);}
    for(const p of [[294,103.65],[302,119],[318,125],[325,119]])expect(covers(p[0],p[1])).toBe(true);
    expect(canPlantSunnyComplete(313,119,.2)).toBe(false);
  });
  test('rail track reaches both map edges and station approach meets the real ramp landing',()=>{
    expect(SUNNY_RAIL_POSE).toEqual({x:190,z:282,rotation:Math.PI});
    expect(transformQuarterPoint([17,14.5],SUNNY_RAIL_POSE)).toEqual([173,267.5]);
    for(const p of [[173,255],[173,267.5],[-80,285],[610,285]])expect(covers(p[0],p[1])).toBe(true);
  });
  test('all reusable places are assembled at metre scale without their old terrain tiles',()=>{
    const {group}=createSunnyCompletion(false);group.updateMatrixWorld(true);
    for(const name of ['B3 / ĆMA do osadzenia','Sunny / municipal rail station','Sunny / grocery 06–23','Sunny / guarded parking']){const place=group.getObjectByName(name)!;expect(place,name).toBeTruthy();expect(place.scale.toArray()).toEqual([1,1,1]);}
    expect(group.getObjectByName('Sunny / guarded parking')!.userData.bays).toBe(32);
    let tiles=0;group.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry.type==='RoundedBoxGeometry')tiles++;});expect(tiles).toBe(0);
    const light=group.getObjectByName('ĆMA / interior light') as THREE.PointLight;expect(light.intensity).toBeGreaterThan(0);expect(light.castShadow).toBe(false);
  });
  test('lakes are depressed into the sole estate ground, not overlaid on a flat lawn',()=>{
    for(const p of SUNNY_WATERS){expect(sunnyLandscapeHeight(p.x,p.z)).toBeLessThan(-.08);for(let i=0;i<64;i++){const a=i/64*Math.PI*2;expect(sunnyLandscapeHeight(p.x+Math.cos(a)*p.rx,p.z+Math.sin(a)*p.rz)).toBeLessThan(-.08);}}
    expect(sunnyLandscapeHeight(0,100)).toBe(0);
    for(const p of SUNNY_WATERS)expect(canPlantSunnyComplete(p.x,p.z,.2)).toBe(false);
    const {group}=createSunnyLandscape();expect(group.getObjectByName('Sunny / meadow lake')).toBeTruthy();expect(group.getObjectByName('Sunny / meadow puddle')).toBeTruthy();
    expect(group.getObjectByName('Sunny / grazing cow')).toBeTruthy();
  });
  test('meadow seed is repeatable and grass roots stay on dry terrain inside the full U4 edge',()=>{
    const a=sunnyMeadowPlacements();expect(a).toEqual(sunnyMeadowPlacements());expect(a.length).toBeGreaterThan(12000);
    for(const p of a){expect(p.x).toBeGreaterThan(-80);expect(p.x).toBeLessThan(610);expect(p.z).toBeGreaterThan(-150);expect(p.z).toBeLessThan(-37);expect(sunnyLandscapeHeight(p.x,p.z)).toBe(0);for(const water of SUNNY_WATERS)expect(sunnyWaterRadius(p.x,p.z,water)).toBeGreaterThanOrEqual(1.45);}
  });
});
