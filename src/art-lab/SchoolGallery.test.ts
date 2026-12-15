import {expect,test} from 'vitest';
import {schoolTrim} from './SchoolGallery';
import {schoolDetail} from './SchoolDetail';
import {schoolEntrances} from './SchoolStudy';

test('new trim and plantings stay clear of all three entrances',()=>{
  const parts:number[][]=[];
  const collect=(x:number,y:number,z:number,w:number,h:number,d:number)=>{parts.push([x,y,z,w,h,d]);};
  // Exclude the existing door hardware by comparing with the approved shell.
  schoolDetail(collect,true,false);
  const original=new Set(parts.map(part=>part.join(',')));
  parts.length=0;
  schoolTrim(collect);
  schoolDetail(collect,true,true);
  expect(parts.length).toBeLessThan(2200);
  const added=parts.filter(part=>!original.has(part.join(',')));
  expect(added.length).toBeGreaterThan(0);
  for(const entry of schoolEntrances()){
    const blocked=added.filter(([x,y,z,w,h,d])=>y-h/2<entry.height&&z+d/2>=entry.z&&Math.abs(entry.x-x)<(entry.width+w)/2);
    expect(blocked).toEqual([]);
  }
});
