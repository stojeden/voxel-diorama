import * as THREE from 'three';

export type MiniatureBirdAction='flap'|'glide'|'perch';
const sphere=new THREE.SphereGeometry(.5,10,8),leg=new THREE.CylinderGeometry(.009,.012,.1,6);
const white=new THREE.MeshStandardMaterial({color:0xe9e5d6,roughness:.88});
const grey=new THREE.MeshStandardMaterial({color:0x9aa6a0,roughness:.9});
const ink=new THREE.MeshStandardMaterial({color:0x394743,roughness:.8});
const ochre=new THREE.MeshStandardMaterial({color:0xb99a5d,roughness:.86});
function wingGeometry(){
  const shape=new THREE.Shape();
  const points=[[0,-.08],[.16,-.1],[.31,-.055],[.43,.015],[.385,.04],[.415,.055],[.35,.075],[.375,.09],[.30,.11],[.21,.13],[.09,.115],[0,.07]];
  points.forEach(([x,z],i)=>i===0?shape.moveTo(x,-z):shape.lineTo(x,-z));shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelThickness:.008,bevelSize:.009,bevelSegments:1,steps:1});geometry.rotateX(-Math.PI/2);
  const colors:number[]=[],p=geometry.getAttribute('position'),a=new THREE.Color(0x9aa6a0),b=new THREE.Color(0x394743),c=new THREE.Color();
  for(let i=0;i<p.count;i++){c.copy(a).lerp(b,THREE.MathUtils.clamp((p.getX(i)-.28)/.09,0,1));colors.push(c.r,c.g,c.b);}geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return geometry;
}
const wing=wingGeometry(),beak=new THREE.ConeGeometry(.027,.12,6);beak.rotateX(Math.PI/2);
const wingMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
/** A closed, soft miniature silhouette. Flight steering remains the existing Birds controller's job. */
export function createMiniatureBird(){
  const group=new THREE.Group();group.name='Miniature / gull';
  const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1,parent=group)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;};
  add(sphere,white,0,0,0,.18,.17,.38);
  add(sphere,grey,0,.045,-.045,.17,.085,.29);
  add(sphere,white,0,.075,.175,.13,.14,.15);
  add(beak,ochre,0,.063,.286);
  for(const side of [-1,1])add(sphere,ink,side*.057,.09,.205,.012,.012,.012);
  const tail=add(sphere,grey,0,.005,-.225,.13,.035,.19);tail.rotation.x=.15;
  const leftWing=new THREE.Group(),rightWing=new THREE.Group();leftWing.name='Gull / left wing';rightWing.name='Gull / right wing';
  leftWing.position.set(.055,.035,-.025);rightWing.position.set(-.055,.035,-.025);rightWing.scale.x=-1;group.add(leftWing,rightWing);
  for(const pivot of [leftWing,rightWing]){
    // Dark primaries belong to this one coloured surface, without overlapping decals.
    add(wing,wingMaterial,0,0,0,1,1,1,pivot);
  }
  const feet=new THREE.Group();feet.name='Gull / feet';group.add(feet);
  for(const side of [-1,1]){add(leg,ochre,side*.035,-.10,.025,1,1,1,feet);add(sphere,ochre,side*.035,-.155,.05,.028,.014,.075,feet);}
  const update=(time:number,action:MiniatureBirdAction)=>{
    if(!Number.isFinite(time))throw new Error('Bird time must be finite');
    const flap=action==='flap'?Math.sin(time*8.5)*.58:action==='glide'?.08:0;
    // Both wings use the same local geometry; reflection mirrors the pose.
    leftWing.rotation.set(0,action==='perch'?1.27:0,action==='perch'?-.2:flap);
    rightWing.rotation.set(0,-leftWing.rotation.y,-leftWing.rotation.z);
    feet.rotation.x=action==='perch'?0:1.1;feet.position.y=action==='perch'?0:.055;
  };update(0,'glide');return {group,leftWing,rightWing,feet,update};
}
