import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export type PersonRole='resident'|'hero'|'student'|'postman'|'farmer'|'fisherman';
export type PersonAction='walk'|'wait'|'sit'|'step';
export const MINIATURE_PERSON={height:1.75,hipY:.92,upperLeg:.43,lowerLeg:.39,ankleY:.1,walkPeriod:.9,stride:.235} as const;
function coatGeometry(){
  const geometry=new RoundedBoxGeometry(1,1,1,3,.16),p=geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){const y=p.getY(i),waist=1-.19*Math.exp(-(((y+.28)/.25)**2)),shoulder=1-.10*Math.max(0,(y-.25)/.25);p.setX(i,p.getX(i)*waist*shoulder);p.setZ(i,p.getZ(i)*(1-.08*Math.max(0,-y)));}
  geometry.computeVertexNormals();return geometry;
}
function sleeveGeometry(){return new THREE.LatheGeometry([new THREE.Vector2(.34,-.5),new THREE.Vector2(.43,-.47),new THREE.Vector2(.49,-.3),new THREE.Vector2(.5,.28),new THREE.Vector2(.46,.45),new THREE.Vector2(.34,.5)],10);}
function hairGeometry(){
  const geometry=new THREE.SphereGeometry(.5,12,8,0,Math.PI*2,0,Math.PI/2),p=geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),edge=1-y*2,angle=Math.atan2(x,z),front=Math.max(0,z*2);p.setY(i,y+edge*(front*(.07+.06*Math.sin(angle*3+.4))-(1-front)*.055));}
  geometry.computeVertexNormals();return geometry;
}
const shapes={box:new RoundedBoxGeometry(1,1,1,2,.12),torso:coatGeometry(),sleeve:sleeveGeometry(),shoe:new RoundedBoxGeometry(1,1,1,3,.23),sphere:new THREE.SphereGeometry(.5,10,8),cylinder:new THREE.CylinderGeometry(.5,.5,1,8),hair:hairGeometry()};
const materials=new Map<number,THREE.MeshStandardMaterial>();
const material=(color:number)=>{let m=materials.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.91});materials.set(color,m);}return m;};
const wardrobes:Record<PersonRole,{coat:number;pants:number;skin:number;hair:number;shoes:number}>={
  resident:{coat:0xb8ac8c,pants:0x5a665c,skin:0xc7a082,hair:0x8b887b,shoes:0x4d514a},
  hero:{coat:0x475b55,pants:0x536978,skin:0xc4a084,hair:0x5d5046,shoes:0x4b4a43},
  student:{coat:0xa87961,pants:0x566b6c,skin:0xd1ad8d,hair:0x6b5343,shoes:0xd7cbb0},
  postman:{coat:0x52697a,pants:0x475b65,skin:0xc49a79,hair:0x66574b,shoes:0x484c48},
  farmer:{coat:0x9b9a73,pants:0x677454,skin:0xbb9270,hair:0x74634d,shoes:0x48594b},
  fisherman:{coat:0xada17a,pants:0x6a7561,skin:0xc29a79,hair:0x898476,shoes:0x4c5d52},
};
export interface PersonJoints {
  body:THREE.Group;head:THREE.Group;leftArm:THREE.Group;rightArm:THREE.Group;
  leftElbow:THREE.Group;rightElbow:THREE.Group;leftHand:THREE.Group;rightHand:THREE.Group;
  leftHip:THREE.Group;rightHip:THREE.Group;leftKnee:THREE.Group;rightKnee:THREE.Group;
  leftFoot:THREE.Group;rightFoot:THREE.Group;
  leftGrip:THREE.Group;rightGrip:THREE.Group;leftLapContact:THREE.Group;rightLapContact:THREE.Group;
}
export interface MiniaturePerson {group:THREE.Group;role:PersonRole;joints:PersonJoints;holdUmbrella?:()=>void;update(time:number,action:PersonAction):void}
const makeJoint=(parent:THREE.Object3D,name:string,x:number,y:number,z:number)=>{const j=new THREE.Group();j.name=name;j.position.set(x,y,z);parent.add(j);return j;};
/** A reusable miniature skeleton, not the old static scale marker. Metres, +Z forward. */
export function createMiniaturePerson(role:PersonRole='resident',commuter=false):MiniaturePerson {
  const outfit=wardrobes[role],group=new THREE.Group();group.name=`Miniature / ${role}`;group.userData.role=role;group.userData.height=MINIATURE_PERSON.height;
  const body=makeJoint(group,'person/body',0,0,0);
  const add=(parent:THREE.Object3D,name:string,shape:keyof typeof shapes,color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const mesh=new THREE.Mesh(shapes[shape],material(color));mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const torso=add(body,'person/torso','torso',outfit.coat,0,1.16,0,.43,.47,.255);
  add(body,'person/pelvis','box',outfit.pants,0,.94,0,.31,.18,.22);
  add(body,'person/collar','box',0xd1c4a7,0,1.405,.025,.15,.065,.14);
  add(body,'person/neck','cylinder',outfit.skin,0,1.46,0,.09,.12,.09);
  const head=makeJoint(body,'person/head',0,1.61,0);
  add(head,'person/skull','sphere',outfit.skin,0,0,0,.23,.27,.22);
  add(head,'person/hair','hair',outfit.hair,0,.03,-.006,.236,.22,.226);
  add(head,'person/nose','sphere',outfit.skin,0,-.012,.112,.033,.046,.04);
  const mouth=add(head,'person/mouth','sphere',0x41483f,0,-.064,.096,.034,.0035,.006);mouth.castShadow=false;
  for(const side of [-1,1]){
    add(head,'person/ear','sphere',outfit.skin,side*.114,-.006,0,.032,.055,.04);
    const eye=add(head,'person/eye','sphere',0x41483f,side*.04,.022,.107,.014,.016,.012);eye.castShadow=false;
  }
  const limbs=[] as Array<{hip:THREE.Group;knee:THREE.Group;foot:THREE.Group;arm:THREE.Group;elbow:THREE.Group;hand:THREE.Group;grip:THREE.Group;lap:THREE.Group;fingers:Array<{base:THREE.Group;tip:THREE.Group}>;thumb:THREE.Mesh;side:number}>;
  for(const side of [-1,1]){
    const prefix=side<0?'left':'right',hip=makeJoint(body,`person/${prefix}-hip`,side*.09,MINIATURE_PERSON.hipY,0),knee=makeJoint(hip,`person/${prefix}-knee`,0,-MINIATURE_PERSON.upperLeg,0),foot=makeJoint(knee,`person/${prefix}-foot`,0,-MINIATURE_PERSON.lowerLeg,0);
    add(hip,'person/thigh','cylinder',outfit.pants,0,-.215,0,.145,.43,.15);
    add(knee,'person/knee-cap','sphere',outfit.pants,0,0,0,.132,.132,.14);
    add(knee,'person/shin','cylinder',outfit.pants,0,-.195,0,.112,.39,.12);
    add(foot,`person/${prefix}-shoe`,'shoe',outfit.shoes,0,-.05,.055,.15,.1,.27);
    if(role==='farmer'||role==='fisherman')add(knee,'person/boot-shaft','cylinder',outfit.shoes,0,-.29,0,.125,.19,.14);
    const arm=makeJoint(body,`person/${prefix}-shoulder`,side*.205,1.35,0),elbow=makeJoint(arm,`person/${prefix}-elbow`,0,-.285,0),hand=makeJoint(elbow,`person/${prefix}-hand`,0,-.285,0);
    add(arm,'person/upper-sleeve','sleeve',outfit.coat,0,-.1425,0,.12,.285,.13);
    add(arm,'person/shoulder','sphere',outfit.coat,0,-.02,0,.12,.12,.13);
    add(elbow,'person/elbow','sphere',outfit.coat,0,0,0,.105,.105,.11);
    add(elbow,'person/lower-sleeve','sleeve',outfit.coat,0,-.12,0,.095,.24,.105);
    add(hand,'person/palm','box',outfit.skin,0,0,0,.07,.09,.05);
    const fingers:Array<{base:THREE.Group;tip:THREE.Group}>=[];
    for(let i=0;i<4;i++){
      const base=makeJoint(hand,`person/${prefix}-finger-${i}`,(i-1.5)*.015,-.035,-.016),tip=makeJoint(base,`person/${prefix}-finger-tip-${i}`,0,-.025,0);
      add(base,'person/finger','box',outfit.skin,0,-.0125,0,.012,.025,.018);
      add(tip,'person/fingertip','box',outfit.skin,0,-.0125,0,.012,.025,.018);fingers.push({base,tip});
    }
    const thumb=add(hand,'person/thumb','sphere',outfit.skin,-side*.035,0,.005,.025,.045,.025);
    const grip=makeJoint(hand,`person/${prefix}-grip`,0,-.035,.038),lap=makeJoint(body,`person/${prefix}-lap-contact`,0,0,0);
    limbs.push({hip,knee,foot,arm,elbow,hand,grip,lap,fingers,thumb,side});
  }
  if(role==='hero')add(body,'hero/scarf','box',0xb19b70,.045,1.33,.135,.075,.22,.035);
  let backpack:THREE.Mesh|undefined;const backpackStraps:THREE.Mesh[]=[];
  if(role==='student'){
    add(head,'student/tied-hair','sphere',outfit.hair,.035,-.035,-.135,.095,.22,.10);
    backpack=add(body,'student/backpack','box',0x7b8869,0,1.17,-.19,.27,.34,.15);
    for(const side of [-1,1])backpackStraps.push(add(body,'student/backpack-strap','box',0x647255,side*.115,1.24,.13,.035,.32,.026));
  }
  if(role==='postman'){
    add(body,'postman/satchel','box',0x9b7853,.27,.92,-.19,.19,.28,.26);
    const strap=(a:THREE.Vector3,b:THREE.Vector3)=>{const centre=a.clone().add(b).multiplyScalar(.5),mesh=add(body,'postman/strap','box',0x8b6d4d,centre.x,centre.y,centre.z,.035,a.distanceTo(b),.025);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());};
    // Continuous messenger strap: opposite shoulder, visible chest diagonal,
    // side wrap and rear return all meet the bag rather than ending in mid-air.
    const shoulderFront=new THREE.Vector3(-.17,1.4,.14),frontLow=new THREE.Vector3(.25,1.04,.14),bagTop=new THREE.Vector3(.27,1.04,-.19),shoulderBack=new THREE.Vector3(-.17,1.4,-.14);
    strap(shoulderFront,frontLow);strap(frontLow,bagTop);strap(bagTop,shoulderBack);strap(shoulderBack,shoulderFront);
    add(head,'postman/cap','cylinder',outfit.coat,0,.145,0,.26,.085,.235);
    add(head,'postman/cap-brim','box',outfit.coat,0,.12,.135,.25,.025,.16);
  }
  let carriedGear:{group:THREE.Group;limb:typeof limbs[number];restHeight:number;restX:number}|undefined;
  const restingGear=(gear:THREE.Group,limb:typeof limbs[number],restX:number)=>{
    // A seated person has both hands on the thighs; equipment is put down beside
    // the bench, not kept suspended at the former hand attachment.
    gear.rotation.x=Math.PI/2;gear.updateWorldMatrix(true,true);
    const restHeight=-new THREE.Box3().setFromObject(gear).min.y;
    gear.rotation.set(0,0,0);carriedGear={group:gear,limb,restHeight,restX};
  };
  if(role==='farmer'){
    add(body,'farmer/overall-bib','box',outfit.pants,0,1.14,.126,.235,.29,.025);
    add(head,'farmer/hat-brim','cylinder',0xb3a276,0,.13,0,.37,.025,.34);
    add(head,'farmer/hat-crown','cylinder',0xb3a276,0,.195,-.005,.24,.12,.22);
    const gear=makeJoint(body,'farmer/carried-gear',0,0,0);
    add(gear,'farmer/spade-handle','cylinder',0x987650,0,-.19,0,.025,1.05,.025);
    add(gear,'farmer/spade-blade','box',0x6b7770,0,-.77,0,.19,.23,.04);
    restingGear(gear,limbs[0],-.65);
  }
  if(role==='fisherman'){
    add(head,'fisherman/hat','cylinder',outfit.coat,0,.14,0,.28,.08,.27);
    for(const side of [-1,1])add(body,'fisherman/vest-pocket','box',0x8e8868,side*.12,1.1,.137,.09,.12,.035);
    const gear=makeJoint(body,'fisherman/carried-gear',0,0,0);
    add(gear,'fisherman/rod','cylinder',0x53624f,0,.65,0,.016,1.65,.016);
    const reel=add(gear,'fisherman/reel','cylinder',0x8e9180,.043,-.05,0,.07,.06,.07);reel.rotation.z=Math.PI/2;
    add(gear,'fisherman/reel-support','box',0x53624f,.02,-.05,0,.04,.02,.02);
    restingGear(gear,limbs[1],.65);
  }
  const left=limbs[0],right=limbs[1],joints:PersonJoints={body,head,leftArm:left.arm,rightArm:right.arm,leftElbow:left.elbow,rightElbow:right.elbow,leftHand:left.hand,rightHand:right.hand,leftHip:left.hip,rightHip:right.hip,leftKnee:left.knee,rightKnee:right.knee,leftFoot:left.foot,rightFoot:right.foot,leftGrip:left.grip,rightGrip:right.grip,leftLapContact:left.lap,rightLapContact:right.lap};
  const leg=(limb:typeof left,z:number,height:number)=>{
    const L1=MINIATURE_PERSON.upperLeg,L2=MINIATURE_PERSON.lowerLeg,dy=MINIATURE_PERSON.hipY+body.position.y-(height+MINIATURE_PERSON.ankleY),distance=Math.min(L1+L2,Math.hypot(dy,z));
    const bend=Math.acos(THREE.MathUtils.clamp((distance*distance-L1*L1-L2*L2)/(2*L1*L2),-1,1));
    const angle=Math.atan2(-z,dy)-Math.atan2(L2*Math.sin(bend),L1+L2*Math.cos(bend));
    limb.hip.rotation.x=angle;limb.knee.rotation.x=bend;limb.foot.rotation.x=-angle-bend;
  };
  // Two-bone arm IK works in body coordinates, independent of the scene pose or
  // zero-scaled preview rigs. Reused vectors avoid per-frame pose allocations.
  const down=new THREE.Vector3(0,-1,0),axis=new THREE.Vector3(),pole=new THREE.Vector3(),elbowPoint=new THREE.Vector3(),direction=new THREE.Vector3(),handPosition=new THREE.Vector3(),scratch=new THREE.Vector3();
  const inverseArm=new THREE.Quaternion(),combined=new THREE.Quaternion(),palmOrientation=new THREE.Quaternion(),xAxis=new THREE.Vector3(1,0,0);
  const armTo=(limb:typeof left,x:number,y:number,z:number,palmAngle:number)=>{
    axis.set(x,y,z).sub(limb.arm.position);const distance=Math.min(.57-1e-6,axis.length());axis.normalize();
    pole.set(limb.side,-.15,-.45).addScaledVector(axis,-pole.dot(axis)).normalize();
    elbowPoint.copy(limb.arm.position).addScaledVector(axis,distance*.5).addScaledVector(pole,Math.sqrt(.285*.285-distance*distance*.25));
    direction.copy(elbowPoint).sub(limb.arm.position).normalize();limb.arm.quaternion.setFromUnitVectors(down,direction);
    inverseArm.copy(limb.arm.quaternion).invert();direction.set(x,y,z).sub(elbowPoint).normalize().applyQuaternion(inverseArm);limb.elbow.quaternion.setFromUnitVectors(down,direction);
    combined.multiplyQuaternions(limb.arm.quaternion,limb.elbow.quaternion);palmOrientation.setFromAxisAngle(xAxis,palmAngle);
    limb.hand.quaternion.copy(combined).invert().multiply(palmOrientation);
  };
  const handOnThigh=(limb:typeof left)=>{
    const angle=limb.hip.rotation.x,sn=Math.sin(angle),cs=Math.cos(angle),radius=.075,palmHalfThickness=.025,z=.28;
    // Thigh cylinder's front surface supports the underside of the palm. Its
    // slope also orients the fingers, rather than a generic hands-in-air pose.
    const along=(z-cs*(radius+palmHalfThickness))/(-sn),y=MINIATURE_PERSON.hipY-cs*along-sn*(radius+palmHalfThickness);
    armTo(limb,limb.hip.position.x,y,z,angle);
    limb.lap.position.set(limb.hip.position.x,y+sn*palmHalfThickness,z-cs*palmHalfThickness);
  };
  const poseGrip=(limb:typeof left,closed:boolean)=>{
    for(const [i,finger]of limb.fingers.entries()){finger.base.position.x=(i-1.5)*(closed?.009:.015);finger.base.position.z=closed?.015:-.016;finger.base.rotation.x=closed?-.85:0;finger.tip.rotation.x=closed?-1.35:0;}
    limb.thumb.position.set(-limb.side*(closed?.026:.035),closed?-.014:0,closed?.044:.005);limb.thumb.rotation.z=limb.side*(closed?.4:.2);
  };
  const update=(time:number,action:PersonAction)=>{
    if(!Number.isFinite(time))throw new Error('Person pose time must be finite');
    const phase=time*Math.PI*2/MINIATURE_PERSON.walkPeriod,s=Math.sin(phase),c=Math.cos(phase),walk=action==='walk';
    body.position.y=action==='sit'?-.39:walk?-.01-.035*c*c:0;
    body.rotation.set(0,0,0);head.rotation.set(action==='sit'?.08:0,action==='wait'?Math.sin(time*.48)*.08:0,0);
    torso.scale.y=.47*(1+(action==='wait'?Math.sin(time*1.7)*.008:0));
    if(commuter)torso.rotation.y=0;
    torso.rotation.x=action==='sit'?.025:walk?-.02:0;
    left.arm.rotation.set(walk?s*.36:.03,0,-.035);
    right.arm.rotation.set(walk?-s*.36:.03,0,.035);
    left.elbow.rotation.set(-.08,0,0);right.elbow.rotation.set(-.08,0,0);
    for(const limb of limbs){limb.hand.quaternion.identity();limb.lap.position.set(0,0,0);poseGrip(limb,false);}
    if(commuter&&walk){
      // A planted shoe travels backwards at walking speed, the other swings through.
      const stride=MINIATURE_PERSON.walkPeriod*1.05/4;
      const cycle=(time/MINIATURE_PERSON.walkPeriod)%1;
      body.position.y=-.018-.022*c*c;
      torso.rotation.y=.105*c;
      head.rotation.set(.065+.018*Math.sin(phase*2),.095*Math.sin(.82*time),.024*s);
      for(const limb of limbs){
        const u=((cycle+(limb.side>0?.5:0))%1)*2;
        const z=stride*(u<1?2*THREE.MathUtils.smoothstep(u,0,1)-1:3-2*u);
        leg(limb,z,u<1?.095*Math.sin(Math.PI*u)**2:0);
        limb.arm.rotation.x=limb.side*.28*c+.095;
        limb.elbow.rotation.x=-.29+limb.side*.09*c;
      }
    }else if(commuter&&action==='wait'){
      torso.rotation.y=.085;
      head.rotation.x=.055;
      right.arm.rotation.set(.16,0,.08);right.elbow.rotation.x=-.29;
      body.position.y=-.012;
      leg(left,-.092,0);leg(right,.092,0);
    }else if(action==='sit'){leg(left,.43,0);leg(right,.43,0);}
    else if(walk){leg(left,-MINIATURE_PERSON.stride*c,Math.max(0,s)*.105);leg(right,MINIATURE_PERSON.stride*c,Math.max(0,-s)*.105);}
    else if(action==='step'){
      // Lift before crossing the riser. A simultaneous diagonal interpolation
      // would drive the toe through an18cm step while the sole is still low.
      const p=((time%3)+3)%3/3,u=p<.25?p/.25:p<.65?1:p<.9?1-(p-.65)/.25:0;
      const smooth=u*u*(3-2*u),lift=.18*smooth+.25*Math.sin(u*Math.PI);
      leg(left,.42*smooth,lift);leg(right,0,0);left.arm.rotation.x=-.16*smooth;
    }
    else{leg(left,0,0);leg(right,0,0);}
    if(commuter&&(walk||action==='wait')){
      armTo(left,-.085,1.08,.182,.2);
      poseGrip(left,true);
    }
    if(action==='sit')for(const limb of limbs)handOnThigh(limb);
    else if(role==='postman')armTo(right,.25,1.055,.18,0);
    if(backpack){
      // A worn backpack would intersect the bench back. Put it beside the seat,
      // keeping its shoulder straps on the bag instead of on the seated torso.
      const sitting=action==='sit';backpack.position.set(sitting?.65:0,sitting?.17-body.position.y:1.17,sitting?.15:-.19);
      for(let i=0;i<backpackStraps.length;i++)backpackStraps[i].position.set((i===0?-.115:.115)+(sitting?.65:0),sitting?.17-body.position.y:1.24,sitting?.235:.13);
    }
    if(carriedGear){
      const gear=carriedGear.group,limb=carriedGear.limb;
      if(action==='sit'){gear.position.set(carriedGear.restX,carriedGear.restHeight-body.position.y,.65);gear.rotation.set(Math.PI/2,0,0);}
      else{
        // The loaded arm is not swung like the empty one. A vertical shaft
        // passes through the closed finger arc and stays above the ground.
        armTo(limb,limb.side*.30,1.0,.17,0);poseGrip(limb,true);
        combined.multiplyQuaternions(limb.arm.quaternion,limb.elbow.quaternion);
        handPosition.copy(limb.elbow.position).applyQuaternion(limb.arm.quaternion).add(limb.arm.position);
        scratch.copy(limb.hand.position).applyQuaternion(combined);handPosition.add(scratch);
        combined.multiply(limb.hand.quaternion);scratch.copy(limb.grip.position).applyQuaternion(combined);
        gear.position.copy(handPosition).add(scratch);gear.quaternion.copy(combined);
      }
    }
    group.updateMatrixWorld(true);
  };
  update(0,'wait');return {group,role,joints,update,holdUmbrella(){
    armTo(right,.17,1.19-body.position.y,.205,.12);
    poseGrip(right,true);
  }};
}

/** Dynamic instance matrices are the only per-frame GPU uploads. Hidden source
 * rigs retain named joints for the existing crowd/boarding behaviour adapters. */
export function createMiniaturePeopleBatch(actors:readonly MiniaturePerson[]){
  const group=new THREE.Group();group.name='Miniature / animated people batches';
  const buckets=new Map<string,{geometry:THREE.BufferGeometry;material:THREE.Material;sources:THREE.Mesh[]}>();
  for(const actor of actors){actor.group.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const m=o.material as THREE.Material,key=`${o.geometry.uuid}/${m.uuid}/${o.castShadow}`;let bucket=buckets.get(key);if(!bucket){bucket={geometry:o.geometry,material:m,sources:[]};buckets.set(key,bucket);}bucket.sources.push(o);});actor.group.visible=false;}
  const batches:Array<{mesh:THREE.InstancedMesh;sources:THREE.Mesh[]}>=[];
  for(const [key,b]of buckets){const mesh=new THREE.InstancedMesh(b.geometry,b.material,b.sources.length);mesh.name=`People / ${key}`;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=b.sources[0].castShadow;mesh.receiveShadow=true;group.add(mesh);batches.push({mesh,sources:b.sources});}
  const inverse=new THREE.Matrix4(),matrix=new THREE.Matrix4();
  const update=()=>{
    group.updateWorldMatrix(true,false);inverse.copy(group.matrixWorld).invert();
    for(const actor of actors)actor.group.updateWorldMatrix(true,true);
    for(const b of batches){for(let i=0;i<b.sources.length;i++){matrix.multiplyMatrices(inverse,b.sources[i].matrixWorld);b.mesh.setMatrixAt(i,matrix);}b.mesh.instanceMatrix.needsUpdate=true;b.mesh.computeBoundingSphere();}
  };update();return {group,update};
}
