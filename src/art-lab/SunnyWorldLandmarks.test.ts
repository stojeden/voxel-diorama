import {describe,expect,test} from 'vitest';
import {Box3,Vector3} from 'three';
import {createSunnyWorldLandmarks} from './SunnyWorldLandmarks';
import {SUNNY_QUARTER,SUNNY_QUARTER_ORIGIN,getSunnyQuarterEntrances} from './SunnyQuarterLayout';
import {createFamilyBuilding,getFamilyPlan} from './BuildingFamily';
import {createRibbonBuilding,getRibbonPlan} from './RibbonBuilding';
import {transformQuarterPoint} from './QuarterLayout';
import {SUNNY_WATERS} from './SunnyLandscape';
import {SUNNY_MARKET_BUILDING_POSE} from './SunnyMarketHub';

function inside(x:number,z:number,points:readonly (readonly [number,number])[]){
  let result=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])result=!result;
  }
  return result;
}
const world=createSunnyWorldLandmarks();
describe('Sunny living-world landmarks',()=>{
  test('uses current local estate bounds, exact sixth entrance and explicit origin only',()=>{
    expect(world.bounds).toEqual(SUNNY_QUARTER.bounds);
    expect(world.origin).toEqual(SUNNY_QUARTER_ORIGIN);
    const entry=getSunnyQuarterEntrances().find(e=>e.id==='21/entry-5')!;
    expect(world.heroEntrance).toMatchObject(entry);
    expect(world.heroEntrance.staircase).toBe('F');
    expect(world.heroEntrance.x).not.toBe(entry.x+world.origin.x);
    expect(world.seed).toBe(203071);
    expect(world.waters.map(({x,z,rx,rz})=>({x,z,rx,rz}))).toEqual(SUNNY_WATERS);
    expect(world.waters.every(w=>w.surfaceY===-.08)).toBe(true);
  });
  test('all 27 actual residential buildings expose correct raised roof caps, not nominal 36m planes',()=>{
    for(const building of SUNNY_QUARTER.buildings){
      const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
      const roofs=world.roofs.filter(r=>r.buildingId===building.id);
      expect(roofs.length,building.id).toBeGreaterThan(0);
      for(const roof of roofs){
        const x=(roof.minX+roof.maxX)/2,z=(roof.minZ+roof.maxZ)/2;
        expect(roof.surfaceAt(x,z)).toBeCloseTo(plan.height+(building.kind==='ribbon'?.225:.255),8);
        expect(roof.peak).toBeGreaterThan(roof.surfaceAt(x,z));
        expect(roof.obstacles!.length).toBeGreaterThan(0);
      }
    }
  });
  test('roof cap height matches the actual rendered cap geometry in both building systems',()=>{
    for(const kind of ['family','ribbon'] as const){
      const building=SUNNY_QUARTER.buildings.find(b=>b.kind===kind)!;
      const model=building.kind==='ribbon'?createRibbonBuilding(building.variant):createFamilyBuilding(building.variant);
      const cap=model.getObjectByName('single-roof-cap');
      expect(cap,kind).toBeDefined();
      const bounds=new Box3().setFromObject(cap!);
      const roof=world.roofs.find(r=>r.buildingId===building.id)!;
      expect(roof.surfaceAt(0,0)).toBeCloseTo(bounds.max.y,5);
      expect(bounds.getSize(new Vector3()).y).toBeGreaterThan(.18);
    }
  });
  test('safe perch patches never cover the L courtyard or diagonal ribbon exterior',()=>{
    for(const building of SUNNY_QUARTER.buildings){
      const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
      const polygon=plan.outline.map(p=>transformQuarterPoint(p,building));
      for(const roof of world.roofs.filter(r=>r.buildingId===building.id)){
        for(const fx of [0,.5,1])for(const fz of [0,.5,1])
          expect(inside(roof.minX+(roof.maxX-roof.minX)*fx,roof.minZ+(roof.maxZ-roof.minZ)*fz,polygon),roof.id).toBe(true);
      }
    }
    const corner=SUNNY_QUARTER.buildings.find(b=>b.id==='17')!;
    const [x,z]=transformQuarterPoint([5,10],corner);
    expect(world.roofs.filter(r=>r.buildingId==='17').some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ)).toBe(false);
  });
  test('service roofs use finished surfaces, with tall clerestory excluded from lower hall perch space',()=>{
    const heights:Record<string,number>={
      'school/main-roof':11.12,'school/connector-roof':3.68,
      'pavilion/club-roof-coping':7.47,'pavilion/retail-roof':3.82,
      'heating/hall-roof':13.345,'heating/clerestory-roof':14.915,
      'tower-service/service-roof':3.545,
      'night/roof':3.85,'rail/canopy':3.775,'rail/office-roof':3.325,
    };
    for(const [id,height] of Object.entries(heights)){
      const roof=world.roofs.find(r=>r.id===id)!;expect(roof,id).toBeDefined();
      expect(roof.surfaceAt((roof.minX+roof.maxX)/2,(roof.minZ+roof.maxZ)/2)).toBeCloseTo(height,8);
    }
    const hall=world.roofs.find(r=>r.id==='heating/hall-roof')!;
    expect(hall.obstacles!.some(b=>542>b.minX&&542<b.maxX&&200>b.minZ&&200<b.maxZ)).toBe(true);
    const market=world.roofs.find(r=>r.id==='market/roof')!,p=SUNNY_MARKET_BUILDING_POSE;
    expect(market.surfaceAt(p.x,p.z-11)).toBeCloseTo(5.4);
    expect(market.surfaceAt(p.x+6.15,p.z-11)).toBeCloseTo(4.75);
    expect(market.surfaceAt(p.x,p.z-3.7)).toBeCloseTo(4.1);
  });
  test('masts are actual tower and chimney, not invented megablock roofs',()=>{
    expect(world.masts[0]).toMatchObject({id:'rtv',x:510,z:60,top:66.205});
    expect(world.masts[0].radius).toBeCloseTo(6.445,8);
    expect(world.masts[1]).toMatchObject({id:'chimney',x:521,z:197,radius:1.9});
    expect(world.masts[1].top).toBeCloseTo(46.005+.09*Math.sin(Math.PI/3),8);
    expect(world.roofs.some(r=>r.buildingId==='rtv'||r.buildingId==='chimney')).toBe(false);
  });
  test('all spatial contracts are finite, stable and valid local rectangles',()=>{
    expect(createSunnyWorldLandmarks().roofs.map(r=>r.id)).toEqual(world.roofs.map(r=>r.id));
    expect(new Set(world.roofs.map(r=>r.id)).size).toBe(world.roofs.length);
    for(const r of world.roofs){
      expect([r.minX,r.maxX,r.minZ,r.maxZ,r.peak,r.surfaceAt((r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2)].every(Number.isFinite)).toBe(true);
      expect(r.maxX).toBeGreaterThan(r.minX);expect(r.maxZ).toBeGreaterThan(r.minZ);
      expect(r.minX).toBeGreaterThanOrEqual(world.bounds.minX);expect(r.maxX).toBeLessThanOrEqual(world.bounds.maxX);
      expect(r.minZ).toBeGreaterThanOrEqual(world.bounds.minZ);expect(r.maxZ).toBeLessThanOrEqual(world.bounds.maxZ);
      expect(r.obstacles!.every(b=>Object.values(b).every(Number.isFinite))).toBe(true);
    }
  });
});
