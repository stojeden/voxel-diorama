import * as THREE from 'three';
import {createMiniaturePerson,createMiniaturePeopleBatch,type PersonRole,type PersonAction} from './MiniaturePeople';
import {createMiniatureBird} from './MiniatureBird';
import {getArtMaterials} from './ArtMaterials';

export const ACTOR_ROLES:readonly PersonRole[]=['resident','hero','student','postman','farmer','fisherman'];
export function createActorsStudy(){
  const group=new THREE.Group();group.name='B3 / moving miniature cast';
  const base=new THREE.Mesh(new THREE.BoxGeometry(24,.2,12),new THREE.MeshStandardMaterial({color:0x8e9b58,roughness:1}));base.position.set(0,-.1,1);base.receiveShadow=true;group.add(base);
  const path=new THREE.Mesh(new THREE.BoxGeometry(22,.025,5),getArtMaterials().concrete);path.position.set(0,.0125,1);path.receiveShadow=true;group.add(path);
  const actors=ACTOR_ROLES.map(role=>createMiniaturePerson(role)),batch=createMiniaturePeopleBatch(actors);group.add(batch.group);
  const benches=ACTOR_ROLES.map(()=>{
    const seat=new THREE.Group(),wood=getArtMaterials().wood,metal=getArtMaterials().steel;
    const add=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;seat.add(mesh);};
    add(0,.445,.14,.8,.08,.4,wood);for(const x of [-.3,.3]){add(x,.2225,.14,.055,.445,.3,metal);add(x,.66,-.13,.055,.54,.055,metal);}add(0,.78,-.13,.8,.22,.06,wood);group.add(seat);return seat;
  });
  const steps=ACTOR_ROLES.map(()=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(.8,.18,.5),getArtMaterials().pale);mesh.position.set(0,.115,.55);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;});
  const birds=[createMiniatureBird(),createMiniatureBird()];group.add(...birds.map(b=>b.group));
  const perch=new THREE.Mesh(new THREE.BoxGeometry(.65,.22,.5),getArtMaterials().concrete);perch.position.set(-.65,.11,-.65);perch.receiveShadow=true;group.add(perch);
  let role:PersonRole|null='hero',action:PersonAction='walk',birdFocus=false;
  const update=(time:number)=>{
    for(const [i,actor]of actors.entries()){
      const shown=!birdFocus&&(role===null||actor.role===role),x=role===null?-8.5+i*3.4:0;
      actor.group.scale.setScalar(shown?1:0);
      // Short, smooth loops are a movement study, not the future navigation graph.
      const phase=time*(.47/.45)+i*.45,walking=action==='walk';
      actor.group.position.set(x+(walking?Math.cos(phase):0),.025,walking?1+Math.sin(phase):0);
      actor.group.rotation.y=walking?-phase:0;
      actor.update(time+i*.17,action);
      benches[i].visible=shown&&action==='sit';benches[i].position.set(x,0,0);
      steps[i].visible=shown&&action==='step';steps[i].position.x=x;
    }
    batch.update();batch.group.visible=!birdFocus;
    const bx=birdFocus?0:11;
    birds[0].group.position.set(bx+Math.sin(time*.55)*.55,1.65+Math.sin(time*.8)*.16,Math.cos(time*.55)*.5);birds[0].group.rotation.set(0,Math.sin(time*.55)*.3,Math.sin(time*.55)*.12);birds[0].update(time,Math.sin(time*.3)>0?'flap':'glide');
    birds[1].group.position.set(bx-.65,.382,-.65);birds[1].update(time,'perch');perch.position.x=bx-.65;
  };update(0);
  return {group,update,selectRole(value:PersonRole|null){role=value;},selectView(id:string){birdFocus=id==='plan';action=id==='street'?'wait':id==='medium'?'sit':id==='rear'?'step':'walk';},
    getBounds(){return role===null&&!birdFocus?new THREE.Box3(new THREE.Vector3(-11,0,-2),new THREE.Vector3(13,3.5,4)):new THREE.Box3(new THREE.Vector3(-1.5,0,-1.5),new THREE.Vector3(1.5,3,3));},
    getViews(){const all=role===null&&!birdFocus,p:readonly [number,number,number]=all?[16,8,25]:[3.6,2.8,7.5],t:readonly [number,number,number]=[0,.75,.7];return {garden:{p,t},street:{p,t},medium:{p,t},rear:{p,t},plan:{p:[2.1,1.7,3.7] as const,t:[0,.9,0] as const}};},
  };
}
