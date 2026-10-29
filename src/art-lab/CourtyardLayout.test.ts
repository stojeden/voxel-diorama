import { describe, expect, test } from 'vitest';
import { COURTYARD, canPlantCourtyard, canPlaceCourtyardTree, courtyardBuildingFootprints,
  courtyardEntrances, courtyardParkingFootprints, courtyardShopFootprint,
  pathSamples, pointInPolygon, pointSegmentDistance, transformCourtyardPoint, type CourtyardPoint } from './CourtyardLayout';
import { BENCH_PAD, benchPadFootprints, courtyardPathOutline, courtyardTreesForRendering, distanceToPathSurface } from './CourtyardLayout';

function segmentsMeet(a:CourtyardPoint,b:CourtyardPoint,c:CourtyardPoint,d:CourtyardPoint):boolean{
  const cross=(p:CourtyardPoint,q:CourtyardPoint,r:CourtyardPoint)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  if([pointSegmentDistance(a[0],a[1],c,d),pointSegmentDistance(b[0],b[1],c,d),pointSegmentDistance(c[0],c[1],a,b),pointSegmentDistance(d[0],d[1],a,b)].some(v=>v<1e-6))return true;
  return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
}

describe('complete B3 courtyard layout',()=>{
  test('uses the three accepted building families with stable, distinct identities',()=>{
    expect(COURTYARD.buildings.map(b=>b.variant).sort()).toEqual(['corner','long','short']);
    expect(new Set(COURTYARD.buildings.map(b=>b.id)).size).toBe(3);
    const footprints=courtyardBuildingFootprints();
    for(let i=0;i<footprints.length;i++)for(let j=i+1;j<footprints.length;j++){
      for(const p of footprints[i].points)expect(pointInPolygon(p[0],p[1],footprints[j].points)).toBe(false);
      for(const p of footprints[j].points)expect(pointInPolygon(p[0],p[1],footprints[i].points)).toBe(false);
    }
    for(const b of footprints)for(const p of courtyardShopFootprint)expect(pointInPolygon(p[0],p[1],b.points)).toBe(false);
  });
  test('derives all seven entrance approaches from actual rotated building doors',()=>{
    const doors=courtyardEntrances();expect(doors).toHaveLength(7);
    for(const door of doors){
      const path=pathSamples.find(p=>p.id===door.id)!;
      expect(path).toBeTruthy();
      expect(Math.hypot(path.points[0][0]-door.x,path.points[0][1]-door.z)).toBeCloseTo(.05);
      expect(path.width).toBeGreaterThanOrEqual(1.5);
      expect(Math.hypot(...door.normal)).toBeCloseTo(1);
    }
    const store=pathSamples.find(p=>p.id==='shop-entry')!;
    expect(store.points[0]).toEqual([COURTYARD.shopEntry.x,COURTYARD.shopEntry.z]);
  });
  test('all paths, shop, bench approaches and crossings are one connected pedestrian network',()=>{
    const adjacent=(i:number,j:number)=>{
      const a=pathSamples[i].points,b=pathSamples[j].points;
      for(let ai=1;ai<a.length;ai++)for(let bi=1;bi<b.length;bi++)if(segmentsMeet(a[ai-1],a[ai],b[bi-1],b[bi]))return true;
      return false;
    };
    const seen=new Set([0]),queue=[0];
    while(queue.length){const index=queue.shift()!;for(let j=0;j<pathSamples.length;j++)if(!seen.has(j)&&adjacent(index,j)){seen.add(j);queue.push(j);}}
    expect(pathSamples.filter((_,i)=>!seen.has(i)).map(p=>p.id)).toEqual([]);
  });
  test('walkways never go through building volumes, shop or parked cars',()=>{
    const forbidden=[...courtyardBuildingFootprints().map(p=>p.points),courtyardShopFootprint];
    for(const path of pathSamples)for(let i=1;i<path.points.length;i++){
      const a=path.points[i-1],b=path.points[i];
      for(let sample=1;sample<=100;sample++){
        const t=sample/100,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        // The shop's expanded facade footprint intentionally includes the last 16 cm of its threshold.
        for(let p=0;p<forbidden.length;p++){
          if(path.id==='shop-entry'&&p===forbidden.length-1&&sample<12)continue;
          expect(pointInPolygon(x,z,forbidden[p]),`${path.id} intersects volume at ${x},${z}`).toBe(false);
        }
        for(const parking of courtyardParkingFootprints)expect(pointInPolygon(x,z,parking.points),`${path.id} crosses ${parking.id}`).toBe(false);
      }
    }
  });
  test('parking bays hold full-size cars, leaving an inner pedestrian strip behind them',()=>{
    expect(COURTYARD.carSlots).toHaveLength(17);
    for(const row of COURTYARD.parking){
      expect(row.width/row.count).toBeGreaterThanOrEqual(2.5);
      expect(row.depth).toBe(5);
      const footprint=courtyardParkingFootprints.find(p=>p.id===row.id)!.points;
      for(const slot of COURTYARD.carSlots.filter(c=>c.id.startsWith(row.id)))for(const corner of [[-1,-2.25],[1,-2.25],[1,2.25],[-1,2.25]] as CourtyardPoint[]){
        const p=transformCourtyardPoint(corner,slot);
        expect(pointInPolygon(p[0],p[1],footprint),slot.id).toBe(true);
      }
    }
    for(const building of courtyardBuildingFootprints()){
      const nearestRoad=Math.min(...building.points.map(([x,z])=>Math.min(Math.abs(Math.abs(x)-COURTYARD.road.x),Math.abs(Math.abs(z)-COURTYARD.road.z))));
      expect(nearestRoad,building.id).toBeLessThanOrEqual(10.01);
    }
  });
  test('trees have ground access clearance and crowns do not enter buildings',()=>{
    expect(COURTYARD.trees.length).toBeGreaterThanOrEqual(24);
    const rendered=courtyardTreesForRendering();
    expect(rendered.length).toBe(COURTYARD.trees.length);
    const rejected=rendered.filter(t=>!canPlaceCourtyardTree(t.x,t.z,.25,t.r));
    expect(rejected).toEqual([]);
  });
  test('plant placement rejects full furniture and path footprints, not just their centres',()=>{
    expect(canPlantCourtyard(-18,-14,.2)).toBe(false);
    expect(canPlantCourtyard(COURTYARD.shop.x,COURTYARD.shop.z,.2)).toBe(false);
    expect(canPlantCourtyard(-10,9,.6)).toBe(false);
    expect(canPlantCourtyard(0,-7,.4)).toBe(false);
    expect(canPlantCourtyard(-34,0,.4)).toBe(false);
    expect(canPlantCourtyard(-12,-21.5,.4)).toBe(false);
    expect(canPlantCourtyard(15,-11.5,.3)).toBe(true);
  });
  test('road loop has an explicit connected entry to the scene edge, not a sealed racetrack',()=>{
    const entry=COURTYARD.roadEntry;
    expect(entry.fromZ).toBe(COURTYARD.road.z);
    expect(entry.toZ).toBe(COURTYARD.bounds.maxZ);
    expect(entry.width).toBe(COURTYARD.road.width);
    expect(canPlantCourtyard(entry.x,30,.2)).toBe(false);
    expect(canPlantCourtyard(entry.x+entry.width/2+.05,30,.2)).toBe(false);
  });
  test('every bench approach actually enters its rendered paved pad, without a grass gap',()=>{
    for(const bench of COURTYARD.benches){
      const path=pathSamples.find(p=>p.id===bench.pathId)!;
      const pad=benchPadFootprints.find(p=>p.id===bench.id)!;
      const end=path.points[path.points.length-1];
      expect(pointInPolygon(end[0],end[1],pad.points),bench.id).toBe(true);
      expect(path.width).toBeLessThanOrEqual(Math.min(BENCH_PAD.width,BENCH_PAD.depth));
    }
  });
  test('closed walks have a real hole and finite corner joins, with matching planting exclusion',()=>{
    const loop=pathSamples.find(p=>p.id==='inner-loop')!;
    const shape=courtyardPathOutline(loop);
    expect(shape.holes.length).toBe(1);
    expect(distanceToPathSurface(-25.2,-7,loop)).toBe(0);
    expect(distanceToPathSurface(-15,-2,loop)).toBeGreaterThan(5);
    // The miter corner is part of the drawn path even away from either centre-line segment.
    expect(distanceToPathSurface(-25.8,-18.8,loop)).toBe(0);
    expect(canPlantCourtyard(-25.8,-18.8,.05)).toBe(false);
    for(const p of [...shape.outer,...shape.holes.flat()])expect(p.every(Number.isFinite)).toBe(true);
    const outside=pathSamples.find(p=>p.id==='outer-walk')!;
    expect(outside.points.length).toBeGreaterThan(45);
    expect(outside.points.some(p=>p[0]===-37.25&&p[1]===-30.25)).toBe(false);
  });
});
