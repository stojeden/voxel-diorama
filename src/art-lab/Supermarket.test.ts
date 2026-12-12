import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {MARKET,MARKET_CAR,canPlantMarket,createMarketCars,createSupermarketBuilding,createMarketCartShelter,marketBuildingParts,marketParking,marketPaving} from './Supermarket';

describe('B3 supermarket and parking',()=>{
  test('reusable cart shelter retains four grounded carts and leaves the entrance axis clear',()=>{
    const group=createMarketCartShelter();group.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(group);
    expect(bounds.min.y).toBeCloseTo(.05,5);expect(bounds.max.y).toBeCloseTo(2.42,5);
    expect(bounds.min.x).toBeGreaterThan(17);expect(bounds.max.x).toBeLessThan(21);
    const wheels=group.getObjectByName('Market / cart wheels') as THREE.InstancedMesh;
    expect(wheels.count).toBe(16);expect(group.children).toHaveLength(4);
    const matrix=new THREE.Matrix4();wheels.geometry.computeBoundingBox();
    for(let i=0;i<wheels.count;i++){
      wheels.getMatrixAt(i,matrix);
      expect(wheels.geometry.boundingBox!.clone().applyMatrix4(matrix).min.y).toBeCloseTo(.05,5);
    }
  });
  test('display headers and outer front corners have no unintended open strips',()=>{
    const material=new THREE.MeshBasicMaterial();
    const meshes=marketBuildingParts().filter(p=>p.role==='wall'||p.role==='frame').map(p=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(p.w,p.h,p.d),material);mesh.position.set(p.x,p.y,p.z);mesh.updateMatrixWorld(true);return mesh;
    });
    for(const x of [-11.95,-11,-6,-2,2,6,11,11.95]){
      const ray=new THREE.Raycaster(new THREE.Vector3(x,3,MARKET.front+1),new THREE.Vector3(0,0,-1),0,1.3);
      expect(ray.intersectObjects(meshes).length).toBeGreaterThan(0);
    }
    for(const x of [-11.95,11.95]){
      const ray=new THREE.Raycaster(new THREE.Vector3(x,1.75,MARKET.front+1),new THREE.Vector3(0,0,-1),0,1.3);
      expect(ray.intersectObjects(meshes).length).toBeGreaterThan(0);
    }
    for(const mesh of meshes)mesh.geometry.dispose();material.dispose();
  });
  test('has a useful 336 m² store, broad entrance and separate rear loading',()=>{
    expect(MARKET.width*MARKET.depth).toBe(336);expect(MARKET.entrance.width).toBe(3);
    expect(MARKET.loading.z).toBe(MARKET.rear);expect(MARKET.loading.width).toBe(2.5);
    expect(MARKET.aisle.maxZ-MARKET.aisle.minZ).toBeCloseTo(6.5);
    const parts=marketBuildingParts();
    for(const door of [MARKET.entrance,MARKET.loading])for(const wall of parts.filter(p=>p.role==='wall')){
      if(Math.abs(wall.z-door.z)>wall.d/2+.0001)continue;
      const ox=Math.min(door.x+door.width/2,wall.x+wall.w/2)-Math.max(door.x-door.width/2,wall.x-wall.w/2);
      const oy=Math.min(MARKET.floorY+door.height,wall.y+wall.h/2)-Math.max(MARKET.floorY,wall.y-wall.h/2);
      expect(ox>1e-6&&oy>1e-6).toBe(false);
    }
  });
  test('ground patches are disjoint, including vehicle entrance and continuous foot route',()=>{
    const patches=marketPaving();
    for(let i=0;i<patches.length;i++)for(let j=i+1;j<patches.length;j++){
      const a=patches[i],b=patches[j];
      expect(Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX)>1e-6&&Math.min(a.maxZ,b.maxZ)-Math.max(a.minZ,b.minZ)>1e-6).toBe(false);
    }
    // The route crosses only the aisle, never parked cars; pavement/road meet at edges.
    for(let z=MARKET.front;z<=29;z+=.2)expect(patches.some(p=>0>=p.minX&&0<=p.maxX&&z>=p.minZ-1e-6&&z<=p.maxZ+1e-6)).toBe(true);
    expect(patches.some(p=>p.maxX===MARKET.bounds.maxX&&p.minZ===MARKET.aisle.minZ)).toBe(true);
  });
  test('24 bays include two wider spaces and keep the central pedestrian route free',()=>{
    const slots=marketParking();expect(slots).toHaveLength(24);expect(slots.filter(s=>s.accessible)).toHaveLength(2);
    for(const slot of slots){expect(slot.width).toBeGreaterThanOrEqual(2.6);expect(slot.depth).toBe(5.2);
      expect(slot.maxX<=MARKET.walk.minX||slot.minX>=MARKET.walk.maxX).toBe(true);
      if(slot.accessible)expect(slot.width).toBe(3.6);
    }
  });
  test('actual instanced vehicle bounds fit their bays and every tyre rests on asphalt',()=>{
    const group=createMarketCars(),cars=group.userData.cars as {id:string;min:number[];max:number[]}[];
    expect(cars).toHaveLength(9);
    for(const car of cars){const slot=marketParking().find(s=>s.id===car.id)!;
      expect(car.min[0]).toBeGreaterThanOrEqual(slot.minX);expect(car.max[0]).toBeLessThanOrEqual(slot.maxX);
      expect(car.min[2]).toBeGreaterThanOrEqual(slot.minZ);expect(car.max[2]).toBeLessThanOrEqual(slot.maxZ);
      expect(car.min[1]).toBeCloseTo(.05,5);expect(car.max[1]-car.min[1]).toBeLessThanOrEqual(MARKET_CAR.height);
    }
    const tyres=group.children.find(c=>c.name==='Car / tyre') as THREE.InstancedMesh,matrix=new THREE.Matrix4();
    tyres.geometry.computeBoundingBox();for(let i=0;i<tyres.count;i++){tyres.getMatrixAt(i,matrix);expect(tyres.geometry.boundingBox!.clone().applyMatrix4(matrix).min.y).toBeCloseTo(.05,5);}
  });
  test('plants cannot occupy walk, entrance, parking or loading access',()=>{
    for(let z=-4;z<=29;z+=.5)expect(canPlantMarket(0,z,.2)).toBe(false);
    for(const slot of marketParking())expect(canPlantMarket(slot.x,slot.z,.2)).toBe(false);
    expect(canPlantMarket(-7,-20,.2)).toBe(false);
    for(const tree of MARKET.trees)expect(canPlantMarket(tree.x,tree.z,.2),`${tree.x},${tree.z}`).toBe(true);
  });
  test('sign bottom is unobstructed by the actual canopy from adult eye level',()=>{
    const material=new THREE.MeshBasicMaterial();
    const meshes=marketBuildingParts().filter(p=>p.role==='canopy'||p.role==='frame'&&p.z>MARKET.front+.3).map(p=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(p.w,p.h,p.d),material);mesh.position.set(p.x,p.y,p.z);mesh.updateMatrixWorld(true);return mesh;
    });
    const origin=new THREE.Vector3(0,1.75,4.8);
    for(let i=0;i<=8;i++){
      const target=new THREE.Vector3((i/8-.5)*10,3.56,MARKET.front+.265);
      const ray=new THREE.Raycaster(origin,target.clone().sub(origin).normalize(),0,origin.distanceTo(target)-.001);
      expect(ray.intersectObjects(meshes).length).toBe(0);
    }
    for(const mesh of meshes)mesh.geometry.dispose();material.dispose();
  });
  test('store interior keeps a continuous central entrance aisle and rear landing',()=>{
    const obstacles=marketBuildingParts().filter(p=>p.role==='furniture'||p.role==='goods');
    for(const p of obstacles){
      expect(p.x+p.w/2<=-1.5||p.x-p.w/2>=1.5).toBe(true);
      const rear=MARKET.loading;
      const ox=Math.min(rear.x+1.25,p.x+p.w/2)-Math.max(rear.x-1.25,p.x-p.w/2);
      const oz=Math.min(-16,p.z+p.d/2)-Math.max(-18,p.z-p.d/2);
      expect(ox>1e-6&&oz>1e-6).toBe(false);
    }
  });
  test('actual reusable building is finite, complete and contains no ground tile',()=>{
    const group=createSupermarketBuilding(false);group.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(group);
    expect(bounds.min.x).toBeGreaterThan(-13);expect(bounds.max.x).toBeLessThan(13);
    expect(bounds.max.y).toBeCloseTo(MARKET.roofPeak,4);expect(bounds.min.y).toBeGreaterThanOrEqual(0);
    group.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)expect(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))).toBe(true);}});
  });
});
