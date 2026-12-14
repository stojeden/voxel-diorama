import * as THREE from 'three';
import {pavilionParts} from './PavilionStudy';
import {heatingParts} from './HeatingStudy';
import {nightShopParts} from './NightShopStudy';
import {SUNNY_NIGHT_POSE} from './SunnyCompletion';
import {marketBuildingParts} from './Supermarket';
import {SUNNY_MARKET_BUILDING_POSE} from './SunnyMarketHub';
import {SHOP} from './ShopLayout';
import {TRANSIT} from './TransitStudy';
import type {SunnyWorldContract} from './SunnyWorldContract';
import {schoolParts} from './SchoolStudy';
import {towerParts} from './TowerStudy';
import {SUNNY_INDUSTRIAL_POSES} from './SunnyIndustrial';
import {SUNNY_SERVICE_POSES} from './SunnyQuarterServices';

export function rainShelter(root:THREE.Group,world:SunnyWorldContract){
  const roofs=world.roofs.slice();
  const awnings=world.entrances.filter(e=>e.kind==='residential');
  const covers:THREE.Box3[]=[];
  root.updateWorldMatrix(true,false);
  const inverse=root.matrixWorld.clone().invert();
  root.traverse(o=>{
    if(o.name!=='B3 / wiata do osadzenia')return;
    o.updateWorldMatrix(true,false);
    const r=TRANSIT.roof;
    covers.push(new THREE.Box3(new THREE.Vector3(r.minX,0,r.minZ),new THREE.Vector3(r.maxX,r.underside,r.maxZ))
      .applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));
  });
  function add(pose:{x:number;z:number;rotation?:number},p:{x:number;y:number;z:number;w:number;d:number}){
    const m=new THREE.Matrix4().makeRotationY(pose.rotation??0).setPosition(pose.x,0,pose.z);
    covers.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(p.x,p.y/2,p.z),new THREE.Vector3(p.w,p.y,p.d)).applyMatrix4(m));
  }
  add(SUNNY_SERVICE_POSES.school,schoolParts().find(p=>p.name==='entry-canopy')!);
  add(SUNNY_INDUSTRIAL_POSES.tower,towerParts().find(p=>p.name==='entry-canopy')!);
  for(const p of heatingParts())if(p.name.endsWith('-canopy'))add(SUNNY_INDUSTRIAL_POSES.heating,p);
  for(const p of pavilionParts())if(p.role==='canopy'||p.name==='gallery-slab')add(SUNNY_SERVICE_POSES.pavilion,p);
  for(const p of nightShopParts())if(p.role==='canopy')add(SUNNY_NIGHT_POSE,p);
  for(const p of marketBuildingParts())if(p.role==='canopy')add(SUNNY_MARKET_BUILDING_POSE,p);
  for(const e of world.entrances)if(e.buildingId==='grocery'||e.buildingId==='grocery-main'){
    const a=SHOP.awning;
    add(e,{x:SHOP.center.x-SHOP.door.x,y:a.underside,z:a.depth/2-.16,w:a.width,d:a.depth});
  }
  return (x:number,y:number,z:number)=>{
    for(const {min,max} of covers)if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z&&y<max.y)return true;
    for(const r of roofs)if(x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ&&y<r.surfaceAt(x,z))return true;
    for(const e of awnings){
      const dx=x-e.x,dz=z-e.z;
      if(Math.abs(dx)>2||Math.abs(dz)>2||y>e.y+2.6)continue;
      const [nx,nz]=e.normal,d=dx*nx+dz*nz;
      // Leave head clearance at the drip edge before unfolding the ribs.
      if(d>=-.3&&d<=(e.width===1.12?1.125:1.17)+.18&&Math.abs(dx*nz-dz*nx)<=1.05)return true;
    }
    return false;
  };
}

// Ten stitched gores. The closed target folds the fabric down around the ferrule.
function umbrellaGeometry(){
  const open:number[]=[],folded:number[]=[],colors:number[]=[],indices:number[]=[];
  const point=(x:number,y:number,z:number,tone:number,cloth=false)=>{
    open.push(x,y,z);
    if(cloth)folded.push(x*.085,1.04-Math.hypot(x,z)*1.13,z*.085);
    else folded.push(x,y,z);
    colors.push(tone,tone,tone);
  };
  const n=10,steps=6;
  for(let i=0;i<n;i++){
    const start=open.length/3;
    for(const [r,h] of [[0,1.04],[.18,1.014],[.376,.946],[.515,.845],[.58,.73],[.59,.712]]){
      for(let j=0;j<=steps;j++){
        const a=(i+j/steps)*Math.PI*2/n,bow=Math.sin(j*Math.PI/steps);
        const radius=r*(1-.032*bow);
        point(radius*Math.cos(a),h+.028*bow*r/.59,radius*Math.sin(a),r===.59?1.7:j===0?.55:(i%2?.79:1)+.09*bow,true);
        const k=open.length/3-1;
        if(j&&k>=start+steps+1)indices.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1);
      }
    }
  }
  // Slim shaft and a curved crook below the hand.
  const path=[[0,1.095],[0,1.032],[0,.03],[0,-.108]];
  for(let i=1;i<=9;i++)path.push([.05*(1-Math.cos(i*Math.PI/9)),-.108-.05*Math.sin(i*Math.PI/9)]);
  for(const [i,[x,y]] of path.entries()){
    const angle=Math.max(0,i-3)*Math.PI/9,r=i<2?.014:i===2?.009:.016;
    const k=open.length/3;
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      point(x+r*Math.cos(a)*Math.cos(angle),y+r*Math.cos(a)*Math.sin(angle),r*Math.sin(a),i===2?.45:.17);
      const u=k+j,v=k+(j+1)%6;
      if(i)indices.push(u-6,u,v,v,v-6,u-6);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(open,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  geo.morphAttributes.position=[new THREE.Float32BufferAttribute(folded,3)];
  return geo;
}

const palette=[0xbb392d,0x29707a,0xe29b32,0x435580,0x8e354a,0x63814d];
export function createUmbrellas(root:THREE.Group,world:SunnyWorldContract,daily=false){
  const covered=rainShelter(root,world);
  const staticGrips:((v:number)=>void)[]=[];
  const holders:{actor?:THREE.Object3D;matrix:THREE.Matrix4;open:number;allowed?:()=>boolean;grip?: (v:number)=>void;color:THREE.Color}[]=[];
  const inverse=root.matrixWorld.clone().invert();
  function bindGrip(set:(v:number)=>void){staticGrips.push(set);}
  function stationary(group:THREE.Group,pose:THREE.Matrix4,style:number,seated=false,allowed?:()=>boolean){
    group.updateWorldMatrix(true,false);
    const matrix=inverse.clone().multiply(group.matrixWorld).multiply(pose);
    const e=matrix.elements;
    if(covered(e[12],e[13],e[14]))return false;
    if(seated)matrix.multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0,-.39,0));
    holders.push({matrix,allowed,open:0,color:new THREE.Color(palette[style%6])});
    return true;
  }
  function moving(actor:THREE.Object3D,color:number,allowed?:()=>boolean,grip?:(v:number)=>void){
    if(actor instanceof THREE.Mesh&&actor.morphTargetDictionary?.umbrella!==undefined){
      const index=actor.morphTargetDictionary.umbrella;
      grip=v=>{actor.morphTargetInfluences![index]=v;};
    }
    holders.push({actor,matrix:new THREE.Matrix4(),open:0,allowed,grip,color:new THREE.Color(palette[color])});
  }
  function finish(){
    const geo=umbrellaGeometry();
    const material=new THREE.MeshStandardMaterial({roughness:.48,vertexColors:true,side:THREE.DoubleSide});
    const mesh=new THREE.InstancedMesh(geo,material,holders.length);
    const target=new THREE.Mesh(geo,material);
    mesh.name='Rain / umbrellas';mesh.receiveShadow=true;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Three sizes the morph texture from count on the first write, including
    // when the first rainy frame comes long after a dry start with zero draws.
    if(holders.length)mesh.setMorphAt(0,target);
    mesh.count=0;mesh.visible=false;
    root.add(mesh);
    const frustum=new THREE.Frustum(),projection=new THREE.Matrix4(),bounds=new THREE.Sphere(new THREE.Vector3(),1.15);
    const local=new THREE.Matrix4(),transform=new THREE.Matrix4();
    let rain=false,last=-1,raised=0;
    function update(intensity:number,clock:number,dt:number,camera?:THREE.Camera){
      rain=intensity>(rain?.025:.065);
      const snap=last<0||clock<last||clock-last>1;
      last=clock;
      if(!rain&&!raised){mesh.visible=false;mesh.count=0;return;}
      const next=snap?Number(rain):THREE.MathUtils.clamp(raised+(rain?2.45:-3.15)*dt,0,1);
      if(next!==raised)for(const set of staticGrips)set(next);
      raised=next;
      if(camera){
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld));
      }
      let count=0;
      for(const h of holders){
        const {actor,matrix}=h;
        if(!actor&&h.allowed?.()===false)continue;
        if(actor){
          const {x,y,z}=actor.position;
          if(!actor.visible||h.allowed?.()===false||covered(x,y,z)){
            if(h.open)h.grip?.(0);
            h.open=0;continue;
          }
          matrix.makeRotationY(actor.rotation.y).setPosition(actor.position);
        }
        const previous=h.open;
        h.open=snap?Number(rain):THREE.MathUtils.clamp(h.open+(rain?2.45:-3.15)*dt,0,1);
        if(h.grip&&(previous||h.open))h.grip(h.open);
        if(!h.open)continue;
        if(camera){
          bounds.center.setFromMatrixPosition(matrix);bounds.center.y+=1.65;
          if(!frustum.intersectsSphere(bounds))continue;
        }
        const t=THREE.MathUtils.smoothstep(h.open,0,1);
        local.makeRotationZ(.075).setPosition(.17,1.19,.205);
        transform.multiplyMatrices(matrix,local);
        mesh.setMatrixAt(count,transform);mesh.setColorAt(count,h.color);
        target.morphTargetInfluences![0]=1-t;
        mesh.setMorphAt(count++,target);
      }
      mesh.visible=count>0;
      mesh.count=count;
      if(count){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor!.needsUpdate=true;
        mesh.morphTexture!.needsUpdate=true;
      }
    }
    return {update,count:()=>mesh.count};
  }
  return {stationary,moving,finish,bindGrip,daily};
}
