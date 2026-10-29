import { describe,expect,test } from 'vitest';
import { SHOP } from './ShopLayout';
import { GROCERY_SIGN, groceryParts } from './Grocery';
import { BoxGeometry, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';

describe('B3 grocery scale',()=>{
  test('has useful room for stock, a counter and people, not a five-square-metre hut',()=>{
    const usable=(SHOP.width-2*SHOP.wallThickness)*(SHOP.depth-2*SHOP.wallThickness);
    expect(usable).toBeGreaterThan(21);
    expect(SHOP.wallHeight-SHOP.floorY).toBeGreaterThan(3);
    expect(SHOP.door.width).toBeGreaterThanOrEqual(1.1);
    expect(SHOP.door.height).toBeGreaterThanOrEqual(2.3);
  });
  test('actual front wall panels leave the full door aperture open',()=>{
    const left=SHOP.door.x-SHOP.door.width/2,right=SHOP.door.x+SHOP.door.width/2;
    const front=SHOP.center.z+SHOP.depth/2;
    const walls=groceryParts().filter(p=>p.role==='wall'&&p.z+p.d/2>=front-1e-6);
    for(const p of walls){
      const overlapX=Math.min(right,p.x+p.w/2)-Math.max(left,p.x-p.w/2);
      const overlapY=Math.min(SHOP.door.bottom+SHOP.door.height,p.y+p.h/2)-Math.max(SHOP.door.bottom,p.y-p.h/2);
      expect(overlapX>1e-6&&overlapY>1e-6).toBe(false);
    }
  });
  test('awning clears an adult and cannot slice the lettering',()=>{
    const awning=groceryParts().filter(p=>p.role==='awning');
    expect(awning.length).toBeGreaterThan(0);
    expect(Math.min(...awning.map(p=>p.y-p.h/2))).toBeGreaterThanOrEqual(2.65-1e-6);
    expect(Math.max(...awning.map(p=>p.y+p.h/2))).toBeLessThan(GROCERY_SIGN.y-GROCERY_SIGN.height/2);
    const fascia=groceryParts().find(p=>p.role==='trim'&&p.finish==='green')!;
    expect(GROCERY_SIGN.z).toBeGreaterThan(fascia.z+fascia.d/2);
  });
  test('the actual sloped awning does not hide lettering from the courtyard eye-level view',()=>{
    const origin=new Vector3(-3.5,1.8,5.45),material=new MeshBasicMaterial();
    const meshes=groceryParts().filter(p=>p.role==='awning').map(p=>{
      const mesh=new Mesh(new BoxGeometry(p.w,p.h,p.d),material);
      mesh.position.set(p.x,p.y,p.z);mesh.rotation.x=p.rx??0;mesh.updateMatrixWorld(true);return mesh;
    });
    for(let i=0;i<=8;i++){
      const target=new Vector3(GROCERY_SIGN.x+(i/8-.5)*GROCERY_SIGN.width*.9,GROCERY_SIGN.y-GROCERY_SIGN.height/2,GROCERY_SIGN.z);
      const ray=new Raycaster(origin,target.clone().sub(origin).normalize(),0,origin.distanceTo(target)-.001);
      expect(ray.intersectObjects(meshes).length).toBe(0);
    }
    for(const mesh of meshes)mesh.geometry.dispose();material.dispose();
  });
  test('actual furniture leaves a continuous entrance aisle at least 1.1 m wide',()=>{
    const x0=SHOP.door.x-.55,x1=SHOP.door.x+.55,z0=-3.9,z1=SHOP.center.z+SHOP.depth/2;
    for(const p of groceryParts().filter(p=>p.role==='furniture'||p.role==='goods')){
      const ox=Math.min(x1,p.x+p.w/2)-Math.max(x0,p.x-p.w/2);
      const oz=Math.min(z1,p.z+p.d/2)-Math.max(z0,p.z-p.d/2);
      expect(ox>1e-6&&oz>1e-6).toBe(false);
    }
  });
});
