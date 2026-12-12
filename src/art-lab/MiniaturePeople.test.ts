import {describe,test,expect} from 'vitest';
import * as THREE from 'three';
import {createMiniaturePerson,createMiniaturePeopleBatch,MINIATURE_PERSON,type PersonRole,type PersonAction} from './MiniaturePeople';

const roles:PersonRole[]=['resident','hero','student','postman','farmer','fisherman'];
const foot=(actor:ReturnType<typeof createMiniaturePerson>,side:'left'|'right')=>new THREE.Box3().setFromObject(actor.group.getObjectByName(`person/${side}-shoe`)!);
describe('animated soft-miniature people for Słoneczne',()=>{
  test('metre-scale anatomy keeps a natural head, shoulders and fully grounded shoes',()=>{
    for(const role of roles){
      const actor=createMiniaturePerson(role);actor.update(0,'wait');
      const skull=new THREE.Box3().setFromObject(actor.group.getObjectByName('person/skull')!),size=skull.getSize(new THREE.Vector3());
      expect(size.x).toBeCloseTo(.23,5);expect(size.y).toBeCloseTo(.27,5);
      expect(actor.joints.rightArm.position.x-actor.joints.leftArm.position.x).toBeCloseTo(.41);
      expect(foot(actor,'left').min.y).toBeCloseTo(0,6);expect(foot(actor,'right').min.y).toBeCloseTo(0,6);
      expect(actor.group.userData.height).toBe(MINIATURE_PERSON.height);
      expect(actor.group.getObjectByName('person/left-knee')).toBeTruthy();expect(actor.group.getObjectByName('person/right-elbow')).toBeTruthy();
    }
  });
  test('walking alternates planted soles and lifted swing feet without sliding below the ground',()=>{
    const actor=createMiniaturePerson('hero');
    for(let i=0;i<90;i++){
      const t=i*MINIATURE_PERSON.walkPeriod/90;actor.update(t,'walk');
      const left=foot(actor,'left'),right=foot(actor,'right');
      expect(left.min.y).toBeGreaterThan(-1e-6);expect(right.min.y).toBeGreaterThan(-1e-6);
      expect(Math.min(left.min.y,right.min.y)).toBeCloseTo(0,5);
      for(const box of [left,right])expect(box.max.y-box.min.y).toBeCloseTo(.1,5);
    }
    actor.update(MINIATURE_PERSON.walkPeriod*.25,'walk');expect(foot(actor,'left').min.y).toBeGreaterThan(.1);expect(foot(actor,'right').min.y).toBeCloseTo(0,6);
  });
  test('sitting has grounded feet and a pelvis just over a46cm seat, with no ground-penetrating props',()=>{
    for(const role of roles){
      const actor=createMiniaturePerson(role);actor.update(1,'sit');
      const hip=new THREE.Vector3();actor.joints.leftHip.getWorldPosition(hip);expect(hip.y).toBeCloseTo(.53);
      expect(new THREE.Box3().setFromObject(actor.group.getObjectByName('person/pelvis')!).min.y).toBeCloseTo(.46,5);
      expect(foot(actor,'left').min.y).toBeCloseTo(0,6);expect(foot(actor,'right').min.y).toBeCloseTo(0,6);
      expect(new THREE.Box3().setFromObject(actor.group).min.y).toBeGreaterThan(-1e-6);
    }
  });
  test('sitting palms physically rest on their matching thighs, with fingers following the cloth slope',()=>{
    for(const role of roles){const actor=createMiniaturePerson(role);actor.update(1,'sit');
      for(const side of ['left','right'] as const){
        const hand=side==='left'?actor.joints.leftHand:actor.joints.rightHand,lap=side==='left'?actor.joints.leftLapContact:actor.joints.rightLapContact,hip=side==='left'?actor.joints.leftHip:actor.joints.rightHip;
        const palm=hand.getObjectByName('person/palm') as THREE.Mesh,contact=new THREE.Vector3();lap.getWorldPosition(contact);
        const underside=new THREE.Vector3(0,0,-.5).applyMatrix4(palm.matrixWorld);expect(underside.distanceTo(contact)).toBeLessThan(1e-6);
        const thigh=hip.getObjectByName('person/thigh')!,hits=new THREE.Raycaster(contact.clone().add(new THREE.Vector3(0,.1,0)),new THREE.Vector3(0,-1,0),0,.2).intersectObject(thigh,false);
        expect(hits.length,`${role}/${side}`).toBeGreaterThan(0);expect(hits[0].point.y).toBeCloseTo(contact.y,5);
        const finger=hand.getObjectByName(`person/${side}-finger-1`)!;expect(finger.rotation.x).toBe(0);
      }
    }
  });
  test('carried tools run through the closed grip; seated tools are supported beside the bench',()=>{
    for(const role of ['farmer','fisherman'] as const){const actor=createMiniaturePerson(role),gear=actor.group.getObjectByName(`${role}/carried-gear`)!;
      const grip=role==='farmer'?actor.joints.leftGrip:actor.joints.rightGrip;
      for(const action of ['walk','wait','step'] as const)for(const time of [0,.2,.7,1.2]){
        actor.update(time,action);const g=new THREE.Vector3(),h=new THREE.Vector3();gear.getWorldPosition(g);grip.getWorldPosition(h);expect(g.distanceTo(h)).toBeLessThan(1e-6);
        const palm=grip.parent!,finger=palm.getObjectByName(`person/${role==='farmer'?'left':'right'}-finger-1`)!;expect(finger.rotation.x).toBeLessThan(-.5);
        expect(new THREE.Box3().setFromObject(gear).min.y).toBeGreaterThan(0);
      }
      actor.update(1,'sit');const b=new THREE.Box3().setFromObject(gear);expect(b.min.y).toBeCloseTo(0,6);
      if(role==='farmer')expect(b.max.x).toBeLessThan(-.4);else expect(b.min.x).toBeGreaterThan(.4);
      expect(new THREE.Box3().setFromObject(gear).getSize(new THREE.Vector3()).y).toBeLessThan(.12);
    }
  });
  test('step demo clears the18cm riser atZ.30, holds the complete sole on the top and returns',()=>{
    const actor=createMiniaturePerson('resident');
    for(let i=0;i<=120;i++){
      actor.update(i*3/120,'step');const left=foot(actor,'left');
      if(left.max.z>.30001)expect(left.min.y).toBeGreaterThanOrEqual(.18-1e-6);
      expect(foot(actor,'right').min.y).toBeCloseTo(0,6);
    }
    actor.update(1.2,'step');const left=foot(actor,'left');expect(left.min.y).toBeCloseTo(.18,6);expect(left.min.z).toBeGreaterThan(.3);expect(left.max.z).toBeLessThan(.8);
    actor.update(2.9,'step');expect(foot(actor,'left').min.y).toBeCloseTo(0,6);
  });
  test('poses are absolute-time deterministic and do not allocate replacement geometries',()=>{
    const a=createMiniaturePerson('postman'),b=createMiniaturePerson('postman'),geometries:THREE.BufferGeometry[]=[];
    a.group.traverse(o=>{if(o instanceof THREE.Mesh)geometries.push(o.geometry);});
    for(const action of ['walk','wait','sit','step'] as PersonAction[]){
      a.update(13,action);a.update(2.37,action);b.update(2.37,action);
      const ma:number[][]=[],mb:number[][]=[];a.group.traverse(o=>ma.push(o.matrixWorld.toArray()));b.group.traverse(o=>mb.push(o.matrixWorld.toArray()));expect(ma).toEqual(mb);
      for(const row of ma)expect(row.every(Number.isFinite)).toBe(true);
    }
    const after:THREE.BufferGeometry[]=[];a.group.traverse(o=>{if(o instanceof THREE.Mesh)after.push(o.geometry);});expect(after).toEqual(geometries);
    expect(()=>a.update(NaN,'walk')).toThrow();
  });
  test('roles share geometry and crowd rendering grows instances rather than draw calls',()=>{
    const actors=Array.from({length:12},()=>createMiniaturePerson('resident'));
    expect((actors[0].group.getObjectByName('person/torso') as THREE.Mesh).geometry).toBe((actors[1].group.getObjectByName('person/torso') as THREE.Mesh).geometry);
    const single=createMiniaturePeopleBatch([createMiniaturePerson('resident')]),crowd=createMiniaturePeopleBatch(actors);
    expect(crowd.group.children.length).toBe(single.group.children.length);expect(crowd.group.children.length).toBeLessThan(15);
    expect(actors.every(a=>!a.group.visible)).toBe(true);
    const meshes=crowd.group.children as THREE.InstancedMesh[],before=meshes.map(m=>m.instanceMatrix.array.slice());
    for(const [i,a]of actors.entries()){a.group.position.x=i*2;a.update(.2,'walk');}crowd.update();
    expect(meshes.some((m,i)=>Array.from(m.instanceMatrix.array).some((v,j)=>v!==before[i][j]))).toBe(true);
    for(const mesh of meshes){expect(Number.isFinite(mesh.boundingSphere!.radius)).toBe(true);expect(mesh.count).toBeGreaterThan(0);expect(mesh.instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);}
  });
});
