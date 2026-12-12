import {describe,test,expect} from 'vitest';
import * as THREE from 'three';
import {SUNNY_INDUSTRIAL_POSES,SUNNY_INDUSTRIAL_ROUTES,SUNNY_INDUSTRIAL_TREES,SUNNY_INDUSTRIAL_BENCHES,SUNNY_INDUSTRIAL_CROSSINGS,sunnyIndustrialPaving,sunnyIndustrialBodies,canPlantSunnyIndustrial,canPlaceSunnyIndustrialTree,createSunnyIndustrial} from './SunnyIndustrial';
import {distanceToPolygon} from './CourtyardLayout';
import {heatingParking,createHeatingSmoke} from './HeatingStudy';
import {pavingRectangle,subtractPaving} from './QuarterPaving';
const covers=(x:number,z:number)=>sunnyIndustrialPaving().some(p=>distanceToPolygon(x,z,p.points)<1e-5);
const area=(p:readonly (readonly [number,number])[])=>Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2);
describe('Słoneczne / peripheral heating plant and broadcast skwer',()=>{
  test('U4 placements preserve model dimensions and twelve actual employee bays',()=>{
    expect(SUNNY_INDUSTRIAL_POSES).toEqual({heating:{x:550,z:212},tower:{x:510,z:60}});
    const {group}=createSunnyIndustrial();
    for(const name of ['Sunny / heating plant','Sunny / broadcast tower'])expect(group.getObjectByName(name)!.scale.toArray()).toEqual([1,1,1]);
    expect(heatingParking()).toHaveLength(12);expect(group.userData.parking).toHaveLength(12);
    const tower=group.getObjectByName('Sunny / broadcast tower')!;
    expect(new THREE.Box3().setFromObject(tower).max.y).toBeGreaterThan(66);
    expect(group.getObjectByName('Heating / cars')).toBeTruthy();
    expect(group.children.some(o=>o.name.includes('tile'))).toBe(false);
  });
  test('vehicle and pedestrian routes reach real gates and office threshold',()=>{
    for(const [x,z]of [[568,255],[568,241],[518,241],[518,251],[533,220.075],[520,63],[510,62.5]])expect(covers(x,z),`${x}/${z}`).toBe(true);
    const vehicles=SUNNY_INDUSTRIAL_ROUTES.find(r=>r.id==='industrial/heating-vehicles')!;
    expect(vehicles.points[vehicles.points.length-1]).toEqual([568,241]);expect(vehicles.width).toBe(8);
    const office=createSunnyIndustrial().group.getObjectByName('Heating / office threshold ramp') as THREE.Mesh;
    const pos=office.geometry.getAttribute('position');
    expect(pos.getY(0)).toBeCloseTo(.105,6);expect(pos.getY(2)).toBeCloseTo(.045,6);
    expect(pos.getZ(0)).toBeCloseTo(220.075,4);
  });
  test('street footway uses the clear south verge and two marked street crossings',()=>{
    expect(SUNNY_INDUSTRIAL_CROSSINGS.map(c=>[c.x,c.z,c.length])).toEqual([[368,255,8],[518,255,8]]);
    const foot=SUNNY_INDUSTRIAL_ROUTES.find(r=>r.id==='industrial/street-footway')!;
    expect(foot.points).toEqual([[368,251],[368,261.2],[518,261.2],[518,251]]);
    for(let x=368;x<=518;x+=5)expect(covers(x,261.2)).toBe(true);
  });
  test('public tower walk joins the existing estate rather than stopping on the road',()=>{
    const route=SUNNY_INDUSTRIAL_ROUTES.find(r=>r.id==='industrial/tower-public-walk')!;
    expect(route.points[route.points.length-1]).toEqual([386,136.1]);
    for(let x=386;x<=510;x+=2)expect(covers(x,136.1)).toBe(true);
  });
  test('every added bench pad is continuously reachable without crossing lawn',()=>{
    for(const b of SUNNY_INDUSTRIAL_BENCHES){expect(covers(b.x,b.z),`${b.x}/${b.z}`).toBe(true);
      if(b.rotation===0)for(let z=b.z;z<=108;z+=.1)expect(covers(b.x,z)).toBe(true);
      else for(let x=b.x;x<=510;x+=.1)expect(covers(x,b.z)).toBe(true);
    }
  });
  test('actual bench legs and bins meet the paving and tower cap owns its coplanar area',()=>{
    const benches=createSunnyIndustrial().group.getObjectByName('Industrial / skwer benches')!;
    benches.updateWorldMatrix(true,true);const feet:number[]=[];
    benches.traverse(o=>{if(!(o instanceof THREE.InstancedMesh))return;o.geometry.computeBoundingBox();const matrix=new THREE.Matrix4();
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);const bounds=o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld.clone().multiply(matrix));if(bounds.min.y<.1)feet.push(bounds.min.y);}
    });expect(feet).toHaveLength(12);for(const y of feet)expect(y).toBeCloseTo(.045,6);
    expect(covers(510,62.35)).toBe(false);expect(covers(510,62.5)).toBe(true);
  });
  test('new surfaces preserve guarded-parking reserve and do not drive through tower equipment',()=>{
    const reserve=sunnyIndustrialBodies().find(p=>p.id==='guarded-parking-reserve')!.points;
    const serviceBody=pavingRectangle(520,56,8,6);
    for(const patch of sunnyIndustrialPaving()){
      const residual=subtractPaving(patch.points,reserve).reduce((s,p)=>s+area(p),0);
      expect(area(patch.points)-residual,patch.id).toBeLessThan(1e-6);
      if(patch.id.includes('tower-service-entry'))expect(area(patch.points)-subtractPaving(patch.points,serviceBody).reduce((s,p)=>s+area(p),0),patch.id).toBeLessThan(1e-6);
    }
    expect(canPlantSunnyIndustrial(454,68,.2)).toBe(false);
  });
  test('all thirteen specified trees render outside paths and building/crown clearances',()=>{
    expect(SUNNY_INDUSTRIAL_TREES).toHaveLength(13);
    for(const t of SUNNY_INDUSTRIAL_TREES){expect(canPlantSunnyIndustrial(t.x,t.z,.2),`${t.x}/${t.z}`).toBe(true);expect(canPlaceSunnyIndustrialTree(t.x,t.z,.2,t.r),`${t.x}/${t.z} crown`).toBe(true);}
    const {group}=createSunnyIndustrial();let count=0;group.traverse(o=>{count+=(o.userData.planting??[]).filter((p:{kind:string})=>p.kind==='tree-trunk').length;});expect(count).toBe(13);
  });
  test('smoke is shared, deterministic at a given time and keeps finite culling bounds',()=>{
    const a=createHeatingSmoke(),b=createHeatingSmoke();a.update(80);b.update(80);
    expect(Array.from(a.mesh.instanceMatrix.array)).toEqual(Array.from(b.mesh.instanceMatrix.array));
    expect(a.mesh.count).toBe(18);expect(Number.isFinite(a.mesh.boundingSphere!.radius)).toBe(true);
    const old=Array.from(a.mesh.instanceMatrix.array);a.update(81);expect(Array.from(a.mesh.instanceMatrix.array)).not.toEqual(old);
  });
});
