import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {PAVILION,createPavilion,createPavilionStudy,pavilionEntrances,pavilionParts,pavilionPaving,pavilionWalkPaths,pavilionRoofGeometry} from './PavilionStudy';

const bounds=(p:{x:number;y:number;z:number;w:number;h:number;d:number;rx?:number})=>{
  const box=new THREE.Box3(new THREE.Vector3(-p.w/2,-p.h/2,-p.d/2),new THREE.Vector3(p.w/2,p.h/2,p.d/2));
  return box.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y,p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx??0,0,0)),new THREE.Vector3(1,1,1)));
};
const overlap=(a:THREE.Box3,b:THREE.Box3)=>['x','y','z'].every(axis=>{const k=axis as 'x'|'y'|'z';return Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>1e-6;});
const coversXZ=(a:THREE.Box3,b:THREE.Box3)=>a.min.x<=b.min.x+1e-6&&a.max.x>=b.max.x-1e-6&&a.min.z<=b.min.z+1e-6&&a.max.z>=b.max.z-1e-6;

describe('B3 all-in-one clinic and service pavilion',()=>{
  test('roof caps have one visible surface owner rather than two close full roof plates',()=>{
    const parts=pavilionParts(),base=parts.find(p=>p.name==='club-roof')!,cap=parts.find(p=>p.name==='club-roof-coping')!;
    expect(base.surface).toBe('without-top');expect(cap.surface).toBe('coping');
    const lower=pavilionRoofGeometry('without-top'),upper=pavilionRoofGeometry('coping');
    expect([...Array(lower.getAttribute('normal').count).keys()].some(i=>lower.getAttribute('normal').getY(i)>.5)).toBe(false);
    const p=upper.getAttribute('position'),n=upper.getAttribute('normal');let underside=0;
    for(let i=0;i<p.count;i+=3)if(n.getY(i)<-.5){
      underside++;const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
      expect(Math.abs(x)>base.w/cap.w/2-1e-7||Math.abs(z)>base.d/cap.d/2-1e-7).toBe(true);
    }
    expect(underside).toBe(8);
    const retail=bounds(parts.find(p=>p.name==='retail-roof')!),trim=bounds(parts.find(p=>p.name==='retail-roof-front-trim')!);
    expect(retail.max.z).toBeCloseTo(trim.min.z,6);expect(overlap(retail,trim)).toBe(false);
    const model=createPavilion(false);expect(model.getObjectByName('Pawilon / concrete/without-top')).toBeDefined();expect(model.getObjectByName('Pawilon / pale/coping')).toBeDefined();
    lower.dispose();upper.dispose();
  });
  test('eight functions have real human-scale entrances with wall apertures',()=>{
    const parts=pavilionParts(),walls=parts.filter(p=>p.role==='wall'),entrances=pavilionEntrances();
    expect(new Set(entrances.map(e=>e.unit))).toEqual(new Set(['clinic','club','pharmacy','produce','kiosk','german','milkbar','toys']));
    for(const e of entrances){
      expect(e.width).toBeGreaterThanOrEqual(1.2);expect(e.height).toBeGreaterThanOrEqual(2.35);
      const aperture=new THREE.Box3(new THREE.Vector3(e.x-e.width/2,e.bottom,e.z-.2),new THREE.Vector3(e.x+e.width/2,e.bottom+e.height,e.z+.2));
      for(const wall of walls)expect(overlap(aperture,bounds(wall)),`${e.id}/${wall.name}/${wall.unit}`).toBe(false);
      const door=parts.find(p=>p.unit===e.unit&&p.name===(e.kind==='delivery'?'rear-door':'front-door'))!;
      expect(door).toBeDefined();expect(door.y-door.h/2).toBeCloseTo(e.bottom,6);expect(door.h).toBeCloseTo(e.height,6);expect(door.w).toBeCloseTo(e.width,6);
    }
  });
  test('clinic access is flush and every declared approach has full unobstructed width',()=>{
    const parts=pavilionParts(),paths=pavilionWalkPaths(),walls=parts.filter(p=>['wall','support','furniture','goods','stair'].includes(p.role));
    const paving=pavilionPaving().map(bounds),clinic=pavilionEntrances().find(e=>e.id==='clinic-front')!;
    expect(clinic.level).toBe(0);expect(clinic.bottom).toBeCloseTo(PAVILION.floorY,6);
    expect(paving.some(p=>p.min.x<=clinic.x-.8&&p.max.x>=clinic.x+.8&&p.min.z<=clinic.z&&p.max.z>=clinic.z+.8&&Math.abs(p.max.y-clinic.bottom)<1e-6)).toBe(true);
    expect(paths).toHaveLength(pavilionEntrances().filter(e=>e.level===0).length);
    for(const path of paths){
      expect(path.width).toBeGreaterThanOrEqual(1);
      for(let i=1;i<path.points.length;i++)for(let sample=0;sample<=20;sample++){
        const a=path.points[i-1],b=path.points[i],x=THREE.MathUtils.lerp(a[0],b[0],sample/20),z=THREE.MathUtils.lerp(a[1],b[1],sample/20),r=path.width/2;
        const person=new THREE.Box3(new THREE.Vector3(x-r,PAVILION.floorY+.01,z-r),new THREE.Vector3(x+r,PAVILION.floorY+1.9,z+r));
        for(const obstacle of walls)expect(overlap(person,bounds(obstacle)),`${path.id}/${obstacle.name}/${obstacle.unit}`).toBe(false);
      }
    }
  });
  test('upper club stairs meet the gallery and actual club door without a railing across the exit',()=>{
    const parts=pavilionParts(),s=PAVILION.stairs,steps=parts.filter(p=>p.name==='stair-tread').map(bounds).sort((a,b)=>a.max.y-b.max.y),gallery=bounds(parts.find(p=>p.name==='gallery-slab')!);
    expect(steps).toHaveLength(s.count);expect(s.rise).toBeGreaterThan(.1);expect(s.rise).toBeLessThanOrEqual(.2);expect(s.tread).toBeGreaterThanOrEqual(.28);
    for(let i=0;i<steps.length;i++){
      expect(steps[i].min.y).toBeCloseTo(PAVILION.floorY,6);
      expect(steps[i].max.y-(i?steps[i-1].max.y:PAVILION.floorY)).toBeCloseTo(s.rise,6);
      expect(steps[i].max.z-steps[i].min.z).toBeCloseTo(s.tread,6);
      if(i)expect(steps[i].max.z).toBeCloseTo(steps[i-1].min.z,6);
    }
    const handrails=parts.filter(p=>p.name==='stair-handrail'),posts=parts.filter(p=>p.name==='stair-post');
    expect(handrails).toHaveLength(2);expect(posts).toHaveLength(s.count*2);
    for(const post of posts){
      const step=steps.find(b=>post.z>b.min.z&&post.z<b.max.z)!,rail=handrails.find(p=>Math.abs(p.x-post.x)<1e-6)!;
      expect(post.y-post.h/2).toBeCloseTo(step.max.y,6);
      const angle=rail.rx!,railCentreY=rail.y-(post.z-rail.z)*Math.tan(angle),underside=railCentreY-rail.h/(2*Math.cos(angle)),penetration=post.y+post.h/2-underside;
      expect(penetration).toBeGreaterThanOrEqual(-1e-6);expect(penetration).toBeLessThan(.012);
    }
    const last=steps[steps.length-1];expect(last.min.z).toBeCloseTo(gallery.max.z,6);expect(last.max.y).toBeCloseTo(gallery.max.y,6);expect(gallery.min.x).toBeLessThanOrEqual(last.min.x+1e-6);expect(gallery.max.x).toBeGreaterThan(last.max.x);
    const exit=new THREE.Box3(new THREE.Vector3(s.x-.9,gallery.max.y+.01,gallery.max.z-.4),new THREE.Vector3(s.x+.9,gallery.max.y+2,gallery.max.z+.4));
    for(const rail of parts.filter(p=>p.role==='railing'))expect(overlap(exit,bounds(rail)),rail.name).toBe(false);
    const club=pavilionEntrances().find(e=>e.unit==='club')!;
    expect(club.bottom).toBeCloseTo(gallery.max.y,6);expect(club.z).toBeCloseTo(gallery.min.z,6);
    expect(club.x-club.width/2).toBeGreaterThan(gallery.min.x);expect(club.x+club.width/2).toBeLessThan(gallery.max.x);
    const footpath=new THREE.Box3(new THREE.Vector3(s.x+.1,gallery.max.y+.01,4.6),new THREE.Vector3(club.x+.5,gallery.max.y+1.9,5.6));
    for(const obstacle of parts.filter(p=>['wall','railing','furniture'].includes(p.role)))expect(overlap(footpath,bounds(obstacle)),obstacle.name).toBe(false);
    const columns=parts.filter(p=>p.name==='gallery-column');expect(columns.length).toBeGreaterThan(1);
    for(const column of columns){const b=bounds(column);expect(b.min.y).toBeCloseTo(PAVILION.floorY,6);expect(b.max.y).toBeCloseTo(gallery.min.y,6);}
  });
  test('single-owner floors and roofs meet at the wing boundary without a roof gap',()=>{
    const parts=pavilionParts(),floor=bounds(parts.find(p=>p.name==='retail-floor')!),roof=bounds(parts.find(p=>p.name==='retail-roof')!),upper=bounds(parts.find(p=>p.name==='upper-floor')!),clubRoof=bounds(parts.find(p=>p.name==='club-roof')!);
    expect(roof.min.x).toBeLessThanOrEqual(floor.min.x+1e-6);expect(roof.max.x).toBeGreaterThanOrEqual(floor.max.x-1e-6);expect(roof.min.z).toBeLessThan(floor.min.z);expect(roof.max.z).toBeGreaterThan(floor.max.z);
    expect(upper.max.x).toBeCloseTo(floor.min.x,6);expect(overlap(upper,roof)).toBe(false);expect(overlap(clubRoof,roof)).toBe(false);
    const party=parts.filter(p=>p.name==='party-wall');expect(party).toHaveLength(PAVILION.units.length);
    expect(new Set(party.map(p=>p.x)).size).toBe(party.length);
    const canopy=bounds(parts.find(p=>p.name==='retail-canopy')!);expect(canopy.min.y-PAVILION.floorY).toBeGreaterThan(2.4);
    for(const sign of parts.filter(p=>p.role==='sign'))expect(bounds(sign).min.y).toBeGreaterThan(canopy.max.y+.05+(sign.unit==='club'?3.6:0));
  });
  test('every exposed gallery edge is guarded except the intentional stair arrival',()=>{
    const parts=pavilionParts(),gallery=bounds(parts.find(p=>p.name==='gallery-slab')!),top=gallery.max.y;
    const rails=parts.filter(p=>p.role==='railing'&&!p.name.startsWith('stair-')).map(p=>({p,b:bounds(p)}));
    const guarded=(x:number,z:number)=>rails.some(({b})=>b.min.y>=top+.9&&b.max.y>=top+1&&x>=b.min.x-.001&&x<=b.max.x+.001&&z>=b.min.z-.001&&z<=b.max.z+.001);
    // Sample the real guard centre-lines along the full exposed perimeter.
    // The rear of the gallery beside the building itself is protected by walls.
    for(let x=gallery.min.x+.07;x<=-23.001;x+=.1)expect(guarded(x,gallery.min.z+.035),`rear edge ${x}`).toBe(true);
    for(let z=gallery.min.z+.07;z<=gallery.max.z-.07;z+=.1){
      expect(guarded(gallery.min.x+.07,z),`west edge ${z}`).toBe(true);
      expect(guarded(gallery.max.x-.07,z),`east edge ${z}`).toBe(true);
    }
    const stairRight=PAVILION.stairs.x+PAVILION.stairs.width/2;
    for(let x=stairRight+.1;x<=gallery.max.x-.07;x+=.1)expect(guarded(x,gallery.max.z-.07),`front edge ${x}`).toBe(true);
    const arrival=new THREE.Box3(new THREE.Vector3(PAVILION.stairs.x-.9,top+.01,gallery.max.z-.4),new THREE.Vector3(PAVILION.stairs.x+.9,top+2,gallery.max.z+.4));
    for(const {p,b}of rails)expect(overlap(arrival,b),p.name).toBe(false);
    const returns=parts.filter(p=>p.name==='gallery-return-post');expect(returns.length).toBeGreaterThan(2);
    for(const post of returns)expect(bounds(post).min.y).toBeCloseTo(top,6);
    const rail=bounds(parts.find(p=>p.name==='gallery-return-rail')!);
    expect(rail.max.x).toBeGreaterThanOrEqual(PAVILION.clinic.minX);
    expect(rail.min.z).toBeCloseTo(PAVILION.front,6);
  });
  test('stock sits on the corresponding furniture and remains inside its retail bay',()=>{
    const parts=pavilionParts();
    for(const [name,support]of [['medicine-box','stock-shelf'],['newspaper','stock-shelf'],['toy-box','stock-shelf'],['detergent-bottle','stock-shelf'],['produce-crate','stock-shelf'],['produce-fruit','produce-crate'],['outdoor-fruit','outdoor-crate'],['teddy-body','counter-top']] as const){
      const stock=parts.filter(p=>p.name===name);expect(stock.length,name).toBeGreaterThan(0);
      for(const p of stock){const b=bounds(p),u=PAVILION.units.find(u=>u.id===p.unit)!;
        expect(b.min.x).toBeGreaterThan(u.x-u.width/2+.09);expect(b.max.x).toBeLessThan(u.x+u.width/2-.09);
        expect(parts.filter(s=>s.unit===p.unit&&s.name===support).some(s=>{const sb=bounds(s);return Math.abs(b.min.y-sb.max.y)<1e-6&&coversXZ(sb,b);}),`${p.unit}/${p.name}`).toBe(true);
      }
    }
  });
  test('adults stand on actual slabs without entering counters or structural elements',()=>{
    const study=createPavilionStudy(false);study.group.updateMatrixWorld(true);const people=study.group.getObjectByName('Pawilon / people')!;
    const parts=pavilionParts(),surfaces=parts.filter(p=>p.role==='floor').map(bounds).concat(pavilionPaving().map(bounds));
    expect(people.children.length).toBeGreaterThanOrEqual(3);
    for(const person of people.children){const b=new THREE.Box3().setFromObject(person);expect(b.max.y-b.min.y).toBeCloseTo(1.75,5);
      const under=surfaces.filter(s=>coversXZ(s,b)&&s.max.y<=b.min.y+1e-5);expect(under.length).toBeGreaterThan(0);expect(Math.max(...under.map(s=>s.max.y))).toBeCloseTo(b.min.y,5);
      for(const obstacle of parts.filter(p=>['wall','furniture','support','goods','railing'].includes(p.role)))expect(overlap(b,bounds(obstacle)),`${person.name}/${obstacle.name}`).toBe(false);
    }
  });
  test('reusable model is finite and separate from its demonstration landscape',()=>{
    const model=createPavilion(false);expect(model.children.some(c=>c.name.includes('forecourt'))).toBe(false);
    let instances=0;model.traverse(o=>{if(o instanceof THREE.InstancedMesh)instances+=o.count;if(o instanceof THREE.Mesh)for(const name of ['position','normal']){const a=o.geometry.getAttribute(name);for(let i=0;i<a.count;i++)expect(Number.isFinite(a.getX(i)+a.getY(i)+a.getZ(i))).toBe(true);}});
    expect(instances).toBeGreaterThan(0);
  });
});
