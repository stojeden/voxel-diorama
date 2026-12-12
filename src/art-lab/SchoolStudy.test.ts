import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {SCHOOL,SCHOOL_BENCHES,canPlantSchool,createSchoolBuilding,createSchoolStudy,schoolCourtParts,schoolEntrances,schoolParts,schoolPaving,schoolBenchParts} from './SchoolStudy';

const boundsOf=(p:{x:number;y:number;z:number;w:number;h:number;d:number})=>new THREE.Box3(
  new THREE.Vector3(p.x-p.w/2,p.y-p.h/2,p.z-p.d/2),
  new THREE.Vector3(p.x+p.w/2,p.y+p.h/2,p.z+p.d/2),
);
const overlapXZ=(a:THREE.Box3,b:THREE.Box3)=>Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>1e-6&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>1e-6;

describe('B3 large estate school',()=>{
  test('perpendicular walks meet at their outer edges instead of stepped centreline stubs',()=>{
    const paths=schoolPaving(),b=(name:string)=>boundsOf(paths.find(p=>p.name===name)!);
    const main=b('entrance-walk'),wing=b('wing-walk'),wingLink=b('wing-connection'),gym=b('gym-walk'),gymLink=b('gym-connection'),courtLink=b('court-connection'),gate=b('court-gate-walk');
    expect(wingLink.min.x).toBe(wing.min.x);expect(wingLink.max.x).toBe(main.max.x);
    expect(wing.max.z).toBe(wingLink.max.z);
    expect(gymLink.min.x).toBe(main.max.x);expect(gymLink.max.x).toBe(gym.max.x);
    expect(gym.max.z).toBe(gymLink.max.z);
    expect(courtLink.min.x).toBe(main.max.x);expect(courtLink.max.x).toBe(gate.max.x);
    expect(gate.max.z).toBe(courtLink.max.z);
    const court=boundsOf(schoolCourtParts().find(p=>p.name==='court-base')!);
    expect(gate.min.z).toBe(court.max.z);
  });
  test('three benches face a shared sitting court and stay off the main walk and cycle rack',()=>{
    const paths=schoolPaving(),court=boundsOf(paths.find(p=>p.name==='seating-court')!),main=boundsOf(paths.find(p=>p.name==='entrance-walk')!),cycle=boundsOf(paths.find(p=>p.name==='cycle-pad')!);
    expect(paths.some(p=>p.name==='bench-pad'||p.name==='bench-walk'||p.name==='wing-bench-walk')).toBe(false);
    expect(court.max.x).toBe(main.min.x);expect(court.min.z).toBe(cycle.max.z);
    expect(SCHOOL_BENCHES).toHaveLength(3);
    const seats=schoolBenchParts().filter(p=>p.name==='bench-seat');expect(seats).toHaveLength(3);
    expect(new Set(SCHOOL_BENCHES.map(b=>b.quarterTurn)).size).toBe(3);
    for(const bench of SCHOOL_BENCHES){
      const c=[1,0,-1,0][bench.quarterTurn],s=[0,1,0,-1][bench.quarterTurn];
      expect((-s)*(-17-bench.x)+(-c)*(23-bench.z)).toBeGreaterThan(0);
    }
    for(const p of schoolBenchParts()){
      const b=boundsOf(p);expect(b.min.x).toBeGreaterThan(court.min.x);expect(b.max.x).toBeLessThan(court.max.x);
      expect(b.min.z).toBeGreaterThan(court.min.z);expect(b.max.z).toBeLessThan(court.max.z);
      expect(overlapXZ(b,main)||overlapXZ(b,cycle),p.name).toBe(false);
      expect(b.min.y).toBeGreaterThanOrEqual(.04-1e-8);
    }
    for(const leg of schoolBenchParts().filter(p=>p.name==='bench-leg'))expect(boundsOf(leg).min.y).toBeCloseTo(court.max.y,6);
  });
  test('window panes occupy real open frames without near-depth backing plates or bars behind glass',()=>{
    const parts=schoolParts(),panes=parts.filter(p=>p.name.endsWith('-window'));
    expect(panes.length).toBeGreaterThan(100);
    for(const pane of panes){
      const prefix=pane.name.replace(/-(left|right)-window$/,''),bars=parts.filter(p=>p.name===`${prefix}-frame`||p.name===`${prefix}-mullion`);
      expect(bars).toHaveLength(5);
      const axis=pane.w===.025?'z':'x',p=boundsOf(pane);
      for(const bar of bars){const b=boundsOf(bar);expect(Math.min(p.max[axis],b.max[axis])-Math.max(p.min[axis],b.min[axis])>1e-7&&Math.min(p.max.y,b.max.y)-Math.max(p.min.y,b.min.y)>1e-7,`${pane.name}/${bar.name}`).toBe(false);}
    }
  });
  test('three classroom storeys have coherent window rows on all exposed sides',()=>{
    const parts=schoolParts(),rows=new Set<number>();
    expect(SCHOOL.storeys).toBe(3);
    for(const p of parts.filter(p=>p.name.startsWith('main-')&&p.name.endsWith('-window'))){
      rows.add(p.y);expect(p.h).toBeGreaterThan(1.5);
      expect(p.y-p.h/2).toBeGreaterThan(SCHOOL.groundY+.5);
      expect(p.y+p.h/2).toBeLessThan(SCHOOL.groundY+SCHOOL.main.h);
    }
    const sorted=[...rows].sort((a,b)=>a-b);expect(sorted).toHaveLength(3);
    expect(sorted[1]-sorted[0]).toBeCloseTo(SCHOOL.floorHeight,6);expect(sorted[2]-sorted[1]).toBeCloseTo(SCHOOL.floorHeight,6);
    for(const side of ['front','back','left'])for(const y of rows)expect(parts.some(p=>p.name.startsWith(`main-${side}-`)&&p.name.endsWith('-window')&&p.y===y),`${side} at ${y}`).toBe(true);
    const connectorBounds=new THREE.Box3();for(const p of parts.filter(p=>p.name.startsWith('connector-')))connectorBounds.union(boundsOf(p));
    expect(connectorBounds.isEmpty()).toBe(false);
    const rightWindows=parts.filter(p=>p.name.startsWith('main-right-')&&p.name.endsWith('-window'));
    expect(rightWindows.length).toBeGreaterThan(0);
    for(const p of rightWindows){const b=boundsOf(p);expect(overlapXZ(b,connectorBounds)&&Math.min(b.max.y,connectorBounds.max.y)-Math.max(b.min.y,connectorBounds.min.y)>1e-6,p.name).toBe(false);}
    // Every actual pane must remain outside all solid building volumes, including
    // a pane straddling the inside L corner or hidden by a neighbouring volume.
    const bodies=parts.filter(p=>p.name.endsWith('-body')).map(boundsOf);
    for(const window of parts.filter(p=>p.name.endsWith('-window'))){
      const b=boundsOf(window);
      for(const body of bodies)expect(overlapXZ(b,body)&&Math.min(b.max.y,body.max.y)-Math.max(b.min.y,body.min.y)>1e-6,window.name).toBe(false);
    }
  });
  test('offset gym connects through the lower glazed passage without intersecting the school',()=>{
    const parts=schoolParts(),main=boundsOf(parts.find(p=>p.name==='main-body')!),gym=boundsOf(parts.find(p=>p.name==='gym-body')!),floor=boundsOf(parts.find(p=>p.name==='connector-floor')!);
    expect(gym.max.y-gym.min.y).toBeGreaterThan(6);expect(gym.max.y).toBeLessThan(main.max.y);
    expect(gym.min.x-main.max.x).toBeCloseTo(5,6);
    expect(main.max.x).toBeCloseTo(floor.min.x,6);expect(floor.max.x).toBeCloseTo(gym.min.x,6);
    expect(floor.min.z).toBeGreaterThan(main.min.z);expect(floor.max.z).toBeLessThan(main.max.z);
    expect(floor.max.y).toBeCloseTo(SCHOOL.groundY,6);
    const roof=boundsOf(parts.find(p=>p.name==='connector-roof')!);expect(roof.max.y).toBeLessThan(gym.max.y);
    expect(parts.filter(p=>p.name==='connector-glass')).toHaveLength(2);
    expect(gym.min.y).toBeCloseTo(main.min.y,6);expect(overlapXZ(main,gym)).toBe(false);
    expect(parts.some(p=>p.name==='gym-link')).toBe(false);
  });
  test('human-sized entrances meet connected paving and stay below their actual canopy',()=>{
    const parts=schoolParts(),paving=schoolPaving().map(boundsOf);
    expect(schoolEntrances()).toHaveLength(3);
    for(const e of schoolEntrances()){
      const door=parts.find(p=>p.name===`${e.id}-door`)!;
      expect(door.w).toBeGreaterThanOrEqual(1.2);expect(door.h).toBeGreaterThanOrEqual(2.3);
      expect(door.y-door.h/2).toBeCloseTo(e.y,6);expect(door.w).toBeCloseTo(e.width,6);
      expect(paving.some(b=>e.x>=b.min.x&&e.x<=b.max.x&&e.z>=b.min.z&&e.z<=b.max.z&&Math.abs(b.max.y-e.y)<1e-6)).toBe(true);
    }
    const canopy=boundsOf(parts.find(p=>p.name==='entry-canopy')!),door=boundsOf(parts.find(p=>p.name==='main-door')!);
    expect(canopy.min.y-door.max.y).toBeGreaterThan(.3);
    // Breadth-first graph of actual touching/overlapping paving footprints.
    const reached=new Set([0]);let grew=true;
    while(grew){grew=false;for(let i=0;i<paving.length;i++)if(!reached.has(i)&&[...reached].some(j=>{
      const a=paving[i],b=paving[j];return Math.min(a.max.x,b.max.x)>=Math.max(a.min.x,b.min.x)-1e-6&&Math.min(a.max.z,b.max.z)>=Math.max(a.min.z,b.min.z)-1e-6;
    })){reached.add(i);grew=true;}}
    expect(reached.size).toBe(paving.length);
  });
  test('court goals, markings and gate leave a real path onto the playing surface',()=>{
    const parts=schoolCourtParts(),court=boundsOf(parts.find(p=>p.name==='court-base')!);
    for(const line of parts.filter(p=>p.name==='court-line')){
      const b=boundsOf(line);expect(b.min.x).toBeGreaterThan(court.min.x);expect(b.max.x).toBeLessThan(court.max.x);
      expect(b.min.z).toBeGreaterThan(court.min.z);expect(b.max.z).toBeLessThan(court.max.z);
      expect(b.min.y).toBeCloseTo(court.max.y,6);
    }
    const fence=parts.filter(p=>p.name.startsWith('fence')||p.name==='gate-post');
    const gate=new THREE.Box3(new THREE.Vector3(SCHOOL.gate.x-1.5,0,SCHOOL.gate.z-1),new THREE.Vector3(SCHOOL.gate.x+1.5,3,SCHOOL.gate.z+1));
    for(const p of fence)expect(overlapXZ(gate,boundsOf(p)),p.name).toBe(false);
    const goals=parts.filter(p=>p.name==='goal-post');expect(goals).toHaveLength(4);
    for(const p of goals){const b=boundsOf(p);expect(b.min.y).toBeCloseTo(court.max.y,6);expect(b.max.y-b.min.y).toBeGreaterThan(2);}
    expect(parts.filter(p=>p.name==='basket-board')).toHaveLength(2);
  });
  test('full-body entrance approaches avoid canopy posts and actual bench or rack instances',()=>{
    const study=createSchoolStudy(false);study.group.updateMatrixWorld(true);
    const obstacles=schoolParts().filter(p=>p.name==='entry-post').map(boundsOf),matrix=new THREE.Matrix4();
    for(const mesh of study.group.children.filter(c=>c instanceof THREE.InstancedMesh&&['School / wood','School / steel'].includes(c.name)) as THREE.InstancedMesh[]){
      mesh.geometry.computeBoundingBox();
      for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);obstacles.push(mesh.geometry.boundingBox!.clone().applyMatrix4(matrix));}
    }
    expect(obstacles.length).toBeGreaterThan(2);
    for(const e of schoolEntrances())for(let step=0;step<=20;step++){
      const z=e.z+THREE.MathUtils.lerp(.2,3,step/20);
      for(const b of obstacles)expect(Math.hypot(Math.max(b.min.x-e.x,0,e.x-b.max.x),Math.max(b.min.z-z,0,z-b.max.z)),`${e.id} approach`).toBeGreaterThan(.3);
    }
  });
  test('every actual actor stands on a rendered walking or playing surface',()=>{
    const study=createSchoolStudy(false);study.group.updateMatrixWorld(true);
    const people=study.group.getObjectByName('School / ludzie')!;expect(people.children).toHaveLength(6);
    const surfaces=[...schoolPaving(),...schoolCourtParts().filter(p=>p.name==='court-base'||p.name==='court-line')].map(boundsOf);
    const buildings=schoolParts().filter(p=>p.name.endsWith('-body')).map(boundsOf);
    for(const person of people.children){
      const b=new THREE.Box3().setFromObject(person),x=person.position.x,z=person.position.z;
      const under=surfaces.filter(p=>x>=p.min.x&&x<=p.max.x&&z>=p.min.z&&z<=p.max.z);
      expect(under.length,person.name).toBeGreaterThan(0);
      expect(b.min.y,person.name).toBeCloseTo(Math.max(...under.map(p=>p.max.y)),5);
      expect(b.max.y-b.min.y).toBeCloseTo(1.75,4);
      for(const obstacle of buildings)expect(overlapXZ(b,obstacle)).toBe(false);
    }
  });
  test('planting cannot block paths, entrances, building footprints or sports gate',()=>{
    for(const p of schoolPaving())expect(canPlantSchool(p.x,p.z,.3),p.name).toBe(false);
    for(const p of schoolParts().filter(p=>p.name.endsWith('-body')))expect(canPlantSchool(p.x,p.z,.3)).toBe(false);
    expect(canPlantSchool(SCHOOL.gate.x,SCHOOL.gate.z,.3)).toBe(false);
    const study=createSchoolStudy(false),forbidden=[...schoolPaving(),...schoolParts().filter(p=>p.name.endsWith('-body')),...schoolCourtParts().filter(p=>p.name==='court-base')].map(boundsOf);
    let count=0;study.group.traverse(o=>{if(o.userData.planting)for(const plant of o.userData.planting as {x:number;z:number;radius:number}[]){
      count++;const b=new THREE.Box3(new THREE.Vector3(plant.x-plant.radius,0,plant.z-plant.radius),new THREE.Vector3(plant.x+plant.radius,1,plant.z+plant.radius));
      for(const obstacle of forbidden)expect(overlapXZ(b,obstacle)).toBe(false);
    }});expect(count).toBeGreaterThan(0);
  });
  test('standalone school has no tile while complete study is finite and bounded',()=>{
    const building=createSchoolBuilding(false);building.updateMatrixWorld(true);
    // A shallow door-frame embed is not a terrain tile (the study tile is 60 cm thick).
    const b=new THREE.Box3().setFromObject(building);expect(b.min.y).toBeGreaterThan(-.1);expect(b.max.y).toBeGreaterThan(10);
    expect(building.userData.entrances).toEqual(schoolEntrances());
    const study=createSchoolStudy(false),size=study.getBounds().getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(SCHOOL.tile.w,4);expect(size.z).toBeCloseTo(SCHOOL.tile.d,4);
    study.group.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)expect(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))).toBe(true);}});
    expect(study.getStreetView().p.every(Number.isFinite)).toBe(true);
  });
  test('different opaque finishes have no exposed co-facing coplanar overlaps',()=>{
    const parts=schoolParts(),collisions:string[]=[];
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      const a=parts[i],b=parts[j];
      // Identically finished structural joints do not alternate colours; buried
      // undersides are outside this visible mixed-material regression contract.
      if(a.finish===b.finish)continue;
      const ac=[a.x,a.y,a.z],bc=[b.x,b.y,b.z],as=[a.w,a.h,a.d],bs=[b.w,b.h,b.d];
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        if(axis===1&&sign===-1&&ac[axis]-as[axis]/2<SCHOOL.groundY+.001)continue;
        if(Math.abs(ac[axis]+sign*as[axis]/2-bc[axis]-sign*bs[axis]/2)>1e-7)continue;
        const others=[0,1,2].filter(k=>k!==axis);
        if(others.every(k=>Math.min(ac[k]+as[k]/2,bc[k]+bs[k]/2)-Math.max(ac[k]-as[k]/2,bc[k]-bs[k]/2)>1e-7))collisions.push(`${a.name}/${b.name}, axis ${axis}, sign ${sign}`);
      }
    }
    expect(collisions).toEqual([]);
  });
});
