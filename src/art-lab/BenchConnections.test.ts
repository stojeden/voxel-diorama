import {describe,expect,test} from 'vitest';
import {schoolBenchParts} from './SchoolStudy';
import {railStationParts} from './RailStudy';
import {towerParts} from './TowerStudy';
import {shelterParts} from './TransitStudy';
import {serviceBenchParts,SERVICE_PLACE} from './ServicePlace';
import type {BenchFramePart} from './BenchFrame';

type Part=BenchFramePart&{role:string};
const touches=(a:Part,b:Part)=>Math.abs(a.x-b.x)<=(a.w+b.w)/2+1e-8&&Math.abs(a.y-b.y)<=(a.h+b.h)/2+1e-8&&Math.abs(a.z-b.z)<=(a.d+b.d)/2+1e-8;
const named=(parts:(BenchFramePart&{name:string})[])=>parts.filter(p=>p.name.startsWith('bench-')).map(p=>({...p,role:p.name.slice(6)}));
const datasets=[
  {name:'school',parts:named(schoolBenchParts())},
  {name:'rail platform',parts:named(railStationParts())},
  {name:'RTV grounds',parts:named(towerParts())},
  {name:'bus shelter',parts:shelterParts().filter(p=>p.role==='bench').map(p=>({...p,role:p.finish==='wood'?(p.h===.07?'seat':'back'):p.h===.38?'leg':'support'}))},
  {name:'service square',parts:serviceBenchParts()},
];

describe('library bench backrests have physical steel connections',()=>{
  for(const {name,parts} of datasets)test(name,()=>{
    const centres=name==='service square'?SERVICE_PLACE.benches:parts.filter(p=>p.role==='seat');
    expect(centres.length).toBeGreaterThan(0);
    for(const centre of centres){
      // The school now has a perpendicular bench. Keep the same tight grouping
      // envelope, rotated with the actual finished seat rather than world axes.
      const sideways='w' in centre&&'d' in centre&&centre.d>centre.w;
      const bench:Part[]=parts.filter(p=>Math.abs(p.x-centre.x)<(sideways?.65:1.5)&&Math.abs(p.z-centre.z)<(sideways?1.5:.65));
      const backs=bench.filter(p=>p.role==='back'),legs=bench.filter(p=>p.role==='leg'),uprights=bench.filter(p=>p.role==='support'&&p.h>.5);
      expect(backs.length).toBeGreaterThanOrEqual(3);expect(legs).toHaveLength(2);expect(uprights).toHaveLength(2);
      // Connectivity includes the under-seat links; a free-standing post behind
      // the footprint of a leg does not count as an attachment to the frame.
      const reached=new Set(legs),queue=[...legs];
      for(const at of queue)for(const next of bench)if(!reached.has(next)&&touches(at,next)){reached.add(next);queue.push(next);}
      for(const upright of uprights)expect(reached.has(upright),`${name} disconnected rear upright`).toBe(true);
      for(const back of backs){
        expect(uprights.filter(p=>touches(p,back)),`${name} unsupported wooden slat`).toHaveLength(2);
        expect(reached.has(back),`${name} floating backrest`).toBe(true);
        for(const upright of uprights)for(const axis of ['x','y','z'] as const){
          const size={x:'w',y:'h',z:'d'} as const;
          for(const sign of [-1,1])expect(Math.abs(back[axis]+sign*back[size[axis]]/2-upright[axis]-sign*upright[size[axis]]/2),`${name} coplanar wood/steel face`).toBeGreaterThan(1e-6);
        }
      }
    }
  });
});
