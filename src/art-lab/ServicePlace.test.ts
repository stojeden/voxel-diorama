import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {SERVICE_PLACE,canPlantService,createServicePavilions,serviceEntrances,serviceParts,servicePaving} from './ServicePlace';

describe('approved B3 service-place asset',()=>{
  test('paved surfaces meet at edges without fighting for the same area',()=>{
    const patches=servicePaving();
    for(let i=0;i<patches.length;i++)for(let j=i+1;j<patches.length;j++){
      const a=patches[i],b=patches[j];
      const ox=Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX);
      const oz=Math.min(a.maxZ,b.maxZ)-Math.max(a.minZ,b.minZ);
      expect(ox>1e-7&&oz>1e-7).toBe(false);
    }
    expect(patches.reduce((area,p)=>area+(p.maxX-p.minX)*(p.maxZ-p.minZ),0)).toBeCloseTo(409.38,6);
  });
  test('shell and floor have no overlapping co-facing coplanar box faces',()=>{
    const boxes=serviceParts().filter(p=>p.role==='wall'||p.role==='floor');
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
      const a=boxes[i],b=boxes[j];if(a.unit!==b.unit)continue;
      const ac=[a.x,a.y,a.z],bc=[b.x,b.y,b.z],as=[a.w,a.h,a.d],bs=[b.w,b.h,b.d];
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        if(Math.abs(ac[axis]+sign*as[axis]/2-bc[axis]-sign*bs[axis]/2)>1e-7)continue;
        const others=[0,1,2].filter(k=>k!==axis);
        const overlap=others.every(k=>Math.min(ac[k]+as[k]/2,bc[k]+bs[k]/2)-Math.max(ac[k]-as[k]/2,bc[k]-bs[k]/2)>1e-7);
        expect(overlap,`${a.unit}: ${a.role}/${b.role}, axis ${axis}`).toBe(false);
      }
    }
  });
  test('neighbouring canopy stripes have no overlapping width',()=>{
    const stripes=serviceParts().filter(p=>p.role==='awning');
    for(let i=0;i<stripes.length;i++)for(let j=i+1;j<stripes.length;j++){
      const a=stripes[i],b=stripes[j];
      if(a.unit!==b.unit||a.rx!==b.rx||a.y!==b.y)continue;
      expect(Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2)).toBeLessThanOrEqual(1e-7);
    }
  });
  test('three useful full-size units share real customer and delivery anchors',()=>{
    expect(SERVICE_PLACE.units.map(u=>u.id)).toEqual(['grocery','bakery','bicycle']);
    const grocery=SERVICE_PLACE.units[0];expect(grocery.width*grocery.depth).toBe(24.75);
    expect(serviceEntrances()).toHaveLength(6);
    expect(SERVICE_PLACE.delivery.maxZ-SERVICE_PLACE.delivery.minZ).toBeGreaterThanOrEqual(3);
    for(const door of serviceEntrances()){
      expect(door.width).toBeGreaterThanOrEqual(1.1);expect(door.height).toBeGreaterThanOrEqual(2.3);
      const unit=SERVICE_PLACE.units.find(u=>u.id===door.unit)!;
      expect(door.z).toBe(door.kind==='customer'?SERVICE_PLACE.front:SERVICE_PLACE.front-unit.depth);
    }
  });
  test('rendered shell panels leave both door apertures and all front displays genuinely open',()=>{
    for(const door of serviceEntrances())for(const part of serviceParts().filter(p=>p.unit===door.unit&&p.role==='wall')){
      if(Math.abs(part.z-door.z)>part.d/2+.001)continue;
      const overlapX=Math.min(door.x+.55,part.x+part.w/2)-Math.max(door.x-.55,part.x-part.w/2);
      const overlapY=Math.min(2.47,part.y+part.h/2)-Math.max(.12,part.y-part.h/2);
      expect(overlapX>1e-6&&overlapY>1e-6,`${door.unit}/${door.kind}`).toBe(false);
    }
    for(const pane of serviceParts().filter(p=>p.role==='glass'))for(const wall of serviceParts().filter(p=>p.unit===pane.unit&&p.role==='wall'&&Math.abs(p.z-SERVICE_PLACE.front)<.1)){
      const ox=Math.min(pane.x+pane.w/2,wall.x+wall.w/2)-Math.max(pane.x-pane.w/2,wall.x-wall.w/2);
      const oy=Math.min(pane.y+pane.h/2,wall.y+wall.h/2)-Math.max(pane.y-pane.h/2,wall.y-wall.h/2);
      expect(ox>1e-6&&oy>1e-6).toBe(false);
    }
  });
  test('furniture leaves 1.1 m doorway lanes free inside both approaches',()=>{
    for(const door of serviceEntrances()){
      const minZ=door.kind==='customer'?door.z-1.3:door.z,maxZ=door.kind==='customer'?door.z:door.z+1.45;
      for(const part of serviceParts().filter(p=>p.unit===door.unit&&(p.role==='furniture'||p.role==='goods'))){
        const ox=Math.min(door.x+.55,part.x+part.w/2)-Math.max(door.x-.55,part.x-part.w/2);
        const oz=Math.min(maxZ,part.z+part.d/2)-Math.max(minZ,part.z-part.d/2);
        expect(ox>1e-6&&oz>1e-6,`${door.unit}/${door.kind}/${part.finish}`).toBe(false);
      }
    }
  });
  test('vertical jambs do not narrow the nominal 1.1 m door opening',()=>{
    for(const door of serviceEntrances()){
      const jambs=serviceParts().filter(p=>p.unit===door.unit&&p.role==='frame'&&p.finish==='frame'&&p.h>2&&p.w<.1&&Math.abs(p.z-door.z)<.15&&Math.abs(p.x-door.x)<.7);
      expect(jambs).toHaveLength(2);
      const [left,right]=jambs.sort((a,b)=>a.x-b.x);
      expect((right.x-right.w/2)-(left.x+left.w/2)).toBeCloseTo(door.width,6);
    }
  });
  test('canopies have adult clearance and signs sit ahead of the fascia',()=>{
    for(const part of serviceParts().filter(p=>p.role==='awning')){
      const halfHeight=Math.abs(Math.cos(part.rx??0))*part.h/2+Math.abs(Math.sin(part.rx??0))*part.d/2;
      expect(part.y-halfHeight).toBeGreaterThanOrEqual(2.65-1e-6);
    }
    for(const board of serviceParts().filter(p=>p.role==='sign-board'))expect(SERVICE_PLACE.front+.17).toBeGreaterThan(board.z+board.d/2);
  });
  test('sloping canvases do not hide the actual lettering from an adult eye-level approach',()=>{
    const material=new THREE.MeshBasicMaterial();
    const canopies=serviceParts().filter(p=>p.role==='awning').map(p=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(p.w,p.h,p.d),material);mesh.position.set(p.x,p.y,p.z);mesh.rotation.x=p.rx??0;mesh.updateMatrixWorld(true);return mesh;
    });
    for(const unit of SERVICE_PLACE.units){
      const origin=new THREE.Vector3(unit.x,1.75,9);
      for(let i=0;i<=8;i++){
        const target=new THREE.Vector3(unit.x+(i/8-.5)*(unit.width-.2)*.9,3.03,SERVICE_PLACE.front+.17);
        const ray=new THREE.Raycaster(origin,target.clone().sub(origin).normalize(),0,origin.distanceTo(target)-.001);
        expect(ray.intersectObjects(canopies).length,unit.id).toBe(0);
      }
    }
    for(const mesh of canopies)mesh.geometry.dispose();material.dispose();
  });
  test('planting excludes the forecourt, central walking axis, delivery lane and bench access',()=>{
    for(let x=-11;x<=11;x+=.4)for(let z=0;z<=4;z+=.4)expect(canPlantService(x,z,.2)).toBe(false);
    for(const bench of SERVICE_PLACE.benches)for(const z of [bench.z,bench.z+.8,bench.z+1.5])expect(canPlantService(bench.x,z,.2)).toBe(false);
    for(const tree of SERVICE_PLACE.trees)expect(canPlantService(tree.x,tree.z,.2)).toBe(true);
    for(const door of serviceEntrances())expect(canPlantService(door.x,door.z+door.normal*.7,.2)).toBe(false);
  });
  test('actual reusable geometry is finite, full-size and independent of any ground tile',()=>{
    const group=createServicePavilions(false);group.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(group);
    expect(bounds.min.x).toBeGreaterThan(-10);expect(bounds.max.x).toBeLessThan(10);
    expect(bounds.max.y).toBeCloseTo(4.05,4);expect(bounds.min.y).toBeGreaterThanOrEqual(-1e-6);
    expect(group.userData.entrances).toEqual(serviceEntrances());
    const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
    group.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;
      geometries.add(object.geometry);
      for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
      const vertices=object.geometry.getAttribute('position');for(let i=0;i<vertices.count;i++)for(const n of [vertices.getX(i),vertices.getY(i),vertices.getZ(i)])expect(Number.isFinite(n)).toBe(true);
    });
    for(const geo of geometries)geo.dispose();
    // Shared approved materials belong to the whole lab, not this isolated test.
  });
});
