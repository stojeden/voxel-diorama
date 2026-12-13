import {test,expect} from 'vitest';
import {courtyardContact} from './CourtyardContact';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';

test('contact tracks an occupied bay, its wheels and a rotated seat',()=>{
  const map=courtyardContact({cars:[{x:60,z:60,rotation:Math.PI/2}],planting:[]});
  const sample=(x:number,z:number,c=0)=>map.image.data![4*(Math.floor(z*8)*1024+Math.floor(x*8))+c];
  expect(sample(61.35,60.86)).toBeGreaterThan(210);
  expect(sample(60,62)).toBe(0);
  expect(sample(60,60,2)).toBe(255);
  expect(sample(47.6,68.61)).toBeGreaterThan(200);
  expect(sample(70,31.6,3)).toBeGreaterThan(sample(70,37,3));
  expect(sample(70,42,3)).toBe(0);
  map.dispose();
});

test('only actual car slots and rooted trees contribute contact',()=>{
  const car=SUNNY_QUARTER.carSlots.find(p=>p.x>50&&p.x<90&&p.z>35&&p.z<55)!;
  const bare=courtyardContact({cars:[],planting:[]});
  const full=courtyardContact({cars:[car],planting:[{x:63,z:63,kind:'tree-trunk'}]});
  for(const p of [car,{x:63,z:63}]){
    const i=4*(Math.floor(p.z*8)*1024+Math.floor(p.x*8));
    expect(bare.image.data![i]).toBe(0);
    expect(full.image.data![i]).toBeGreaterThan(160);
  }
  bare.dispose();full.dispose();
});
