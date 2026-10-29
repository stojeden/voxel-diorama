import { describe, expect, test } from 'vitest';
import { BENCH, canPlant, ENTRY, KIOSK_ENTRY, sampledPaths } from './Layout';
import { createGreenery } from './Greenery';
import { createTerrain } from './Terrain';
import { InstancedMesh, Matrix4, Vector3 } from 'three';

describe('B3 sample spatial contracts',()=>{
  test('main path starts at the residential door, not the neighbouring intercom',()=>{
    const path=sampledPaths.find(p=>p.id==='klatka')!;
    expect(path.samples[0].x).toBeCloseTo(ENTRY.x);
    expect(path.samples[0].y).toBeCloseTo(ENTRY.z);
    expect(path.samples[path.samples.length-1].y).toBeGreaterThan(4.45);
    expect(Math.abs(path.samples[0].x-(ENTRY.x+1.01))).toBeGreaterThan(path.width/2);
  });
  test('shop approach ends at its door rather than its display window',()=>{
    const points=sampledPaths.find(p=>p.id==='sklepik')!.samples;
    const end=points[points.length-1];
    expect(end.x).toBeCloseTo(KIOSK_ENTRY.x);
    expect(end.y).toBeCloseTo(KIOSK_ENTRY.z);
  });
  test('walkways, buildings and bench seating/approach reserve space for people',()=>{
    expect(canPlant(BENCH.x,BENCH.z,.3)).toBe(false);
    expect(canPlant(BENCH.x,3,.3)).toBe(false);
    expect(canPlant(ENTRY.x,0,.2)).toBe(false);
    expect(canPlant(KIOSK_ENTRY.x,1.3,.2)).toBe(false);
    expect(canPlant(0,5,.2)).toBe(false);
    expect(canPlant(3,-.4,.2)).toBe(false);
    expect(canPlant(-5.4,1.2,.2)).toBe(true);
  });
  test('rendered plants respect circulation using their full footprints, not just their centres',()=>{
    const {group}=createGreenery();
    const plants=group.userData.planting as Array<{x:number,z:number,radius:number,kind:string}>;
    expect(plants.length).toBeGreaterThan(100);
    expect(plants.filter(p=>p.kind==='shrub').length).toBeGreaterThan(15);
    for(const p of plants)expect(canPlant(p.x,p.z,p.radius),`${p.kind} at ${p.x}, ${p.z}`).toBe(true);
    const geometries=new Set(),materials=new Set();
    group.traverse((o:any)=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
    for(const g of geometries)(g as any).dispose();for(const m of materials)(m as any).dispose();
  });
  test('terrain border tufts are also excluded from paving and the bench',()=>{
    const terrain=createTerrain();
    const grass=terrain.getObjectByName('border-grass') as InstancedMesh;
    expect(grass.count).toBeGreaterThan(50);
    const matrix=new Matrix4(),position=new Vector3();
    for(let i=0;i<grass.count;i++){
      grass.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);
      expect(canPlant(position.x,position.z,.17999)).toBe(true);
    }
    const geometries=new Set(),materials=new Set();
    terrain.traverse((o:any)=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
    for(const g of geometries)(g as any).dispose();for(const m of materials)(m as any).dispose();
  });
});
