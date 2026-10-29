import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {TRANSIT,WAITING,boardingPaths,canPlantTransit,createBusShelter,createSeatedPassenger,createTransitBus,createTransitStudy,createWaitingPassengers,loopPointOnRoad,loopRoute,personClear,shelterColliders,shelterParts,transitBusDoors,transitBusParts} from './TransitStudy';

describe('usable B3 bus stop and turnaround',()=>{
  test('opaque bus boxes do not have overlapping co-facing coplanar faces',()=>{
    const parts=transitBusParts();
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      const a=parts[i],b=parts[j],ac=[a.x,a.y,a.z],bc=[b.x,b.y,b.z],as=[a.w,a.h,a.d],bs=[b.w,b.h,b.d];
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        if(Math.abs(ac[axis]+sign*as[axis]/2-bc[axis]-sign*bs[axis]/2)>1e-7)continue;
        const others=[0,1,2].filter(k=>k!==axis);
        expect(others.every(k=>Math.min(ac[k]+as[k]/2,bc[k]+bs[k]/2)-Math.max(ac[k]-as[k]/2,bc[k]-bs[k]/2)>1e-7),`${i}/${j}, axis ${axis}`).toBe(false);
      }
    }
  });
  test('every actual passenger fits under the roof with feet on the platform',()=>{
    const group=createWaitingPassengers();group.updateMatrixWorld(true);
    expect(group.children).toHaveLength(5);
    for(const person of group.children){
      const bounds=new THREE.Box3().setFromObject(person);
      expect(bounds.min.y).toBeCloseTo(TRANSIT.floor,5);
      expect(bounds.max.y).toBeLessThan(TRANSIT.roof.underside);
      expect(bounds.min.x).toBeGreaterThan(TRANSIT.roof.minX);expect(bounds.max.x).toBeLessThan(TRANSIT.roof.maxX);
      expect(bounds.min.z).toBeGreaterThan(TRANSIT.roof.minZ);expect(bounds.max.z).toBeLessThan(TRANSIT.roof.maxZ);
    }
    const roof=shelterParts().find(p=>p.role==='roof')!;
    expect(roof.y-roof.h/2-TRANSIT.floor).toBeCloseTo(2.6,6);
  });
  test('waiting adults and wheelchair bay are outside posts, bench and glazing',()=>{
    for(const p of WAITING.filter(p=>!p.seated))expect(personClear(p.x,p.z,.3)).toBe(true);
    const bay=TRANSIT.accessible;
    expect(bay.maxX-bay.minX).toBeGreaterThanOrEqual(1.2);expect(bay.maxZ-bay.minZ).toBeCloseTo(1.2);
    for(const c of shelterColliders()){
      expect(Math.min(c.maxX,bay.maxX)-Math.max(c.minX,bay.minX)>1e-7&&Math.min(c.maxZ,bay.maxZ)-Math.max(c.minZ,bay.minZ)>1e-7).toBe(false);
    }
    const people=createWaitingPassengers();people.updateMatrixWorld(true);
    for(const p of people.children){
      const b=new THREE.Box3().setFromObject(p);
      expect(Math.min(b.max.x,bay.maxX)-Math.max(b.min.x,bay.minX)>1e-7&&Math.min(b.max.z,bay.maxZ)-Math.max(b.min.z,bay.minZ)>1e-7).toBe(false);
    }
  });
  test('seated feet reach the floor and thighs contact, not pierce, the bench',()=>{
    const person=createSeatedPassenger();person.updateMatrixWorld(true);
    const seat=shelterParts().find(p=>p.role==='bench'&&p.h===.07)!;
    for(const foot of person.children.filter(p=>p.name==='seat-foot'))expect(new THREE.Box3().setFromObject(foot).min.y).toBeCloseTo(TRANSIT.floor,6);
    for(const thigh of person.children.filter(p=>p.name==='seat-thigh')){
      const b=new THREE.Box3().setFromObject(thigh);
      expect(b.min.y).toBeCloseTo(seat.y+seat.h/2,5);
    }
  });
  test('full-body door approaches avoid the rendered shelter, not just its centre',()=>{
    const doors=transitBusDoors();expect(boardingPaths()).toHaveLength(5);
    for(const path of boardingPaths()){
      for(let i=1;i<path.points.length;i++){
        const a=path.points[i-1],b=path.points[i];
        for(let j=0;j<=30;j++)expect(personClear(THREE.MathUtils.lerp(a.x,b.x,j/30),THREE.MathUtils.lerp(a.z,b.z,j/30),.3),path.id).toBe(true);
      }
      const end=path.points[path.points.length-1];expect(doors.some(d=>d.x===end.x&&Math.abs(d.z-end.z)<1e-8&&d.y===end.y)).toBe(true);
    }
    for(const c of shelterColliders()){
      const b=TRANSIT.bypass;
      expect(Math.min(c.maxX,b.maxX)-Math.max(c.minX,b.minX)>1e-7&&Math.min(c.maxZ,b.maxZ)-Math.max(c.minZ,b.minZ)>1e-7).toBe(false);
    }
    expect(TRANSIT.bypass.maxZ-TRANSIT.bypass.minZ).toBeGreaterThanOrEqual(1.5);
  });
  test('reference bus has correct adult scale, road contact and shared door anchors',()=>{
    const bus=createTransitBus();bus.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(bus);
    expect(bounds.max.x-bounds.min.x).toBeLessThan(8.1);expect(bounds.max.z-bounds.min.z).toBeLessThan(2.4);
    expect(bounds.max.y-bounds.min.y).toBeCloseTo(2.95,5);expect(bounds.min.y).toBeCloseTo(TRANSIT.roadY,5);
    expect(bus.userData.doors).toEqual(transitBusDoors());
    const tyres=bus.getObjectByName('Transit / tyres') as THREE.InstancedMesh,matrix=new THREE.Matrix4();tyres.geometry.computeBoundingBox();
    for(let i=0;i<tyres.count;i++){tyres.getMatrixAt(i,matrix);expect(tyres.geometry.boundingBox!.clone().applyMatrix4(matrix).min.y).toBeCloseTo(TRANSIT.roadY,5);}
  });
  test('rendered full-height doors match boarding anchors and clear every tyre',()=>{
    const panels=transitBusParts().filter(p=>p.finish==='glass'&&p.h===2.06);
    const doors=transitBusDoors();expect(panels).toHaveLength(2);expect(doors).toHaveLength(2);
    const bus=createTransitBus();bus.updateMatrixWorld(true);
    const tyres=bus.getObjectByName('Transit / tyres') as THREE.InstancedMesh;
    tyres.geometry.computeBoundingBox();const matrix=new THREE.Matrix4();
    for(const panel of panels){
      const anchor=doors.find(d=>Math.abs(d.x-panel.x)<1e-8);expect(anchor).toBeDefined();
      expect(anchor!.width).toBeCloseTo(panel.w,6);
      expect(anchor!.height).toBeCloseTo(panel.h,6);
      expect(anchor!.y).toBeCloseTo(panel.y-panel.h/2,6);
      expect(anchor!.z).toBeCloseTo(panel.z+panel.d/2,6);
      for(let i=0;i<tyres.count;i++){
        tyres.getMatrixAt(i,matrix);matrix.premultiply(tyres.matrixWorld);
        const wheel=tyres.geometry.boundingBox!.clone().applyMatrix4(matrix);
        const gap=Math.max(wheel.min.x-(panel.x+panel.w/2),(panel.x-panel.w/2)-wheel.max.x);
        expect(gap,`door at ${panel.x}, tyre ${i}`).toBeGreaterThanOrEqual(.12);
      }
    }
  });
  test('the complete bus envelope fits every sampled turn, not just the route centre',()=>{
    const route=loopRoute(),bus=createTransitBus();bus.updateMatrixWorld(true);
    const actual=new THREE.Box3().setFromObject(bus);
    const alongSamples=Array.from({length:5},(_,i)=>THREE.MathUtils.lerp(actual.min.x,actual.max.x,i/4));
    const acrossSamples=[actual.min.z-TRANSIT.bus.z,0,actual.max.z-TRANSIT.bus.z];
    for(let i=0;i<160;i++){
      const t=i/160,center=route.getPointAt(t),forward=route.getTangentAt(t).normalize(),right=new THREE.Vector2(-forward.y,forward.x);
      for(const along of alongSamples)for(const across of acrossSamples){
        const p=center.clone().addScaledVector(forward,along).addScaledVector(right,across);
        expect(loopPointOnRoad(p.x,p.y),`turn ${i}: ${along},${across}`).toBe(true);
      }
    }
  });
  test('planting cannot occupy platforms, the bypass or a crossing',()=>{
    for(const mode of ['stop','loop'] as const){
      for(let x=-9;x<=9;x++)for(let z=2;z<=8;z++)expect(canPlantTransit(mode,x,z,.3)).toBe(false);
    }
    expect(canPlantTransit('loop',20,5,.3)).toBe(false);expect(canPlantTransit('stop',12,11,.2)).toBe(true);
  });
  test('both previews contain one shelter group and a reusable shelter without a tile',()=>{
    const shelter=createBusShelter(false);shelter.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(shelter).min.y).toBeGreaterThanOrEqual(TRANSIT.floor-1e-6);
    const study=createTransitStudy(false);
    expect(study.getBounds().getSize(new THREE.Vector3()).x).toBeCloseTo(32,4);
    study.select('loop');expect(study.getBounds().getSize(new THREE.Vector3()).x).toBeCloseTo(60,4);
    expect(study.getStreetView().p[0]).toBe(-9);
    expect(study.group.children.filter(c=>c.visible)).toHaveLength(1);
  });
});
