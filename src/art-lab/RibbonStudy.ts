import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createRibbonBuilding,getRibbonPlan,type RibbonVariant} from './RibbonBuilding';
import {createScalePeople} from './ScalePeople';

export type RibbonSelection=RibbonVariant|'all';
/** Two architectural specimens; not a substitute for the approved estate layout. */
export function createRibbonStudy(){
  const group=new THREE.Group();group.name='B3 / łamańce Rataje';
  const offsets={low:[-80,45],high:[0,0]} as const,members=new Map<RibbonVariant,THREE.Group>();
  for(const variant of ['low','high'] as const){
    const member=new THREE.Group(),plan=getRibbonPlan(variant),b=plan.bounds;member.name=`Ribbon study / ${variant}`;member.position.set(offsets[variant][0],0,offsets[variant][1]);member.add(createRibbonBuilding(variant));
    const base=new THREE.Mesh(new RoundedBoxGeometry(b.maxX-b.minX+8,.3,b.maxZ-b.minZ+10,2,.12),new THREE.MeshStandardMaterial({color:0xc8c2a9,roughness:1}));base.name='Ribbon / presentation base';base.position.set((b.minX+b.maxX)/2,-.13,(b.minZ+b.maxZ)/2);base.receiveShadow=true;member.add(base);
    const poses=plan.entrances.filter((_,i)=>i===0||i===Math.floor(plan.entrances.length/2)).map(e=>({x:e.x+e.normal[0]*2,z:e.z+e.normal[1]*2,heading:Math.atan2(-e.normal[0],-e.normal[1]),floorY:.02}));const people=createScalePeople(poses);people.name='Ribbon / people';member.add(people);members.set(variant,member);group.add(member);
  }
  let selection:RibbonSelection='high';
  const select=(value:RibbonSelection)=>{selection=value;for(const [id,member]of members)member.visible=value==='all'||id===value;};select(selection);
  const cameraView=(rear:boolean)=>{const variant=selection==='low'?'low':'high',plan=getRibbonPlan(variant),entry=plan.entrances[Math.floor(plan.entrances.length/2)],n=entry.normal,o=offsets[variant],sign=rear?-1:1,depth=rear?-9:0,x=entry.x+n[0]*depth+o[0],z=entry.z+n[1]*depth+o[1];return {p:[x+n[0]*sign*22+3,5.2,z+n[1]*sign*22] as [number,number,number],t:[x,4,z] as [number,number,number]};};
  return {group,select,getBounds(){group.updateMatrixWorld(true);const b=new THREE.Box3();for(const member of members.values())if(member.visible)b.union(new THREE.Box3().setFromObject(member));return b;},getStreetView(){return cameraView(false);},getRearView(){return cameraView(true);}};
}
