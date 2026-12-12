import {describe,test,expect} from 'vitest';
import * as THREE from 'three';
import approved from '../../docs/superpowers/specs/assets/2026-11-02-sloneczne-urban-plan-u4.json';
import {SUNNY_SERVICE_POSES,SUNNY_SERVICE_ROUTES,SUNNY_SERVICE_TREES,sunnyServicePaving,sunnyServiceBodies,sunnyServiceEntrances,sunnyPavilionRamps,canPlantSunnyServices,createSunnyQuarterServices,batchSunnyServicePeople} from './SunnyQuarterServices';
import {SUNNY_QUARTER,SUNNY_QUARTER_ORIGIN,getSunnyQuarterFootprints} from './SunnyQuarterLayout';
import {quarterPavingPatches} from './QuarterStudy';
import {subtractPaving,partitionPaving} from './QuarterPaving';
import {distanceToPolygon,type CourtyardPoint} from './CourtyardLayout';
import {quarterRect} from './QuarterLayout';
import {createScalePeople} from './ScalePeople';
import {schoolCourtParts} from './SchoolStudy';
import {getArtMaterials} from './ArtMaterials';

const area=(p:readonly CourtyardPoint[])=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2);
function overlaps(a:readonly CourtyardPoint[],b:readonly CourtyardPoint[]){return area(a)-subtractPaving(a,b).reduce((sum,p)=>sum+area(p),0)>1e-6;}
function distance(a:readonly CourtyardPoint[],b:readonly CourtyardPoint[]){
  return Math.min(...a.map(p=>distanceToPolygon(p[0],p[1],b)),...b.map(p=>distanceToPolygon(p[0],p[1],a)));
}

describe('school and pavilion composed into the approved estate',()=>{
  test('school entrance and estate link share their complete outer corner, not just a centreline',()=>{
    const patches=sunnyServicePaving();
    for(const x of [-44.9,-42,-39.1])for(const z of [216,217.5,218.1]){
      expect(patches.some(p=>distanceToPolygon(x,z,p.points)<1e-6),`${x},${z}`).toBe(true);
    }
    expect(SUNNY_SERVICE_ROUTES.find(r=>r.id==='school-estate-link')!.points[0]).toEqual([-45,217]);
  });
  test('keeps approved metric centres, without moving residential addresses',()=>{
    for(const [key,id] of [['school','school'],['pavilion','pavilion']] as const){
      const plot=approved.services.find(p=>p.id===id)!;expect(plot).toBeTruthy();
      expect(SUNNY_SERVICE_POSES[key].x).toBe(plot.x-SUNNY_QUARTER_ORIGIN.x);
      expect(SUNNY_SERVICE_POSES[key].z).toBe(plot.z-SUNNY_QUARTER_ORIGIN.z);
    }
    expect(SUNNY_QUARTER.buildings).toHaveLength(27);
  });
  test('renders reused school, court and pavilion geometry, but no study tile or competing court base',()=>{
    const {group}=createSunnyQuarterServices(false);const names:string[]=[],meshes:THREE.Mesh[]=[];
    group.traverse(o=>{names.push(o.name);if(o instanceof THREE.Mesh)meshes.push(o);});
    expect(names).toContain('Sunny / school');expect(names).toContain('Sunny / service pavilion');
    expect(names.some(n=>n.includes('School grounds /'))).toBe(true);
    const architectureMeshes:THREE.Mesh[]=[];
    for(const name of ['Sunny / school','Sunny / service pavilion'])group.getObjectByName(name)!.traverse(o=>{if(o instanceof THREE.Mesh)architectureMeshes.push(o);});
    expect(architectureMeshes.length).toBeLessThan(50);
    expect(group.getObjectByName('Sunny services / people')!.children).toHaveLength(4);
    expect(group.getObjectByName('Sunny services / people')!.userData.count).toBe(9);
    const ramps=group.getObjectByName('Pavilion / shallow entry ramps') as THREE.Mesh;
    expect(ramps.geometry.getAttribute('position').count).toBe(14*4);
    expect(meshes.some(m=>m.geometry instanceof THREE.BoxGeometry&&m.geometry.parameters.width===84&&m.geometry.parameters.depth===64)).toBe(false);
    expect(sunnyServicePaving().filter(p=>p.id==='school/court')).toHaveLength(1);
  });
  test('pavilion thresholds keep their original12cm height with14 shallow ramps instead of floating feet',()=>{
    const ramps=sunnyPavilionRamps();expect(ramps).toHaveLength(14);
    for(const ramp of ramps){expect(ramp.top).toBe(.12);expect(ramp.bottom).toBe(.045);expect((ramp.top-ramp.bottom)/(ramp.depth-.025)).toBeLessThan(.065);}
    const group=createSunnyQuarterServices(false).group,mesh=group.getObjectByName('Pavilion / shallow entry ramps') as THREE.Mesh;
    const position=mesh.geometry.getAttribute('position'),normals=mesh.geometry.getAttribute('normal');
    const doors=sunnyServiceEntrances().filter(e=>e.id.startsWith('pavilion/')&&e.level===0);
    for(const [i,r] of ramps.entries()){
      const door=doors[i];expect(r.x).toBe(door.x);expect(r.z).toBe(door.z);
      for(let j=0;j<4;j++){
        const vertex=i*4+j;expect(position.getY(vertex)).toBeCloseTo(j<2?r.top:r.bottom,6);
        // Float32 positions around X240 have an ULP of about15 micrometres.
        expect(Math.abs(position.getX(vertex)-r.x)).toBeCloseTo(r.width/2,4);
        expect(position.getZ(vertex)).toBeCloseTo(door.z+r.normal*(j<2?.025:r.depth),4);
        expect(normals.getY(vertex)).toBeGreaterThan(.99);
      }
    }
  });
  test('court paint is a separate complete instance batch in front of unified paving, without biasing goal posts',()=>{
    const {group}=createSunnyQuarterServices(false),lines=schoolCourtParts().filter(p=>p.name==='court-line');
    expect(lines.length).toBeGreaterThan(5);
    const paint=group.getObjectByName('School grounds / court-line') as THREE.InstancedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    expect(paint).toBeInstanceOf(THREE.InstancedMesh);expect(paint.count).toBe(lines.length);
    expect(paint.material).not.toBe(getArtMaterials().pale);expect(paint.material.polygonOffset).toBe(true);
    expect(paint.material.polygonOffsetFactor).toBe(-2);expect(paint.material.polygonOffsetUnits).toBe(-4);expect(paint.castShadow).toBe(false);
    const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3();
    for(const [i,line] of lines.entries()){
      paint.getMatrixAt(i,matrix);matrix.decompose(position,quaternion,scale);
      expect(position.toArray()).toEqual([line.x,expect.closeTo(line.y,6),line.z]);
      expect(scale.toArray()).toEqual([expect.closeTo(line.w,6),expect.closeTo(line.h,6),expect.closeTo(line.d,6)]);
    }
    const goals=group.getObjectByName('School grounds / pale') as THREE.InstancedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    expect(goals.count).toBeGreaterThan(0);expect(goals.material).toBe(getArtMaterials().pale);expect(goals.material.polygonOffset).toBe(false);
  });
  test('batching static people preserves actual transformed bounds and every triangle',()=>{
    const source=createScalePeople([{x:-42,z:177,heading:.7,floorY:.045},{x:223,z:228,heading:2.1,floorY:3.72}]);
    // Precise vertex bounds, not transformed local AABBs (which inflate rotated limbs).
    const before=new THREE.Box3().setFromObject(source,true),triangleCount=(g:THREE.Group)=>{let sum=0;g.traverse(o=>{if(o instanceof THREE.Mesh)sum+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;});return sum;};
    const triangles=triangleCount(source),batched=batchSunnyServicePeople(source),after=new THREE.Box3().setFromObject(batched,true);
    expect(triangleCount(batched)).toBe(triangles);expect(batched.children).toHaveLength(4);
    for(const axis of ['x','y','z'] as const){expect(after.min[axis]).toBeCloseTo(before.min[axis],4);expect(after.max[axis]).toBeCloseTo(before.max[axis],4);}
  });
  test('every ground-level public and delivery door touches emitted paving, not a notional entrance point',()=>{
    const paving=sunnyServicePaving(),doors=sunnyServiceEntrances().filter(e=>e.level===0);
    expect(doors).toHaveLength(17);
    for(const door of doors)expect(Math.min(...paving.map(p=>distanceToPolygon(door.x,door.z,p.points))),door.id).toBeLessThan(.03);
    expect(sunnyServiceEntrances().filter(e=>e.level===1)).toHaveLength(1);
  });
  test('all service surfaces form a connected component with the actual estate surface network',()=>{
    const estate=quarterPavingPatches(SUNNY_QUARTER),service=sunnyServicePaving();expect(service.length).toBeGreaterThan(20);
    const connected=new Set<number>();
    service.forEach((s,i)=>{if(estate.some(p=>distance(s.points,p.points)<1e-6))connected.add(i);});
    for(let changed=true;changed;){changed=false;service.forEach((s,i)=>{if(!connected.has(i)&&[...connected].some(j=>distance(s.points,service[j].points)<1e-6)){connected.add(i);changed=true;}});}
    expect(service.filter((_,i)=>!connected.has(i)).map(p=>p.id)).toEqual([]);
  });
  test('service construction and full-width paving do not enter residential buildings, parking or remaining service parcels',()=>{
    const surfaces=sunnyServicePaving(),bodies=sunnyServiceBodies(),residential=getSunnyQuarterFootprints();
    expect(bodies).toHaveLength(6);
    for(const house of residential){
      // Residential ribbon outlines can be concave; clip each convex service footprint against individual triangles is not needed here:
      // these reserved plots have disjoint bounding rectangles, so the more conservative rectangle is sufficient.
      const xs=house.points.map(p=>p[0]),zs=house.points.map(p=>p[1]),rect:CourtyardPoint[]=[[Math.min(...xs),Math.min(...zs)],[Math.max(...xs),Math.min(...zs)],[Math.max(...xs),Math.max(...zs)],[Math.min(...xs),Math.max(...zs)]];
      for(const body of bodies)expect(overlaps(body.points,rect),`${body.id}/${house.id}`).toBe(false);
      for(const patch of surfaces)expect(overlaps(patch.points,rect),`${patch.id}/${house.id}`).toBe(false);
    }
    const remaining=approved.services.filter(p=>!['school','pavilion','inner-shop'].includes(p.id)).map(p=>({id:p.id,points:quarterRect(p.x-SUNNY_QUARTER_ORIGIN.x,p.z-SUNNY_QUARTER_ORIGIN.z,p.width,p.depth)}));
    const hub=[approved.hub.body,approved.hub.aisle,...approved.hub.parking].map((p,i)=>({id:`hub-${i}`,points:quarterRect((p.minX+p.maxX)/2-SUNNY_QUARTER_ORIGIN.x,(p.minZ+p.maxZ)/2-SUNNY_QUARTER_ORIGIN.z,p.maxX-p.minX,p.maxZ-p.minZ)}));
    const parking=SUNNY_QUARTER.parking.map(p=>({id:p.id,points:quarterRect(p.x,p.z,p.width,p.depth,p.rotation)}));
    expect(remaining).toHaveLength(6);expect(hub).toHaveLength(6);expect(parking.length).toBeGreaterThan(20);
    for(const reserve of [...remaining,...hub,...parking])for(const candidate of [...surfaces,...bodies])expect(overlaps(candidate.points,reserve.points),`${candidate.id}/${reserve.id}`).toBe(false);
  });
  test('new planting uses actual service exclusions, with positive non-empty evidence',()=>{
    expect(SUNNY_SERVICE_TREES).toHaveLength(13);
    for(const tree of SUNNY_SERVICE_TREES)expect(canPlantSunnyServices(tree.x,tree.z,tree.r),`${tree.x},${tree.z}`).toBe(true);
    for(const b of sunnyServiceBodies()){const p=b.points[0];expect(canPlantSunnyServices(p[0],p[1],.1)).toBe(false);}
    for(const route of SUNNY_SERVICE_ROUTES)for(const p of route.points)expect(canPlantSunnyServices(p[0],p[1],.1)).toBe(false);
  });
  test('one partition owns service/estate intersections, with no coplanar overlapping input fragments',()=>{
    const patches=partitionPaving([...quarterPavingPatches(SUNNY_QUARTER),...sunnyServicePaving()]);
    const ids=new Set(sunnyServicePaving().map(p=>p.id)),service=patches.filter(p=>ids.has(p.id));
    expect(service.length).toBeGreaterThan(20);
    for(let i=0;i<service.length;i++)for(let j=i+1;j<service.length;j++)expect(overlaps(service[i].points,service[j].points),`${service[i].id}/${service[j].id}`).toBe(false);
  });
});
