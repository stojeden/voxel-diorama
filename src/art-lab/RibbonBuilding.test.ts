import {describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {createRibbonBuilding,getRibbonPlan,ribbonParts,type RibbonVariant,type RibbonDefinition} from './RibbonBuilding';
import {createRibbonStudy} from './RibbonStudy';
import {BLOCK_21} from './Block21';
import approvedPlan from '../../docs/superpowers/specs/assets/2026-11-02-sloneczne-urban-plan-u4.json';

const variants:(RibbonVariant|RibbonDefinition)[]=['low','high',BLOCK_21];
type Point=readonly [number,number];
const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const inside=(p:Point,outline:readonly Point[])=>{let hit=false;for(let i=0,j=outline.length-1;i<outline.length;j=i++){const a=outline[i],b=outline[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
const area=(outline:readonly Point[])=>Math.abs(outline.reduce((sum,p,i)=>{const q=outline[(i+1)%outline.length];return sum+p[0]*q[1]-q[0]*p[1];},0)/2);

describe('B3 Rataje-inspired multi-bend slabs',()=>{
  test('block21 is the approved footprint with eight real staircases, not a scaled specimen',()=>{
    const approved=approvedPlan.buildings.find(b=>b.number===21)!;
    const plan=getRibbonPlan(BLOCK_21);
    expect(plan.spine.map(([x,z])=>[x-226,z-109])).toEqual(approved.spine);
    expect(plan.floors).toBe(approved.floors);expect(plan.thickness).toBe(approved.depth);
    expect(plan.entrances.map(e=>e.letter)).toEqual(['A','B','C','D','E','F','G','H']);
    expect(plan.entrances).toHaveLength(approved.stairs);expect(plan.height).toBe(36);
    expect(plan.entrances[5].letter).toBe('F');
    expect(createRibbonBuilding(BLOCK_21).scale.toArray()).toEqual([1,1,1]);
    expect(plan).not.toBe(getRibbonPlan('low'));expect(plan).not.toBe(getRibbonPlan('high'));
    expect(getRibbonPlan({...BLOCK_21,spine:BLOCK_21.spine.map(p=>[...p] as const)})).toBe(plan);
  });
  test('block21 paths start at actual doors and the close view targets the sixth entrance',()=>{
    const study=createRibbonStudy(true,false),member=study.group.getObjectByName('Osiedle Słoneczne 21')!,plan=getRibbonPlan(BLOCK_21);
    const paths=member.userData.entrancePaths as {id:string;points:Point[]}[];
    expect(paths).toHaveLength(8);
    paths.forEach((path,i)=>{const e=plan.entrances[i];expect(path.id).toBe(`21/${e.letter}`);expect(Math.hypot(path.points[0][0]-e.x,path.points[0][1]-e.z)).toBeCloseTo(.04,6);
      for(const [a,b]of path.points.slice(1).map((p,j)=>[path.points[j],p]))for(let t=.05;t<1;t+=.05)expect(inside([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],plan.outline)).toBe(false);
    });
    const view=study.getStreetView(),f=plan.entrances[5];expect(view.t[0]).toBeCloseTo(f.x-48);expect(view.t[2]).toBeCloseTo(f.z);
    expect(study.getBounds().max.y).toBeGreaterThan(plan.height);
    expect(study.getBounds().max.y).toBeLessThan(plan.height+3);
  });
  test('invalid parameter definitions fail before creating geometry',()=>{
    for(const definition of [{...BLOCK_21,floors:NaN},{...BLOCK_21,thickness:0},{...BLOCK_21,spine:[[0,0],[0,0]] as const},{...BLOCK_21,thickness:16,spine:[[0,0],[14,14],[28,0],[42,14]] as const}])expect(()=>getRibbonPlan(definition)).toThrow();
  });
  test('each footprint is one non-self-intersecting constant-width ribbon with several real bends',()=>{
    for(const variant of variants){
      const plan=getRibbonPlan(variant),outline=plan.outline;
      expect(plan.spine.length).toBeGreaterThanOrEqual(5);expect(outline.length).toBe(plan.spine.length*2);
      const length=plan.spine.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-plan.spine[i][0],p[1]-plan.spine[i][1]),0);
      expect(length).toBeGreaterThan(70);expect(area(outline)).toBeCloseTo(length*plan.thickness,5);
      for(let i=0;i<outline.length;i++)for(let j=i+2;j<outline.length;j++){
        if(i===0&&j===outline.length-1)continue;
        const a=outline[i],b=outline[(i+1)%outline.length],c=outline[j],d=outline[(j+1)%outline.length];
        expect(cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8,`${variant}/${i}/${j}`).toBe(false);
      }
      for(const edge of plan.edges){const x=(edge.from[0]+edge.to[0])/2,z=(edge.from[1]+edge.to[1])/2;expect(inside([x-edge.normal[0]*.2,z-edge.normal[1]*.2],outline),edge.id).toBe(true);expect(inside([x+edge.normal[0]*.2,z+edge.normal[1]*.2],outline),edge.id).toBe(false);}
    }
  });
  test('five and eleven storeys keep the same real opening dimensions rather than stretching a model',()=>{
    for(const [variant,floors]of [['low',5],['high',11]] as const){
      const plan=getRibbonPlan(variant);expect(plan.floors).toBe(floors);expect(plan.height).toBe(floors*3);
      expect(plan.openings.filter(o=>o.kind==='loggia')).not.toHaveLength(0);
      for(const o of plan.openings){const edge=plan.edges.find(e=>e.id===o.edgeId)!;expect(o.along-o.width/2-.07,`${variant}/${o.edgeId}`).toBeGreaterThan(.1);expect(o.along+o.width/2+.07).toBeLessThan(edge.length-.1);expect(o.y-o.height/2).toBeGreaterThan(.4);expect(o.y+o.height/2).toBeLessThan(plan.height);}
      for(const o of plan.openings.filter(o=>o.kind==='loggia')){expect(o.width).toBe(1.7);expect(o.height).toBe(2.35);}
      expect(createRibbonBuilding(variant).scale.toArray()).toEqual([1,1,1]);
    }
  });
  test('every entrance has an opposite stair column on its real axis and matching floors',()=>{
    for(const variant of variants){const plan=getRibbonPlan(variant),parts=ribbonParts(plan);expect(plan.entrances.length).toBeGreaterThanOrEqual(4);
      for(const entry of plan.entrances){
        const front=plan.edges.find(e=>e.id===entry.edgeId)!,rear=plan.edges.find(e=>e.id===entry.rearEdgeId)!;
        expect(front.role).toBe('front');expect(rear.role).toBe('rear');
        expect(front.normal[0]*rear.normal[0]+front.normal[1]*rear.normal[1]).toBeCloseTo(-1,7);
        const tx=(rear.to[0]-rear.from[0])/rear.length,tz=(rear.to[1]-rear.from[1])/rear.length;
        const x=rear.from[0]+tx*entry.rearAlong,z=rear.from[1]+tz*entry.rearAlong;
        expect((x-entry.x)*tx+(z-entry.z)*tz).toBeCloseTo(0,6);expect(Math.hypot(x-entry.x,z-entry.z)).toBeCloseTo(plan.thickness,6);
        expect(plan.openings.filter(o=>o.kind==='stair'&&o.edgeId===rear.id&&Math.abs(o.along-entry.rearAlong)<1e-6)).toHaveLength(plan.floors);
        expect(parts.some(p=>p.purpose==='entry'&&p.finish==='wood'&&Math.hypot(p.x-entry.x,p.z-entry.z)<.3)).toBe(true);
      }
    }
  });
  test('actual window and loggia footprints stay outside the union, including angled joints',()=>{
    for(const variant of variants){const plan=getRibbonPlan(variant);let checked=0;
      for(const p of ribbonParts(plan).filter(p=>p.purpose==='window'||p.purpose==='loggia')){
        const c=Math.cos(p.rotation),s=Math.sin(p.rotation);
        for(const dx of [-p.w/2,p.w/2])for(const dz of [-p.d/2,p.d/2]){
          const point:Point=[p.x+c*dx+s*dz,p.z-s*dx+c*dz];
          expect(inside(point,plan.outline),`${variant}/${p.purpose}/${p.edgeId}/${p.finish}`).toBe(false);checked++;
        }
      }
      expect(checked).toBeGreaterThan(1000);
    }
  });
  test('single real body and roof are continuous and roof heads rest on the cap',()=>{
    for(const variant of variants){const model=createRibbonBuilding(variant),plan=getRibbonPlan(variant);model.updateMatrixWorld(true);
      expect(model.children.filter(o=>o.name==='continuous-body')).toHaveLength(1);expect(model.children.filter(o=>o.name==='single-roof-cap')).toHaveLength(1);
      const body=new THREE.Box3().setFromObject(model.getObjectByName('continuous-body')!),roof=new THREE.Box3().setFromObject(model.getObjectByName('single-roof-cap')!);
      expect(body.max.y).toBeCloseTo(plan.height+.045,4);expect(roof.min.y).toBeLessThanOrEqual(body.max.y);
      const heads=ribbonParts(plan).filter(p=>p.purpose==='roof'&&p.finish==='cream');expect(heads).toHaveLength(plan.entrances.length);
      for(const p of heads){expect(p.y-p.h/2).toBeCloseTo(roof.max.y,4);expect(inside([p.x,p.z],plan.outline)).toBe(true);}
    }
  });
  test('plinth and body do not repeat the same overlapping vertical wall planes',()=>{
    for(const variant of variants){const model=createRibbonBuilding(variant),plan=getRibbonPlan(variant);model.updateMatrixWorld(true);
      const planes=(mesh:THREE.Mesh,normal:Point)=>{const out:Array<{at:number;y0:number;y1:number;t0:number;t1:number}>=[],p=mesh.geometry.getAttribute('position'),index=mesh.geometry.index;for(let i=0;i<(index?.count??p.count);i+=3){const v=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld)),d=v.map(q=>q.x*normal[0]+q.z*normal[1]),y=v.map(q=>q.y),t=v.map(q=>q.x*-normal[1]+q.z*normal[0]);if(Math.max(...d)-Math.min(...d)<1e-4&&Math.max(...y)-Math.min(...y)>.1&&Math.max(...t)-Math.min(...t)>.1)out.push({at:d[0],y0:Math.min(...y),y1:Math.max(...y),t0:Math.min(...t),t1:Math.max(...t)});}return out;};
      for(const edge of plan.edges){const a=planes(model.getObjectByName('continuous-body') as THREE.Mesh,edge.normal),b=planes(model.getObjectByName('continuous-plinth') as THREE.Mesh,edge.normal);expect(a.length).toBeGreaterThan(0);expect(b.length).toBeGreaterThan(0);for(const x of a)for(const y of b)expect(Math.abs(x.at-y.at)<1e-4&&Math.min(x.y1,y.y1)-Math.max(x.y0,y.y0)>1e-4&&Math.min(x.t1,y.t1)-Math.max(x.t0,y.t0)>1e-4).toBe(false);}
    }
  });
  test('study figures stand on their actual bases and selection frames only visible members',()=>{
    const study=createRibbonStudy();study.group.updateMatrixWorld(true);
    expect(study.group.children.filter(m=>m.visible).map(m=>m.name)).toEqual(['Ribbon study / high']);
    for(const member of study.group.children){const base=new THREE.Box3().setFromObject(member.getObjectByName('Ribbon / presentation base')!),people=member.getObjectByName('Ribbon / people')!;expect(people.children.length).toBeGreaterThan(0);for(const person of people.children){const b=new THREE.Box3().setFromObject(person);expect(b.min.y).toBeCloseTo(base.max.y,5);expect(b.max.y-b.min.y).toBeCloseTo(1.75,5);}}
    const high=study.getBounds();study.select('low');const low=study.getBounds();expect(low.max.y).toBeLessThan(high.max.y);study.select('all');const all=study.getBounds();expect(all.containsBox(low)).toBe(true);expect(all.containsBox(high)).toBe(true);
  });
  test('models reuse buffers, retain finite geometry and use a bounded set of batches',()=>{
    for(const variant of variants){const a=createRibbonBuilding(variant),b=createRibbonBuilding(variant);expect(a.children.length).toBeLessThan(16);
      for(const name of ['continuous-body','continuous-plinth','single-roof-cap','ribbon fittings / frame']){const x=a.getObjectByName(name) as THREE.Mesh,y=b.getObjectByName(name) as THREE.Mesh;expect(x.geometry).toBe(y.geometry);expect(x.material).toBe(y.material);}
      a.traverse(o=>{if(!(o instanceof THREE.Mesh))return;for(const name of ['position','normal']){const p=o.geometry.getAttribute(name);expect(p).toBeDefined();for(let i=0;i<p.count;i++)expect(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i))).toBe(true);}});
    }
  });
});
