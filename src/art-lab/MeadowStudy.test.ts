import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {familyParts,getFamilyPlan} from './BuildingFamily';
import {MEADOW,createMeadowLandscape,createMeadowStudy,insideMeadowPuddle,meadowEntry,meadowHeight,meadowPathBlend,meadowPathPoints,meadowPlacements,meadowPondBoundary,meadowWindowAnchor,onMeadowPath} from './MeadowStudy';

describe('B3 southern meadow and dew',()=>{
  test('explicit seed produces fixed, reproducible grass and dew populations',()=>{
    const a=meadowPlacements(),b=meadowPlacements(MEADOW.seed),other=meadowPlacements(MEADOW.seed+1);
    expect(a).toEqual(b);expect(a.grass).not.toEqual(other.grass);
    expect(a.grass).toHaveLength(MEADOW.grassCount);expect(a.dew).toHaveLength(MEADOW.dewCount);
    expect(new Set(a.grass.map(g=>g.tone)).size).toBeGreaterThan(4);
    for(const g of a.grass){
      expect(Number.isFinite(g.x+g.y+g.z+g.h+g.w+g.angle)).toBe(true);
      expect(g.h).toBeGreaterThan(0);expect(g.w).toBeGreaterThan(0);
      expect(g.y).toBeCloseTo(meadowHeight(g.x,g.z),7);
      expect(insideMeadowPuddle(g.x,g.z,.03)).toBe(false);expect(onMeadowPath(g.x,g.z)).toBe(false);
    }
    for(const d of a.dew){expect(Number.isFinite(d.x+d.y+d.z+d.r)).toBe(true);expect(d.r).toBeGreaterThanOrEqual(.0025);expect(d.r).toBeLessThanOrEqual(.0055);expect(d.y).toBeGreaterThan(meadowHeight(d.x,d.z));expect(insideMeadowPuddle(d.x,d.z)).toBe(false);}
  });
  test('grass roots follow the actual rendered ground, not a visibly different height sketch',()=>{
    const landscape=createMeadowLandscape();landscape.group.updateMatrixWorld(true);
    const ground=landscape.group.getObjectByName('Meadow / detailed ground') as THREE.Mesh;
    const ray=new THREE.Raycaster(),direction=new THREE.Vector3(0,-1,0),origin=new THREE.Vector3(),matrix=new THREE.Matrix4();
    const roots=landscape.group.getObjectByName('Meadow / grass clumps') as THREE.InstancedMesh,samples=meadowPlacements().grass;
    let maxError=0;
    for(let i=0;i<samples.length;i+=101){const g=samples[i];roots.getMatrixAt(i,matrix);const root=new THREE.Vector3().setFromMatrixPosition(matrix);expect(root.x).toBeCloseTo(g.x,4);expect(root.y).toBeCloseTo(g.y,5);expect(root.z).toBeCloseTo(g.z,4);origin.set(root.x,5,root.z);ray.set(origin,direction);const hit=ray.intersectObject(ground,false)[0];expect(hit).toBeDefined();if(hit)maxError=Math.max(maxError,Math.abs(hit.point.y-root.y));}
    expect(maxError).toBeLessThan(.012);
  });
  test('every rendered dew droplet touches the actual blade belonging to its source clump',()=>{
    const landscape=createMeadowLandscape(),placements=meadowPlacements(),grass=landscape.group.getObjectByName('Meadow / grass clumps') as THREE.InstancedMesh,dew=landscape.group.getObjectByName('Meadow / dew droplets') as THREE.InstancedMesh;
    const vertices=grass.geometry.getAttribute('position'),gm=new THREE.Matrix4(),dm=new THREE.Matrix4(),point=new THREE.Vector3(),closest=new THREE.Vector3(),triangle=new THREE.Triangle();
    for(const [i,d]of placements.dew.entries()){
      expect(Number.isInteger(d.grassIndex)).toBe(true);expect(d.grassIndex).toBeGreaterThanOrEqual(0);expect(d.grassIndex).toBeLessThan(grass.count);
      grass.getMatrixAt(d.grassIndex,gm);dew.getMatrixAt(i,dm);point.setFromMatrixPosition(dm);
      expect(point.x).toBeCloseTo(d.x,4);expect(point.y).toBeCloseTo(d.y,5);expect(point.z).toBeCloseTo(d.z,4);
      let distance=Infinity;
      for(let j=0;j<vertices.count;j+=3){triangle.a.fromBufferAttribute(vertices,j).applyMatrix4(gm);triangle.b.fromBufferAttribute(vertices,j+1).applyMatrix4(gm);triangle.c.fromBufferAttribute(vertices,j+2).applyMatrix4(gm);triangle.closestPointToPoint(point,closest);distance=Math.min(distance,point.distanceTo(closest));}
      expect(distance).toBeLessThan(d.r*.82);
    }
  });
  test('irregular pond has a matching ground aperture and a basin below the water',()=>{
    const landscape=createMeadowLandscape();landscape.group.updateMatrixWorld(true);
    const water=landscape.group.getObjectByName('Meadow / puddle water') as THREE.Mesh,basin=landscape.group.getObjectByName('Meadow / depressed pond basin') as THREE.Mesh,ground=landscape.group.getObjectByName('Meadow / detailed ground') as THREE.Mesh;
    const boundary=meadowPondBoundary();expect(boundary.length).toBeGreaterThan(20);
    const radial=boundary.map(([x,z])=>Math.hypot((x-MEADOW.pond.x)/MEADOW.pond.rx,(z-MEADOW.pond.z)/MEADOW.pond.rz));
    expect(Math.max(...radial)-Math.min(...radial)).toBeGreaterThan(.1);
    const points=water.geometry.getAttribute('position');for(let i=0;i<points.count;i++)expect(points.getY(i)).toBeCloseTo(MEADOW.pond.waterY,6);
    const basinBounds=new THREE.Box3().setFromObject(basin);expect(basinBounds.min.y).toBeLessThan(MEADOW.pond.waterY-.4);expect(basinBounds.max.y).toBeCloseTo(MEADOW.pond.waterY,5);
    const ray=new THREE.Raycaster(new THREE.Vector3(MEADOW.pond.x,3,MEADOW.pond.z),new THREE.Vector3(0,-1,0));
    expect(ray.intersectObject(ground,false)).toHaveLength(0);expect(ray.intersectObject(water,false)).toHaveLength(1);expect(ray.intersectObject(basin,false).length).toBeGreaterThan(0);
    expect(insideMeadowPuddle(MEADOW.pond.x,MEADOW.pond.z)).toBe(true);
  });
  test('estate edge stays level and a real rear apartment window faces the meadow',()=>{
    const study=createMeadowStudy(),plan=getFamilyPlan('long'),entry=meadowEntry(),window=meadowWindowAnchor(),view=study.getWindowView();
    study.group.updateMatrixWorld(true);const building=study.group.getObjectByName('Meadow / estate edge building')!,body=building.getObjectByName('continuous-body')!,box=new THREE.Box3().setFromObject(body);
    expect(plan.entrances.some(e=>{const point=building.localToWorld(new THREE.Vector3(e.x,0,e.z));return Math.abs(point.x-entry.x)<1e-6&&Math.abs(point.z-entry.z)<1e-6;})).toBe(true);
    for(const x of [0,24])for(const z of [0,5]){const corner=building.localToWorld(new THREE.Vector3(x,0,z));expect(meadowHeight(corner.x,corner.z)).toBeCloseTo(0,7);}
    expect(window.edge.role).toBe('rear');expect(window.normal[1]).toBeGreaterThan(.99);expect(window.opening.kind).toBe('window');
    expect(plan.openings).toContainEqual(window.opening);expect(view.p[0]).toBeCloseTo(window.x,7);expect(view.p[1]).toBeCloseTo(window.y,7);expect(view.p[2]).toBeGreaterThan(window.z+.2);expect(view.t[2]).toBeGreaterThan(view.p[2]+50);
    expect(box.min.y).toBeGreaterThan(-.1);expect(box.min.y).toBeLessThan(.01);expect(box.max.z).toBeLessThan(view.p[2]);
    expect(box.min.x).toBeCloseTo(-35-.055,4);expect(box.max.x).toBeCloseTo(-11+.055,4);expect(box.min.z).toBeCloseTo(-25-.055,4);expect(box.max.z).toBeCloseTo(-20+.055,4);
    const worldNormal=new THREE.Vector3(window.edge.normal[0],0,window.edge.normal[1]).transformDirection(building.matrixWorld);expect(worldNormal.z).toBeGreaterThan(.99);
    const panes=familyParts(plan).filter(p=>p.edgeId===window.edge.id&&p.purpose==='window'&&p.finish.startsWith('glass')&&Math.abs(p.y-window.y)<1e-6);
    const pane=panes.map(p=>building.localToWorld(new THREE.Vector3(p.x,p.y,p.z))).find(p=>Math.abs(p.x-window.x)<1e-5)!;expect(pane).toBeDefined();expect(view.p[2]-pane.z).toBeGreaterThan(.2);
    expect(entry.z).toBeLessThan(box.min.z+.1);
    const route=meadowPathPoints();expect(route[0][0]).toBeCloseTo(entry.x,6);expect(route[0][1]).toBeCloseTo(entry.z,6);
    expect(route.some(([x,z])=>x>box.max.x+1&&z<box.min.z-1)).toBe(true);
    for(let i=1;i<route.length;i++)for(let j=0;j<=20;j++){
      const x=THREE.MathUtils.lerp(route[i-1][0],route[i][0],j/20),z=THREE.MathUtils.lerp(route[i-1][1],route[i][1],j/20);expect(onMeadowPath(x,z)).toBe(true);
      // The first metre is the actual doorway/step approach; afterwards the
      // complete 1.64 m walking band must route around, not through, the block.
      if(Math.hypot(x-entry.x,z-entry.z)<1)continue;
      const overlap=Math.min(x+.82,box.max.x)-Math.max(x-.82,box.min.x)>1e-6&&Math.min(z+.82,box.max.z)-Math.max(z-.82,box.min.z)>1e-6;expect(overlap).toBe(false);
    }
    const ground=(study.group.getObjectByName('Meadow / detailed ground') as THREE.Mesh).geometry.getAttribute('position');
    for(let i=0;i<ground.count;i++){const x=ground.getX(i),z=ground.getZ(i);if(meadowPathBlend(x,z)<.99||Math.hypot(x-entry.x,z-entry.z)<1.3)continue;expect(x>box.min.x&&x<box.max.x&&z>box.min.z&&z<box.max.z).toBe(false);}
  });
  test('footpath is baked into actual ground colours without a competing depth surface',()=>{
    const landscape=createMeadowLandscape(),ground=landscape.group.getObjectByName('Meadow / detailed ground') as THREE.Mesh;
    expect(landscape.group.getObjectByName('Meadow / fading footpath')).toBeUndefined();
    expect((ground.material as THREE.Material).polygonOffset).toBe(false);
    const positions=ground.geometry.getAttribute('position'),colours=ground.geometry.getAttribute('color'),earth=new THREE.Color(0xa1a075),painted:Array<[number,number]>=[];
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),z=positions.getZ(i);
      if(meadowPathBlend(x,z)>1-1e-7){painted.push([x,z]);expect(colours.getX(i)).toBeCloseTo(earth.r,5);expect(colours.getY(i)).toBeCloseTo(earth.g,5);expect(colours.getZ(i)).toBeCloseTo(earth.b,5);}
    }
    expect(painted.length).toBeGreaterThan(100);
    for(const [x,z] of [meadowPathPoints()[2],[-8.5,-18],meadowPathPoints()[20]])expect(painted.some(p=>Math.hypot(p[0]-x,p[1]-z)<.5)).toBe(true);
    const route=meadowPathPoints(),end=route[route.length-1],a=route.find(p=>p[1]===20)!,b=route.find(p=>p[1]===31)!;
    expect(meadowPathBlend(...a)).toBeGreaterThan(meadowPathBlend(...b));
    expect(meadowPathBlend(end[0],34)).toBe(0);
  });
  test('far continuation is cheap and disjoint from the detailed ground; focus bounds are deliberate',()=>{
    const landscape=createMeadowLandscape(),far=landscape.group.getObjectByName('Meadow / horizon continuation') as THREE.Mesh,near=landscape.group.getObjectByName('Meadow / detailed ground') as THREE.Mesh;
    const a=far.geometry.getAttribute('position');expect(a.count).toBeLessThan(100);
    for(let i=0;i<a.count;i+=3){const x=(a.getX(i)+a.getX(i+1)+a.getX(i+2))/3,z=(a.getZ(i)+a.getZ(i+1)+a.getZ(i+2))/3;expect(x>MEADOW.patch.minX&&x<MEADOW.patch.maxX&&z>MEADOW.patch.minZ&&z<MEADOW.patch.maxZ).toBe(false);}
    const world=new THREE.Box3().setFromObject(far),focus=createMeadowStudy().getBounds();expect(world.max.z).toBeGreaterThan(focus.max.z*5);expect(world.max.x-world.min.x).toBeGreaterThan((focus.max.x-focus.min.x)*5);
    expect(near.geometry.getAttribute('color').count).toBe(near.geometry.getAttribute('position').count);
  });
  test('animation keeps fixed geometry, instances and materials without new lights or textures',()=>{
    const landscape=createMeadowLandscape(),nodes:number[]=[],meshes:THREE.Mesh[]=[];landscape.group.traverse(o=>{nodes.push(o.id);if(o instanceof THREE.Mesh)meshes.push(o);});
    const before=meshes.map(m=>({g:m.geometry,material:m.material,count:m instanceof THREE.InstancedMesh?m.count:null,buffer:m.geometry.getAttribute('position').array}));
    for(const t of [0,1,10,10000])landscape.update(t);
    const after:number[]=[];landscape.group.traverse(o=>{after.push(o.id);expect(o instanceof THREE.Light).toBe(false);});expect(after).toEqual(nodes);
    meshes.forEach((m,i)=>{
      expect(m.geometry).toBe(before[i].g);expect(m.material).toBe(before[i].material);
      expect(m.geometry.getAttribute('position').array).toBe(before[i].buffer);
      expect(m instanceof THREE.InstancedMesh?m.count:null).toBe(before[i].count);
      for(const name of ['position','normal']){
        const a=m.geometry.getAttribute(name);let firstInvalid=-1;
        // Inspect every vertex, but avoid hundreds of thousands of assertion
        // objects. The fixed 5 s timeout must measure work, not matcher overhead.
        for(let k=0;k<a.count;k++)if(!Number.isFinite(a.getX(k)+a.getY(k)+a.getZ(k))){firstInvalid=k;break;}
        expect(firstInvalid,`${m.name}/${name}: first non-finite vertex`).toBe(-1);
      }
    });
    const grass=landscape.group.getObjectByName('Meadow / grass clumps') as THREE.InstancedMesh,dew=landscape.group.getObjectByName('Meadow / dew droplets') as THREE.InstancedMesh;expect(grass.count).toBe(MEADOW.grassCount);expect(dew.count).toBe(MEADOW.dewCount);
    const uniforms:Record<string,{value:unknown}>={},shader={uniforms,vertexShader:'#include <begin_vertex>'} as unknown as THREE.WebGLProgramParametersWithUniforms;
    const material=grass.material as THREE.Material;material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);expect(uniforms.meadowTime.value).toBe(10000);landscape.update(2.5);expect(uniforms.meadowTime.value).toBe(2.5);
  });
});
