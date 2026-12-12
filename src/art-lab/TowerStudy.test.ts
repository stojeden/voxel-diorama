import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {TOWER,canPlantTower,createBroadcastTower,createTowerStudy,towerEntrances,towerParts,towerPaving,towerProfiles} from './TowerStudy';

const boundsOf=(p:{x:number;y:number;z:number;w:number;h:number;d:number})=>new THREE.Box3(new THREE.Vector3(p.x-p.w/2,p.y-p.h/2,p.z-p.d/2),new THREE.Vector3(p.x+p.w/2,p.y+p.h/2,p.z+p.d/2));
const overlaps=(a:THREE.Box3,b:THREE.Box3)=>Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>1e-6&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>1e-6;

describe('B3 symbolic broadcast tower',()=>{
  test('service glazing has open frames, with no near-coplanar backing plate',()=>{
    const parts=towerParts(),panes=parts.filter(p=>p.name==='service-window');expect(panes).toHaveLength(2);
    for(const pane of panes)for(const frame of parts.filter(p=>p.name==='service-window-frame')){
      const x=Math.min(pane.x+pane.w/2,frame.x+frame.w/2)-Math.max(pane.x-pane.w/2,frame.x-frame.w/2);
      const y=Math.min(pane.y+pane.h/2,frame.y+frame.h/2)-Math.max(pane.y-pane.h/2,frame.y-frame.h/2);
      expect(x>1e-6&&y>1e-6).toBe(false);
    }
  });
  test('crown panes stop before mullions and rim bands instead of competing behind them',()=>{
    const tower=createBroadcastTower(),glass=tower.getObjectByName('Tower / pod-glass') as THREE.Mesh;
    const position=glass.geometry.getAttribute('position');expect(position.count).toBe(32*6);
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      expect(y).toBeGreaterThan(TOWER.pod.glassBottom+.065);expect(y).toBeLessThan(TOWER.pod.glassTop-.065);
      for(let j=0;j<32;j++){
        const a=j/32*Math.PI*2;expect(Math.hypot(x-Math.sin(a)*6.32,z-Math.cos(a)*6.32)).toBeGreaterThan(.035);
      }
    }
    const mullions=tower.children.filter(o=>o.name==='Tower / crown mullion') as THREE.Mesh[];
    expect(mullions).toHaveLength(32);expect(mullions.every(o=>!o.castShadow)).toBe(true);
    expect((tower.getObjectByName('Tower / pod-upper') as THREE.Mesh).castShadow).toBe(true);
  });
  test('actual shaft and crown form a slender human-scaled landmark',()=>{
    const tower=createBroadcastTower();tower.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(tower),shaft=new THREE.Box3().setFromObject(tower.getObjectByName('Tower / shaft')!);
    expect(bounds.max.y).toBeCloseTo(TOWER.height,4);expect(bounds.min.y).toBeGreaterThan(-.1);
    expect(shaft.max.y-shaft.min.y).toBeGreaterThan(40);
    expect((shaft.max.y-shaft.min.y)/(shaft.max.x-shaft.min.x)).toBeGreaterThan(9);
    const glass=new THREE.Box3().setFromObject(tower.getObjectByName('Tower / pod-glass')!);
    expect(glass.min.y).toBeGreaterThan(40);expect(glass.max.x-glass.min.x).toBeGreaterThan(12);
  });
  test('glazed crown is the first visible shell along radial views, not hidden inside a sphere',()=>{
    const tower=createBroadcastTower();tower.updateMatrixWorld(true);
    const glass=tower.getObjectByName('Tower / pod-glass')!,bounds=new THREE.Box3().setFromObject(glass),y=(bounds.min.y+bounds.max.y)/2;
    let visible=0;
    for(let i=0;i<24;i++){
      const angle=(i+.37)/24*Math.PI*2,origin=new THREE.Vector3(Math.sin(angle)*14,y,Math.cos(angle)*14);
      const ray=new THREE.Raycaster(origin,new THREE.Vector3(-origin.x,0,-origin.z).normalize(),0,20),hits=ray.intersectObject(tower,true);
      expect(hits.length).toBeGreaterThan(0);if(hits[0].object===glass)visible++;
    }
    // Thin mullions may legitimately interrupt the glass; an opaque enclosing pod may not.
    expect(visible).toBeGreaterThanOrEqual(20);
  });
  test('lathed crown bands join at their actual profile endpoints and connect shaft to aerial',()=>{
    const profiles=towerProfiles();expect(profiles).toHaveLength(3);
    for(let i=1;i<profiles.length;i++)expect(profiles[i-1].points[profiles[i-1].points.length-1]).toEqual(profiles[i].points[0]);
    const tower=createBroadcastTower();tower.updateMatrixWorld(true);
    const shaft=new THREE.Box3().setFromObject(tower.getObjectByName('Tower / shaft')!),lower=new THREE.Box3().setFromObject(tower.getObjectByName('Tower / pod-lower')!),upper=new THREE.Box3().setFromObject(tower.getObjectByName('Tower / pod-upper')!);
    expect(shaft.max.y).toBeGreaterThan(lower.min.y);
    const carrier=tower.getObjectByName('Tower / aerial lattice')!;expect(carrier).toBeDefined();
    const carrierBounds=new THREE.Box3().setFromObject(carrier);
    expect(carrierBounds.min.y).toBeLessThanOrEqual(upper.max.y+.001);expect(carrierBounds.min.y).toBeGreaterThan(upper.max.y-.05);
    // Three actual full-height legs span the complete lattice, rather than a
    // detached decorative box that merely has the same overall dimensions.
    const rods=carrier.children.map(o=>new THREE.Box3().setFromObject(o)),legs=rods.filter(b=>b.max.y-b.min.y>7.9);
    expect(legs).toHaveLength(3);
    for(const leg of legs){expect(leg.min.y).toBeLessThanOrEqual(upper.max.y+.001);expect(leg.max.y).toBeGreaterThan(59.99);}
    const aerials=tower.children.filter(o=>o.name==='Tower / aerial').map(o=>new THREE.Box3().setFromObject(o)).sort((a,b)=>a.min.y-b.min.y);
    expect(aerials).toHaveLength(3);expect(aerials[0].min.y).toBeCloseTo(60,5);
    expect(carrierBounds.max.y).toBeGreaterThanOrEqual(aerials[0].min.y);expect(carrierBounds.max.y).toBeLessThan(aerials[0].min.y+.05);
    expect(rods.some(b=>b.intersectsBox(aerials[0]))).toBe(true);
    for(let i=1;i<aerials.length;i++)expect(aerials[i].min.y).toBeCloseTo(aerials[i-1].max.y,5);
  });
  test('human-sized entrances meet rendered paving and their full-body approaches stay clear',()=>{
    const parts=towerParts(),paving=towerPaving().map(boundsOf);expect(towerEntrances()).toHaveLength(2);
    for(const e of towerEntrances()){
      const door=parts.find(p=>p.name===`${e.id}-door`)!;expect(door).toBeDefined();
      expect(door.w).toBeGreaterThan(1.2);expect(door.h).toBeGreaterThan(2.3);expect(door.y-door.h/2).toBeCloseTo(e.y,6);
      expect(paving.some(b=>e.x>=b.min.x&&e.x<=b.max.x&&e.z>=b.min.z&&e.z<=b.max.z&&Math.abs(b.max.y-e.y)<1e-6)).toBe(true);
      const approach=new THREE.Box3(new THREE.Vector3(e.x-.3,e.y,e.z+.2),new THREE.Vector3(e.x+.3,e.y+1.75,e.z+3));
      for(const p of parts.filter(p=>['entry-post','fence-post','fence-rail','gate-post','bench-seat','bench-back'].includes(p.name)))expect(overlaps(approach,boundsOf(p)),`${e.id}/${p.name}`).toBe(false);
    }
    const canopy=boundsOf(parts.find(p=>p.name==='entry-canopy')!),door=boundsOf(parts.find(p=>p.name==='tower-door')!);expect(canopy.min.y-door.max.y).toBeGreaterThan(.3);
  });
  test('paved routes reach both bench pads and the service gate has a real open driving corridor',()=>{
    const paving=towerPaving().map(boundsOf),reached=new Set([0]);let changed=true;
    while(changed){changed=false;for(let i=0;i<paving.length;i++)if(!reached.has(i)&&[...reached].some(j=>{
      const a=paving[i],b=paving[j];return Math.min(a.max.x,b.max.x)>=Math.max(a.min.x,b.min.x)-1e-6&&Math.min(a.max.z,b.max.z)>=Math.max(a.min.z,b.min.z)-1e-6;
    })){reached.add(i);changed=true;}}
    expect(reached.size).toBe(paving.length);
    const gate=new THREE.Box3(new THREE.Vector3(TOWER.gate.x-1.5,0,TOWER.gate.z-1),new THREE.Vector3(TOWER.gate.x+1.5,3,TOWER.gate.z+1));
    for(const p of towerParts().filter(p=>p.name.startsWith('fence')||p.name==='gate-post'))expect(overlaps(gate,boundsOf(p)),p.name).toBe(false);
    expect(paving.some(p=>p.min.x<=gate.min.x&&p.max.x>=gate.max.x&&p.min.z<=gate.min.z&&p.max.z>=gate.max.z)).toBe(true);
  });
  test('people stand on paving and planting stays outside walking and service footprints',()=>{
    const study=createTowerStudy();study.group.updateMatrixWorld(true);const paving=towerPaving().map(boundsOf),people=study.group.getObjectByName('Tower / ludzie')!;
    expect(people.children).toHaveLength(3);
    for(const person of people.children){const b=new THREE.Box3().setFromObject(person),under=paving.filter(p=>person.position.x>=p.min.x&&person.position.x<=p.max.x&&person.position.z>=p.min.z&&person.position.z<=p.max.z);expect(under.length).toBeGreaterThan(0);expect(b.min.y).toBeCloseTo(Math.max(...under.map(p=>p.max.y)),5);expect(b.max.y-b.min.y).toBeCloseTo(1.75,4);}
    for(const p of towerPaving())expect(canPlantTower(p.x,p.z,.3)).toBe(false);
    let plants=0;study.group.traverse(o=>{if(o.userData.planting)for(const p of o.userData.planting as {x:number;z:number;radius:number}[]){plants++;const b=new THREE.Box3(new THREE.Vector3(p.x-p.radius,0,p.z-p.radius),new THREE.Vector3(p.x+p.radius,1,p.z+p.radius));for(const walk of paving)expect(overlaps(b,walk)).toBe(false);}});expect(plants).toBeGreaterThan(0);
  });
  test('obstruction lights use emissive geometry attached to the crown or aerial, not extra lights',()=>{
    const tower=createBroadcastTower();tower.updateMatrixWorld(true);const lights=tower.getObjectByName('Tower / obstruction lights')!;
    expect(lights.children).toHaveLength(5);let pointLights=0;tower.traverse(o=>{if(o instanceof THREE.PointLight)pointLights++;});expect(pointLights).toBe(0);
    const material=tower.userData.beaconMaterial as THREE.MeshStandardMaterial;expect(material.emissive.getHex()).not.toBe(0);expect(material.emissiveIntensity).toBeGreaterThan(0);
    const supports=tower.children.filter(o=>o instanceof THREE.Mesh&&(o.name==='Tower / aerial'||o.geometry instanceof THREE.TorusGeometry)) as THREE.Mesh[];
    for(const light of lights.children){
      const b=new THREE.Box3().setFromObject(light);expect(b.min.y).toBeGreaterThan(TOWER.pod.glassBottom);expect(b.max.y).toBeLessThan(TOWER.height+.2);expect(Math.hypot(light.position.x,light.position.z)).toBeLessThan(TOWER.pod.radius+.2);
      const beaconRadius=(b.max.y-b.min.y)/2;
      expect(supports.some(s=>{
        if(s.geometry instanceof THREE.TorusGeometry){const p=s.geometry.parameters,r=Math.hypot(light.position.x-s.position.x,light.position.z-s.position.z);return Math.hypot(r-p.radius,light.position.y-s.position.y)<=p.tube+beaconRadius+.001;}
        return new THREE.Box3().setFromObject(s).distanceToPoint(light.position)<=beaconRadius+.001;
      })).toBe(true);
    }
    const highest=lights.children.reduce((a,b)=>a.position.y>b.position.y?a:b),ray=new THREE.Raycaster(new THREE.Vector3(0,TOWER.height+2,0),new THREE.Vector3(0,-1,0),0,4);
    expect(ray.intersectObject(tower,true)[0].object).toBe(highest);
    const radial=new THREE.Raycaster(new THREE.Vector3(2,highest.position.y,0),new THREE.Vector3(-1,0,0),0,3);
    expect(radial.intersectObject(tower,true)[0].object).toBe(highest);
    const study=createTowerStudy();study.update(2);expect(Number.isFinite((study.group.children.find(o=>o.name==='B3 / wieża Miasta do osadzenia')!.userData.beaconMaterial as THREE.MeshStandardMaterial).emissiveIntensity)).toBe(true);
  });
  test('reusable tower has no terrain and every rendered position and normal remains finite',()=>{
    const tower=createBroadcastTower();tower.updateMatrixWorld(true);expect(tower.getObjectByName('Tower / shaft')).toBeDefined();
    const reusable=new THREE.Box3().setFromObject(tower);expect(reusable.min.y).toBeGreaterThan(-.1);expect(reusable.getSize(new THREE.Vector3()).z).toBeLessThan(30);
    const study=createTowerStudy();study.group.updateMatrixWorld(true);const b=study.getBounds();expect(b.getSize(new THREE.Vector3()).x).toBeCloseTo(TOWER.tile.w,4);
    study.group.traverse(o=>{if(o instanceof THREE.Mesh)for(const name of ['position','normal']){const a=o.geometry.getAttribute(name);expect(a).toBeDefined();for(let i=0;i<a.count;i++)expect(Number.isFinite(a.getX(i)+a.getY(i)+a.getZ(i)),`${o.name}/${name}`).toBe(true);}});
    expect(study.getStreetView().p.every(Number.isFinite)).toBe(true);expect(study.getCrownView().p.every(Number.isFinite)).toBe(true);
  });
  test('default tower is sign-free and creates no canvas textures',()=>{
    expect(towerParts().some(p=>p.name.includes('sign'))).toBe(false);
    // Running the default factory in Node also guards against reintroducing
    // a hidden document/canvas dependency merely to draw a label.
    const study=createTowerStudy();
    study.group.traverse(o=>{
      expect(o.name.toLowerCase().includes('sign')).toBe(false);
      if(o instanceof THREE.Mesh)for(const material of Array.isArray(o.material)?o.material:[o.material]){
        for(const value of Object.values(material))expect(value instanceof THREE.CanvasTexture).toBe(false);
      }
    });
  });
});

