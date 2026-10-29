import * as THREE from 'three';
import { ADULT_HEIGHT, SCALE_PEOPLE } from './ShopLayout';

/** Static scale references at both entrances and behind the counter, not new city actors. */
export interface ScalePose {x:number;z:number;heading:number;floorY:number}
export function createScalePeople(poses:readonly ScalePose[]=SCALE_PEOPLE):THREE.Group {
  const group=new THREE.Group();group.name='Skala / dorosły 175 cm';
  const skin=new THREE.MeshStandardMaterial({color:0xc5a07d,roughness:1});
  const jacket=new THREE.MeshStandardMaterial({color:0x72827a,roughness:1});
  const trousers=new THREE.MeshStandardMaterial({color:0x485653,roughness:1});
  const hair=new THREE.MeshStandardMaterial({color:0x695a45,roughness:1});
  const torso=new THREE.CapsuleGeometry(.17,.38,4,8);
  const limb=new THREE.CylinderGeometry(.06,.065,.7,6);
  const head=new THREE.SphereGeometry(.12,10,8);
  for(const [i,pose]of poses.entries()){
    const person=new THREE.Group();person.name=`adult-${i}`;
    const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{
      const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;person.add(mesh);return mesh;
    };
    add(torso,jacket,0,1.16,0);
    add(limb,trousers,-.085,.43,0);add(limb,trousers,.085,.43,0);
    add(new THREE.BoxGeometry(.13,.1,.23),trousers,-.085,.05,.035);
    add(new THREE.BoxGeometry(.13,.1,.23),trousers,.085,.05,.035);
    add(head,skin,0,ADULT_HEIGHT-.12,0);
    const cap=add(new THREE.SphereGeometry(.122,10,6,0,Math.PI*2,0,Math.PI/2),hair,0,ADULT_HEIGHT-.123,0);
    cap.scale.y=.95;
    const arm=new THREE.CylinderGeometry(.05,.045,.58,6);
    add(arm,jacket,-.22,1.1,0);add(arm,jacket,.22,1.1,0);
    add(new THREE.SphereGeometry(.052,6,5),skin,-.22,.79,0);
    add(new THREE.SphereGeometry(.052,6,5),skin,.22,.79,0);
    person.position.set(pose.x,pose.floorY,pose.z);person.rotation.y=pose.heading;
    group.add(person);
  }
  return group;
}
