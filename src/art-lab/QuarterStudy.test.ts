import {afterAll,describe,expect,test,vi} from 'vitest';
import * as THREE from 'three';
import {QUARTER,getQuarterEntrances,getQuarterFootprints,canPlantQuarter,canPlaceQuarterTree} from './QuarterLayout';
import {getFamilyPlan} from './BuildingFamily';
import {getRibbonPlan} from './RibbonBuilding';
import {SHOP_BOUNDS} from './ShopLayout';
import {distanceToPathSurface,distanceToPolygon,pointInPolygon,pointSegmentDistance,transformCourtyardPoint,type CourtyardPoint} from './CourtyardLayout';
import {partitionPaving,pavingRectangle,pavingStrip,subtractPaving} from './QuarterPaving';
import {createQuarterStudy,quarterPavingPatches} from './QuarterStudy';

const cross=(a:CourtyardPoint,b:CourtyardPoint,c:CourtyardPoint)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segmentsMeet(a:CourtyardPoint,b:CourtyardPoint,c:CourtyardPoint,d:CourtyardPoint){
  return [pointSegmentDistance(a[0],a[1],c,d),pointSegmentDistance(b[0],b[1],c,d),pointSegmentDistance(c[0],c[1],a,b),pointSegmentDistance(d[0],d[1],a,b)].some(v=>v<1e-6)||cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
}
function assertConnected(paths:readonly {id:string;points:readonly CourtyardPoint[]}[]){
  expect(paths.length).toBeGreaterThan(1);
  const touches=(a:typeof paths[number],b:typeof paths[number])=>a.points.slice(1).some((p,i)=>b.points.slice(1).some((q,j)=>segmentsMeet(a.points[i],p,b.points[j],q)));
  const seen=new Set([0]),queue=[0];
  for(const current of queue)for(let next=0;next<paths.length;next++)if(!seen.has(next)&&touches(paths[current],paths[next])){seen.add(next);queue.push(next);}
  expect(paths.filter((_,i)=>!seen.has(i)).map(path=>path.id),'disconnected routes').toEqual([]);
}
const polygonArea=(p:readonly CourtyardPoint[])=>Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2);
function convexOverlap(a:readonly CourtyardPoint[],b:readonly CourtyardPoint[]){
  for(const polygon of [a,b])for(let i=0;i<polygon.length;i++){
    const p=polygon[i],q=polygon[(i+1)%polygon.length],nx=q[1]-p[1],nz=p[0]-q[0],pa=a.map(v=>v[0]*nx+v[1]*nz),pb=b.map(v=>v[0]*nx+v[1]*nz);
    if(Math.min(Math.max(...pa),Math.max(...pb))-Math.max(Math.min(...pa),Math.min(...pb))<=1e-7)return false;
  }
  return true;
}
/** Unlike SAT, this also handles the concave, multi-bend residential outline. */
function polygonInteriorOverlap(a:readonly CourtyardPoint[],b:readonly CourtyardPoint[]){
  const inside=(p:CourtyardPoint,polygon:readonly CourtyardPoint[])=>pointInPolygon(p[0],p[1],polygon)&&Math.min(...polygon.map((v,i)=>pointSegmentDistance(p[0],p[1],v,polygon[(i+1)%polygon.length])))>1e-7;
  if(a.some(p=>inside(p,b))||b.some(p=>inside(p,a)))return true;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
    const p=a[i],q=a[(i+1)%a.length],r=b[j],s=b[(j+1)%b.length];
    if(cross(p,q,r)*cross(p,q,s)<-1e-10&&cross(r,s,p)*cross(r,s,q)<-1e-10)return true;
  }
  return false;
}
let rendered:ReturnType<typeof createQuarterStudy>|undefined;
function study(){
  if(!rendered){
    // Canvas is only the grocery sign raster; geometry tests below still use
    // actual Three.js meshes, instance matrices and production placement data.
    vi.stubGlobal('document',{createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})});
    rendered=createQuarterStudy();rendered.group.updateMatrixWorld(true);
  }
  return rendered;
}
afterAll(()=>vi.unstubAllGlobals());

describe('first composed B3 quarter',()=>{
  test('places accepted models in metre scale using their transformed real outlines',()=>{
    const footprints=getQuarterFootprints();
    expect(QUARTER.buildings.some(b=>b.kind==='ribbon')).toBe(true);
    expect(QUARTER.buildings.some(b=>b.kind==='family')).toBe(true);
    expect(new Set(QUARTER.buildings.map(b=>b.id)).size).toBe(QUARTER.buildings.length);
    for(const placement of QUARTER.buildings){
      const plan=placement.kind==='ribbon'?getRibbonPlan(placement.variant as 'low'|'high'):getFamilyPlan(placement.variant as 'short'|'long'|'corner');
      const actual=footprints.find(f=>f.id===placement.id)!;expect(actual).toBeDefined();
      expect(actual.points).toEqual(plan.outline.map(p=>transformCourtyardPoint(p,placement)));
      expect(plan.height/plan.floors).toBe(3);
      for(const [x,z]of actual.points){expect(x).toBeGreaterThan(QUARTER.bounds.minX);expect(x).toBeLessThan(QUARTER.bounds.maxX);expect(z).toBeGreaterThan(QUARTER.bounds.minZ);expect(z).toBeLessThan(QUARTER.bounds.maxZ);}
    }
    // Polygon edges are tested too: vertex-only tests miss crossing thin wings.
    for(let i=0;i<footprints.length;i++)for(let j=i+1;j<footprints.length;j++){
      const a=footprints[i].points,b=footprints[j].points;
      for(const p of a)expect(pointInPolygon(p[0],p[1],b),`${footprints[i].id}/${footprints[j].id}`).toBe(false);
      for(let ai=0;ai<a.length;ai++)for(let bi=0;bi<b.length;bi++)expect(segmentsMeet(a[ai],a[(ai+1)%a.length],b[bi],b[(bi+1)%b.length]),`${footprints[i].id}/${footprints[j].id}`).toBe(false);
    }
  });
  test('derives every door approach from the actual entrance rather than the intercom',()=>{
    const doors=getQuarterEntrances();expect(doors.length).toBeGreaterThan(4);
    for(const door of doors){
      const path=QUARTER.paths.find(p=>p.id===door.id)!;expect(path,door.id).toBeDefined();
      expect(Math.hypot(path.points[0][0]-door.x,path.points[0][1]-door.z)).toBeLessThanOrEqual(.15);
      expect(path.width).toBeGreaterThanOrEqual(1.3);
      expect(Math.hypot(...door.normal)).toBeCloseTo(1,7);
      const a=path.points[0],b=path.points[1];expect((b[0]-a[0])*door.normal[0]+(b[1]-a[1])*door.normal[1]).toBeGreaterThan(0);
    }
  });
  test('pedestrian approaches and real vehicle roads form connected independent networks',()=>{
    assertConnected(QUARTER.paths);assertConnected(QUARTER.roads);
    for(const road of QUARTER.roads)expect(road.width).toBeGreaterThanOrEqual(5);
  });
  test('complete road and walk widths do not cut through the building or shop walls',()=>{
    // The layout reserves the shop awning as well; pedestrians may pass under
    // that roof, so check the physical wall volume rather than that reservation.
    const b=SHOP_BOUNDS;
    const shopWall=([[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]] as CourtyardPoint[]).map(p=>transformCourtyardPoint(p,QUARTER.shop));
    const footprints=[...getQuarterFootprints().filter(f=>f.kind==='building'),{id:'grocery walls',points:shopWall}];
    // Use the actual butt-capped strips and rounded join pieces, not an
    // approximate circular buffer that would intrude behind the door threshold.
    for(const path of [...QUARTER.paths,...QUARTER.roads])for(const surface of pavingStrip(path.id,path.points,path.width,0))for(const f of footprints)
      expect(polygonInteriorOverlap(surface.points,f.points),`${path.id} crosses ${f.id}`).toBe(false);
  });
  test('planned trees protect crowns and low planting cannot occupy circulation',()=>{
    expect(QUARTER.trees.length).toBeGreaterThan(10);
    for(const tree of QUARTER.trees){
      expect(canPlaceQuarterTree(tree.x,tree.z,.25,tree.r),`tree ${tree.x},${tree.z}`).toBe(true);
      for(const footprint of getQuarterFootprints())expect(distanceToPolygon(tree.x,tree.z,footprint.points)).toBeGreaterThan(tree.r*1.65);
    }
    for(const path of [...QUARTER.paths,...QUARTER.roads]){
      const a=path.points[0],b=path.points[1],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      expect(distanceToPathSurface(x,z,path)).toBe(0);expect(canPlantQuarter(x,z,.2),path.id).toBe(false);
    }
    for(const footprint of getQuarterFootprints()){const p=footprint.points[0];expect(canPlantQuarter(p[0],p[1],.2)).toBe(false);}
  });
  test('southern meadow remains behind the ribbon, with roads and courtyard on its entrance side',()=>{
    const ribbon=QUARTER.buildings.find(b=>b.kind==='ribbon')!;
    const footprint=getQuarterFootprints().find(f=>f.id===ribbon.id)!;
    expect(QUARTER.meadow.maxZ).toBeLessThan(Math.min(...footprint.points.map(p=>p[1])));
    expect(QUARTER.meadow.minZ).toBeLessThan(QUARTER.meadow.maxZ);
    expect(QUARTER.roads.every(road=>road.points.every(p=>p[1]>QUARTER.meadow.maxZ))).toBe(true);
    const doors=getQuarterEntrances().filter(e=>e.id.startsWith(ribbon.id));expect(doors.length).toBeGreaterThan(0);
    expect(doors.every(e=>e.normal[1]>0)).toBe(true);
  });
  test('crossing paving strips own one disjoint surface per point rather than stacked faces',()=>{
    const patches=[...pavingStrip('horizontal',[[-5,0],[5,0]],2,0x111111),...pavingStrip('vertical',[[0,-5],[0,5]],2,0x222222)];
    const surfaces=partitionPaving(patches);expect(surfaces.length).toBeGreaterThan(1);
    expect(surfaces.reduce((sum,s)=>sum+polygonArea(s.points),0)).toBeCloseTo(36,7);
    expect(surfaces.filter(s=>s.id==='horizontal').reduce((sum,s)=>sum+polygonArea(s.points),0)).toBeCloseTo(20,7);
    for(let i=0;i<surfaces.length;i++)for(let j=i+1;j<surfaces.length;j++)expect(convexOverlap(surfaces[i].points,surfaces[j].points)).toBe(false);
  });
  test('paving subtraction handles containment, coincident borders and reversed winding without NaN',()=>{
    const outer=pavingRectangle(0,0,10,10),inner=pavingRectangle(0,0,2,2);
    expect(subtractPaving(inner,outer)).toEqual([]);expect(subtractPaving(outer,outer)).toEqual([]);
    for(const cut of [inner,[...inner].reverse()]){const pieces=subtractPaving(outer,cut);expect(pieces.reduce((sum,p)=>sum+polygonArea(p),0)).toBeCloseTo(96,7);for(const p of pieces)for(const [x,z]of p)expect(Number.isFinite(x+z)).toBe(true);}
  });
  test('rendered ground, architecture and paving remain grounded, finite and independently batched',()=>{
    const {group}=study(),architecture=group.getObjectByName('Quarter / static architecture')!;
    expect(architecture).toBeDefined();
    for(const placement of QUARTER.buildings){
      const model=architecture.getObjectByName(placement.id)!;expect(model).toBeDefined();expect(model.scale.toArray()).toEqual([1,1,1]);
      const body=new THREE.Box3().setFromObject(model.getObjectByName('continuous-body')!);
      expect(body.min.y).toBeLessThanOrEqual(0);expect(body.min.y).toBeGreaterThan(-.1);
      const plan=placement.kind==='ribbon'?getRibbonPlan(placement.variant):getFamilyPlan(placement.variant);
      expect(body.max.y).toBeCloseTo(plan.height+(placement.kind==='ribbon'?.045:.055),4);
    }
    const ground=group.getObjectByName('Quarter / continuous ground') as THREE.Mesh,paving=group.getObjectByName('Quarter / disjoint paving')!;
    expect(new THREE.Box3().setFromObject(ground).min.y).toBeCloseTo(0,12);
    expect(paving.children.length).toBeGreaterThan(0);
    for(const surface of paving.children)expect(new THREE.Box3().setFromObject(surface).min.y).toBeCloseTo(.045,6);
    expect(group.userData.batching.sourceMeshes).toBeGreaterThan(group.userData.batching.batches);
    expect(group.userData.batching.instances).toBeGreaterThan(1000);
    const bounds=study().getBounds();expect(Number.isFinite(bounds.min.x+bounds.max.y+bounds.max.z)).toBe(true);
    const people=group.getObjectByName('Skala / dorosły 175 cm')!;expect(people).toBeDefined();
    for(const person of people.children){const b=new THREE.Box3().setFromObject(person);expect(b.max.y-b.min.y).toBeCloseTo(1.75,4);expect([.045,.15].some(y=>Math.abs(b.min.y-y)<1e-5)).toBe(true);}
  });
  test('all actual paved fragments are disjoint and planting respects their rendered footprint',()=>{
    const {group}=study(),surfaces=group.userData.paving as Array<{id:string;points:CourtyardPoint[]}>;
    expect(surfaces.length).toBeGreaterThan(10);
    expect(surfaces).toEqual(partitionPaving(quarterPavingPatches()));
    for(let i=0;i<surfaces.length;i++)for(let j=i+1;j<surfaces.length;j++)expect(convexOverlap(surfaces[i].points,surfaces[j].points),`${surfaces[i].id}/${surfaces[j].id}`).toBe(false);
    const planting=group.userData.planting as Array<{x:number;z:number;radius:number;kind:string}>;
    expect(planting.filter(p=>p.kind==='tree-trunk')).toHaveLength(QUARTER.trees.length);
    expect(planting.filter(p=>p.kind==='shrub').length).toBeGreaterThan(20);
    for(const p of planting){expect(canPlantQuarter(p.x,p.z,p.radius),`${p.kind} ${p.x},${p.z}`).toBe(true);for(const surface of surfaces)expect(distanceToPolygon(p.x,p.z,surface.points)).toBeGreaterThan(p.radius);}
    const meadow=group.userData.meadowGrass as Array<{x:number;z:number}>;expect(meadow.length).toBeGreaterThan(1500);
    for(const p of meadow){expect(p.z).toBeLessThan(QUARTER.meadow.maxZ);expect(canPlantQuarter(p.x,p.z,.18)).toBe(true);}
    const before:number[]=[];group.traverse(o=>before.push(o.id));study().update(1);study().update(4);const after:number[]=[];group.traverse(o=>after.push(o.id));expect(after).toEqual(before);
  });
  test('complete pedestrian path widths stay clear of every actually occupied parking bay',()=>{
    const cars=study().group.userData.cars as Array<{id:string;x:number;z:number;rotation:number}>;
    expect(cars.length).toBeGreaterThan(5);
    for(const car of cars){
      // These are the complete vehicle dimensions in QuarterStudy, including
      // tyres and the projecting front/rear lamps, not the smaller cabin box.
      const vehicle=pavingRectangle(car.x,car.z,1.95,4.37,car.rotation);
      for(const path of QUARTER.paths)for(const surface of pavingStrip(path.id,path.points,path.width,0))
        expect(convexOverlap(vehicle,surface.points),`${path.id} intersects parked ${car.id}`).toBe(false);
    }
  });
  test('parking rows connect directly to asphalt without grass gaps or occupying the carriageway',()=>{
    const roadSurfaces=QUARTER.roads.flatMap(road=>pavingStrip(road.id,road.points,road.width,0));
    for(const row of QUARTER.parking){
      const parking=pavingRectangle(row.x,row.z,row.width,row.depth,row.rotation);
      const closest=Math.min(...parking.flatMap(([x,z])=>roadSurfaces.map(road=>distanceToPolygon(x,z,road.points))));
      expect(closest,`${row.id} is separated from its access road`).toBeLessThan(1e-6);
      for(const road of roadSurfaces)expect(convexOverlap(parking,road.points),`${row.id} overlaps ${road.id}`).toBe(false);
      expect(row.width/row.count).toBeGreaterThanOrEqual(2.5);expect(row.depth).toBeGreaterThanOrEqual(5);
    }
  });
  test('the ground skirt contains no horizontal cap competing with the lawn at distant camera depths',()=>{
    const base=study().group.getObjectByName('Quarter / ground sides without cap') as THREE.Mesh;
    expect(base).toBeDefined();const position=base.geometry.getAttribute('position'),index=base.geometry.index!;
    expect(index.count).toBeGreaterThan(0);
    for(let i=0;i<index.count;i+=3){
      const a=new THREE.Vector3().fromBufferAttribute(position,index.getX(i)).applyMatrix4(base.matrixWorld),b=new THREE.Vector3().fromBufferAttribute(position,index.getX(i+1)).applyMatrix4(base.matrixWorld),c=new THREE.Vector3().fromBufferAttribute(position,index.getX(i+2)).applyMatrix4(base.matrixWorld);
      const normal=b.sub(a).cross(c.sub(a)).normalize();
      expect(Math.abs(normal.y),`horizontal skirt triangle ${i/3}`).toBeLessThan(1e-7);
    }
  });
});
