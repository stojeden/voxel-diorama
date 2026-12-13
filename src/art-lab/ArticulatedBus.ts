import * as THREE from 'three';
import {addDetail,type Box} from './ServiceDetail';
import {busDetail} from './BusDetail';
import {TRANSIT,transitBusDoors} from './TransitStudy';

const ivory=0xf5dfad,red=0xb33923,rubber=0x232e32,metal=0x939789;
export const joint=-4.5,rearAxle=-5.27;
export const busExtension=8;
export const rearDoor={...transitBusDoors()[0],x:-7};
const rearX=rearDoor.x-joint;

function trailer(box:Box){
  box(-4,.325,0,7,.25,2.29,rubber);
  box(-4,2.72,0,7,.42,2.3,ivory);
  box(-4,2.94,0,6.83,.106,2.16,ivory);
  box(-4,3.051,0,1.22,.117,1.36,metal);
  for(const s of [-1,1]){
    const spans=s===1?[[-7.5,rearX-.45],[rearX+.45,-.5]]:[[-7.5,-.5]];
    for(const [a,b] of spans){
      const x=(a+b)/2,w=b-a;
      box(x,.936,s*1.096,w,1.049,.128,red);
      box(x,1.417,s*1.163,w,.068,.036,ivory);
      box(x,1.981,s*1.102,w,1.045,.107,ivory);

      box(x,2.216,s*1.188,w,.039,.037,rubber);
      box(x,.514,s*1.178,w,.051,.035,rubber);
      const n=Math.max(1,Math.round(w/1.26));
      for(let j=1;j<n;j++)box(a+j*w/n,1.935,s*1.189,.071,.98,.04,rubber);
    }
    box(-4,2.79,s*1.156,7,.068,.052,red);
    box(-4,.291,s*1.16,7,.27,.035,ivory);
    for(let i=0;i<5;i++)box(-6.96,.79+i*.109,s*1.179,.75,.054,.03,rubber);
    box(-7.529,.891,s*.92,.082,.39,.195,0xec6a27);
    box(-7.528,1.12,s*.92,.082,.091,.195,ivory);
  }
  box(-7.44,1.497,0,.12,2.117,2.13,ivory);
  box(-7.503,.915,0,.043,.956,2.22,red);

  box(-7.536,.392,0,.165,.21,2.31,rubber);
  box(-7.635,.396,0,.054,.14,.53,ivory);
  box(-.56,1.49,0,.12,2.1,2.23,rubber);
}

function destination(text:string){
  const c=document.createElement('canvas');c.width=512;c.height=96;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='#19282a';ctx.fillRect(0,0,512,96);
  ctx.fillStyle='#ffe2a1';ctx.font='bold 73px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,51,483);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.69,.316),new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffe6c1,emissiveIntensity:.39}));
  sign.position.set(4.063,2.684,TRANSIT.bus.z);sign.rotation.y=Math.PI/2;
  return sign;
}

// The original vehicle still owns its boarding anchors and front door hinges.
export function articulate(group:THREE.Group,moving:boolean,withSigns:boolean){
  const z=TRANSIT.bus.z;
  const unit=new THREE.BoxGeometry(),paint=new THREE.MeshStandardMaterial({roughness:.61,metalness:.1});
  const body=group.getObjectByName('Transit / warm') as THREE.InstancedMesh;
  const enamel=new THREE.MeshStandardMaterial({color:ivory,roughness:.49,metalness:.13});
  body.material=enamel;
  const surrounds=group.getObjectByName('Sunny journey / window surrounds') as THREE.Mesh;
  if(surrounds)surrounds.material=enamel;
  addDetail(group,'Bus / enamel',busDetail,unit,paint);
  if(withSigns)group.add(destination(moving?'1  CENTRUM':'SŁONECZNE'));
  const rear=new THREE.Group();rear.name='Bus / trailer';rear.position.set(joint,0,z);group.add(rear);
  addDetail(rear,'Bus / rear body',trailer,unit,paint);
  // The tail windows reflect the sky without becoming transparent into an empty shell.
  const rearPaint=new THREE.MeshStandardMaterial({roughness:.36,metalness:.14,color:0x455f6d});
  addDetail(rear,'Bus / glass',box=>{
    for(const s of [-1,1]){
      const spans=s===1?[[-7.5,rearX-.45],[rearX+.45,-.5]]:[[-7.5,-.5]];
      for(const [a,b] of spans)box((a+b)/2,1.94,s*1.16,b-a-.12,.953,.035,0xffffff);
    }
    box(-7.519,1.94,0,.036,.96,1.858,0xffffff);
  },unit,rearPaint);
  const hinges=[-1,1].map(s=>{
    const hinge=new THREE.Group();hinge.position.set(rearX+s*.45,.45,1.16);
    hinge.name=`Bus / rear hinge ${s}`;
    const leaf=new THREE.Mesh(new THREE.BoxGeometry(.438,2.06,.049),new THREE.MeshStandardMaterial({color:0x344c53}));
    leaf.position.set(-s*.225,1.03,0);hinge.add(leaf);rear.add(hinge);return hinge;
  });
  const wheel=new THREE.CylinderGeometry(.45,.45,.21,16);wheel.rotateX(Math.PI/2);
  const tyres=new THREE.InstancedMesh(wheel,new THREE.MeshStandardMaterial({color:0x222421}),2);
  const hubs=new THREE.InstancedMesh(wheel,new THREE.MeshStandardMaterial({color:metal,metalness:.34}),2);
  for(let i=0;i<2;i++){
    const s=i*2-1;
    tyres.setMatrixAt(i,new THREE.Matrix4().makeTranslation(rearAxle,.48,s*1.087));
    hubs.setMatrixAt(i,new THREE.Matrix4().makeScale(.55,.55,.31).setPosition(rearAxle,.48,s*1.197));
  }
  rear.add(tyres,hubs);
  const hubcaps=new THREE.InstancedMesh(wheel,hubs.material,4);
  const bolts=new THREE.InstancedMesh(wheel,tyres.material,4);
  for(let i=0;i<4;i++){
    const s=i%2?1:-1,x=TRANSIT.bus.axles[Math.floor(i/2)];
    hubcaps.setMatrixAt(i,new THREE.Matrix4().makeScale(.55,.55,.31).setPosition(x,.48,z+s*1.197));
    bolts.setMatrixAt(i,new THREE.Matrix4().makeScale(.26,.26,.18).setPosition(x,.48,z+s*1.23));
  }

  group.add(hubcaps,bolts);
  // Overlapping diaphragm frames turn progressively between the two car bodies.
  const folds=new THREE.InstancedMesh(unit,paint,17);
  folds.name='Bus / bellows';group.add(folds);
  const mat=new THREE.Matrix4(),v=new THREE.Vector3(),color=new THREE.Color();
  for(let i=0;i<17;i++)folds.setColorAt(i,color.setHex(i%2?0x1d2123:0x8a8881));
  let last=Infinity;
  function update(angle:number,open:number){
    hinges[0].rotation.y=open*Math.PI*.48;hinges[1].rotation.y=-hinges[0].rotation.y;
    if(last===angle)return;
    last=angle;rear.rotation.y=angle;
    for(let i=0;i<17;i++){
      const t=i/16,offset=i%2?.09:0;
      mat.makeRotationY(t*angle).scale(v.set(i%2?.128:.049,2.54-offset,2.27-offset));
      mat.setPosition(joint+.5-t*.5*(1+Math.cos(angle)),1.665,z+t*.5*Math.sin(angle));
      folds.setMatrixAt(i,mat);
    }
    folds.instanceMatrix.needsUpdate=true;
    folds.computeBoundingSphere();
  }
  update(0,0);
  return update;
}
