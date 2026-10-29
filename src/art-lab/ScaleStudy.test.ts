import { describe,expect,test } from 'vitest';
import * as THREE from 'three';
import { assembleScaleStudy, SCALE_PLACEMENTS, scaleQuarterFootprints } from './ScaleStudy';

describe('B3 bounded scale fixture',()=>{
  test('has three quarter-turn poses, with at least four metres between complete tile footprints',()=>{
    expect(SCALE_PLACEMENTS).toHaveLength(3);
    expect(SCALE_PLACEMENTS[0]).toMatchObject({x:0,z:0,rotation:0});
    const boxes=scaleQuarterFootprints().map(quarter=>new THREE.Box2().setFromPoints(
      quarter.points.map(([x,z])=>new THREE.Vector2(x,z)),
    ));
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
      const a=boxes[i],b=boxes[j];
      const gapX=Math.max(b.min.x-a.max.x,a.min.x-b.max.x);
      const gapZ=Math.max(b.min.y-a.max.y,a.min.y-b.max.y);
      expect(Math.max(gapX,gapZ)).toBeGreaterThanOrEqual(4-1e-6);
    }
    const total=boxes.reduce((bounds,box)=>bounds.union(box),new THREE.Box2());
    expect(total.getSize(new THREE.Vector2()).toArray()).toEqual([156,144]);
  });

  test('retains geometry and materials, copies crown wind, and excludes hidden quarters from framing',()=>{
    const source=new THREE.Group();
    const geometry=new THREE.BoxGeometry(76,12,64),material=new THREE.MeshBasicMaterial();
    source.add(new THREE.Mesh(geometry,material));
    source.userData.cars=[{id:'car'}];
    const leafGeometry=new THREE.BoxGeometry(1,1,1);
    const crown=new THREE.Group(),leaves=new THREE.Mesh(leafGeometry,material);leaves.name='tree-crown';
    crown.add(leaves);source.add(crown);
    const fixture=assembleScaleStudy({group:source,update:t=>{crown.rotation.z=t*.01;}});
    fixture.update(4);
    expect(fixture.counts).toMatchObject({quarters:3,buildings:9,trees:78,cars:3,parkingSpaces:51});
    for(const quarter of fixture.group.children){
      const mesh=quarter.children[0] as THREE.Mesh;
      expect(mesh.geometry).toBe(geometry);expect(mesh.material).toBe(material);
      expect(quarter.children[1].rotation.z).toBeCloseTo(.04);
      expect(quarter.scale.toArray()).toEqual([1,1,1]);
    }
    expect(fixture.getBounds().getSize(new THREE.Vector3()).x).toBeCloseTo(156);
    fixture.setCount(1);
    expect(fixture.group.children.map(q=>q.visible)).toEqual([true,false,false]);
    expect(fixture.getBounds().getSize(new THREE.Vector3()).toArray()).toEqual([76,12,64]);
    expect(fixture.counts).toMatchObject({quarters:1,buildings:3,trees:26,cars:1});
    fixture.setCount(3);
    expect(fixture.group.children.every(q=>q.visible)).toBe(true);
    geometry.dispose();leafGeometry.dispose();material.dispose();
  });
});
