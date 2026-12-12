import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {getArtMaterials} from './ArtMaterials';
import {NIGHT_SHOP,createNightShop,createNightShopStudy,nightShopEntrances,nightShopParts,nightShopWalkPaths} from './NightShopStudy';

const bounds=(p:{x:number;y:number;z:number;w:number;h:number;d:number})=>new THREE.Box3(new THREE.Vector3(p.x-p.w/2,p.y-p.h/2,p.z-p.d/2),new THREE.Vector3(p.x+p.w/2,p.y+p.h/2,p.z+p.d/2));
const overlaps=(a:THREE.Box3,b:THREE.Box3)=>['x','y','z'].every(axis=>{const k=axis as 'x'|'y'|'z';return Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>1e-6;});

describe('B3 ĆMA night shop',()=>{
  test('roof coping is an open perimeter, not a near-coplanar second roof plate',()=>{
    const parts=nightShopParts(),coping=parts.filter(p=>p.name==='roof-coping');expect(coping).toHaveLength(4);
    for(const p of coping)expect(Math.abs(p.x)>3||Math.abs(p.z)>2).toBe(true);
    expect(coping.some(p=>Math.abs(p.x)<1&&Math.abs(p.z)<1)).toBe(false);
    const shop=createNightShop(false),emblem=shop.getObjectByName('ĆMA / moth emblem')!;
    emblem.traverse(o=>{if(o instanceof THREE.Mesh)expect((o.material as THREE.MeshStandardMaterial).polygonOffset).toBe(true);});
  });
  test('both human-scale entrances are genuine wall openings with grounded doors',()=>{
    expect(NIGHT_SHOP.name).toBe('ĆMA');
    expect((NIGHT_SHOP.width-2*NIGHT_SHOP.wallThickness)*(NIGHT_SHOP.depth-2*NIGHT_SHOP.wallThickness)).toBeGreaterThan(40);
    const parts=nightShopParts(),walls=parts.filter(p=>p.role==='wall');
    expect(nightShopEntrances()).toHaveLength(2);
    for(const e of nightShopEntrances()){
      expect(e.width).toBeGreaterThanOrEqual(1.1);expect(e.height).toBeGreaterThanOrEqual(2.35);
      const aperture=new THREE.Box3(new THREE.Vector3(e.x-e.width/2,e.bottom,e.z-.2),new THREE.Vector3(e.x+e.width/2,e.bottom+e.height,e.z+.2));
      for(const wall of walls)expect(overlaps(aperture,bounds(wall)),`${e.id}/${wall.name}`).toBe(false);
      const door=parts.find(p=>p.name===(e.id==='customer'?'customer-door-glass':'delivery-door'))!;
      expect(door).toBeDefined();expect(door.y-door.h/2).toBeCloseTo(e.bottom,6);expect(door.h).toBeCloseTo(e.height,6);expect(door.w).toBeCloseTo(e.width,6);
    }
  });
  test('display panes have matching apertures, not solid walls behind the glazing',()=>{
    const parts=nightShopParts(),panes=parts.filter(p=>p.name==='display-glass'||p.name==='right-glass'),walls=parts.filter(p=>p.role==='wall');
    expect(panes).toHaveLength(3);
    for(const pane of panes){
      const aperture=bounds(pane);if(pane.name==='right-glass'){aperture.min.x=3.75;aperture.max.x=4.1;}else{aperture.min.z=2.75;aperture.max.z=3.1;}
      for(const wall of walls)expect(overlaps(aperture,bounds(wall)),`${pane.name}/${wall.name}`).toBe(false);
    }
  });
  test('canopy stays below the complete sign and above an adult',()=>{
    const parts=nightShopParts(),canopy=parts.filter(p=>p.role==='canopy'||p.name==='canopy-front-edge'),sign=NIGHT_SHOP.sign;
    expect(canopy.length).toBeGreaterThan(0);
    expect(Math.min(...canopy.map(p=>p.y-p.h/2))-NIGHT_SHOP.floorY).toBeGreaterThan(2.4);
    expect(Math.max(...canopy.map(p=>p.y+p.h/2))).toBeLessThan(sign.y-sign.h/2-.05);
    const fascia=bounds(parts.find(p=>p.name==='sign-fascia')!);
    expect(sign.y-sign.h/2).toBeGreaterThan(fascia.min.y);expect(sign.y+sign.h/2).toBeLessThan(fascia.max.y);
    expect(sign.z).toBeGreaterThan(fascia.max.z);
  });
  test('alcohol, tobacco and snacks sit on shelves and remain inside the shop',()=>{
    const parts=nightShopParts();
    for(const name of ['alcohol-bottle','tobacco-pack','snack-packet']){
      const goods=parts.filter(p=>p.name===name),shelfName=name==='alcohol-bottle'?'alcohol-shelf':name==='tobacco-pack'?'tobacco-shelf':'snack-shelf';
      expect(goods.length).toBeGreaterThan(10);
      for(const good of goods){
        const b=bounds(good);expect(b.min.x).toBeGreaterThan(-NIGHT_SHOP.width/2+NIGHT_SHOP.wallThickness);expect(b.max.x).toBeLessThan(NIGHT_SHOP.width/2-NIGHT_SHOP.wallThickness);expect(b.min.z).toBeGreaterThan(NIGHT_SHOP.rear+NIGHT_SHOP.wallThickness);expect(b.max.z).toBeLessThan(NIGHT_SHOP.front-NIGHT_SHOP.wallThickness);
        expect(parts.filter(p=>p.name===shelfName).some(p=>{const shelf=bounds(p);return Math.abs(b.min.y-shelf.max.y)<1e-6&&b.min.x>=shelf.min.x&&b.max.x<=shelf.max.x&&b.min.z>=shelf.min.z&&b.max.z<=shelf.max.z;}),name).toBe(true);
      }
    }
  });
  test('seller and customers stand on real surfaces clear of the counter and stock',()=>{
    const study=createNightShopStudy(false);study.group.updateMatrixWorld(true);const people=study.group.getObjectByName('ĆMA / people')!;
    const obstacles=nightShopParts().filter(p=>p.role==='wall'||p.role==='furniture'||p.role==='goods').map(p=>({name:p.name,b:bounds(p)}));
    const surfaces=[bounds(nightShopParts().find(p=>p.name==='shop-floor')!),...study.group.children.filter(p=>['ĆMA / forecourt','ĆMA / rear service path','ĆMA / side access'].includes(p.name)).map(p=>new THREE.Box3().setFromObject(p))];
    expect(people.children).toHaveLength(3);
    for(const person of people.children){
      const b=new THREE.Box3().setFromObject(person);expect(b.max.y-b.min.y).toBeCloseTo(1.75,5);
      const under=surfaces.filter(s=>s.min.x<=b.min.x&&s.max.x>=b.max.x&&s.min.z<=b.min.z&&s.max.z>=b.max.z);expect(under.length).toBeGreaterThan(0);expect(b.min.y).toBeCloseTo(Math.max(...under.map(s=>s.max.y)),5);
      for(const obstacle of obstacles)expect(overlaps(b,obstacle.b),`${person.name}/${obstacle.name}`).toBe(false);
    }
    const seller=people.children.find(p=>p.position.x===NIGHT_SHOP.seller.x&&p.position.z===NIGHT_SHOP.seller.z)!;
    expect(seller).toBeDefined();expect(seller.position.z).toBeLessThan(NIGHT_SHOP.counter.z-NIGHT_SHOP.counter.d/2);
  });
  test('planting leaves the building, paved forecourt and rear delivery lane clear',()=>{
    const study=createNightShopStudy(false);study.group.updateMatrixWorld(true);
    const paved=study.group.children.filter(p=>['ĆMA / forecourt','ĆMA / rear service path','ĆMA / side access'].includes(p.name)).map(p=>new THREE.Box3().setFromObject(p));
    let plants=0;study.group.traverse(o=>{if(!o.userData.planting)return;for(const p of o.userData.planting as {x:number;z:number;radius:number}[]){plants++;const b=new THREE.Box3(new THREE.Vector3(p.x-p.radius,.12,p.z-p.radius),new THREE.Vector3(p.x+p.radius,1,p.z+p.radius));for(const patch of paved){const raised=patch.clone();raised.max.y=1;expect(overlaps(b,raised)).toBe(false);}}});
    expect(plants).toBeGreaterThan(0);
  });
  test('the full declared stock-access width clears walls, furniture and goods through both doors',()=>{
    const obstacles=nightShopParts().filter(p=>p.role==='wall'||p.role==='furniture'||p.role==='goods').map(p=>({name:p.name,b:bounds(p)}));
    const paths=nightShopWalkPaths();expect(paths.length).toBeGreaterThan(0);
    for(const path of paths){
      expect(path.width).toBeGreaterThanOrEqual(1);
      for(let i=1;i<path.points.length;i++){
        const a=path.points[i-1],b=path.points[i];
        for(let j=0;j<=40;j++){
          const x=THREE.MathUtils.lerp(a[0],b[0],j/40),z=THREE.MathUtils.lerp(a[1],b[1],j/40),r=path.width/2;
          const body=new THREE.Box3(new THREE.Vector3(x-r,NIGHT_SHOP.floorY+.01,z-r),new THREE.Vector3(x+r,NIGHT_SHOP.floorY+1.75,z+r));
          for(const obstacle of obstacles)expect(overlaps(body,obstacle.b),`${path.id} ${x},${z}/${obstacle.name}`).toBe(false);
        }
      }
    }
  });
  test('night lighting stays local, uses one non-shadow light and finite reusable geometry',()=>{
    const shared=getArtMaterials(),before=Object.values(shared).map(m=>({color:m.color.getHex(),emissive:m.emissive.getHex(),intensity:m.emissiveIntensity}));
    const study=createNightShopStudy(false),shop=study.group.getObjectByName('B3 / ĆMA do osadzenia')!,light=shop.userData.nightLight as THREE.PointLight,lamp=shop.userData.lampMaterial as THREE.MeshStandardMaterial;
    const day={light:light.intensity,lamp:lamp.emissiveIntensity};study.setNight(true);expect(light.intensity).toBeGreaterThan(day.light);expect(lamp.emissiveIntensity).toBeGreaterThan(day.lamp);study.setNight(false);expect(light.intensity).toBe(day.light);expect(lamp.emissiveIntensity).toBe(day.lamp);
    expect(Object.values(shared).map(m=>({color:m.color.getHex(),emissive:m.emissive.getHex(),intensity:m.emissiveIntensity}))).toEqual(before);
    let lights=0;shop.traverse(o=>{if(o instanceof THREE.PointLight){lights++;expect(o.castShadow).toBe(false);}if(o instanceof THREE.Mesh){for(const name of ['position','normal']){const a=o.geometry.getAttribute(name);expect(a).toBeDefined();for(let i=0;i<a.count;i++)expect(Number.isFinite(a.getX(i)+a.getY(i)+a.getZ(i))).toBe(true);}}});expect(lights).toBe(1);
    expect(shop.getObjectByName('ĆMA / moth emblem')).toBeDefined();
    const reusable=createNightShop(false);expect(reusable.children.some(p=>p.name.includes('forecourt'))).toBe(false);
  });
});
