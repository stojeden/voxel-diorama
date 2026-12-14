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

export function morningPassenger(person:MiniaturePerson){
  const {head,body}=person.joints;
  body.getObjectByName('hero/scarf')!.visible=false;
  accessories(head,part=>{
    for(const s of [-1,1]){
      part(0x51362b,s*.043,.044,.103,.038,.007,.012,-s*.13,true);
      part(0x513928,s*.103,.03,-.01,.035,.114,.108,0,true);
    }
    part(0x624333,-.032,.086,.064,.148,.059,.075,.29,true);
    part(0x79553b,-.061,.08,.073,.097,.03,.072,.47,true);
    part(0x513928,.068,.078,.052,.086,.068,.086,-.46,true);
  });
  accessories(body,part=>{
    const wool=0xc38334,leather=0x834326;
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
