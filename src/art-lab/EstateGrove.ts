import * as THREE from 'three';
import type {WindVector} from '../environment/wind';
import {createCanopy} from './Canopy';
import {createEstateGrass} from './EstateGrass';

type Kind='birch'|'poplar'|'rowan';
type Site=readonly [x:number,z:number,height:number,kind:Kind];
export const groveSites:readonly Site[]=[
  [107,31,10,'birch'],[113,29,12,'birch'],[115,34,8,'birch'],
  [169,29,19,'poplar'],[176,26,15,'poplar'],[181,33,21,'poplar'],
  [84,-44,10,'birch'],[91,-48,13,'birch'],[96,-43,7,'rowan'],
  [144,-49,17,'poplar'],[152,-53,20,'poplar'],[159,-51,14,'poplar'],
  [183,-76,14,'birch'],[189,-80,10,'birch'],[198,-78,9,'rowan'],
];
export const gardenBeds=[[61,34.8],[72,34.8],[84,34.8],[91,34.8],[55,19.5],[75,19.5]] as const;
type PlantCheck=(x:number,z:number,r:number)=>boolean;
type Finish=(material:THREE.MeshStandardMaterial)=>THREE.MeshStandardMaterial;

function stream(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function batch(){
  const matrices:THREE.Matrix4[]=[],colors:number[]=[];
  const transform=new THREE.Object3D();
  function add(x:number,y:number,z:number,w:number,h:number,d:number,c:number,tilt=0,turn=0){
    transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(0,turn,tilt);
    transform.updateMatrix();matrices.push(transform.matrix.clone());colors.push(c);
  }
  function mesh(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,shadows=true){
    const object=new THREE.InstancedMesh(geometry,material,matrices.length);
    const color=new THREE.Color();
    matrices.forEach((m,i)=>{object.setMatrixAt(i,m);object.setColorAt(i,color.setHex(colors[i]));});
    object.name=name;object.castShadow=shadows;object.receiveShadow=true;object.computeBoundingSphere();
    return object;
  }
  return {add,mesh};
}

const foliage={
  birch:[0x455b32,0x737e39,0x96a640,0xb4be52],
  rowan:[0x334a31,0x556b30,0x7f922f,0xadb745],
  poplar:[0x2d493b,0x456648,0x6d8946,0x9ca84e],
};

export function plantGrove(root:THREE.Group,paint:Finish,canPlant:PlantCheck){
  const random=stream(2753),unit=new THREE.IcosahedronGeometry(1,0);
  const wood=batch(),shrubs=batch(),blooms=batch(),edging=batch();
  const leaf=paint(new THREE.MeshStandardMaterial({roughness:1,flatShading:true}));
  const bark=paint(new THREE.MeshStandardMaterial({roughness:.98}));
  const garden=new THREE.Group();garden.name='Słoneczne / ogrody i zadrzewienia';
  const up=new THREE.Vector3(0,1,0);
  function stem(a:THREE.Vector3,b:THREE.Vector3,r:number,c:number){
    const axis=b.clone().sub(a),center=a.clone().lerp(b,.5);
    // Stems use the same local origin as their crowns.
    const angle=Math.atan2(axis.z,axis.x);
    wood.add(center.x,center.y,center.z,r,axis.length(),r,c,-axis.angleTo(up),-angle);
  }
  function crown(kind:Kind,h:number,r:number,base:number){
    const leaves=batch(),berries=batch(),palette=foliage[kind],tower=kind==='poplar';
    const layers=tower?10:5;
    for(let i=0;i<layers;i++){
      const t=i/(layers-1);
      const radius=r*(tower?.61+.27*Math.sin(t*3):kind==='rowan'?1.09:.94)*Math.sqrt(1-t*t*.96);
      const level=h*(tower?.32+.62*t:kind==='rowan'?.58+.26*t:.56+.38*t)-base;
      for(let j=0;j<7;j++){
        const a=j*2.39996+i*1.72+base,s=r*(.32+.21*random())*(1-.36*t);
        const radial=radius*(j===0?.12:.52+random()*.42);
        const x=radial*Math.cos(a)+.21*t,z=radial*Math.sin(a);
        const y=level+s*(random()-.45);
        const tint=palette[Math.min(3,Math.floor(t*2+random()*2))];
        leaves.add(x,y,z,s,tower?h*.094:s*1.25,s,tint,random()-.5,a);
        for(let l=0;l<3;l++){
          const side=a+random()*2-1;
          const size=s*(.25+.32*random());
          const dx=Math.cos(side)*s*.83,dz=Math.sin(side)*s*.83;
          const dy=s*(random()-.55);
          leaves.add(x+dx,y+dy,z+dz,size,kind==='birch'?size*2.4:size,size,palette[Math.min(3,Math.floor(t*1.8+random()*2.5))],side,a);
          if(kind==='rowan'&&j>0&&i<4&&l<2){
            for(let k=0;k<3;k++)berries.add(x+dx*1.32+.1*(k-1),y+dy-.1*random(),z+dz*1.32,.12,.105,.115,k===1?0xf66b16:0xc52c0f);
          }
        }
      }
    }
    const mesh=leaves.mesh('tree-crown',unit,leaf);
    if(kind==='rowan')mesh.add(berries.mesh('Jarzębina / owoce',unit,leaf,false));
    return mesh;
  }
  // Keep the original root locations, trunk buffers and wind pivots of the P1 garden.
  const replace:THREE.InstancedMesh[]=[];
  root.traverse(o=>{
    if(o instanceof THREE.InstancedMesh&&o.name==='tree-crown'&&o.parent){
      const {x,z}=o.parent.position;
      if((x===53&&[37,63,73].includes(z))||(x===68&&z===71)||(x===49.8&&z===58.8))replace.push(o);
    }
  });
  for(const old of replace){
    const pivot=old.parent!,{x,y,z}=pivot.position;
    const kind=z===73||z===71?'rowan':x===49.8?'poplar':'birch';
    pivot.remove(old);
    pivot.add(crown(kind,y/.48,kind==='rowan'?1.85:kind==='birch'?2.15:1.55,y));
  }
  for(const [x,z,h,kind] of groveSites){
    const r=kind==='poplar'?1.6:2.1,base=h*.36;
    const pivot=new THREE.Group();pivot.position.set(x,base,z);garden.add(pivot);
    pivot.add(crown(kind,h,r,base));
    const birch=kind==='birch',colour=birch?0xe2d9bf:0x64503b;
    const from=new THREE.Vector3(x,0,z),to=new THREE.Vector3(x+.14,h*.78,z);
    stem(from,to,.16,colour);
    for(let i=0;i<6;i++){
      const a=i*2.39996;
      stem(from.clone().lerp(to,.46+.044*i),new THREE.Vector3(x+Math.cos(a)*r*.72,h*.69,z+Math.sin(a)*r*.72),.068,colour);
    }
    if(birch)for(let i=0;i<12;i++){
      const t=(i+random())*.057,a=i*2.39996;
      wood.add(x+.14*t+.108*Math.cos(a),.78*h*t,z+.108*Math.sin(a),.057,.03+random()*.064,.09+random()*.048,0x584e45,random()*.3-.15,-a);
    }
    root.userData.planting.push({kind:'tree-trunk',x,z,radius:.2});
  }
  function border(x:number,z:number,r:number,count:number,colour:number){
    for(let i=0;i<count;i++){
      const a=i*2.39996,rho=Math.sqrt(random())*r;
      const px=x+rho*Math.cos(a),pz=z+rho*Math.sin(a)*.56;
      const size=.16+.24*random();
      shrubs.add(px,size*.65,pz,size,size*(.7+random()),size,[0x485d30,0x667835,0x839746][i%3],a);
      if(i%3===0)continue;
      const high=.32+random()*.51;
      wood.add(px,high/2,pz,.016,high,.016,0x57632d);
      for(let k=0;k<4;k++)blooms.add(px+.075*Math.cos(k*2),high-.06*k,pz+.06*Math.sin(k*2),.079,.077,.08,k===0?0xffdda2:colour,a);
    }
  }
  for(const [i,[x,z]] of gardenBeds.entries()){
    if(!canPlant(x,z,2.1))continue;
    const side=z<25?-1:1;
    const tint=[0xd34837,0xf2bc39,0xc97988][i%3];
    border(x,z,1.53,34,tint);
    for(let j=0;j<7;j++){
      const px=x-.95+.31*j,pz=z-side*.68;
      const h=.68+.69*random();
      wood.add(px,h/2,pz,.019,h,.019,0x577043);
      for(let k=0;k<6;k++){
        const a=k*2.4;
        blooms.add(px+.045*Math.cos(a),h-.092*k,pz+.045*Math.sin(a),.084,.092,.084,k===0?0xffdda2:tint,a);
      }
    }
    root.userData.planting.push({kind:'shrub',x,z,radius:2.1});
    if(i===2)continue;
    for(let j=-4;j<=4;j++)edging.add(x+j*.39,.27,z+side*1.14,.074,.54+random()*.045,.074,0x597369);
    for(const y of [.14,.44])edging.add(x,y,z+side*1.14,3.22,.058,.06,0x547168);
  }
  for(const [x,z] of [[49.8,58.8],[55,74.9],[56,60],[66,71],[68,70],[74,68],[83,-47],[92,-45]]){
    if(canPlant(x,z,1.24)){
      border(x,z,.83,14,z<0?0xf3cb52:0xd67a76);
      root.userData.planting.push({kind:'shrub',x,z,radius:1.24});
    }
  }
  // Low, irregular clumps break up the clipped edge without planting on the path.
  for(const [x,z] of [[49,76.4],[54,76.8],[57.5,73.8],[63.2,75.2],[62.7,66],[71,74],[74,60],[64,36.4],[81,36.3],[88,33.8],[78,-46],[80,-49],[91,-42],[103,-46]]){
    if(!canPlant(x,z,1.08))continue;
    root.userData.planting.push({kind:'shrub',x,z,radius:1.08});
    for(let i=0;i<16;i++){
      const a=i*2.39,px=x+Math.sin(a)*random()*.8,pz=z+Math.cos(a)*random()*.54;
      const h=.14+random()*.22;
      shrubs.add(px,h*.52,pz,.19,h*.66,.14,[0x777e30,0x687939,0x93a04c][i%3],a*.13,a);
      if(i%3)blooms.add(px,h*1.12,pz,.062,.047,.061,i%2?0xffcc48:0xfff1cc);
    }
  }
  garden.add(wood.mesh('Grove / stems',new THREE.CylinderGeometry(.76,1,1,6),bark),
    edging.mesh('Grove / edging',new THREE.BoxGeometry(),bark),
    shrubs.mesh('Grove / shrubs',unit,leaf),blooms.mesh('Grove / flowers',unit,leaf,false));
  root.add(garden);
}

export function createGrove(estate=false){
  const grass=createEstateGrass(),canopy=createCanopy(estate);
  return {grass,canopy,dispose(){grass.dispose();canopy.dispose();},update(time:number,wind:WindVector,snow:number,camera:THREE.Vector3,sun:THREE.Vector4){
    grass.update(time,wind,snow,camera,sun);
  }};
}
