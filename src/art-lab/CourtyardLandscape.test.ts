import { describe, expect, test } from 'vitest';
import { BufferGeometry, Material, Mesh } from 'three';
import { createCourtyardLandscape } from './CourtyardLandscape';
import { COURTYARD, canPlantCourtyard, courtyardParkingFootprints, pointInPolygon } from './CourtyardLayout';

describe('rendered B3 courtyard',()=>{
  test('actual cars fit parking bays and tyres remain above the parking surface',()=>{
    const {group}=createCourtyardLandscape();
    const cars=group.userData.cars as Array<{id:string;bounds:{min:number[];max:number[]}}>;
    expect(cars).toHaveLength(8);
    for(const car of cars){
      const row=courtyardParkingFootprints.find(p=>car.id.startsWith(`${p.id}/`))!;
      expect(row).toBeDefined();
      const [x0,y0,z0]=car.bounds.min,[x1,y1,z1]=car.bounds.max;
      expect(y0).toBeGreaterThanOrEqual(.05);
      expect(y1-y0).toBeLessThan(1.5);
      for(const x of [x0,x1])for(const z of [z0,z1])expect(pointInPolygon(x,z,row.points),`${car.id} at ${x}, ${z}`).toBe(true);
    }
    dispose(group);
  });
  test('rendered planting respects the same paved surfaces and furniture clearances',()=>{
    const {group}=createCourtyardLandscape();
    const plants=group.userData.planting as Array<{x:number;z:number;radius:number;kind:string}>;
    expect(plants.length).toBeGreaterThan(150);
    expect(plants.filter(p=>p.kind==='tree-trunk').length).toBe(COURTYARD.trees.length);
    for(const p of plants)expect(canPlantCourtyard(p.x,p.z,p.radius),`${p.kind} at ${p.x}, ${p.z}`).toBe(true);
    dispose(group);
  });
});

function dispose(group:Mesh['parent']){
  const geometries=new Set<BufferGeometry>(),materials=new Set<Material>();
  group!.traverse(o=>{if(o instanceof Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();
}
