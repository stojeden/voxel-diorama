import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createGrocery} from './Grocery';
import {createPavilion} from './PavilionStudy';
import {createNightShop} from './NightShopStudy';
import {createSupermarketBuilding} from './Supermarket';
import {createRailStation} from './RailStudy';
import {batchStaticBoxes} from './StaticBoxBatch';
import {recessShopWindows} from './ShopRecesses';

function matrices(root:THREE.Object3D,name:string){
  const mesh=root.getObjectByName(name) as THREE.InstancedMesh;
  return Array.from({length:mesh.count},(_,i)=>{
    const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);return m.elements;
  });
}

test('recesses preserve the clinic privacy screen, shop doors, display stock and fridge',()=>{
  const root=new THREE.Group(),pavilion=createPavilion(false),night=createNightShop(false);
  pavilion.name='Sunny / service pavilion';
  const market=new THREE.Group();market.name='Sunny / supermarket';market.add(createSupermarketBuilding(false));
  const station=new THREE.Group();station.name='Sunny / municipal rail station';station.add(createRailStation(false));
  root.add(pavilion,night,market,station);
  const old=matrices(pavilion,'Pawilon / clear/box');
  const panes=()=>matrices(pavilion,'Pawilon / clear/box');
  const stock=matrices(night,'ĆMA / bottle/cylinder');
  const glass=station.children[0].children.find(o=>o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&o.position.z===12.515)!;
  recessShopWindows(root);
  expect(panes().filter(m=>m[14]<3.9)).toHaveLength(8);
  expect(panes().filter(m=>m[5]>2)).toEqual(old.filter(m=>m[5]>2));
  expect(matrices(pavilion,'Pawilon / privacy/box')[0][14]).toBeCloseTo(3.882);
  expect(matrices(night,'ĆMA / bottle/cylinder')).toEqual(stock);
  const cma=matrices(night,'ĆMA / clear/box');
  expect(cma[0][12]).toBeCloseTo(3.855);
  expect(cma[1][14]).toBeCloseTo(3.012);
  expect(cma[2][14]).toBeCloseTo(2.855);
  expect(cma[cma.length-1][14]).toBeCloseTo(-.185);
  expect(matrices(market,'Market / glazing').filter(m=>m[14]<-4.1)).toHaveLength(2);
  expect(glass.position.z).toBeCloseTo(12.365);
  const frames=matrices(pavilion,'Pawilon / blue/box');
  recessShopWindows(root);
  expect(matrices(pavilion,'Pawilon / blue/box')).toEqual(frames);
});

test('both groceries keep the counter and doors while the jambs sit inside the opening',()=>{
  const root=new THREE.Group(),architecture=new THREE.Group();
  const a=createGrocery(false),b=createGrocery(false);
  a.name='quarter-grocery';a.position.set(110.5,0,66.55);
  b.name='Sunny / grocery 06–23';
  root.add(architecture,b);architecture.add(a);
  batchStaticBoxes(architecture);
  const before=matrices(b,'shop / wood');
  recessShopWindows(root);
  for(const g of [a,b]){
    const panes=matrices(g,'shop / clearGlass');
    expect(panes[0][14]).toBeCloseTo(-.19);
    expect(panes[1][14]).toBeCloseTo(-.42);
    expect(panes[3][12]).toBeCloseTo(7.13);
  }
  expect(matrices(b,'shop / wood')).toEqual(before);
  const frames=b.getObjectByName('shop / frame') as THREE.InstancedMesh;
  const batch=architecture.children.find(o=>o instanceof THREE.InstancedMesh&&o.material===frames.material) as THREE.InstancedMesh;
  const m=new THREE.Matrix4();
  batch.getMatrixAt(3,m);
  expect(m.elements[14]-a.position.z).toBeCloseTo(-.356);
  expect(m.elements[12]-a.position.x).toBeCloseTo(3.985);
});
