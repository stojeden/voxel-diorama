import {expect,test} from 'vitest';
import {quarterBenchParts,type QuarterBenchPart} from './QuarterBench';

const touches=(a:QuarterBenchPart,b:QuarterBenchPart)=>
  (['x','y','z'] as const).every((axis,i)=>Math.abs(a[axis]-b[axis])<=(a[(['w','h','d'] as const)[i]]+b[(['w','h','d'] as const)[i]])/2+1e-8);
test('all back slats are connected to two uprights and through them to the legs',()=>{
  const parts=quarterBenchParts(),uprights=parts.filter(p=>p.role==='upright'),legs=parts.filter(p=>p.role==='leg');
  expect(uprights).toHaveLength(2);expect(legs).toHaveLength(2);
  for(const back of parts.filter(p=>p.role==='back'))for(const post of uprights)expect(touches(back,post)).toBe(true);
  for(const post of uprights)expect(parts.some(frame=>frame.role==='frame'&&touches(post,frame)&&legs.some(leg=>touches(frame,leg)))).toBe(true);
  const furniture=parts.filter(p=>p.role!=='bin'),seen=new Set([0]),queue=[0];
  for(const i of queue)for(let j=0;j<furniture.length;j++)if(!seen.has(j)&&touches(furniture[i],furniture[j])){seen.add(j);queue.push(j);}
  expect(seen.size).toBe(furniture.length);
  // Support is within the original reserved bench footprint, not a new obstruction.
  for(const p of furniture){expect(Math.abs(p.x)+p.w/2).toBeLessThanOrEqual(.825);expect(Math.abs(p.z)+p.d/2).toBeLessThan(.35);}
});
