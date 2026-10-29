import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createFamilyBuilding, getFamilyPlan } from './BuildingFamily';

export type FamilySelection='all'|'short'|'long'|'corner';

/** Architecture-only comparison, deliberately not a second landscaped neighbourhood. */
export function createFamilyStudy(){
  const group=new THREE.Group();
  group.name='B3 / rodzina bloków';
  const padMaterial=new THREE.MeshStandardMaterial({color:0xc7bd9f,roughness:1});
  const labels={short:'KRÓTKI',long:'DŁUGI',corner:'NAROŻNY'};
  const positions={short:[-34,-2.5],long:[-21,-2.5],corner:[9,-8]} as const;
  const members=new Map<Exclude<FamilySelection,'all'>,THREE.Group>();
  for(const variant of ['short','long','corner'] as const){
    const member=new THREE.Group();member.position.set(positions[variant][0],0,positions[variant][1]);
    const building=createFamilyBuilding(variant);member.add(building);
    const plan=getFamilyPlan(variant),b=plan.bounds;
    const width=b.maxX-b.minX,depth=b.maxZ-b.minZ;
    const pad=new THREE.Mesh(new RoundedBoxGeometry(width+2.2,.35,depth+3,2,.1),padMaterial);
    pad.position.set(width/2,-.225,depth/2+.3);pad.receiveShadow=true;member.add(pad);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,512,96);ctx.fillStyle='#4b5e4b';
    ctx.font='500 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(labels[variant],256,48);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Mesh(new THREE.PlaneGeometry(4.5,.84),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    label.rotation.x=-Math.PI/2;label.position.set(width/2,-.045,depth+1.2);member.add(label);
    members.set(variant,member);group.add(member);
  }
  let selection:FamilySelection='all';
  return {
    group,
    select(value:FamilySelection){selection=value;for(const [id,member]of members)member.visible=value==='all'||id===value;},
    getBounds(){
      const bounds=new THREE.Box3();group.updateMatrixWorld(true);
      for(const [id,member]of members)if(selection==='all'||id===selection)bounds.union(new THREE.Box3().setFromObject(member));
      return bounds;
    },
  };
}
