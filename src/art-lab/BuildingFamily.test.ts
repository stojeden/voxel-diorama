import { describe, expect, test } from 'vitest';
import { createFamilyBuilding, familyParts, getFamilyPlan, offsetFamilyOutline, type FamilyVariant } from './BuildingFamily';
import { type BufferGeometry, type Mesh } from 'three';

const variants: FamilyVariant[] = ['short', 'long', 'corner'];
function area(points: readonly (readonly [number,number])[]) {
  return Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-q[0]*p[1];},0)/2);
}
describe('B3 reusable building family',()=>{
  test('twelve storeys add real facade rows and move the roof, never stretch the approved details',()=>{
    for(const variant of variants){
      const legacy=getFamilyPlan(variant),plan=getFamilyPlan({variant,floors:12});
      expect(plan.height).toBe(36);expect(plan.floors).toBe(12);
      expect(plan.outline).toEqual(legacy.outline);expect(plan.entrances).toEqual(legacy.entrances);
      expect(getFamilyPlan({variant,floors:4})).toEqual(legacy);
      for(let floor=0;floor<12;floor++)expect(plan.openings.some(o=>o.y>=floor*3&&o.y<(floor+1)*3)).toBe(true);
      expect(plan.openings.filter(o=>o.kind==='stair')).toHaveLength(plan.entrances.length*12);
      for(const opening of plan.openings){
        expect(opening.y-opening.height/2).toBeGreaterThan(.4);
        expect(opening.y+opening.height/2).toBeLessThan(plan.height);
      }
      expect(plan.openings.filter(o=>o.kind==='balcony').every(o=>o.width===1.75&&o.height===2.4)).toBe(true);
      const parts=familyParts(plan);
      expect(parts.filter(p=>p.purpose==='roof').every(p=>p.y-p.h/2>=36)).toBe(true);
      expect(parts.every(p=>[p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0)).toBe(true);
      const model=createFamilyBuilding({variant,floors:12});
      expect((model.getObjectByName('single-roof-cap') as Mesh).position.y).toBeCloseTo(36.02);
      const body=(model.getObjectByName('continuous-body') as Mesh).geometry;
      body.computeBoundingBox();expect(body.boundingBox!.max.y).toBeCloseTo(36.055,4);
      expect(model.scale.toArray()).toEqual([1,1,1]);
    }
  });
  test('floor-aware cache shares identical bodies but never reuses the wrong height',()=>{
    const first=createFamilyBuilding({variant:'long',floors:12}),second=createFamilyBuilding({variant:'long',floors:12});
    const low=createFamilyBuilding({variant:'long',floors:5}),legacy=createFamilyBuilding('long'),explicitLegacy=createFamilyBuilding({variant:'long',floors:4});
    for(const name of ['continuous-body','continuous-plinth','single-roof-cap']){
      const geometry=(model:typeof first)=>(model.getObjectByName(name) as Mesh).geometry;
      expect(geometry(first)).toBe(geometry(second));
      expect(geometry(first)).not.toBe(geometry(low));expect(geometry(first)).not.toBe(geometry(legacy));
      expect(geometry(legacy)).toBe(geometry(explicitLegacy));
    }
    expect(getFamilyPlan({variant:'long',floors:5}).height).toBe(15);
  });
  test('floor counts must be finite integers within the supported range',()=>{
    for(const floors of [0,-1,1.5,17,NaN,Infinity])expect(()=>getFamilyPlan({variant:'long',floors})).toThrow('Invalid family dimensions');
    for(const floors of [1,16]){
      const plan=getFamilyPlan({variant:'long',floors});
      expect(plan.floors).toBe(floors);expect(plan.openings.filter(o=>o.kind==='stair')).toHaveLength(3*floors);
      expect(familyParts(plan).filter(p=>p.purpose==='trim'&&p.finish==='olive')).toHaveLength(3);
    }
  });
  test('long and corner are actual larger footprints, never stretched windows',()=>{
    expect(area(getFamilyPlan('short').outline)).toBe(40);
    expect(area(getFamilyPlan('long').outline)).toBe(120);
    expect(area(getFamilyPlan('corner').outline)).toBe(175);
    for(const variant of variants){
      const plan=getFamilyPlan(variant);
      expect(plan.height).toBe(12);
      expect(plan.floors).toBe(4);
      expect(plan.openings.filter(o=>o.kind==='balcony').every(o=>o.width===1.75&&o.height===2.4)).toBe(true);
    }
  });
  test('the short facade retains the approved balcony colour and planter rhythm',()=>{
    const plan=getFamilyPlan('short');
    expect(plan.openings.filter(o=>o.kind==='balcony').map(o=>o.variant)).toEqual([1,2,3]);
    expect(familyParts(plan).filter(p=>p.purpose==='balcony'&&p.h===.95).map(p=>p.finish)).toEqual(['olive','ochre','olive']);
    expect(familyParts(plan).filter(p=>p.purpose==='balcony'&&p.finish==='wood')).toHaveLength(1);
  });
  test('one and three staircase modules create independent accessible front entrances',()=>{
    expect(getFamilyPlan('short').entrances).toHaveLength(1);
    expect(getFamilyPlan('long').entrances).toHaveLength(3);
    expect(getFamilyPlan('corner').entrances).toHaveLength(3);
    for(const variant of variants){
      const plan=getFamilyPlan(variant);
      for(const entry of plan.entrances){
        expect(plan.edges.find(e=>e.id===entry.edgeId)!.role).toBe('front');
        const doors=familyParts(plan).filter(p=>p.purpose==='entry'&&p.finish==='wood');
        expect(doors.some(p=>Math.hypot(p.x-entry.x,p.z-entry.z)<.3)).toBe(true);
      }
    }
  });
  test('corner has only its six union boundary edges, never the hidden wing junction',()=>{
    const plan=getFamilyPlan('corner');
    expect(plan.edges).toHaveLength(6);
    expect(plan.edges.some(e=>e.from[1]===5&&e.to[1]===5&&Math.max(e.from[0],e.to[0])>19)).toBe(false);
    expect(plan.edges.filter(e=>e.role==='end')).toHaveLength(2);
    expect(plan.openings.filter(o=>plan.edges.find(e=>e.id===o.edgeId)!.role==='end')).toHaveLength(8);
  });
  test('every entrance has exactly one opposite stair column on its axis, also in the corner',()=>{
    for(const variant of variants){
      const plan=getFamilyPlan(variant);
      const columns=plan.openings.filter(o=>o.kind==='stair'&&o.y===2.6);
      expect(columns).toHaveLength(plan.entrances.length);
      const matched=new Set<string>();
      for(const entry of plan.entrances){
        const column=columns.filter(opening=>{
          const edge=plan.edges.find(e=>e.id===opening.edgeId)!;
          const tx=(edge.to[0]-edge.from[0])/edge.length,tz=(edge.to[1]-edge.from[1])/edge.length;
          const x=edge.from[0]+tx*opening.along,z=edge.from[1]+tz*opening.along;
          return edge.normal[0]*entry.normal[0]+edge.normal[1]*entry.normal[1]<-.99&&
            Math.abs((x-entry.x)*tx+(z-entry.z)*tz)<1e-8;
        });
        expect(column).toHaveLength(1);
        matched.add(`${column[0].edgeId}/${column[0].along}`);
      }
      expect(matched.size).toBe(columns.length);
      for(const column of columns){
        expect(plan.openings.filter(o=>o.kind==='stair'&&o.edgeId===column.edgeId&&o.along===column.along)).toHaveLength(4);
        for(const apartment of plan.openings.filter(o=>o.kind==='window'&&o.edgeId===column.edgeId))
          expect(Math.abs(apartment.along-column.along)).toBeGreaterThanOrEqual((apartment.width+.27+.65+.27)/2+.1);
      }
    }
  });
  test('full opening width fits its exposed wall; floor heights do not change with length',()=>{
    for(const variant of variants){
      const plan=getFamilyPlan(variant);
      for(const opening of plan.openings){
        const edge=plan.edges.find(e=>e.id===opening.edgeId)!;
        expect(opening.along-opening.width/2).toBeGreaterThan(.25);
        expect(opening.along+opening.width/2).toBeLessThan(edge.length-.25);
        expect(opening.y-opening.height/2).toBeGreaterThan(.4);
        expect(opening.y+opening.height/2).toBeLessThan(12);
      }
    }
  });
  test('all rendered fittings lie beyond an exterior wall, with no caps across the join',()=>{
    for(const variant of variants){
      const plan=getFamilyPlan(variant);
      for(const part of familyParts(plan)){
        const edge=plan.edges.find(e=>e.id===part.edgeId)!;
        const depth=(part.x-edge.from[0])*edge.normal[0]+(part.z-edge.from[1])*edge.normal[1];
        if(part.purpose!=='roof')expect(depth).toBeGreaterThanOrEqual(-.000001);
        expect([part.w,part.h,part.d].every(n=>n>0&&Number.isFinite(n))).toBe(true);
      }
    }
  });
  test('each model has one continuous roof and reuses the same materials and buffers',()=>{
    const a=createFamilyBuilding('corner'),b=createFamilyBuilding('corner');
    expect(a.children.filter(c=>c.name==='single-roof-cap')).toHaveLength(1);
    const roofA=a.getObjectByName('single-roof-cap') as any,roofB=b.getObjectByName('single-roof-cap') as any;
    expect(roofA.geometry).toBe(roofB.geometry);
    expect(roofA.material).toBe(roofB.material);
    const frontA=a.getObjectByName('fittings / frame') as any,frontB=b.getObjectByName('fittings / frame') as any;
    expect(frontA.geometry).toBe(frontB.geometry);
    expect(frontA.material).toBe(frontB.material);
    expect(a.scale.toArray()).toEqual([1,1,1]);
  });
  test('plinth uses a constant outward offset, including the concave corner, not scale',()=>{
    const outline=offsetFamilyOutline(getFamilyPlan('corner').outline,.065);
    expect(outline[0]).toEqual([-.065,-.065]);
    expect(outline[3]).toEqual([18.935,16.065]);
    expect(outline[4]).toEqual([18.935,5.065]);
  });
  test('actual body and plinth triangles do not share overlapping vertical wall planes',()=>{
    const wallPlanes=(geometry:BufferGeometry)=>{
      const p=geometry.getAttribute('position'),index=geometry.index;
      const planes:Array<{axis:number,at:number,lo:number,hi:number,y0:number,y1:number}>=[];
      for(let i=0;i<(index?.count??p.count);i+=3){
        const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);
        const xs=ids.map(j=>p.getX(j)),ys=ids.map(j=>p.getY(j)),zs=ids.map(j=>p.getZ(j));
        if(Math.max(...ys)-Math.min(...ys)<1e-5)continue;
        for(const axis of [0,2]){
          const coordinates=axis===0?xs:zs,other=axis===0?zs:xs;
          if(Math.max(...coordinates)-Math.min(...coordinates)>1e-5)continue;
          if(Math.max(...other)-Math.min(...other)<1e-5)continue;
          planes.push({axis,at:coordinates[0],lo:Math.min(...other),hi:Math.max(...other),y0:Math.min(...ys),y1:Math.max(...ys)});
        }
      }
      return planes;
    };
    for(const variant of variants){
      const model=createFamilyBuilding(variant);
      const body=wallPlanes((model.getObjectByName('continuous-body') as Mesh).geometry);
      const plinth=wallPlanes((model.getObjectByName('continuous-plinth') as Mesh).geometry);
      expect(body.length).toBeGreaterThan(0);expect(plinth.length).toBeGreaterThan(0);
      for(const a of body)for(const b of plinth){
        const overlapping=a.axis===b.axis&&Math.abs(a.at-b.at)<1e-4&&
          Math.min(a.hi,b.hi)-Math.max(a.lo,b.lo)>1e-4&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>1e-4;
        expect(overlapping,`${variant}: body/plinth plane ${a.axis}/${a.at}`).toBe(false);
      }
    }
  });
});
