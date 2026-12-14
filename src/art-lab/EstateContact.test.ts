import {expect,test} from 'vitest';
import {courtyardContact} from './CourtyardContact';
import {getSunnyQuarterFootprints,SUNNY_QUARTER} from './SunnyQuarterLayout';

test('P6.1 covers every residential wall and only occupied parking bays',()=>{
  const cars=SUNNY_QUARTER.carSlots.filter((_,i)=>i%2===0);
  const map=courtyardContact({cars,planting:[]},true);
  const {width,height,data}=map.image,b=map.userData.bounds;
  const sample=(x:number,z:number,c:number)=>data![4*(Math.floor((z-b.y)*height/b.w)*width+Math.floor((x-b.x)*width/b.z))+c];
  const blocks=getSunnyQuarterFootprints().filter(f=>f.kind==='building');
  expect(blocks).toHaveLength(27);
  for(const block of blocks)for(const [x,z] of block.points){
    expect(Math.min(x-b.x,z-b.y,b.x+b.z-x,b.y+b.w-z),block.id).toBeGreaterThan(7.04);
    expect(sample(x,z,0),block.id).toBeGreaterThan(195);
  }
  SUNNY_QUARTER.carSlots.forEach(({x,z},i)=>expect(sample(x,z,2)).toBe(i%2?0:255));
  map.dispose();
});
