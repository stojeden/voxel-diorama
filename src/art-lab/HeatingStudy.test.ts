import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {HEATING,canPlantHeating,createHeatingCars,createHeatingPlant,createHeatingStudy,heatingEntrances,heatingParking,heatingParts,heatingPaving,heatingPipeRoutes} from './HeatingStudy';

const boundsOf=(p:{x:number;y:number;z:number;w:number;h:number;d:number})=>new THREE.Box3(new THREE.Vector3(p.x-p.w/2,p.y-p.h/2,p.z-p.d/2),new THREE.Vector3(p.x+p.w/2,p.y+p.h/2,p.z+p.d/2));
const overlapXZ=(a:THREE.Box3,b:THREE.Box3)=>Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>1e-6&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>1e-6;
const containsXZ=(b:THREE.Box3,x:number,z:number)=>x>=b.min.x-1e-6&&x<=b.max.x+1e-6&&z>=b.min.z-1e-6&&z<=b.max.z+1e-6;

describe('B3 large fenced heating plant',()=>{
  test('glazing has no competing frame backplates or overlapping mullions',()=>{
    const parts=heatingParts(),panes=parts.filter(p=>['hall-window','end-window','office-window','clerestory-window'].includes(p.name));
    expect(panes).toHaveLength(65);
    expect(parts.some(p=>p.name==='clerestory-body')).toBe(false);
    for(const pane of panes){
      const b=boundsOf(pane),alongX=pane.w>pane.d;
      const near=parts.filter(p=>p!==pane&&(p.name.endsWith('-frame')||p.name.endsWith('-mullion')||p.name.startsWith('clerestory-'))&&!p.name.endsWith('-window'));
      for(const opaque of near){
        const a=boundsOf(opaque),normal=alongX?'z':'x',lateral=alongX?'x':'z';
        // Compare projected interiors only: adjacent perimeter bars own their
        // strips, touching at edges is intentional and does not hide glass.
        if(Math.min(a.max[lateral],b.max[lateral])-Math.max(a.min[lateral],b.min[lateral])<=1e-6||Math.min(a.max.y,b.max.y)-Math.max(a.min.y,b.min.y)<=1e-6)continue;
        const gap=Math.max(a.min[normal]-b.max[normal],b.min[normal]-a.max[normal]);
        expect(gap,`${pane.name}/${opaque.name}`).toBeGreaterThan(.05);
      }
    }
  });
  test('rendered pipe ends follow shared routes and connect the hall, every tank and every pump',()=>{
    const plant=createHeatingPlant();plant.updateMatrixWorld(true);
    const routes=heatingPipeRoutes(),segments=routes.flatMap(route=>route.points.slice(1).map((p,i)=>({route:route.id,a:new THREE.Vector3(...route.points[i]),b:new THREE.Vector3(...p)})));
    const onSegment=(point:THREE.Vector3,s:{a:THREE.Vector3;b:THREE.Vector3})=>new THREE.Line3(s.a,s.b).closestPointToPoint(point,true,new THREE.Vector3()).distanceTo(point)<1e-6;
    for(const route of routes){
      const meshes=plant.children.filter(o=>o.name==='Heating / pipe'&&o.userData.route===route.id) as THREE.Mesh<THREE.CylinderGeometry>[];
      expect(meshes).toHaveLength(route.points.length-1);
      meshes.forEach((mesh,i)=>{
        const height=mesh.geometry.parameters.height;expect(height).toBeGreaterThan(0);
        const a=new THREE.Vector3(0,-height/2,0).applyMatrix4(mesh.matrixWorld),b=new THREE.Vector3(0,height/2,0).applyMatrix4(mesh.matrixWorld);
        expect(a.distanceTo(new THREE.Vector3(...route.points[i]))).toBeLessThan(1e-6);
        expect(b.distanceTo(new THREE.Vector3(...route.points[i+1]))).toBeLessThan(1e-6);
      });
    }
    const equipment=heatingParts().filter(p=>p.name==='boiler-hall'||p.name==='pump-housing').map(p=>({name:p.name,contains:(v:THREE.Vector3)=>boundsOf(p).containsPoint(v)}));
    for(const tank of plant.children.filter(o=>o.name==='Heating / tank') as THREE.Mesh<THREE.CylinderGeometry>[]){
      const bounds=new THREE.Box3().setFromObject(tank),radius=tank.geometry.parameters.radiusTop;
      equipment.push({name:'tank',contains:v=>v.y>=bounds.min.y&&v.y<=bounds.max.y&&Math.hypot(v.x-tank.position.x,v.z-tank.position.z)<radius-.01});
    }
    expect(equipment.filter(e=>e.name==='tank')).toHaveLength(2);expect(equipment.filter(e=>e.name==='pump-housing')).toHaveLength(3);
    const edges=Array.from({length:segments.length+equipment.length},()=>new Set<number>()),link=(a:number,b:number)=>{edges[a].add(b);edges[b].add(a);};
    segments.forEach((a,i)=>{
      segments.forEach((b,j)=>{if(i!==j&&[a.a,a.b].some(p=>onSegment(p,b)))link(i,j);});
      equipment.forEach((e,j)=>{if(e.contains(a.a)||e.contains(a.b))link(i,segments.length+j);});
    });
    const hall=equipment.findIndex(e=>e.name==='boiler-hall')+segments.length,reached=new Set([hall]),queue=[hall];
    for(const n of queue)for(const next of edges[n])if(!reached.has(next)){reached.add(next);queue.push(next);}
    equipment.forEach((e,i)=>expect(reached.has(segments.length+i),`${e.name} ${i} disconnected from hall`).toBe(true));
    // An exposed terminal must enter equipment or another segment, not stop in air.
    segments.forEach((s,i)=>{if(s.route==='flue')return;for(const p of [s.a,s.b])expect(equipment.some(e=>e.contains(p))||segments.some((other,j)=>i!==j&&onSegment(p,other)),`${s.route}: ${p.toArray()}`).toBe(true);});
  });
  test('pipe supports contact their overhead runs and stand on the actual yard or pump slab',()=>{
    const parts=heatingParts(),beams=parts.filter(p=>p.name==='pipe-support-beam'),legs=parts.filter(p=>p.name==='pipe-support-leg');
    const floor=[...heatingPaving(),...parts.filter(p=>p.name==='pump-base')].map(boundsOf);
    expect(beams.length).toBeGreaterThan(0);expect(legs).toHaveLength(beams.length*2);
    for(const beam of beams){
      const b=boundsOf(beam),contacts=heatingPipeRoutes().filter(r=>r.id!=='flue').flatMap(r=>r.points.slice(1).map((p,i)=>({a:new THREE.Vector3(...r.points[i]),b:new THREE.Vector3(...p),radius:r.radius}))).filter(s=>{
        if(Math.abs(s.a.y-s.b.y)>1e-7)return false;
        const point=new THREE.Vector3(beam.x,s.a.y,beam.z),nearest=new THREE.Line3(s.a,s.b).closestPointToPoint(point,true,new THREE.Vector3());
        return nearest.distanceTo(point)<1e-6&&Math.abs(s.a.y-s.radius-b.max.y)<1e-6;
      });
      expect(contacts.length,`unsupported beam ${beam.x},${beam.z}`).toBeGreaterThan(0);
      expect(legs.filter(p=>{const leg=boundsOf(p);return containsXZ(b,p.x,p.z)&&Math.abs(leg.max.y-b.min.y)<1e-6;})).toHaveLength(2);
    }
    for(const leg of legs){const b=boundsOf(leg),under=floor.filter(f=>containsXZ(f,leg.x,leg.z));expect(under.length).toBeGreaterThan(0);expect(b.min.y).toBeCloseTo(Math.max(...under.map(f=>f.max.y)),6);}
  });
  test('loading bollards sit on anchored baseplates without blocking the loading opening',()=>{
    const parts=heatingParts(),bases=parts.filter(p=>p.name==='loading-bollard-base'),posts=parts.filter(p=>p.name==='loading-bollard'),yard=boundsOf(heatingPaving().find(p=>p.name==='yard')!),door=heatingEntrances().find(e=>e.id==='loading')!;
    expect(bases).toHaveLength(2);expect(posts).toHaveLength(2);
    for(const post of posts){const base=bases.find(p=>p.x===post.x&&p.z===post.z)!;expect(base).toBeDefined();expect(boundsOf(base).min.y).toBeCloseTo(yard.max.y,6);expect(boundsOf(post).min.y).toBeCloseTo(boundsOf(base).max.y,6);expect(base.w).toBeGreaterThan(post.w);expect(Math.abs(post.x-door.x)-base.w/2).toBeGreaterThan(door.width/2);}
  });
  test('large boiler hall, annex and actual chimney are grounded and connected',()=>{
    const parts=heatingParts(),hall=boundsOf(parts.find(p=>p.name==='boiler-hall')!),annex=boundsOf(parts.find(p=>p.name==='annex-body')!),roof=boundsOf(parts.find(p=>p.name==='hall-roof')!);
    expect((hall.max.x-hall.min.x)*(hall.max.z-hall.min.z)).toBeGreaterThan(600);
    expect(hall.max.y-hall.min.y).toBeGreaterThan(12);expect(annex.max.y).toBeLessThan(hall.max.y);
    expect(annex.min.z).toBeCloseTo(hall.max.z,6);expect(hall.min.y).toBeCloseTo(HEATING.groundY,6);expect(roof.min.y).toBeCloseTo(hall.max.y,6);
    const plant=createHeatingPlant();plant.updateMatrixWorld(true);
    const chimney=plant.getObjectByName('Heating / chimney')!,stack=new THREE.Box3().setFromObject(chimney);
    expect(stack.min.y).toBeCloseTo(HEATING.groundY,5);expect(stack.max.y).toBeGreaterThan(40);
    const pipe=plant.children.find(o=>o.name==='Heating / pipe')!,duct=new THREE.Box3().setFromObject(pipe);
    expect(duct.max.x).toBeCloseTo(hall.min.x,5);expect(duct.intersectsBox(stack)).toBe(true);
    const bodies=parts.filter(p=>p.name==='boiler-hall'||p.name==='annex-body').map(boundsOf);
    for(const pane of parts.filter(p=>p.name.endsWith('-window'))){const b=boundsOf(pane);for(const body of bodies)expect(overlapXZ(b,body)&&Math.min(b.max.y,body.max.y)-Math.max(b.min.y,body.min.y)>1e-6,pane.name).toBe(false);}
  });
  test('entrances have human scale, matching paving levels and unobstructed approaches',()=>{
    const parts=heatingParts(),paving=heatingPaving().map(boundsOf);
    expect(heatingEntrances()).toHaveLength(2);
    for(const e of heatingEntrances()){
      const door=parts.find(p=>p.name===`${e.id}-door`)!;expect(door.w).toBeGreaterThan(1.2);expect(door.h).toBeGreaterThan(2.3);
      expect(door.y-door.h/2).toBeCloseTo(e.y,6);expect(paving.some(b=>containsXZ(b,e.x,e.z)&&Math.abs(b.max.y-e.y)<1e-6)).toBe(true);
      const radius=e.id==='loading'?1:.3,approach=new THREE.Box3(new THREE.Vector3(e.x-radius,0,e.z+.2),new THREE.Vector3(e.x+radius,3,e.z+3));
      for(const p of parts.filter(p=>p.name.startsWith('fence')||p.name==='gate-post'||p.name==='loading-bollard'||p.name==='pump-base'))expect(overlapXZ(approach,boundsOf(p)),`${e.id}/${p.name}`).toBe(false);
    }
    const canopy=boundsOf(parts.find(p=>p.name==='office-canopy')!),door=boundsOf(parts.find(p=>p.name==='office-door')!);expect(canopy.min.y-door.max.y).toBeGreaterThan(.3);
  });
  test('fence leaves actual separate pedestrian and vehicle gates with connected access',()=>{
    const parts=heatingParts(),paving=heatingPaving().map(boundsOf),fence=parts.filter(p=>p.name.startsWith('fence')||p.name==='gate-post');
    for(const [gate,half]of [[HEATING.vehicleGate,3.5],[HEATING.pedestrianGate,.9]] as const){
      expect(gate.width).toBeGreaterThan(half*2);
      const corridor=new THREE.Box3(new THREE.Vector3(gate.x-half,0,gate.z-1),new THREE.Vector3(gate.x+half,4,gate.z+1));
      for(const p of fence)expect(overlapXZ(corridor,boundsOf(p)),p.name).toBe(false);
      expect(paving.some(b=>b.min.x<=corridor.min.x&&b.max.x>=corridor.max.x&&b.min.z<=gate.z&&b.max.z>=gate.z)).toBe(true);
    }
    const reached=new Set([0]);let changed=true;
    while(changed){changed=false;for(let i=0;i<paving.length;i++)if(!reached.has(i)&&[...reached].some(j=>{const a=paving[i],b=paving[j];return Math.min(a.max.x,b.max.x)>=Math.max(a.min.x,b.min.x)-1e-6&&Math.min(a.max.z,b.max.z)>=Math.max(a.min.z,b.min.z)-1e-6;})){reached.add(i);changed=true;}}
    expect(reached.size).toBe(paving.length);
  });
  test('twelve bays and a six-metre manoeuvring aisle keep equipment and foot access clear',()=>{
    const slots=heatingParking(),aisle=new THREE.Box3(new THREE.Vector3(HEATING.aisle.minX,0,HEATING.aisle.minZ),new THREE.Vector3(HEATING.aisle.maxX,3,HEATING.aisle.maxZ));
    expect(slots).toHaveLength(12);expect(HEATING.aisle.maxZ-HEATING.aisle.minZ).toBeGreaterThanOrEqual(6-1e-7);
    const walks=heatingPaving().filter(p=>p.name.startsWith('pedestrian')||p.name.startsWith('office')).map(boundsOf);
    for(const s of slots){expect(s.width).toBeGreaterThanOrEqual(2.5);expect(s.depth).toBeGreaterThanOrEqual(5);const bay=new THREE.Box3(new THREE.Vector3(s.minX,0,s.minZ),new THREE.Vector3(s.maxX,3,s.maxZ));expect(overlapXZ(bay,aisle)).toBe(false);for(const walk of walks)expect(overlapXZ(bay,walk)).toBe(false);}
    for(const p of heatingParts().filter(p=>['boiler-hall','annex-body','pump-base','pump-housing'].includes(p.name)))expect(overlapXZ(aisle,boundsOf(p)),p.name).toBe(false);
  });
  test('actual cars fit their assigned bays and tyres contact the rendered yard',()=>{
    const group=createHeatingCars();group.updateMatrixWorld(true);const cars=group.userData.cars as {id:string;min:number[];max:number[]}[];
    expect(cars).toHaveLength(6);const yard=boundsOf(heatingPaving().find(p=>p.name==='yard')!);
    for(const c of cars){const s=heatingParking().find(s=>s.id===c.id)!;expect(s).toBeDefined();expect(c.min[0]).toBeGreaterThan(s.minX);expect(c.max[0]).toBeLessThan(s.maxX);expect(c.min[2]).toBeGreaterThan(s.minZ);expect(c.max[2]).toBeLessThan(s.maxZ);expect(c.min[1]).toBeCloseTo(yard.max.y,5);}
    const tyres=group.getObjectByName('Heating car / tyre') as THREE.InstancedMesh;expect(tyres).toBeDefined();expect(tyres.count).toBe(24);tyres.geometry.computeBoundingBox();const matrix=new THREE.Matrix4();
    for(let i=0;i<tyres.count;i++){tyres.getMatrixAt(i,matrix);matrix.premultiply(tyres.matrixWorld);expect(tyres.geometry.boundingBox!.clone().applyMatrix4(matrix).min.y).toBeCloseTo(yard.max.y,5);}
  });
  test('people stand on their actual paving and planting cannot obstruct circulation',()=>{
    const study=createHeatingStudy();study.group.updateMatrixWorld(true);const paving=heatingPaving().map(boundsOf),people=study.group.getObjectByName('Heating / people')!;
    expect(people.children).toHaveLength(3);
    for(const person of people.children){const b=new THREE.Box3().setFromObject(person),under=paving.filter(p=>containsXZ(p,person.position.x,person.position.z));expect(under.length).toBeGreaterThan(0);expect(b.min.y).toBeCloseTo(Math.max(...under.map(p=>p.max.y)),5);}
    for(const p of heatingPaving())expect(canPlantHeating(p.x,p.z,.3)).toBe(false);
    let count=0;study.group.traverse(o=>{if(o.userData.planting)for(const p of o.userData.planting as {x:number;z:number;radius:number}[]){count++;const b=new THREE.Box3(new THREE.Vector3(p.x-p.radius,0,p.z-p.radius),new THREE.Vector3(p.x+p.radius,1,p.z+p.radius));for(const walk of paving)expect(overlapXZ(b,walk)).toBe(false);}});expect(count).toBeGreaterThan(0);
  });
  test('different finishes avoid exposed co-facing coplanar box overlaps',()=>{
    const source=heatingParts(),collisions:string[]=[];
    for(let i=0;i<source.length;i++)for(let j=i+1;j<source.length;j++){
      const a=source[i],b=source[j];if(a.finish===b.finish)continue;
      const ac=[a.x,a.y,a.z],bc=[b.x,b.y,b.z],as=[a.w,a.h,a.d],bs=[b.w,b.h,b.d];
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        // Matching finishes at structural joints do not alternate colours; buried
        // bottom faces are excluded from this visible-surface regression.
        if(axis===1&&sign===-1&&ac[axis]-as[axis]/2<=HEATING.groundY+.001)continue;
        if(Math.abs(ac[axis]+sign*as[axis]/2-bc[axis]-sign*bs[axis]/2)>1e-7)continue;
        if([0,1,2].filter(k=>k!==axis).every(k=>Math.min(ac[k]+as[k]/2,bc[k]+bs[k]/2)-Math.max(ac[k]-as[k]/2,bc[k]-bs[k]/2)>1e-7))collisions.push(`${a.name}/${b.name} axis${axis}`);
      }
    }
    expect(collisions).toEqual([]);
  });
  test('smoke uses a fixed pool and reusable geometry stays finite without signs or extra lights',()=>{
    const reusable=createHeatingPlant(),study=createHeatingStudy();reusable.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(reusable).min.y).toBeGreaterThan(-.1);
    const smoke=study.group.getObjectByName('Heating / subtle smoke') as THREE.InstancedMesh;expect(smoke).toBeDefined();expect(smoke.count).toBeLessThanOrEqual(24);
    const nodes:number[]=[];study.group.traverse(o=>nodes.push(o.id));study.update(0);study.update(1000);study.update(10000);const after:number[]=[];study.group.traverse(o=>after.push(o.id));expect(after).toEqual(nodes);
    let lights=0;study.group.traverse(o=>{if(o instanceof THREE.PointLight)lights++;if(o instanceof THREE.Mesh){for(const name of ['position','normal']){const a=o.geometry.getAttribute(name);expect(a).toBeDefined();for(let i=0;i<a.count;i++)expect(Number.isFinite(a.getX(i)+a.getY(i)+a.getZ(i)),`${o.name}/${name}`).toBe(true);}for(const m of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(m))expect(v instanceof THREE.CanvasTexture).toBe(false);}});expect(lights).toBe(0);
    expect(heatingParts().some(p=>p.name.includes('sign'))).toBe(false);
    // Crowns may overhang the demonstration tile; framing must include both.
    const bounds=study.getBounds();expect(bounds.min.x).toBeLessThanOrEqual(-HEATING.tile.w/2);expect(bounds.max.x).toBeGreaterThanOrEqual(HEATING.tile.w/2);
  });
});
