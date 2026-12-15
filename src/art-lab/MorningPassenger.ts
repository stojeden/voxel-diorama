import {createPassengerHead} from './Residents';
import {tailor} from './Tailoring';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {MiniaturePerson} from './MiniaturePeople';

// Bake the small sewn and leather details once per moving bone.
function accessories(parent:THREE.Object3D,build:(part:Part)=>void){
  const pieces:THREE.BufferGeometry[]=[];
  build((color,x,y,z,w,h,d,roll=0,round=false)=>{
    const shape=round?new THREE.SphereGeometry(.5,10,7).toNonIndexed():new THREE.BoxGeometry().toNonIndexed();
    shape.scale(w,h,d).rotateZ(roll).translate(x,y,z);
    const tint=new THREE.Color(color),colors=[];
    for(let i=0;i<shape.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
    shape.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    pieces.push(shape);
  });
  const mesh=new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88}));
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
}
type Part=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,roll?:number,round?:boolean)=>void;

// Only this passenger owns the modified geometry. The standalone miniature
// and earlier pilots keep their shared materials and their original joints.
function tailorPassenger(body:THREE.Group,painted:boolean){
  const digit=painted?new THREE.SphereGeometry(.57,7,5):null;
  const fabrics=new Map<THREE.MeshStandardMaterial,THREE.MeshStandardMaterial>();
  const patterns=new Map<string,THREE.BufferGeometry>();
  const trouser=(lower:boolean)=>{
    const rows=lower?[[.46,-.5],[.55,-.46],[.51,-.39],[.57,-.33],[.48,-.27],[.51,.12],[.59,.32],[.55,.39],[.58,.5]]
      :[[.43,-.5],[.51,-.42],[.46,-.34],[.54,-.26],[.55,.18],[.59,.38],[.53,.5]];
    return new THREE.LatheGeometry(rows.map(([r,y])=>new THREE.Vector2(r,y)),10);
  };
  body.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    if(o.name.endsWith('-shoe')){
      const shoe=o.geometry.clone(),v=shoe.getAttribute('position');
      const colors=[];
      for(let i=0;i<v.count;i++){
        const toe=THREE.MathUtils.smoothstep(v.getZ(i),-.23,.48);
        v.setY(i,(v.getY(i)+.5)*(1.3-.63*toe)-.5);
        v.setX(i,v.getX(i)*(.85+.1*toe));
        const c=new THREE.Color(v.getY(i)<-.31?0x352f2a:0x674932);
        colors.push(c.r,c.g,c.b);
      }
      shoe.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));shoe.computeVertexNormals();
      o.geometry=shoe;o.material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83});
      return;
    }
    if(digit&&(o.name==='person/finger'||o.name==='person/fingertip')){
      o.geometry=digit;
      return;
    }
    if(o.name==='person/palm'){
      o.geometry=new THREE.SphereGeometry(.55,10,7);
      return;
    }
    if(!['person/torso','person/upper-sleeve','person/lower-sleeve','person/shin','person/thigh','person/shoulder','person/elbow'].includes(o.name))return;
    let fabric=fabrics.get(o.material);
    if(!fabric){
      fabric=(o.material as THREE.MeshStandardMaterial).clone();
      tailor(fabric,true);fabrics.set(o.material,fabric);
    }
    o.material=fabric;
    if(o.name==='person/shoulder'||o.name==='person/elbow')return;
    let pattern=patterns.get(o.name);
    if(!pattern){
      if(o.name==='person/shin'||o.name==='person/thigh')pattern=trouser(o.name==='person/shin');
      else if(o.name.endsWith('sleeve')){
        pattern=new THREE.LatheGeometry([[.42,-.5],[.47,-.45],[.46,-.38],[.56,-.32],[.49,-.25],[.55,-.17],[.53,.19],[.49,.39],[.4,.5]].map(([r,y])=>new THREE.Vector2(r,y)),10);
      }else pattern=(o.geometry as THREE.BufferGeometry).clone();
      const v=pattern.getAttribute('position');
      for(let i=0;i<v.count;i++){
        const y=v.getY(i),angle=Math.atan2(v.getX(i),v.getZ(i));
        const fold=1+.043*Math.sin(24*y+angle)*Math.max(0,.68-y)+.023*Math.cos(angle*5+y*3);
        v.setX(i,v.getX(i)*fold);v.setZ(i,v.getZ(i)*fold);
      }
      pattern.computeVertexNormals();patterns.set(o.name,pattern);
    }
    o.geometry=pattern;
  });
}

export function morningPassenger(person:MiniaturePerson,portraits:import('./Residents').PortraitMode=false){
  const {head,body}=person.joints;
  if(portraits){
    tailorPassenger(body,portraits==='estate');
  }
  body.getObjectByName('hero/scarf')!.visible=false;
  if(portraits==='estate'){
    head.clear();
    head.position.set(0,1.578,.029);
    head.add(createPassengerHead());
  }else accessories(head,part=>{
    for(const s of [-1,1]){
      if(portraits){
        part(0x322722,s*.041,.019,.106,.019,.021,.015,0,true);
        part(0xffe5bc,s*.038,.023,.114,.005,.006,.003,0,true);
        part(0xb87558,s*.116,-.005,.014,.018,.032,.012,0,true);
        part(0x533529,s*.097,.038,.045,.021,.081,.043,-s*.2,true);
      }
      part(0x51362b,s*.043,.044,.103,.038,.007,.012,-s*.13,true);
      part(0x513928,s*.103,.03,-.01,.035,.114,.108,0,true);
    }
    if(portraits){
      part(0x88473b,0,-.055,.099,.042,.007,.008,0,true);
      part(0x835837,.034,.103,.057,.091,.044,.055,-.29,true);
    }
    part(0x624333,-.032,.086,.064,.148,.059,.075,.29,true);
    part(0x79553b,-.061,.08,.073,.097,.03,.072,.47,true);
    part(0x513928,.068,.078,.052,.086,.068,.086,-.46,true);
  });
  accessories(body,part=>{
    const wool=portraits==='estate'?0xa66e3c:0xc38334,leather=0x834326;
    part(0x28443f,0,.977,0,.411,.138,.26,0,true);
    for(const s of [-1,1])part(0x314e46,.126*s,1.055,.122,.103,.027,.02,s*.35);
    part(leather,-.01,1.186,.139,.034,.555,.015,-.65);
    part(leather,-.01,1.186,-.131,.034,.555,.015,-.65);
    part(leather,.16,1.388,0,.033,.031,.28);
    part(leather,-.205,.958,-.045,.098,.244,.314);
    part(0xad6132,-.212,1.014,-.042,.103,.146,.326);
    part(0xd19a58,-.267,.973,-.04,.012,.039,.05);
    part(wool,0,1.413,.011,.327,.122,.269,0,true);
    part(0x985424,-.048,1.299,.155,.091,.224,.037,-.18);
    part(wool,.027,1.258,.178,.085,.315,.033,.19);
    for(const y of [1.124,1.145])part(0xf4cf86,.05,y,.196,.086,.009,.005,.19);
    part(0xe4a349,0,1.391,.124,.144,.095,.089,.2,true);
  });
  const geo=new THREE.CircleGeometry(1,24);
  geo.rotateX(-Math.PI/2);
  const rgba=new Float32Array(geo.attributes.position.count*4);
  rgba.set([.024,.017,.021,.62]);
  geo.setAttribute('color',new THREE.BufferAttribute(rgba,4));
  const contact=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  contact.name='Passenger / contact';
  contact.scale.set(.39,1,.48);contact.position.set(0,.006,.04);
  person.group.add(contact);
  return contact;
}
