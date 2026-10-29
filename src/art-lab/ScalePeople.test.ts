import { describe, expect, test } from 'vitest';
import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { createScalePeople } from './ScalePeople';
import { ADULT_HEIGHT, SCALE_PEOPLE, SHOP, SHOP_BOUNDS } from './ShopLayout';
import { createGreenery } from './Greenery';
import { groceryParts } from './Grocery';

describe('shared shop / human scale',()=>{
  test('actual figures are 1.75 m tall, not scaled to make the shop seem larger',()=>{
    const figures=createScalePeople();
    expect(figures.children.length).toBe(SCALE_PEOPLE.length);
    for(const person of figures.children){
      const height=new Box3().setFromObject(person).getSize(new Vector3()).y;
      expect(height).toBeCloseTo(ADULT_HEIGHT,5);
      expect(SHOP.door.height-height).toBeGreaterThan(.5);
      expect(SHOP.awning.underside-height).toBeGreaterThan(.8);
    }
  });
  test('an adult actually fits behind the counter without intersecting walls, shelves or goods',()=>{
    const figures=createScalePeople(),staff=figures.children[2];
    const bounds=new Box3().setFromObject(staff);
    expect(bounds.min.x).toBeGreaterThan(SHOP_BOUNDS.minX+SHOP.wallThickness);
    expect(bounds.max.x).toBeLessThan(SHOP_BOUNDS.maxX-SHOP.wallThickness);
    expect(bounds.min.z).toBeGreaterThan(SHOP_BOUNDS.minZ+SHOP.wallThickness);
    expect(bounds.max.z).toBeLessThan(SHOP_BOUNDS.maxZ-SHOP.wallThickness);
    expect(bounds.max.y).toBeLessThan(SHOP.wallHeight-.1);
    for(const p of groceryParts().filter(p=>['wall','furniture','goods'].includes(p.role))){
      const box=new Box3(new Vector3(p.x-p.w/2,p.y-p.h/2,p.z-p.d/2),new Vector3(p.x+p.w/2,p.y+p.h/2,p.z+p.d/2));
      expect(bounds.intersectsBox(box),`${p.role} intersects staff`).toBe(false);
    }
  });
  test('new shop has usable floor area rather than the old 5.25 square metre booth',()=>{
    const inside=(SHOP.width-2*SHOP.wallThickness)*(SHOP.depth-2*SHOP.wallThickness);
    expect(inside).toBeGreaterThan(21);
    expect(SHOP.door.width).toBeGreaterThanOrEqual(1.1);
  });
  test('no tree trunk is left inside the enlarged shop',()=>{
    const {group}=createGreenery();
    const trees=group.userData.planting.filter((p:{kind:string})=>p.kind==='tree-trunk');
    expect(trees.length).toBe(3);
    for(const tree of trees){
      const dx=Math.max(SHOP_BOUNDS.minX-tree.x,0,tree.x-SHOP_BOUNDS.maxX);
      const dz=Math.max(SHOP_BOUNDS.minZ-tree.z,0,tree.z-SHOP_BOUNDS.maxZ);
      expect(Math.hypot(dx,dz)).toBeGreaterThan(tree.radius+.1);
    }
    // Crowns above a roof are allowed; solid limbs must not pass through the building.
    group.updateMatrixWorld(true);
    const store=new Box3(new Vector3(SHOP_BOUNDS.minX,0,SHOP_BOUNDS.minZ),new Vector3(SHOP_BOUNDS.maxX,SHOP.wallHeight+SHOP.roofHeight,SHOP_BOUNDS.maxZ));
    const instance=new Matrix4(),world=new Matrix4();
    group.traverse(o=>{
      if(!(o instanceof InstancedMesh)||!['tree-crown','tree-branches'].includes(o.name))return;
      o.geometry.computeBoundingBox();
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,instance);world.multiplyMatrices(o.matrixWorld,instance);
        const bounds=o.geometry.boundingBox!.clone().applyMatrix4(world);
        expect(bounds.intersectsBox(store),`${o.name} ${i}: ${JSON.stringify(bounds)} intersects shop`).toBe(false);
      }
    });
  });
});
