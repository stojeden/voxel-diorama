import {describe,test,expect} from 'vitest';
import * as THREE from 'three';
import approved from '../../docs/superpowers/specs/assets/2026-11-02-sloneczne-urban-plan-u4.json';
import {SUNNY_MARKET_POSE,SUNNY_MARKET_BUILDING_POSE,SUNNY_TERMINAL,SUNNY_STOP_POSE,SUNNY_HUB_ROUTES,SUNNY_HUB_PLATFORM_WALK,SUNNY_HUB_TREES,sunnyHubPaving,sunnyHubBodies,sunnyMarketRamps,canPlantSunnyHub,createSunnyMarketHub,sunnyTerminalEntryCurve} from './SunnyMarketHub';
import {SUNNY_QUARTER,getSunnyQuarterFootprints} from './SunnyQuarterLayout';
import {transformQuarterPoint} from './QuarterLayout';
import {quarterPavingPatches} from './QuarterStudy';
import {distanceToPolygon,type CourtyardPoint} from './CourtyardLayout';
import {marketParking,MARKET} from './Supermarket';
import {subtractPaving} from './QuarterPaving';

function triangles(root:THREE.Object3D){
  root.updateWorldMatrix(true,true);const result:THREE.Vector3[][]=[];
  root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;
    const position=o.geometry.getAttribute('position'),index=o.geometry.index,count=index?.count??position.count;
    for(let instance=0;instance<(o instanceof THREE.InstancedMesh?o.count:1);instance++){
      const matrix=o.matrixWorld.clone();if(o instanceof THREE.InstancedMesh){const m=new THREE.Matrix4();o.getMatrixAt(instance,m);matrix.multiply(m);}
      for(let i=0;i<count;i+=3)result.push([0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(position,index?index.getX(i+j):i+j).applyMatrix4(matrix)));
    }
  });return result;
}
const covers=(point:readonly [number,number],surfaces:ReturnType<typeof sunnyHubPaving>)=>surfaces.some(p=>distanceToPolygon(point[0],point[1],p.points)<1e-4);
describe('approved supermarket and peripheral terminal assembled into Słoneczne',()=>{
  test('terminal walk reaches the existing estate path and shares the shop approach trunk',()=>{
    const route=SUNNY_HUB_ROUTES.find(r=>r.id==='hub/terminal-walk')!;
    const estate=quarterPavingPatches(SUNNY_QUARTER).filter(p=>SUNNY_QUARTER.paths.some(r=>r.id===p.id||p.id.startsWith(`${r.id}/`)));
    expect(estate.length).toBeGreaterThan(0);
    expect(covers(route.points[0],estate)).toBe(true);
    expect(route.points[0]).toEqual([309,190]);
    expect(route.points.slice(-3)).toEqual([[430,200],[486,200],[486,221]]);
    const shop=SUNNY_HUB_ROUTES.find(r=>r.id==='hub/customer-walk')!;
    expect(shop.points.slice(-3)).toEqual(route.points.slice(-3));
  });
  test('reuses the metric supermarket, approved pose and full parking population',()=>{
    expect(SUNNY_MARKET_POSE).toEqual({x:383,z:222,rotation:Math.PI/2});
    expect(SUNNY_MARKET_BUILDING_POSE).toEqual({x:368,z:233,rotation:0});
    expect(transformQuarterPoint([MARKET.entrance.x,MARKET.entrance.z],SUNNY_MARKET_BUILDING_POSE)).toEqual([368,229]);
    expect(transformQuarterPoint([MARKET.loading.x,MARKET.loading.z],SUNNY_MARKET_BUILDING_POSE)).toEqual([361,215]);
    expect(marketParking()).toHaveLength(24);expect(marketParking().filter(p=>p.accessible)).toHaveLength(2);
    const {group}=createSunnyMarketHub(false);expect(group.getObjectByName('Hub / accessible parking')).toBeTruthy();
    expect(group.userData.parking).toHaveLength(24);
    expect(group.getObjectByName('Sunny / supermarket')!.scale.toArray()).toEqual([1,1,1]);
  });
  test('only the building turns toward Słoneczna while parking and carts keep their accepted world pose',()=>{
    const {group}=createSunnyMarketHub(false);group.updateMatrixWorld(true);
    const building=group.getObjectByName('Sunny / supermarket')!,site=group.getObjectByName('Sunny / supermarket site')!;
    const front=new THREE.Vector3(0,0,1).transformDirection(building.matrixWorld);
    expect(front.toArray()).toEqual([0,0,1]);expect(building.position.z+MARKET.front).toBeLessThan(255);
    expect(site.position.toArray()).toEqual([383,0,222]);expect(site.rotation.y).toBe(Math.PI/2);
    expect(site.getObjectByName('Market / cart shelter')).toBeTruthy();
    expect(site.getObjectByName('Market / statyczne samochody')).toBeTruthy();
    expect(marketParking()).toHaveLength(24);
    const body=[[356,215],[380,215],[380,229],[356,229]] as const;
    const area=(p:readonly CourtyardPoint[])=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2);
    for(const patch of sunnyHubPaving())expect(area(patch.points)-subtractPaving(patch.points,body).reduce((s,p)=>s+area(p),0),patch.id).toBeLessThan(1e-6);
    for(const slot of marketParking()){
      const corners=[[slot.minX,slot.minZ],[slot.maxX,slot.minZ],[slot.maxX,slot.maxZ],[slot.minX,slot.maxZ]].map(p=>transformQuarterPoint(p as [number,number],SUNNY_MARKET_POSE));
      expect(area(corners)-subtractPaving(corners,body).reduce((s,p)=>s+area(p),0),slot.id).toBeLessThan(1e-6);
    }
  });
  test('new front, full-width side passage and rear loading threshold connect to the fixed site',()=>{
    const paving=sunnyHubPaving();
    for(const x of [380.6,381.5,382.4])for(const z of [220,225,231])expect(covers([x,z],paving),`${x},${z}`).toBe(true);
    for(const p of [[368,229],[368,232],[368,251],[361,215],[361,211]] as const)expect(covers(p,paving),`${p}`).toBe(true);
    const delivery=SUNNY_HUB_ROUTES.find(r=>r.id==='hub/delivery-access')!;
    expect(delivery.points[delivery.points.length-1]).toEqual([361,215]);
    const {group}=createSunnyMarketHub(false),ramp=group.getObjectByName('Hub / market threshold ramps')!;
    const rampPoints=triangles(ramp).flat();
    for(const [x,z]of [[368,229],[361,215]])expect(rampPoints.some(p=>Math.abs(p.y-.12)<1e-5&&Math.abs(p.z-z)<1e-5&&Math.abs(p.x-x)<1.8)).toBe(true);
  });
  test('loop retains its green centre and approved radius instead of a resized rectangular study',()=>{
    expect(SUNNY_TERMINAL.radius).toBe(approved.busLoop.radius);expect(SUNNY_TERMINAL.width).toBe(7);
    const sectors=sunnyHubPaving().filter(p=>p.id.startsWith('hub/loop-'));expect(sectors).toHaveLength(64);
    expect(covers([SUNNY_TERMINAL.x,SUNNY_TERMINAL.z],sectors)).toBe(false);
    for(const p of sectors){expect(p.points).toHaveLength(4);for(const [x,z]of p.points)expect([14.5,21.5].some(r=>Math.abs(Math.hypot(x-SUNNY_TERMINAL.x,z-SUNNY_TERMINAL.z)-r)<1e-6)).toBe(true);}
  });
  test('all actual parked bus vertices remain over emitted loop or stop-bay asphalt',()=>{
    const {group}=createSunnyMarketHub(false),bus=group.getObjectByName('Transit / autobus 8 m — wzorzec skali')!;
    expect(bus).toBeTruthy();const surfaces=sunnyHubPaving().filter(p=>p.color===0x747b78),points=triangles(bus).flat();expect(points.length).toBeGreaterThan(100);
    for(const p of points)expect(covers([p.x,p.z],surfaces),`${p.x},${p.z}`).toBe(true);
    expect(Math.min(...points.map(p=>p.y))).toBeCloseTo(.045,5);
    const [doorX]=transformQuarterPoint([0,-1.3+1.16+.035/2],SUNNY_STOP_POSE);
    expect(SUNNY_TERMINAL.x+SUNNY_TERMINAL.platformNear-doorX).toBeCloseTo(.1225,5);
  });
  test('shelter, flag and waiting feet stand within the actual raised platform',()=>{
    const {group}=createSunnyMarketHub(false),platform=group.getObjectByName('Hub / raised terminal platform')!;group.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(platform);expect(b.max.y).toBeCloseTo(.18,6);
    for(const name of ['B3 / wiata do osadzenia','Hub / waiting passengers']){
      const part=group.getObjectByName(name)!;expect(part).toBeTruthy();const points=triangles(part).flat();
      for(const p of points){expect(p.x).toBeGreaterThanOrEqual(b.min.x-1e-4);expect(p.x).toBeLessThanOrEqual(b.max.x+1e-4);expect(p.z).toBeGreaterThanOrEqual(b.min.z-1e-4);expect(p.z).toBeLessThanOrEqual(b.max.z+1e-4);}
      if(name.includes('passengers'))expect(Math.min(...points.map(p=>p.y))).toBeCloseTo(.18,5);
    }
  });
  test('the full platform entrance corridor avoids fixtures and waiting people',()=>{
    const {group}=createSunnyMarketHub(false);group.updateMatrixWorld(true);
    const points=SUNNY_HUB_PLATFORM_WALK.points,half=SUNNY_HUB_PLATFORM_WALK.width/2;
    // The longitudinal section starts before the shelter end and runs between
    // its front posts and the waiting strip. Check finished triangles, not centres.
    const x=points[1][0],lo=points[1][1],hi=points[2][1];
    for(const name of ['B3 / wiata do osadzenia','Hub / waiting passengers'])for(const tri of triangles(group.getObjectByName(name)!)){
      const b=new THREE.Box3().setFromPoints(tri);if(b.min.y>1.95)continue;
      expect(Math.min(b.max.x,x+half)-Math.max(b.min.x,x-half)>1e-5&&Math.min(b.max.z,hi)-Math.max(b.min.z,lo)>1e-5,name).toBe(false);
    }
  });
  test('the covered wheelchair waiting bay remains free of people and fixtures',()=>{
    const {group}=createSunnyMarketHub(false);group.updateMatrixWorld(true);
    const corners=[[1.3,1.8],[2.7,3]].map(p=>transformQuarterPoint(p as [number,number],SUNNY_STOP_POSE));
    const loX=Math.min(...corners.map(p=>p[0])),hiX=Math.max(...corners.map(p=>p[0])),loZ=Math.min(...corners.map(p=>p[1])),hiZ=Math.max(...corners.map(p=>p[1]));
    for(const name of ['B3 / wiata do osadzenia','Hub / waiting passengers'])for(const tri of triangles(group.getObjectByName(name)!)){
      const b=new THREE.Box3().setFromPoints(tri);if(b.min.y>1.95)continue;
      expect(Math.min(b.max.x,hiX)-Math.max(b.min.x,loX)>1e-5&&Math.min(b.max.z,hiZ)-Math.max(b.min.z,loZ)>1e-5,name).toBe(false);
    }
  });
  test('the eight-metre bus swept corners fit the flared terminal entry',()=>{
    const curve=sunnyTerminalEntryCurve(),surfaces=[...quarterPavingPatches(SUNNY_QUARTER),...sunnyHubPaving()].filter(p=>p.color===0x747b78||p.color===0x777e78);
    for(let i=0;i<=60;i++){
      const p=curve.getPoint(i/60),t=curve.getTangent(i/60),nx=-t.z,nz=t.x;
      for(const length of [-4,4])for(const width of [-1.15,1.15])expect(covers([p.x+t.x*length+nx*width,p.z+t.z*length+nz*width],surfaces),`entry ${i}/${length}/${width}`).toBe(true);
    }
  });
  test('both supermarket thresholds meet their original floor via emitted shallow ramps',()=>{
    expect(sunnyMarketRamps()).toHaveLength(2);for(const r of sunnyMarketRamps()){
      expect(r.points[0][1]).toBe(.12);expect(r.points[2][1]).toBe(.045);expect(Math.abs(r.z1-r.z0)).toBeGreaterThan(1);
    }
  });
  test('the terminal approach supports the complete arriving footpath, with two marked road crossings',()=>{
    const {group}=createSunnyMarketHub(false),ramp=group.getObjectByName('Hub / terminal accessible approach')!;
    const box=new THREE.Box3().setFromObject(ramp);expect(box.min.x).toBeCloseTo(483.1,4);expect(box.max.x).toBeCloseTo(487,4);
    expect(box.min.x).toBeLessThan(485);expect(box.max.x).toBeGreaterThanOrEqual(487);
    expect(box.max.y).toBeCloseTo(.18,5);expect(box.min.y).toBeCloseTo(.045,5);
    const paint=group.getObjectByName('Hub / pedestrian access crossings') as THREE.InstancedMesh;expect(paint.count).toBe(16);
  });
  test('new buildings and surfaces avoid every existing residential footprint',()=>{
    const houses=getSunnyQuarterFootprints(),surfaces=sunnyHubPaving();expect(houses.length).toBeGreaterThan(27);
    const area=(p:readonly CourtyardPoint[])=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2);
    for(const p of [...surfaces,...sunnyHubBodies()])for(const h of houses){
      const xs=h.points.map(p=>p[0]),zs=h.points.map(p=>p[1]),rect:CourtyardPoint[]=[[Math.min(...xs),Math.min(...zs)],[Math.max(...xs),Math.min(...zs)],[Math.max(...xs),Math.max(...zs)],[Math.min(...xs),Math.max(...zs)]];
      expect(area(p.points)-subtractPaving(p.points,rect).reduce((s,p)=>s+area(p),0),`${p.id}/${h.id}`).toBeLessThan(1e-6);
    }
  });
  test('hub planting is nonempty and excluded from every actual path and service body',()=>{
    // Crowns may shade footpaths, but grounded trunks may never occupy them.
    expect(SUNNY_HUB_TREES).toHaveLength(13);for(const tree of SUNNY_HUB_TREES){expect(canPlantSunnyHub(tree.x,tree.z,.25),`${tree.x},${tree.z}`).toBe(true);for(const body of sunnyHubBodies())expect(distanceToPolygon(tree.x,tree.z,body.points)).toBeGreaterThan(tree.r*1.65+1.2);}
  });
  test('separate car, delivery and bus access routes reach the estate collector or Słoneczna',()=>{
    const surfaces=quarterPavingPatches(SUNNY_QUARTER);for(const id of ['hub/customer-access','hub/delivery-access','hub/terminal-access','hub/customer-north-exit']){
      const route=SUNNY_HUB_ROUTES.find(r=>r.id===id)!;expect(route).toBeTruthy();expect(covers(route.points[0],surfaces)||covers(route.points[route.points.length-1],surfaces)).toBe(true);
    }
    expect(SUNNY_HUB_ROUTES.find(r=>r.id==='hub/terminal-access')!.points).toEqual([[462,255],[462,247]]);
  });
});
