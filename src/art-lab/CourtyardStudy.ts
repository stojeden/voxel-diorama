import * as THREE from 'three';
import { createFamilyBuilding } from './BuildingFamily';
import { createGrocery } from './Grocery';
import { createCourtyardLandscape } from './CourtyardLandscape';
import { COURTYARD, courtyardEntrances } from './CourtyardLayout';
import { createScalePeople, type ScalePose } from './ScalePeople';
import { SHOP } from './ShopLayout';

/** One composed courtyard, not a copy of the 16 m reference tile or a new whole city. */
export function createCourtyardStudy(){
  const group=new THREE.Group();group.name='B3 / kompletne podwórko';
  for(const placement of COURTYARD.buildings){
    const building=createFamilyBuilding(placement.variant);
    building.name=placement.id;building.position.set(placement.x,0,placement.z);
    building.rotation.y=placement.rotation;group.add(building);
  }
  const shop=createGrocery();shop.position.set(COURTYARD.shop.offsetX,0,COURTYARD.shop.offsetZ);group.add(shop);
  const landscape=createCourtyardLandscape();group.add(landscape.group);
  const entrances=courtyardEntrances();
  const people:ScalePose[]=entrances.filter((_,i)=>i%2===0).map(entry=>({
    x:entry.x+entry.normal[0]*1.3,z:entry.z+entry.normal[1]*1.3,
    heading:Math.atan2(-entry.normal[0],-entry.normal[1]),floorY:.05,
  }));
  people.push({x:SHOP.door.x+COURTYARD.shop.offsetX,z:SHOP.door.z+COURTYARD.shop.offsetZ+1.4,heading:Math.PI,floorY:.05});
  people.push({x:5.8+COURTYARD.shop.offsetX,z:-3.5+COURTYARD.shop.offsetZ,heading:0,floorY:SHOP.floorY+.03});
  group.add(createScalePeople(people));
  return {
    group,
    update:landscape.update,
    getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},
  };
}
