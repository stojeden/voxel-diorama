import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createMiniaturePerson} from './MiniaturePeople';
test('clothing is shaped at waist and cuffs rather than a stack of boxes and pipes',()=>{
  const actor=createMiniaturePerson('hero'),torso=actor.group.getObjectByName('person/torso') as THREE.Mesh,p=torso.geometry.getAttribute('position');
  let waist=0,chest=0;
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=Math.abs(p.getX(i));if(y>-.35&&y<-.15)waist=Math.max(waist,x);if(y>.1&&y<.35)chest=Math.max(chest,x);}
  expect(waist).toBeGreaterThan(0);expect(chest).toBeGreaterThan(waist*1.1);
  const sleeve=actor.group.getObjectByName('person/upper-sleeve') as THREE.Mesh,s=sleeve.geometry.getAttribute('position');let edge=0,middle=0;
  for(let i=0;i<s.count;i++){const r=Math.hypot(s.getX(i),s.getZ(i));if(Math.abs(s.getY(i))>.49)edge=Math.max(edge,r);else middle=Math.max(middle,r);}expect(middle).toBeGreaterThan(edge*1.3);
});
test('hairline is shaped without changing the shared actor height or creating geometry during poses',()=>{
  const actor=createMiniaturePerson('student'),hair=actor.group.getObjectByName('person/hair') as THREE.Mesh,p=hair.geometry.getAttribute('position');
  const border:number[]=[];for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i),p.getZ(i))>.49)border.push(p.getY(i));
  expect(Math.max(...border)-Math.min(...border)).toBeGreaterThan(.1);
  const geometry=hair.geometry;actor.update(2,'walk');actor.update(3,'sit');expect(hair.geometry).toBe(geometry);
});
test('student puts the backpack beside the bench instead of through its backrest',()=>{
  const actor=createMiniaturePerson('student'),bag=actor.group.getObjectByName('student/backpack')!;
  actor.update(0,'sit');const bounds=new THREE.Box3().setFromObject(bag);expect(bounds.min.x).toBeGreaterThan(.4);expect(bounds.min.y).toBeCloseTo(0,5);
  actor.update(0,'wait');expect(bag.position.toArray()).toEqual([0,1.17,-.19]);
});
