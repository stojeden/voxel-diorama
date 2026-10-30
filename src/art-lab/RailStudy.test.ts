import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {RAIL,createRailStation,createRailStudy,createRailTrain,railDoors,railStationParts,railTrainParts,rampHeight} from './RailStudy';

const boundsOfPart=(p:{x:number;y:number;z:number;w:number;h:number;d:number})=>new THREE.Box3(
  new THREE.Vector3(p.x-p.w/2,p.y-p.h/2,p.z-p.d/2),
  new THREE.Vector3(p.x+p.w/2,p.y+p.h/2,p.z+p.d/2),
);
const overlapXZ=(a:THREE.Box3,b:THREE.Box3)=>Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>1e-6&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>1e-6;

describe('B3 urban rail station geometry',()=>{
  test('opaque train and station boxes have no overlapping co-facing coplanar faces',()=>{
    const collisions:string[]=[];
    for(const source of [railTrainParts(),railStationParts().filter(p=>p.name!=='ticket-window')]){
      for(let i=0;i<source.length;i++)for(let j=i+1;j<source.length;j++){
        const a=source[i],b=source[j],ac=[a.x,a.y,a.z],bc=[b.x,b.y,b.z],as=[a.w,a.h,a.d],bs=[b.w,b.h,b.d];
        // Identical finishes on structural joints cannot alternate colours; undersides
        // buried at ground level are not part of the visible rendering contract.
        if(a.finish===b.finish)continue;
        for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
          if(axis===1&&sign===-1&&ac[axis]-as[axis]/2<.001)continue;
          if(Math.abs(ac[axis]+sign*as[axis]/2-bc[axis]-sign*bs[axis]/2)>1e-7)continue;
          const others=[0,1,2].filter(k=>k!==axis);
          if(others.every(k=>Math.min(ac[k]+as[k]/2,bc[k]+bs[k]/2)-Math.max(ac[k]-as[k]/2,bc[k]-bs[k]/2)>1e-7))collisions.push(`${a.name}/${b.name}, axis ${axis}, sign ${sign}`);
        }
      }
    }
    expect(collisions).toEqual([]);
  });
  test('actual waiting passengers stand on the platform under the canopy, clear of furniture',()=>{
    const station=createRailStation(false);station.updateMatrixWorld(true);
    const people=station.getObjectByName('Rail / oczekujący')!;
    expect(people.children).toHaveLength(7);
    const parts=railStationParts(),platform=boundsOfPart(parts.find(p=>p.name==='platform')!),roof=boundsOfPart(parts.find(p=>p.name==='canopy')!);
    for(const person of people.children){
      const box=new THREE.Box3().setFromObject(person);
      expect(box.min.y).toBeCloseTo(platform.max.y,5);expect(box.max.y).toBeLessThan(roof.min.y);
      expect(box.min.x).toBeGreaterThan(roof.min.x);expect(box.max.x).toBeLessThan(roof.max.x);
      expect(box.min.z).toBeGreaterThan(roof.min.z);expect(box.max.z).toBeLessThan(roof.max.z);
      expect(box.min.z).toBeGreaterThan(platform.min.z+.6);
      if(person.children.some(c=>c.name==='seat-thigh'))continue;
      for(const part of parts.filter(p=>['canopy-post','bench-seat','bench-back'].includes(p.name)))expect(overlapXZ(box,boundsOfPart(part)),part.name).toBe(false);
    }
  });
  test('seated feet and thighs meet the actual platform and seats',()=>{
    const station=createRailStation(false);station.updateMatrixWorld(true);
    const people=station.getObjectByName('Rail / oczekujący')!;
    const seated=people.children.filter(p=>p.children.some(c=>c.name==='seat-thigh'));
    expect(seated).toHaveLength(2);
    for(const person of seated){
      const seat=railStationParts().find(p=>p.name==='bench-seat'&&p.x===person.position.x)!;
      for(const foot of person.children.filter(c=>c.name==='seat-foot'))expect(new THREE.Box3().setFromObject(foot).min.y).toBeCloseTo(RAIL.platform.y,5);
      for(const thigh of person.children.filter(c=>c.name==='seat-thigh'))expect(new THREE.Box3().setFromObject(thigh).min.y).toBeCloseTo(seat.y+seat.h/2,5);
    }
  });
  test('rendered doors match their boarding anchors and clear every wheel',()=>{
    const train=createRailTrain();train.updateMatrixWorld(true);
    const wheels=train.getObjectByName('Rail / wheels') as THREE.InstancedMesh;
    wheels.geometry.computeBoundingBox();const matrix=new THREE.Matrix4();
    const panels=railTrainParts().filter(p=>p.name==='door'&&p.z>RAIL.track.z),anchors=railDoors();
    expect(panels).toHaveLength(4);expect(anchors).toHaveLength(4);
    const platform=boundsOfPart(railStationParts().find(p=>p.name==='platform')!);
    for(const panel of panels){
      const anchor=anchors.find(a=>Math.abs(a.x-panel.x)<1e-7)!;expect(anchor).toBeDefined();
      const box=boundsOfPart(panel);
      expect(anchor.y).toBeCloseTo(box.min.y,6);expect(anchor.z).toBeCloseTo(box.max.z,6);
      expect(anchor.width).toBeCloseTo(panel.w,6);expect(anchor.height).toBeCloseTo(panel.h,6);
      expect(anchor.y).toBeCloseTo(platform.max.y,6);expect(platform.min.z-anchor.z).toBeCloseTo(.1,6);
      expect(box.min.x).toBeGreaterThan(platform.min.x);expect(box.max.x).toBeLessThan(platform.max.x);
      for(let i=0;i<wheels.count;i++){
        wheels.getMatrixAt(i,matrix);matrix.premultiply(wheels.matrixWorld);
        const wheel=wheels.geometry.boundingBox!.clone().applyMatrix4(matrix);
        expect(Math.max(wheel.min.x-box.max.x,box.min.x-wheel.max.x)).toBeGreaterThan(.5);
      }
    }
  });
  test('wheels touch the rendered rails and cars leave space for their gangway',()=>{
    const train=createRailTrain();train.updateMatrixWorld(true);
    const site=createRailStudy(false);site.group.updateMatrixWorld(true);
    const rails=site.group.children.find(c=>c.name==='Rail / steel') as THREE.InstancedMesh;
    expect(rails).toBeDefined();rails.geometry.computeBoundingBox();
    const railMatrix=new THREE.Matrix4(),railBounds:THREE.Box3[]=[];
    for(let i=0;i<rails.count;i++){
      rails.getMatrixAt(i,railMatrix);railMatrix.premultiply(rails.matrixWorld);
      const box=rails.geometry.boundingBox!.clone().applyMatrix4(railMatrix);
      if(box.max.x-box.min.x>50)railBounds.push(box);
    }
    expect(railBounds).toHaveLength(2);
    const wheels=train.getObjectByName('Rail / wheels') as THREE.InstancedMesh;
    expect(wheels.count).toBe(16);wheels.geometry.computeBoundingBox();const matrix=new THREE.Matrix4();
    for(let i=0;i<wheels.count;i++){
      wheels.getMatrixAt(i,matrix);const b=wheels.geometry.boundingBox!.clone().applyMatrix4(matrix);
      const rail=railBounds.find(r=>b.min.z<=r.max.z&&b.max.z>=r.min.z);expect(rail).toBeDefined();
      expect(b.min.y).toBeCloseTo(rail!.max.y,5);
      expect((b.min.z+b.max.z)/2).toBeCloseTo((rail!.min.z+rail!.max.z)/2,5);
    }
    const floors=railTrainParts().filter(p=>p.name==='floor').map(boundsOfPart).sort((a,b)=>a.min.x-b.min.x);
    expect(floors).toHaveLength(2);expect(floors[1].min.x-floors[0].max.x).toBeCloseTo(.7,6);
    const gangway=boundsOfPart(railTrainParts().find(p=>p.name==='gangway')!);
    expect(gangway.min.x).toBeCloseTo(floors[0].max.x,6);expect(gangway.max.x).toBeCloseTo(floors[1].min.x,6);
    const platform=boundsOfPart(railStationParts().find(p=>p.name==='platform')!);
    for(const floor of floors)expect(floor.max.y).toBeCloseTo(platform.max.y,6);
  });
  test('actual ramp top is front-facing, continuous with both landings and gentle',()=>{
    const station=createRailStation(false);station.updateMatrixWorld(true);
    const ramp=station.getObjectByName('Rail / access ramp') as THREE.Mesh;
    expect(ramp).toBeDefined();const {x,nearZ,farZ,width}=RAIL.ramp;
    for(let i=0;i<=20;i++){
      const z=THREE.MathUtils.lerp(nearZ,farZ,(i+.05)/20.1);
      for(const dx of [-width*.4,0,width*.4]){
        const ray=new THREE.Raycaster(new THREE.Vector3(x+dx,5,z),new THREE.Vector3(0,-1,0),0,6);
        const hits=ray.intersectObject(ramp);expect(hits.length).toBeGreaterThan(0);
        expect(hits[0].point.y).toBeCloseTo(rampHeight(z),5);
      }
    }
    expect(rampHeight(nearZ)).toBeCloseTo(RAIL.platform.y,6);
    expect(rampHeight(farZ)).toBeCloseTo(.02,6);
    expect((farZ-nearZ)/(rampHeight(nearZ)-rampHeight(farZ))).toBeGreaterThanOrEqual(12);
  });
  test('ramp and platform boarding corridor are clear of actual station obstacles',()=>{
    const parts=railStationParts();
    const rampCorridor=new THREE.Box3(new THREE.Vector3(RAIL.ramp.x-.9,0,RAIL.ramp.nearZ-.5),new THREE.Vector3(RAIL.ramp.x+.9,4,RAIL.ramp.farZ));
    const boardingCorridor=new THREE.Box3(new THREE.Vector3(-23,.75,-.7),new THREE.Vector3(23,3,.1));
    const obstacles=parts.filter(p=>['canopy-post','bench-seat','bench-back','office-body','name-post','timetable','timetable-post','rear-post','rear-rail'].includes(p.name));
    for(const p of obstacles){const b=boundsOfPart(p);expect(overlapXZ(rampCorridor,b),p.name).toBe(false);expect(overlapXZ(boardingCorridor,b),p.name).toBe(false);}
  });
  test('ticket-office doorway and window keep adult scale and an unobstructed customer approach',()=>{
    const parts=railStationParts(),door=parts.find(p=>p.name==='office-door')!,window=parts.find(p=>p.name==='ticket-window')!;
    expect(door.w).toBeGreaterThanOrEqual(1);expect(door.h).toBeGreaterThanOrEqual(2.1);
    expect(door.y-door.h/2).toBeCloseTo(0,6);expect(window.y-window.h/2).toBeGreaterThan(1);
    const approach=new THREE.Box3(new THREE.Vector3(4.6,0,13),new THREE.Vector3(9.6,2.3,14.8));
    for(const p of parts)expect(overlapXZ(approach,boundsOfPart(p)),p.name).toBe(false);
  });
  test('complete study is finite, keeps planting away from platforms, and exposes bounded previews',()=>{
    const study=createRailStudy(false);study.group.updateMatrixWorld(true);
    const bounds=study.getBounds();expect(bounds.isEmpty()).toBe(false);
    expect(bounds.getSize(new THREE.Vector3()).x).toBeCloseTo(56,4);
    const p=RAIL.platform,forbidden=new THREE.Box3(new THREE.Vector3(p.minX,0,p.minZ),new THREE.Vector3(p.maxX,5,p.maxZ));
    let plantingCount=0;
    study.group.traverse(o=>{
      if(o instanceof THREE.Mesh){const positions=o.geometry.getAttribute('position');for(let i=0;i<positions.count;i++)expect(Number.isFinite(positions.getX(i)+positions.getY(i)+positions.getZ(i))).toBe(true);}
      if(o.userData.planting)for(const plant of o.userData.planting as {x:number;z:number;radius:number}[]){plantingCount++;expect(overlapXZ(forbidden,new THREE.Box3(new THREE.Vector3(plant.x-plant.radius,0,plant.z-plant.radius),new THREE.Vector3(plant.x+plant.radius,1,plant.z+plant.radius)))).toBe(false);}
    });
    expect(plantingCount).toBeGreaterThan(0);
    expect(study.getStreetView().p.every(Number.isFinite)).toBe(true);
  });
});
