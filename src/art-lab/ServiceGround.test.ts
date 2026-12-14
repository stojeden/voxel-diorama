import {expect,test} from 'vitest';
import * as THREE from 'three';
import {finishServiceGround,marketWorldCars} from './ServiceGround';
import {serviceBeds,skwerTrees} from './DistrictGreenery';
import {createSunnyCompletion,canPlantSunnyComplete,canPlaceSunnyCompleteTree} from './SunnyCompletion';
import {createSunnyMarketHub,SUNNY_MARKET_POSE} from './SunnyMarketHub';
import {createSunnyIndustrial} from './SunnyIndustrial';
import {courtyardContact} from './CourtyardContact';
import {marketParking,marketCars} from './Supermarket';
import {transformQuarterPoint} from './QuarterLayout';

test('service parking and contact agree in world space, including empty bays',()=>{
  const root=new THREE.Group();
  root.add(createSunnyCompletion(false).group,createSunnyMarketHub(false).group,createSunnyIndustrial().group);
  const surface=finishServiceGround(root);
  expect(surface.cars).toHaveLength(35);
  expect(marketWorldCars()).toHaveLength(9);
  const map=courtyardContact({cars:[],planting:[]},true,surface);
  const {width,height,data}=map.image,b=map.userData.bounds;
  const sample=(x:number,z:number,c=2)=>data![4*(Math.floor((z-b.y)*height/b.w)*width+Math.floor((x-b.x)*width/b.z))+c];
  for(const p of surface.cars)expect(sample(p.x,p.z)).toBe(255);
  const ids=new Set(marketCars().map(p=>p.id));
  for(const slot of marketParking()){
    const [x,z]=transformQuarterPoint([slot.x,slot.z],SUNNY_MARKET_POSE);
    expect(sample(x,z)).toBe(ids.has(slot.id)?255:0);
  }
  expect(sample(437,57.25)).toBe(0);
  expect(sample(527.9,231.6)).toBe(0);
  for(const p of surface.benches)expect(sample(p.x,p.z,0)).toBeGreaterThan(90);
  for(const outline of surface.walls)for(const [x,z] of outline)expect(sample(x,z,0)).toBeGreaterThan(180);
  expect(root.getObjectByName('Guarded / wheels')).toBeUndefined();
  expect(root.getObjectByName('Market / statyczne samochody')).toBeUndefined();
  map.dispose();
});

test('public garden beds keep the paths, ramps, parking and bench pads clear',()=>{
  for(const t of skwerTrees)expect(canPlaceSunnyCompleteTree(t.x,t.z,.2,t.r)).toBe(true);
  const sites=serviceBeds(canPlantSunnyComplete);
  expect(sites.length).toBeGreaterThan(100);
  for(const [x,z,r] of sites)expect(canPlantSunnyComplete(x,z,r)).toBe(true);
});
