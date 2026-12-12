import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import approved from '../../docs/superpowers/specs/assets/2026-11-02-sloneczne-urban-plan-u4.json';
import {getFamilyPlan} from './BuildingFamily';
import {getRibbonPlan} from './RibbonBuilding';
import {distanceToPolygon,pointInPolygon,pointSegmentDistance,type CourtyardPoint} from './CourtyardLayout';
import {pavingNetwork,pavingStrip} from './QuarterPaving';
import {quarterRect,transformQuarterPoint} from './QuarterLayout';
import {SHOP,SHOP_BOUNDS} from './ShopLayout';
import {SUNNY_QUARTER,SUNNY_QUARTER_ORIGIN,BLOCK_27,BLOCK_7,BLOCK_14,getSunnyQuarterEntrances,getSunnyQuarterFootprints,canPlantSunnyQuarter,canPlaceSunnyQuarterTree} from './SunnyQuarterLayout';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {quarterPavingPatches} from './QuarterStudy';
import {PLAYGROUND} from './Playground';
import {quarterBenchParts} from './QuarterBench';

type Point=CourtyardPoint;
const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function meet(a:Point,b:Point,c:Point,d:Point){
  return [pointSegmentDistance(a[0],a[1],c,d),pointSegmentDistance(b[0],b[1],c,d),pointSegmentDistance(c[0],c[1],a,b),pointSegmentDistance(d[0],d[1],a,b)].some(v=>v<1e-6)||cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
}
function overlaps(a:readonly Point[],b:readonly Point[]){
  const inside=(p:Point,q:readonly Point[])=>pointInPolygon(p[0],p[1],q)&&Math.min(...q.map((v,i)=>pointSegmentDistance(p[0],p[1],v,q[(i+1)%q.length])))>1e-7;
  if(a.some(p=>inside(p,b))||b.some(p=>inside(p,a)))return true;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(cross(a[i],a[(i+1)%a.length],b[j])*cross(a[i],a[(i+1)%a.length],b[(j+1)%b.length])<-1e-10&&cross(b[j],b[(j+1)%b.length],a[i])*cross(b[j],b[(j+1)%b.length],a[(i+1)%a.length])<-1e-10)return true;
  return false;
}
function assertConnected(paths:readonly {id:string;points:readonly Point[]}[]){
  const seen=new Set([0]),queue=[0];
  for(const at of queue)for(let next=0;next<paths.length;next++)if(!seen.has(next)&&paths[at].points.slice(1).some((a,i)=>paths[next].points.slice(1).some((b,j)=>meet(paths[at].points[i],a,paths[next].points[j],b)))){seen.add(next);queue.push(next);}
  expect(paths.filter((_,i)=>!seen.has(i)).map(p=>p.id)).toEqual([]);
}

describe('completed27-address U4 residential layout with the inner grocery',()=>{
  test('all27 addresses complete two connected gardens with a corrected entry and reserved services',()=>{
    const ids=SUNNY_QUARTER.buildings.map(b=>b.id);
    expect(new Set(ids).size).toBe(27);
    expect(ids.map(Number).sort((a,b)=>a-b)).toEqual(Array.from({length:27},(_,i)=>i+1));
    const bodies=getSunnyQuarterFootprints().filter(f=>f.kind==='building');
    expect(bodies).toHaveLength(27);
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++)expect(overlaps(bodies[i].points,bodies[j].points),`${bodies[i].id}/${bodies[j].id}`).toBe(false);
    const three=SUNNY_QUARTER.buildings.find(b=>b.id==='3')!;
    expect(three).toMatchObject({kind:'family',variant:{variant:'corner',floors:5},x:145,z:233,rotation:Math.PI});
    const newDoors=getSunnyQuarterEntrances().filter(e=>['1','2','3','25','26'].includes(e.buildingId));
    expect(newDoors).toHaveLength(20);
    expect(new Set(newDoors.filter(e=>e.buildingId==='3').map(e=>e.normal[0]>.9?'east':'south'))).toEqual(new Set(['east','south']));
    for(const door of newDoors){
      const approach=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      const end=approach.points[approach.points.length-1];
      const target=door.buildingId==='3'&&door.normal[0]>.9?130:door.buildingId==='3'?224:door.buildingId==='25'?153.9:door.buildingId==='26'?136.1:217;
      expect(end[door.buildingId==='3'&&door.normal[0]>.9?0:1]).toBeCloseTo(target);
    }
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='west-entry')).toMatchObject({width:5.5,points:[[53,212],[53,255]]});
    const entry=SUNNY_QUARTER.roads.find(r=>r.id==='west-entry')!;
    const one=bodies.find(b=>b.id==='1')!,two=bodies.find(b=>b.id==='2')!;
    expect(53-entry.width/2-Math.max(...one.points.map(p=>p[0]))).toBeCloseTo(5.25);
    expect(Math.min(...two.points.map(p=>p[0]))-(53+entry.width/2)).toBeCloseTo(8.25);
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===53&&c.z===217)).toMatchObject({rotation:Math.PI/2,length:5.5,width:1.8});
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===325&&c.z===153.9)).toMatchObject({rotation:Math.PI/2,length:6,width:1.8});
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===180&&c.z===212)).toMatchObject({rotation:0,length:5.5,width:1.8});
    const services=approved.services.filter(s=>s.id!=='inner-shop').map(s=>({id:s.id,points:quarterRect(s.x-SUNNY_QUARTER_ORIGIN.x,s.z-SUNNY_QUARTER_ORIGIN.z,s.width,s.depth)}));
    expect(services).toHaveLength(8);
    const hubParts=[approved.hub.body,approved.hub.aisle,...approved.hub.parking];
    expect(hubParts).toHaveLength(6);
    const reserves=[...services,...hubParts.map((b,i)=>({id:`supermarket-hub-${i}`,points:quarterRect((b.minX+b.maxX)/2-SUNNY_QUARTER_ORIGIN.x,(b.minZ+b.maxZ)/2-SUNNY_QUARTER_ORIGIN.z,b.maxX-b.minX,b.maxZ-b.minZ)}))];
    expect(reserves).toHaveLength(14);
    const surfaces=quarterPavingPatches(SUNNY_QUARTER);
    for(const reserve of reserves){
      for(const body of bodies)expect(overlaps(body.points,reserve.points),`${body.id}/${reserve.id}`).toBe(false);
      for(const surface of surfaces)expect(overlaps(surface.points,reserve.points),`${surface.id}/${reserve.id}`).toBe(false);
      for(const tree of SUNNY_QUARTER.trees)expect(distanceToPolygon(tree.x,tree.z,reserve.points),`${tree.x},${tree.z}/${reserve.id}`).toBeGreaterThan(tree.r*1.65+1.35);
      for(const bench of SUNNY_QUARTER.benches)expect(overlaps(quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation),reserve.points),`${bench.id}/${reserve.id}`).toBe(false);
    }
    const rows=SUNNY_QUARTER.parking.filter(p=>['1-parking','2-parking','3-parking','25-parking','26-parking'].includes(p.id));
    expect(rows.reduce((sum,p)=>sum+p.count,0)).toBe(48);
    for(const row of rows){
      if(['1-parking','2-parking','3-parking'].includes(row.id))expect(row.z+row.depth/2).toBe(255-8/2);
      if(row.id==='25-parking')expect(row.z-row.depth/2).toBe(145+6/2);
      if(row.id==='26-parking')expect(row.z+row.depth/2).toBe(145-6/2);
    }
    const walkSurfaces=pavingNetwork(SUNNY_QUARTER.paths.map(p=>({...p,color:0})));
    for(const bench of SUNNY_QUARTER.benches.filter(b=>/^(1-3|25-|26-)/.test(b.id)))for(const part of quarterBenchParts()){
      const polygon=quarterRect(part.x,part.z,part.w,part.d).map(p=>transformQuarterPoint(p,bench));
      for(const surface of walkSurfaces)expect(overlaps(polygon,surface.points),`${bench.id}/${surface.id}`).toBe(false);
    }
    assertConnected(SUNNY_QUARTER.roads);assertConnected(SUNNY_QUARTER.paths);
  });
  test('4 shapes a corner garden with5 and6 while retaining school and northern housing reserves',()=>{
    const four=SUNNY_QUARTER.buildings.find(b=>b.id==='4')!;
    expect(four).toMatchObject({kind:'family',variant:{variant:'corner',floors:12},x:17,z:208,rotation:Math.PI/2});
    const footprint=getSunnyQuarterFootprints().find(f=>f.id==='4')!;
    expect(footprint.points).toHaveLength(6);
    expect(Math.min(...footprint.points.map(p=>p[0]))).toBeCloseTo(17);
    expect(Math.max(...footprint.points.map(p=>p[1]))).toBeCloseTo(208);
    expect(212-5.5/2-Math.max(...footprint.points.map(p=>p[1]))).toBeCloseTo(1.25);
    const doors=getSunnyQuarterEntrances().filter(e=>['4','5','6'].includes(e.buildingId));
    expect(doors).toHaveLength(9);
    expect(new Set(doors.filter(e=>e.buildingId==='4').map(e=>e.normal[0]>.9?'east':'north'))).toEqual(new Set(['east','north']));
    for(const door of doors){
      const path=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      const end=path.points[path.points.length-1];
      expect(end[door.buildingId==='4'?0:1]).toBe(door.buildingId==='4'?26:203.35);
      if(door.buildingId!=='4')expect(door.normal[1]).toBeGreaterThan(.99);
    }
    const rows=SUNNY_QUARTER.parking.filter(p=>p.id==='4-5-parking'||p.id==='5-6-parking');
    expect(rows.reduce((sum,p)=>sum+p.count,0)).toBe(16);
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===180&&c.z===145)).toMatchObject({width:1.8,length:6,rotation:0});
    for(const row of rows){expect(row.z+row.depth/2).toBe(212-5.5/2);expect(row.z-row.depth/2).toBeCloseTo(203.35+.9);}
    const school=approved.services.find(s=>s.id==='school')!;
    const reserves=[{id:'school',points:quarterRect(school.x-SUNNY_QUARTER_ORIGIN.x,school.z-SUNNY_QUARTER_ORIGIN.z,school.width,school.depth)},...approved.buildings.filter(b=>[1,2,3].includes(b.number)).map(b=>({id:String(b.number),points:quarterRect(b.x!-SUNNY_QUARTER_ORIGIN.x,b.z!-SUNNY_QUARTER_ORIGIN.z,b.length!,b.depth)}))];
    const changed=SUNNY_QUARTER.paths.filter(p=>p.id.startsWith('4-')||p.id.startsWith('4/')||p.id.startsWith('5/')||p.id.startsWith('6/'));
    for(const patch of pavingNetwork([...changed,...SUNNY_QUARTER.roads.filter(r=>r.id==='west-north')].map(p=>({...p,color:0}))))for(const parcel of reserves)expect(overlaps(patch.points,parcel.points),`${patch.id}/${parcel.id}`).toBe(false);
    for(const row of rows)for(const parcel of reserves)expect(overlaps(quarterRect(row.x,row.z,row.width,row.depth),parcel.points),row.id).toBe(false);
    const coords=[[13,178],[151,187],[49,192],[66,195],[121,190],[163,194]];
    const trees=SUNNY_QUARTER.trees.filter(t=>coords.some(([x,z])=>x===t.x&&z===t.z));
    expect(trees).toHaveLength(6);
    for(const tree of trees)for(const parcel of reserves)expect(distanceToPolygon(tree.x,tree.z,parcel.points),`${tree.x},${tree.z}/${parcel.id}`).toBeGreaterThan(tree.r*1.65+1.35);
    expect(SUNNY_QUARTER.trees.some(t=>t.x===18&&t.z===190)).toBe(false);
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('24 adds four real south-facing stairs and parking without consuming16/23 or Cma reserves',()=>{
    const building=SUNNY_QUARTER.buildings.find(b=>b.id==='24')!;
    expect(building).toMatchObject({kind:'ribbon',x:280,z:115,rotation:Math.PI});
    const plan=getRibbonPlan(building.kind==='ribbon'?building.variant:'low');
    expect(plan.floors).toBe(12);expect(plan.height).toBe(36);expect(plan.entrances).toHaveLength(4);
    const doors=getSunnyQuarterEntrances().filter(e=>e.buildingId==='24');expect(doors).toHaveLength(4);
    for(const door of doors){
      expect(door.normal[0]).toBeCloseTo(0);expect(door.normal[1]).toBeCloseTo(-1);
      const approach=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      expect(approach.points[approach.points.length-1][1]).toBe(103.65);
    }
    const rows=SUNNY_QUARTER.parking.filter(p=>p.id.startsWith('24-'));
    expect(rows).toHaveLength(2);expect(rows.reduce((sum,p)=>sum+p.count,0)).toBe(16);
    const front=SUNNY_QUARTER.paths.find(p=>p.id==='24-front')!;
    for(const row of rows){
      expect(row.z-row.depth/2).toBeCloseTo(95+5.5/2);
      expect(front.points[0][1]-front.width/2).toBeCloseTo(row.z+row.depth/2);
    }
    const night=approved.services.find(s=>s.id==='night')!;
    const reserves=[{id:'Cma',points:quarterRect(night.x-SUNNY_QUARTER_ORIGIN.x,night.z-SUNNY_QUARTER_ORIGIN.z,night.width,night.depth)},...approved.buildings.filter(b=>b.number===16||b.number===23).map(b=>({id:String(b.number),points:quarterRect(b.x!-SUNNY_QUARTER_ORIGIN.x,b.z!-SUNNY_QUARTER_ORIGIN.z,b.length!,b.depth)}))];
    const paths=SUNNY_QUARTER.paths.filter(p=>p.id.startsWith('24-')||p.id.startsWith('24/'));
    for(const patch of pavingNetwork(paths.map(p=>({...p,color:0}))))for(const parcel of reserves)expect(overlaps(patch.points,parcel.points),`${patch.id}/${parcel.id}`).toBe(false);
    for(const row of rows)for(const parcel of reserves)expect(overlaps(quarterRect(row.x,row.z,row.width,row.depth),parcel.points),`${row.id}/${parcel.id}`).toBe(false);
    const coordinates=[[244,137],[260,137],[236,123],[284,123],[227,117],[297,127]];
    const trees=SUNNY_QUARTER.trees.filter(t=>coordinates.some(([x,z])=>t.x===x&&t.z===z));expect(trees).toHaveLength(6);
    for(const tree of trees)for(const parcel of reserves)expect(distanceToPolygon(tree.x,tree.z,parcel.points)).toBeGreaterThan(tree.r*1.65+1.35);
    const benches=SUNNY_QUARTER.benches.filter(b=>b.id.startsWith('24-'));expect(benches).toHaveLength(2);
    for(const bench of benches)for(const parcel of reserves)expect(overlaps(quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation),parcel.points),`${bench.id}/${parcel.id}`).toBe(false);
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===230&&c.z===95)).toMatchObject({length:5.5,width:1.8});
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='west-middle')!.points).toEqual([[-60,145],[190,145]]);
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('16 and23 retain their approved centres while the accepted connector clears full walls and doors',()=>{
    const road=SUNNY_QUARTER.roads.find(r=>r.id==='east-central')!;
    expect(road).toMatchObject({width:6,points:[[190,141],[325,141]]});
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='west-middle')!.points).toEqual([[-60,145],[190,145]]);
    const footprints=getSunnyQuarterFootprints();
    for(const [id,cx]of [['16',220],['23',284]] as const){
      const b=SUNNY_QUARTER.buildings.find(b=>b.id===id)!,footprint=footprints.find(f=>f.id===id)!;
      expect(b.kind).toBe('ribbon');
      expect((Math.min(...footprint.points.map(p=>p[0]))+Math.max(...footprint.points.map(p=>p[0])))/2).toBe(cx);
      expect((Math.min(...footprint.points.map(p=>p[1]))+Math.max(...footprint.points.map(p=>p[1])))/2).toBe(152);
      // Old road at145 would cross the lower wall;141 gives a3.5m verge.
      expect(Math.min(...footprint.points.map(p=>p[1]))-(141+6/2)).toBeCloseTo(3.5);
      const doors=getSunnyQuarterEntrances().filter(e=>e.buildingId===id);expect(doors).toHaveLength(3);
      for(const door of doors){expect(door.normal[1]).toBeCloseTo(-1);const path=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;expect(path.points[path.points.length-1][1]).toBe(145.5);}
      for(const neighbour of footprints.filter(f=>f.id!==id))expect(overlaps(footprint.points,neighbour.points),`${id}/${neighbour.id}`).toBe(false);
    }
    const rows=SUNNY_QUARTER.parking.filter(r=>r.id==='16-parking'||r.id==='23-parking');
    expect(rows).toHaveLength(2);expect(rows.reduce((n,r)=>n+r.count,0)).toBe(16);
    const back=SUNNY_QUARTER.paths.find(p=>p.id==='16-23-parking-back')!;
    for(const row of rows){expect(row.z+row.depth/2).toBe(141-6/2);expect(back.points[0][1]+back.width/2).toBeCloseTo(row.z-row.depth/2);}
    expect(SUNNY_QUARTER.paths.find(p=>p.id==='16-23-garden-connection')!.points).toEqual([[247,130],[247,132.1]]);
    for(const bench of SUNNY_QUARTER.benches.filter(b=>b.id.startsWith('24-'))){
      expect(bench.z).toBe(128.7);
      // Full finished bench, not its planting reservation, stays south of both paths.
      const finished=quarterBenchParts().flatMap(part=>quarterRect(part.x,part.z,part.w,part.d).map(p=>transformQuarterPoint(p,bench)));
      expect(Math.max(...finished.map(p=>p[1]))).toBeLessThan(130-.9);
    }
    const night=approved.services.find(s=>s.id==='night')!,reserve=quarterRect(night.x-SUNNY_QUARTER_ORIGIN.x,night.z-SUNNY_QUARTER_ORIGIN.z,night.width,night.depth);
    for(const surface of pavingNetwork([...SUNNY_QUARTER.paths.filter(p=>p.id.startsWith('16-23-')||p.id.startsWith('16/')||p.id.startsWith('23/')),road].map(p=>({...p,color:0}))))expect(overlaps(surface.points,reserve),surface.id).toBe(false);
    for(const x of [198,207,309])expect(SUNNY_QUARTER.crossings.find(c=>c.x===x&&c.z===141)).toMatchObject({length:6,width:1.8});
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('13 and15 complete a connected northern garden without consuming future service or housing parcels',()=>{
    const doors=getSunnyQuarterEntrances().filter(e=>e.buildingId==='13'||e.buildingId==='15');
    expect(doors).toHaveLength(6);
    for(const door of doors){
      expect(door.normal[0]).toBeCloseTo(0);expect(door.normal[1]).toBeCloseTo(-1);
      const path=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      expect(path.points[path.points.length-1][1]).toBe(182);
    }
    const rows=SUNNY_QUARTER.parking.filter(p=>p.id==='upper-13-parking'||p.id==='upper-15-parking');
    expect(rows).toHaveLength(2);expect(rows.reduce((sum,p)=>sum+p.count,0)).toBe(16);
    for(const row of rows)expect(row.z+row.depth/2).toBeCloseTo(178-5.5/2);
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='east-north')).toMatchObject({width:5.5,points:[[190,178],[325,178]]});
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='west-middle')!.points).toEqual([[-60,145],[190,145]]);
    const pavilion=approved.services.find(s=>s.id==='pavilion')!;
    const reserve=quarterRect(pavilion.x-SUNNY_QUARTER_ORIGIN.x,pavilion.z-SUNNY_QUARTER_ORIGIN.z,pavilion.width,pavilion.depth);
    const future=approved.buildings.filter(b=>b.number===16||b.number===23).map(b=>({id:String(b.number),points:quarterRect(b.x!-SUNNY_QUARTER_ORIGIN.x,b.z!-SUNNY_QUARTER_ORIGIN.z,b.length!,b.depth)}));
    const reserves=[{id:'POZ',points:reserve},...future];
    const newIds=['13-15-','13/','15/'];
    const paths=SUNNY_QUARTER.paths.filter(p=>newIds.some(id=>p.id.startsWith(id)));
    expect(paths.length).toBeGreaterThan(10);
    for(const patch of pavingNetwork([...paths,...SUNNY_QUARTER.roads.filter(r=>r.id==='east-north')].map(p=>({...p,color:0}))))for(const parcel of reserves)expect(overlaps(patch.points,parcel.points),`${patch.id}/${parcel.id}`).toBe(false);
    for(const row of rows)for(const parcel of reserves)expect(overlaps(quarterRect(row.x,row.z,row.width,row.depth),parcel.points),`${row.id}/${parcel.id}`).toBe(false);
    const coordinates=[[197,195],[252,193],[315,193],[249,166],[270,165],[310,163]];
    const trees=SUNNY_QUARTER.trees.filter(t=>coordinates.some(([x,z])=>t.x===x&&t.z===z));
    expect(trees).toHaveLength(6);
    for(const tree of trees)for(const parcel of reserves)expect(distanceToPolygon(tree.x,tree.z,parcel.points),`${tree.x},${tree.z}/${parcel.id}`).toBeGreaterThan(tree.r*1.65+1.35);
    const benches=SUNNY_QUARTER.benches.filter(b=>b.id.startsWith('13-15-'));
    expect(benches).toHaveLength(2);
    for(const bench of benches)for(const parcel of reserves)expect(overlaps(quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation),parcel.points),`${bench.id}/${parcel.id}`).toBe(false);
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('19 and20 add six connected entrances and parking that clears actual mature crowns',()=>{
    const doors=getSunnyQuarterEntrances().filter(e=>e.buildingId==='19'||e.buildingId==='20');
    expect(doors).toHaveLength(6);
    for(const door of doors){
      expect(door.normal[door.buildingId==='19'?0:1]).toBeGreaterThan(.99);
      const approach=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      expect(approach.points[approach.points.length-1][door.buildingId==='19'?0:1]).toBe(door.buildingId==='19'?235:39);
    }
    const rows=SUNNY_QUARTER.parking.filter(p=>p.id==='north-19-parking'||p.id==='north-20-parking');
    expect(rows).toHaveLength(2);expect(rows.reduce((s,r)=>s+r.count,0)).toBe(16);
    const access=SUNNY_QUARTER.paths.filter(p=>p.id.startsWith('19-20-parking-access-'));
    expect(access).toHaveLength(2);expect(SUNNY_QUARTER.paths.some(p=>p.id==='19-20-parking-walk')).toBe(false);
    for(const row of rows){
      const path=access.find(p=>p.points[0][0]===row.x)!;
      expect(path.points[0][1]).toBe(59);expect(path.points[1][1]).toBeCloseTo(row.z+row.depth/2);
    }
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===190&&c.z===39)).toMatchObject({rotation:Math.PI/2,length:7,width:2});
    const direct=SUNNY_QUARTER.paths.find(p=>p.id==='19-20-parking-crossing-walk')!;
    expect(direct.points).toEqual([[260,39],[260,59]]);expect(direct.width).toBe(1.8);
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===260&&c.z===45)).toMatchObject({rotation:0,length:6,width:1.8});
    const study=createSunnyQuarterStudy(false);study.group.updateMatrixWorld(true);
    const cars=(study.group.userData.cars as {id:string;x:number;z:number}[]).filter(c=>c.id.startsWith('north-19-parking/')||c.id.startsWith('north-20-parking/'));
    expect(cars).toHaveLength(8);
    const carBounds=cars.map(car=>({car,bounds:new THREE.Box3()}));
    const localMatrix=new THREE.Matrix4(),worldMatrix=new THREE.Matrix4(),center=new THREE.Vector3();
    for(const object of study.group.children)if(object instanceof THREE.InstancedMesh){
      object.geometry.computeBoundingBox();
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,localMatrix);worldMatrix.multiplyMatrices(object.matrixWorld,localMatrix);
        const box=object.geometry.boundingBox!.clone().applyMatrix4(worldMatrix);box.getCenter(center);
        if(box.max.y<=.2||box.max.y>=1.5)continue;
        for(const {car,bounds}of carBounds)if(Math.abs(center.x-car.x)<1.25&&Math.abs(center.z-car.z)<2.5)bounds.union(box);
      }
    }
    for(const {bounds}of carBounds){expect(bounds.isEmpty()).toBe(false);expect(bounds.max.y).toBeCloseTo(1.415,2);}
    const crowns:THREE.Object3D[]=[];
    const parkingTreePositions=[[223,51],[248,50],[274,51],[304,52]];
    study.group.traverse(o=>{if(o.name==='tree-crown'&&parkingTreePositions.some(([x,z])=>o.parent!.position.x===x&&o.parent!.position.z===z))crowns.push(o);});
    expect(crowns).toHaveLength(4);
    for(const crown of crowns)for(const [rx,rz]of [[0,0],[.006,.009],[-.006,-.009],[.006,-.009],[-.006,.009]]){
      crown.parent!.rotation.set(rx,0,rz);crown.parent!.updateMatrixWorld(true);
      const b=new THREE.Box3().setFromObject(crown);
      for(const {car,bounds}of carBounds)expect(b.intersectsBox(bounds),`${crown.parent!.position.x}/${car.id}`).toBe(false);
    }
    for(const crown of crowns)for(const row of rows)expect(distanceToPolygon(crown.parent!.position.x,crown.parent!.position.z,quarterRect(row.x,row.z,row.width,row.depth))).toBeGreaterThan(.7);
    const future=getSunnyQuarterFootprints().filter(b=>!['19','20'].includes(b.id));
    const newPaths=SUNNY_QUARTER.paths.filter(p=>p.id.startsWith('19-20-')||p.id.startsWith('19/')||p.id.startsWith('20/')||p.id==='north-front');
    expect(newPaths.length).toBeGreaterThan(6);
    for(const surface of pavingNetwork(newPaths.map(p=>({...p,color:0}))))for(const parcel of future)expect(overlaps(surface.points,parcel.points),`${surface.id}/future ${parcel.id}`).toBe(false);
    for(const row of rows)for(const parcel of future)expect(overlaps(quarterRect(row.x,row.z,row.width,row.depth),parcel.points),`${row.id}/future ${parcel.id}`).toBe(false);
    const addedCoordinates=[[216,3],[250,9],[283,8],[308,23]],addedTrees=SUNNY_QUARTER.trees.filter(t=>addedCoordinates.some(([x,z])=>t.x===x&&t.z===z));
    expect(addedTrees).toHaveLength(4);expect(future).toHaveLength(26);
    for(const tree of addedTrees)for(const parcel of future)expect(distanceToPolygon(tree.x,tree.z,parcel.points)).toBeGreaterThan(tree.r*1.65+1.35);
    for(const bench of SUNNY_QUARTER.benches.filter(b=>b.id==='19-rear-seat'||b.id==='20-rear-seat'))for(const parcel of future)expect(overlaps(quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation),parcel.points)).toBe(false);
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('block14 adds eight north-facing staircases and keeps future building parcels free',()=>{
    const plan=getRibbonPlan(BLOCK_14),doors=getSunnyQuarterEntrances().filter(e=>e.buildingId==='14');
    expect(plan.floors).toBe(12);expect(plan.height).toBe(36);expect(plan.thickness).toBe(9);
    expect(plan.entrances.map(e=>e.letter)).toEqual(['A','B','C','D','E','F','G','H']);
    expect(doors).toHaveLength(8);
    for(const door of doors){
      expect(door.normal[1]).toBeGreaterThan(.9);
      const approach=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      expect(approach.points[approach.points.length-1][1]).toBe(89);
    }
    expect(SUNNY_QUARTER.bounds).toEqual({minX:-80,maxX:610,minZ:-150,maxZ:310});
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='east-middle')!.points).toEqual([[190,95],[325,95]]);
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='east-collector')!.points).toEqual([[325,3],[325,255]]);
    expect(SUNNY_QUARTER.roads.find(r=>r.id==='west-middle')!.points).toEqual([[-60,145],[190,145]]);
    expect(SUNNY_QUARTER.benches.filter(b=>b.id.startsWith('14-'))).toHaveLength(2);
    const future=getSunnyQuarterFootprints().filter(b=>b.id!=='14');
    expect(future).toHaveLength(27);
    expect(future.some(b=>b.id==='16')).toBe(true);expect(future.some(b=>b.id==='23')).toBe(true);
    expect(SUNNY_QUARTER.buildings.some(b=>b.id==='16')).toBe(true);expect(SUNNY_QUARTER.buildings.some(b=>b.id==='23')).toBe(true);
    const changedRoutes=[
      ...SUNNY_QUARTER.roads.filter(r=>r.id==='east-middle'||r.id==='east-collector'),
      {...SUNNY_QUARTER.roads.find(r=>r.id==='south-cross')!,points:[[190,45],[325,45]] as Point[]},
    ];
    // Check complete new road widths and their junctions against every future
    // building parcel, not just the currently rendered residential bodies.
    for(const surface of pavingNetwork(changedRoutes.map(r=>({...r,color:0}))))for(const parcel of future)expect(overlaps(surface.points,parcel.points),`${surface.id}/future ${parcel.id}`).toBe(false);
    const fourteenCoordinates=[[223,51],[248,50],[274,51],[304,52],[200,70],[200,108],[331,70],[331,85]];
    const newTrees=SUNNY_QUARTER.trees.filter(t=>fourteenCoordinates.some(([x,z])=>t.x===x&&t.z===z));expect(newTrees).toHaveLength(8);
    for(const tree of newTrees)for(const parcel of future)expect(distanceToPolygon(tree.x,tree.z,parcel.points),`new tree/${parcel.id}`).toBeGreaterThan(tree.r*1.65+1.35);
    for(const bench of SUNNY_QUARTER.benches.filter(b=>b.id.startsWith('14-')))for(const parcel of future)expect(overlaps(quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation),parcel.points),`new bench/${parcel.id}`).toBe(false);
    assertConnected(SUNNY_QUARTER.paths);assertConnected(SUNNY_QUARTER.roads);
  });
  test('block7 keeps eight actual south-facing staircases and a connected rear garden',()=>{
    const plan=getRibbonPlan(BLOCK_7),doors=getSunnyQuarterEntrances().filter(e=>e.buildingId==='7');
    expect(plan.floors).toBe(12);expect(plan.height).toBe(36);expect(plan.thickness).toBe(9);
    expect(plan.entrances.map(e=>e.letter)).toEqual(['A','B','C','D','E','F','G','H']);
    expect(doors).toHaveLength(8);
    for(const door of doors){
      expect(door.normal[1]).toBeLessThan(-.9);
      const approach=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      expect(approach.points[approach.points.length-1][1]).toBe(150);
    }
    const garden=SUNNY_QUARTER.paths.find(p=>p.id==='7-rear-garden-walk')!;
    expect(garden.points).toEqual([[28,150],[28,182],[145,182],[145,150]]);
    expect(SUNNY_QUARTER.benches.filter(b=>b.pathId===garden.id)).toHaveLength(2);
    for(const x of [28,145]){
      const crossing=SUNNY_QUARTER.crossings.find(c=>c.x===x&&c.z===145)!;
      expect(crossing.length).toBe(6);expect(crossing.width).toBe(2);
    }
    expect(SUNNY_QUARTER.trees).toHaveLength(90);
    expect(SUNNY_QUARTER.benches).toHaveLength(27);
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('playground fills the inner lawn with safe equipment space and connected approaches',()=>{
    const site=SUNNY_QUARTER.playgrounds[0],area=quarterRect(site.x,site.z,site.width,site.depth);
    expect([site.x,site.z]).toEqual([25,68]);
    expect(SUNNY_QUARTER.benches.filter(b=>b.id.startsWith('playground-'))).toHaveLength(4);
    const inside=SUNNY_QUARTER.benches.find(b=>b.id==='playground-inside-seat')!;
    const benchPad=quarterRect(inside.x,inside.z,2.4,1.9,inside.rotation);
    for(const [x,z]of benchPad)expect(pointInPolygon(x,z,area),'inside bench stays within fence').toBe(true);
    expect(site.x+site.width/2-Math.max(...benchPad.map(p=>p[0]))).toBeCloseTo(.45);
    for(const envelope of PLAYGROUND.safety){
      const b=envelope.bounds,zone=quarterRect(site.x+(b.minX+b.maxX)/2,site.z+(b.minZ+b.maxZ)/2,b.maxX-b.minX,b.maxZ-b.minZ);
      expect(overlaps(benchPad,zone),`inside bench/${envelope.id}`).toBe(false);
    }
    for(const footprint of getSunnyQuarterFootprints())expect(overlaps(area,footprint.points),footprint.id).toBe(false);
    for(const road of SUNNY_QUARTER.roads)for(const surface of pavingStrip(road.id,road.points,road.width,0))expect(overlaps(area,surface.points),road.id).toBe(false);
    for(const row of SUNNY_QUARTER.parking)expect(overlaps(area,quarterRect(row.x,row.z,row.width,row.depth)),row.id).toBe(false);
    for(const [x,z]of [[site.x,site.z],...area])expect(canPlantSunnyQuarter(x,z,.1)).toBe(false);
    for(const envelope of PLAYGROUND.safety){
      for(const x of [envelope.bounds.minX,envelope.bounds.maxX])for(const z of [envelope.bounds.minZ,envelope.bounds.maxZ])expect(pointInPolygon(site.x+x,site.z+z,area),envelope.id).toBe(true);
    }
    for(const id of ['playground-west-entry','playground-east-entry']){
      const path=SUNNY_QUARTER.paths.find(p=>p.id===id)!;
      const end=path.points[path.points.length-1];
      expect(distanceToPolygon(end[0],end[1],area)).toBeLessThan(1e-6);
    }
    assertConnected(SUNNY_QUARTER.paths);
    const study=createSunnyQuarterStudy(false),model=study.group.getObjectByName(site.id)!;
    expect(model).toBeDefined();model.updateWorldMatrix(true,true);
    const bounds=new THREE.Box3().setFromObject(model);
    // Fence posts straddle the sand edge by at most twelve centimetres.
    expect(bounds.min.x).toBeGreaterThanOrEqual(site.x-site.width/2-.12);
    expect(bounds.max.x).toBeLessThanOrEqual(site.x+site.width/2+.12);
    expect(bounds.min.z).toBeGreaterThanOrEqual(site.z-site.depth/2-.12);
    expect(bounds.max.z).toBeLessThanOrEqual(site.z+site.depth/2+.12);
    expect(model.getObjectByName('Quarter / playground fence')).toBeDefined();
    const view=study.getPlaygroundView()!;
    // The dedicated camera must not enter the newly elevated residential slabs.
    const camera=new THREE.Vector3(...view.p);
    const scene=study.group;scene.updateMatrixWorld(true);
    for(const b of SUNNY_QUARTER.buildings)expect(new THREE.Box3().setFromObject(scene.getObjectByName(b.id)!).containsPoint(camera),b.id).toBe(false);
  });
  test('high-rise estate has ground plus eleven upper floors, with isolated low counterpoints',()=>{
    for(const b of SUNNY_QUARTER.buildings){
      const plan=b.kind==='ribbon'?getRibbonPlan(b.variant):getFamilyPlan(b.variant);
      const low=['3','6','17'].includes(b.id);
      expect(plan.floors,b.id).toBe(low?5:12);
      expect(plan.height,b.id).toBe(low?15:36);
      expect(plan.openings.some(o=>o.y>33),b.id).toBe(!low);
    }
  });
  test('preserves the actual approved addresses, dimensions, floors and stair counts',()=>{
    expect(SUNNY_QUARTER.buildings.map(b=>Number(b.id)).sort((a,b)=>a-b)).toEqual(Array.from({length:27},(_,i)=>i+1));
    for(const b of SUNNY_QUARTER.buildings){
      const source=approved.buildings.find(a=>String(a.number)===b.id)!;
      const plan=b.kind==='ribbon'?getRibbonPlan(b.variant):getFamilyPlan(b.variant);
      expect(plan.floors).toBe(source.floors);expect(plan.entrances).toHaveLength(source.stairs);
      const rotations:Record<string,number>={'1':Math.PI,'2':Math.PI,'3':Math.PI,'25':Math.PI,'4':Math.PI/2,'7':Math.PI,'13':Math.PI,'15':Math.PI,'16':Math.PI,'17':Math.PI,'18':Math.PI,'23':Math.PI,'24':Math.PI,'27':Math.PI,'8':Math.PI/2,'19':Math.PI/2,'10':-Math.PI/2,'22':Math.PI/2};
      expect(b.rotation).toBe(rotations[b.id]??0);
      const points=getSunnyQuarterFootprints().find(f=>f.id===b.id)!.points;
      const world=points.map(([x,z])=>[x+SUNNY_QUARTER_ORIGIN.x,z+SUNNY_QUARTER_ORIGIN.z]);
      if('outline' in source&&source.outline){
        expect(world).toHaveLength(source.outline.length);
        world.forEach(([x,z],i)=>{expect(x).toBeCloseTo(source.outline![i][0]);expect(z).toBeCloseTo(source.outline![i][1]);});
      }else if(source.type==='slab'){
        const northSouth=('axis' in source&&source.axis==='NS'),width=northSouth?source.depth:source.length!,depth=northSouth?source.length!:source.depth;
        expect(Math.min(...world.map(p=>p[0]))).toBeCloseTo(source.x!-width/2);
        expect(Math.max(...world.map(p=>p[0]))).toBeCloseTo(source.x!+width/2);
        expect(Math.min(...world.map(p=>p[1]))).toBeCloseTo(source.z!-depth/2);
        expect(Math.max(...world.map(p=>p[1]))).toBeCloseTo(source.z!+depth/2);
      }else{
        const spine=getRibbonPlan(b.kind==='ribbon'?b.variant:'low').spine.map(p=>transformQuarterPoint(p,b));
        const expected=b.id==='7'?[...source.spine!].reverse():source.spine!;
        expect(spine).toHaveLength(expected.length);
        spine.forEach(([x,z],i)=>{expect(x+SUNNY_QUARTER_ORIGIN.x).toBeCloseTo(expected[i][0]);expect(z+SUNNY_QUARTER_ORIGIN.z).toBeCloseTo(expected[i][1]);});
      }
    }
  });
  test('mixes four orientations with one explicit five-metre correction and unchanged bent spines',()=>{
    const centres:Record<string,Point>={'17':[-45,24.5],'18':[10,27],'22':[135,-18],'12':[-55,63],'27':[70,27],'8':[-45,122],'9':[-1,120],'10':[42,115],'11':[90,116],'19':[225,25],'20':[275,30]};
    const turned=SUNNY_QUARTER.buildings.filter(b=>['17','18','27','8','19','10','22'].includes(b.id));
    expect(turned).toHaveLength(7);expect(SUNNY_QUARTER.buildings).toHaveLength(27);
    const northSouth=SUNNY_QUARTER.buildings.filter(b=>Math.abs(Math.cos(b.rotation))<1e-8);
    expect(northSouth.map(b=>b.id).sort()).toEqual(['10','19','22','4','8']);
    for(const [id,[x,z]]of Object.entries(centres)){
      const points=getSunnyQuarterFootprints().find(f=>f.id===id)!.points;
      expect((Math.min(...points.map(p=>p[0]))+Math.max(...points.map(p=>p[0])))/2,id).toBeCloseTo(x);
      expect((Math.min(...points.map(p=>p[1]))+Math.max(...points.map(p=>p[1])))/2,id).toBeCloseTo(z);
    }
    const nineteen=getSunnyQuarterFootprints().find(f=>f.id==='19')!;
    // Old centre Z30 would leave its end touching the carriageway at42.
    // The explicit5m southward correction reserves a real green verge instead.
    expect(30-centres['19'][1]).toBe(5);
    expect(45-6/2-Math.max(...nineteen.points.map(p=>p[1]))).toBeCloseTo(5);
    for(const [id,normal,endpoint]of [
      ['18',[0,-1],18],['27',[0,-1],16],['8',[1,0],-37.5],['19',[1,0],235],['10',[-1,0],35],['22',[1,0],143],
    ] as const){
      for(const door of getSunnyQuarterEntrances().filter(e=>e.buildingId===id)){
        expect(door.normal[0]).toBeCloseTo(normal[0]);expect(door.normal[1]).toBeCloseTo(normal[1]);
        const path=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!,end=path.points[path.points.length-1];
        expect(end[normal[0]===0?1:0]).toBeCloseTo(endpoint);
        if(id==='18'){
          // South-facing stairs look inward toward21, not out to the road.
          expect((SUNNY_QUARTER.buildings.find(b=>b.id==='21')!.z-door.z)*door.normal[1]).toBeGreaterThan(0);
        }
      }
    }
    const front=SUNNY_QUARTER.paths.find(p=>p.id==='21-front')!.points;
    expect(front[front.length-1]).toEqual([126,-2]);
    expect(SUNNY_QUARTER.paths.find(p=>p.id==='22-parking-walk')!.points).toEqual([[121,13],[153,13]]);
    expect(SUNNY_QUARTER.crossings.some(c=>Number(c.x)===153&&c.z===3)).toBe(false);
    expect(SUNNY_QUARTER.crossings.find(c=>c.x===147&&c.z===3)).toMatchObject({width:1.8,length:5.5});
  });
  test('the grocery stays inside its approved parcel with the real door and no relocation',()=>{
    const source=approved.services.find(s=>s.id==='inner-shop')!,pose=SUNNY_QUARTER.shop;
    expect(pose.x+SHOP.center.x+SUNNY_QUARTER_ORIGIN.x).toBe(source.x);
    expect(pose.z+SHOP.center.z+SUNNY_QUARTER_ORIGIN.z).toBe(source.z);
    const footprint=getSunnyQuarterFootprints().find(f=>f.id==='grocery')!;
    for(const [x,z]of footprint.points){expect(Math.abs(x+SUNNY_QUARTER_ORIGIN.x-source.x)).toBeLessThan(source.width/2);expect(Math.abs(z+SUNNY_QUARTER_ORIGIN.z-source.z)).toBeLessThan(source.depth/2);}
    const door=getSunnyQuarterEntrances().find(e=>e.id==='grocery/entry')!;
    expect(door.x).toBeCloseTo(pose.x+SHOP.door.x);expect(door.z).toBeCloseTo(pose.z+SHOP.door.z);
  });
  test('roads are clipped portions of the approved road network rather than new rear streets',()=>{
    const serviceIds=['shop-delivery-access','shop-parking-aisle'];
    for(const road of SUNNY_QUARTER.roads.filter(r=>!serviceIds.includes(r.id))){const sourceId=road.id==='south-access'?'west-collector':road.id;expect(road.width).toBe(approved.roads.find(r=>r.id===sourceId)!.width);}
    for(const road of SUNNY_QUARTER.roads.filter(r=>!serviceIds.includes(r.id)))for(let i=1;i<road.points.length;i++)for(const t of [0,.25,.5,.75,1]){
      const a=road.points[i-1],b=road.points[i],x=a[0]+(b[0]-a[0])*t+SUNNY_QUARTER_ORIGIN.x,z=a[1]+(b[1]-a[1])*t+SUNNY_QUARTER_ORIGIN.z;
      expect(approved.roads.some(r=>r.points.slice(1).some((p,j)=>pointSegmentDistance(x,z,r.points[j] as [number,number],p as [number,number])<1e-6)),`${road.id}/${x},${z}`).toBe(true);
    }
    expect(SUNNY_QUARTER.roads.every(r=>r.points.every(p=>p[1]>SUNNY_QUARTER.meadow.maxZ))).toBe(true);
    assertConnected(SUNNY_QUARTER.roads);
  });
  test('the west detour clears block12 with the complete road width inside the scene',()=>{
    const block=getSunnyQuarterFootprints().find(f=>f.id==='12')!,road=SUNNY_QUARTER.roads.find(r=>r.id==='west-collector')!;
    expect(Math.min(...block.points.map(p=>p[0]))).toBe(-71);
    expect(road.points).toContainEqual([-75,85]);expect(road.points).toContainEqual([-75,45]);
    // The old X=-60 centreline lay inside the real slab. The new west edge
    // keeps 1.25 m between the 5.5 m carriageway and its wall, not just its axis.
    expect(Math.min(...block.points.map(p=>p[0]))-(-75+road.width/2)).toBeCloseTo(1.25);
    for(const surface of pavingStrip(road.id,road.points,road.width,0))for(const [x,z]of surface.points){
      expect(x).toBeGreaterThanOrEqual(SUNNY_QUARTER.bounds.minX);expect(x).toBeLessThanOrEqual(SUNNY_QUARTER.bounds.maxX);
      expect(z).toBeGreaterThanOrEqual(SUNNY_QUARTER.bounds.minZ);expect(z).toBeLessThanOrEqual(SUNNY_QUARTER.bounds.maxZ);
    }
  });
  test('all105 real doors have connected outward approaches and unobstructed full widths',()=>{
    const footprint=quarterRect((SHOP_BOUNDS.minX+SHOP_BOUNDS.maxX)/2+SUNNY_QUARTER.shop.x,(SHOP_BOUNDS.minZ+SHOP_BOUNDS.maxZ)/2+SUNNY_QUARTER.shop.z,SHOP.width,SHOP.depth);
    const footprints=[...getSunnyQuarterFootprints().filter(f=>f.kind==='building'),{id:'grocery walls',kind:'shop',points:footprint}],doors=getSunnyQuarterEntrances();
    expect(doors).toHaveLength(105);
    for(const door of doors){
      const path=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!;
      expect(path,door.id).toBeDefined();expect(Math.hypot(path.points[0][0]-door.x,path.points[0][1]-door.z)).toBeCloseTo(.04,6);
      expect((path.points[1][0]-path.points[0][0])*door.normal[0]+(path.points[1][1]-path.points[0][1])*door.normal[1]).toBeGreaterThan(0);
    }
    assertConnected(SUNNY_QUARTER.paths);
    // Check the exact rendered network, including joins between different routes.
    for(const surface of quarterPavingPatches(SUNNY_QUARTER))for(const footprint of footprints)expect(overlaps(surface.points,footprint.points),`${surface.id}/${footprint.id}`).toBe(false);
  });
  test('parking joins the actual road, keeps usable bays and does not occupy pedestrian routes',()=>{
    expect(SUNNY_QUARTER.carSlots).toHaveLength(197);
    for(const row of SUNNY_QUARTER.parking){
      expect(row.width/row.count).toBeGreaterThanOrEqual(2.5);expect(row.depth).toBe(5);
      if(row.id.startsWith('north-'))expect(row.z-row.depth/2).toBe(45+6/2);
      if(row.id==='22-parking')expect(row.z-row.depth/2).toBe(3+5.5/2);
      if(row.id==='shop-parking')expect(row.z+row.depth/2).toBe(81-5/2);
      if(row.id.startsWith('middle-'))expect(row.z+row.depth/2).toBe(145-6/2);
      const polygon=quarterRect(row.x,row.z,row.width,row.depth,row.rotation);
      for(const footprint of getSunnyQuarterFootprints())expect(overlaps(polygon,footprint.points),`${row.id}/${footprint.id}`).toBe(false);
      for(const path of SUNNY_QUARTER.paths)for(const surface of pavingStrip(path.id,path.points,path.width,0))expect(overlaps(surface.points,polygon),`${row.id}/${path.id}`).toBe(false);
    }
  });
  test('the longer block fills the gap without touching its neighbours or blocking the shop approach',()=>{
    const footprints=getSunnyQuarterFootprints(),block=footprints.find(f=>f.id==='27')!,eighteen=footprints.find(f=>f.id==='18')!;
    expect(Math.min(...block.points.map(p=>p[0]))-Math.max(...eighteen.points.map(p=>p[0]))).toBe(20);
    for(const neighbour of footprints.filter(f=>f.id!=='27'))expect(overlaps(block.points,neighbour.points),`27/${neighbour.id}`).toBe(false);
    const plan=getRibbonPlan(BLOCK_27);
    expect(plan.entrances).toHaveLength(5);expect(plan.height).toBe(36);
    expect(Math.max(...block.points.map(p=>p[0]))-Math.min(...block.points.map(p=>p[0]))).toBe(48);
    const west=SUNNY_QUARTER.parking.find(p=>p.id==='north-27-west-parking')!,east=SUNNY_QUARTER.parking.find(p=>p.id==='north-27-east-parking')!;
    expect(west.count+east.count).toBe(17);
    // Shop walk is 1.8m wide, not merely a nominal centreline between parked cars.
    expect(60-.9-(west.x+west.width/2)).toBeCloseTo(2.85);
    expect(east.x-east.width/2-(60+.9)).toBeCloseTo(4.1);
  });
  test('the middle row connects twelve stairs including west-facing10 and twenty-four road-adjacent bays',()=>{
    const ids=['8','9','10','11'],doors=getSunnyQuarterEntrances().filter(e=>ids.includes(e.buildingId));
    expect(doors).toHaveLength(12);
    for(const door of doors){
      const side=door.buildingId==='10'?-1:door.buildingId==='8'?1:door.buildingId==='11'&&door.normal[0]<-.9?-1:0;
      expect(door.normal[0]).toBeCloseTo(side);expect(door.normal[1]).toBeCloseTo(side?0:1);
      const approach=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!.points;
      expect(approach[approach.length-1][side?0:1]).toBe(door.buildingId==='10'?35:door.buildingId==='8'?-37.5:door.buildingId==='11'?(side?94:116):133);
    }
    expect(SUNNY_QUARTER.parking.filter(p=>p.id.startsWith('middle-')).reduce((sum,p)=>sum+p.count,0)).toBe(24);
    expect(SUNNY_QUARTER.bounds.maxZ).toBe(310);
    for(const path of [...SUNNY_QUARTER.roads,...SUNNY_QUARTER.paths])for(const surface of pavingStrip(path.id,path.points,path.width,0))for(const [x,z]of surface.points){
      expect(x,`${path.id}/X`).toBeGreaterThanOrEqual(SUNNY_QUARTER.bounds.minX);expect(x,`${path.id}/X`).toBeLessThanOrEqual(SUNNY_QUARTER.bounds.maxX);
      expect(z,`${path.id}/Z`).toBeGreaterThanOrEqual(SUNNY_QUARTER.bounds.minZ);expect(z,`${path.id}/Z`).toBeLessThanOrEqual(SUNNY_QUARTER.bounds.maxZ);
    }
  });
  test('real corner families shape two gardens and the middle group is measurably tighter',()=>{
    for(const id of ['17','11']){
      const building=SUNNY_QUARTER.buildings.find(b=>b.id===id)!;
      expect(building.kind).toBe('family');expect(building.variant).toEqual({variant:'corner',floors:id==='17'?5:12});
      const points=getSunnyQuarterFootprints().find(f=>f.id===id)!.points;
      expect(points).toHaveLength(6);
      const doors=getSunnyQuarterEntrances().filter(e=>e.buildingId===id);
      expect(doors).toHaveLength(3);
      const normals=new Set(doors.map(e=>`${Math.round(e.normal[0])},${Math.round(e.normal[1])}`));
      expect(normals).toEqual(new Set(id==='17'?['1,0','0,-1']:['-1,0','0,1']));
      for(const door of doors){
        const path=SUNNY_QUARTER.paths.find(p=>p.id===door.id)!,end=path.points[path.points.length-1];
        expect(end[Math.abs(door.normal[0])>.9?0:1]).toBe(id==='17'?(Math.abs(door.normal[0])>.9?-49:24):(Math.abs(door.normal[0])>.9?94:116));
      }
      for(const neighbour of getSunnyQuarterFootprints().filter(f=>f.id!==id))expect(overlaps(points,neighbour.points),`${id}/${neighbour.id}`).toBe(false);
    }
    const group=getSunnyQuarterFootprints().filter(f=>['8','9','10','11'].includes(f.id));
    const minX=Math.min(...group.flatMap(f=>f.points.map(p=>p[0]))),maxX=Math.max(...group.flatMap(f=>f.points.map(p=>p[0])));
    expect(maxX-minX).toBeCloseTo(149.5);expect((181.5-(maxX-minX))/181.5).toBeGreaterThan(.17);
    const nine=group.find(f=>f.id==='9')!,ten=group.find(f=>f.id==='10')!,eleven=group.find(f=>f.id==='11')!;
    expect(Math.min(...ten.points.map(p=>p[0]))-Math.max(...nine.points.map(p=>p[0]))).toBeCloseTo(24.5);
    expect(Math.min(...eleven.points.map(p=>p[0]))-Math.max(...ten.points.map(p=>p[0]))).toBeCloseTo(33.5);
    expect(SUNNY_QUARTER.trees.some(t=>t.x===-46&&t.z===14)).toBe(true);
    expect(SUNNY_QUARTER.trees).toHaveLength(90);
    // Bench envelopes must clear walls, occupied bays and the new north-south garden route.
    const bench=SUNNY_QUARTER.benches.find(b=>b.id==='middle-east-seat')!;
    const envelope=quarterRect(bench.x,bench.z,2.6,2.6,bench.rotation);
    for(const footprint of getSunnyQuarterFootprints())expect(overlaps(envelope,footprint.points),`bench/${footprint.id}`).toBe(false);
    for(const row of SUNNY_QUARTER.parking)expect(overlaps(envelope,quarterRect(row.x,row.z,row.width,row.depth)),`bench/${row.id}`).toBe(false);
    expect(70-Math.max(...envelope.map(p=>p[0]))).toBeGreaterThan(.9);
  });
  test('one middle promenade has short parking approaches without a duplicate or dangling end',()=>{
    const pavement=SUNNY_QUARTER.paths.find(p=>p.id==='middle-front')!;
    expect(pavement.points).toEqual([[-38,133],[153,133]]);
    expect(SUNNY_QUARTER.paths.some(p=>p.id==='middle-parking-walk')).toBe(false);
    const links=SUNNY_QUARTER.paths.filter(p=>p.id.startsWith('middle-parking-access-'));
    expect(links).toHaveLength(3);
    for(const link of links){
      expect(link.width).toBe(1.8);expect(link.points[0][1]).toBe(133);expect(link.points[link.points.length-1][1]).toBe(137);
      for(const row of SUNNY_QUARTER.parking.filter(p=>p.id.startsWith('middle-')))for(const surface of pavingStrip(link.id,link.points,link.width,0))expect(overlaps(surface.points,quarterRect(row.x,row.z,row.width,row.depth,row.rotation)),`${link.id}/${row.id}`).toBe(false);
    }
    assertConnected(SUNNY_QUARTER.paths);
  });
  test('all intended trees retain facade/circulation clearance and planting excludes benches',()=>{
    for(const tree of SUNNY_QUARTER.trees)expect(canPlaceSunnyQuarterTree(tree.x,tree.z,.25,tree.r),`${tree.x},${tree.z}`).toBe(true);
    for(const bench of SUNNY_QUARTER.benches){expect(canPlantSunnyQuarter(bench.x,bench.z,.1)).toBe(false);expect(SUNNY_QUARTER.paths.find(p=>p.id===bench.pathId)).toBeDefined();}
    for(const p of [...SUNNY_QUARTER.roads,...SUNNY_QUARTER.paths]){
      const a=p.points[0],b=p.points[1];expect(canPlantSunnyQuarter((a[0]+b[0])/2,(a[1]+b[1])/2,.2),p.id).toBe(false);
    }
    for(const footprint of getSunnyQuarterFootprints())for(const p of footprint.points)expect(canPlantSunnyQuarter(p[0],p[1],.2)).toBe(false);
    for(const tree of SUNNY_QUARTER.trees)for(const footprint of getSunnyQuarterFootprints())expect(distanceToPolygon(tree.x,tree.z,footprint.points)).toBeGreaterThan(tree.r*1.65+1.35);
  });
  test('the field is at the rear of 21 and its path clears the end wall',()=>{
    const ribbon=getSunnyQuarterFootprints().find(f=>f.id==='21')!;
    expect(SUNNY_QUARTER.meadow.maxZ).toBeLessThan(Math.min(...ribbon.points.map(p=>p[1])));
    const walk=SUNNY_QUARTER.paths.find(p=>p.id==='meadow-walk')!;
    expect(walk.points[walk.points.length-1][1]).toBeLessThan(SUNNY_QUARTER.meadow.maxZ);
    expect(walk.points.slice(1).every(p=>p[0]>Math.max(...ribbon.points.map(v=>v[0])))).toBe(true);
  });
  test('the assembled scene uses real geometry, bounded static batches and valid planting',()=>{
    const study=createSunnyQuarterStudy(false);study.group.updateMatrixWorld(true);
    expect(study.group.getObjectByName('21')).toBeDefined();expect(study.group.getObjectByName('17')).toBeDefined();expect(study.group.getObjectByName('18')).toBeDefined();
    expect(study.group.getObjectByName('22')).toBeDefined();expect(study.group.getObjectByName('12')).toBeDefined();expect(study.group.getObjectByName('27')).toBeDefined();expect(study.group.getObjectByName('quarter-grocery')).toBeDefined();
    const stats=study.group.userData.batching as {sourceMeshes:number;batches:number;instances:number};
    const paving=study.group.getObjectByName('Quarter / disjoint paving')!;
    for(const child of paving.children){
      const material=(child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      expect(material.polygonOffset).toBe(true);expect(material.polygonOffsetUnits).toBe(-2);
    }
    const paintColors=new Set<number>();
    study.group.traverse(object=>{
      if(!(object instanceof THREE.Mesh)||Array.isArray(object.material)||!(object.material instanceof THREE.MeshStandardMaterial))return;
      const color=object.material.color.getHex();
      if(color===0xe2dcc7||color===0xeee5cd){paintColors.add(color);expect(object.material.polygonOffset).toBe(true);expect(object.material.polygonOffsetUnits).toBeLessThan(-2);}
    });
    expect(paintColors.size).toBe(2);
    expect(stats.sourceMeshes).toBeGreaterThan(stats.batches);expect(stats.batches).toBeLessThan(20);expect(stats.instances).toBeGreaterThan(1000);
    const geometries=new Set<THREE.BufferGeometry>(),residentialGeometries=new Set<THREE.BufferGeometry>();let residentialMeshes=0;
    study.group.traverse(object=>{if(object instanceof THREE.Mesh){geometries.add(object.geometry);if(object instanceof THREE.InstancedMesh)expect(Array.from(object.instanceMatrix.array).every(Number.isFinite),object.name).toBe(true);}});
    for(const building of SUNNY_QUARTER.buildings)study.group.getObjectByName(building.id)!.traverse(object=>{if(object instanceof THREE.Mesh){residentialMeshes++;residentialGeometries.add(object.geometry);}});
    // Eight distinct metric bodies each own body/plinth/roof; fittings stay at the batch root.
    expect(residentialMeshes).toBe(81);expect(residentialGeometries.size).toBe(30);
    const a=study.group.getObjectByName('18')!.getObjectByName('continuous-body') as THREE.Mesh,b=study.group.getObjectByName('22')!.getObjectByName('continuous-body') as THREE.Mesh;
    expect(a.geometry).toBe(b.geometry);
    expect(a.geometry).toBe((study.group.getObjectByName('12')!.getObjectByName('continuous-body') as THREE.Mesh).geometry);
    expect((study.group.getObjectByName('9')!.getObjectByName('continuous-body') as THREE.Mesh).geometry).toBe(a.geometry);
    for(const geometry of geometries){const p=geometry.getAttribute('position');let finite=true;for(let i=0;i<p.count;i++)if(!Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))){finite=false;break;}expect(finite,geometry.uuid).toBe(true);}
    const planting=study.group.userData.planting as {x:number;z:number;radius:number;kind:string}[];
    expect(planting.filter(p=>p.kind==='tree-trunk')).toHaveLength(SUNNY_QUARTER.trees.length);
    for(const p of planting)expect(canPlantSunnyQuarter(p.x,p.z,p.radius),`${p.kind}/${p.x},${p.z}`).toBe(true);
    const f=getSunnyQuarterEntrances().find(e=>e.id==='21/entry-5')!,view=study.getViews().street;
    expect(view.t[0]).toBeCloseTo(f.x);expect(view.t[2]).toBeCloseTo(f.z);
    for(const id of ['street','medium','rear'] as const){
      const p=new THREE.Vector3(...study.getViews()[id].p);
      for(const footprint of getSunnyQuarterFootprints())expect(pointInPolygon(p.x,p.z,footprint.points),`${id} camera inside ${footprint.id}`).toBe(false);
      study.group.traverse(object=>{if(object.name==='tree-crown')expect(new THREE.Box3().setFromObject(object).containsPoint(p),`${id} camera inside tree crown`).toBe(false);});
    }
  });
});
