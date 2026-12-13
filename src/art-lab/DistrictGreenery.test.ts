import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createGreenery} from './Greenery';
import {districtGreenery} from './DistrictGreenery';
import {createRailTrain,railDoors} from './RailStudy';
import {upgradeTrain} from './Train74';

test('district preserves existing tree pivots and respects reserved ground',()=>{
  const {group}=createGreenery({trees:[{x:-35,z:180,h:7,r:2}],clusters:[],patchCentres:[],hedges:[],canPlant:()=>true});
  const pivot=group.getObjectByName('tree-crown')!.parent;
  const soil=districtGreenery(group,()=>false,()=>{throw Error('reserved');});
  const crown=group.getObjectByName('tree-crown') as THREE.InstancedMesh;
  expect(crown.parent).toBe(pivot);
  expect(crown.count).toBeGreaterThan(23);
  expect(crown.count*crown.geometry.getAttribute('position').count).toBeLessThan(23*180*3);
  expect(soil.image.data?.some(v=>v>0)).toBe(true);
  soil.dispose();
});

test('refitted train preserves the wheel batch, doors and pantographs',()=>{
  const train=createRailTrain(),wheel=train.getObjectByName('Rail / wheels');
  upgradeTrain(train,false);
  upgradeTrain(train,false);
  expect(train.getObjectByName('Rail / wheels')).toBe(wheel);
  expect(train.userData.doors).toEqual(railDoors());
  expect((train.getObjectByName('Rail / pantographs') as THREE.InstancedMesh).count).toBe(10);
  expect((train.getObjectByName('Rail / EZT') as THREE.InstancedMesh).count).toBe(2);
  expect(train.children).toHaveLength(5);
});
