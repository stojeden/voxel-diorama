import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createRibbonBuilding,getRibbonPlan,type RibbonVariant} from './RibbonBuilding';
import {createScalePeople} from './ScalePeople';
import {BLOCK_21} from './Block21';
import {createQuarterPaving,pavingStrip,pavingRectangle} from './QuarterPaving';
import {createBuildingAddresses} from './BuildingAddresses';

export type RibbonSelection=RibbonVariant|'all';
/** Two architectural specimens; not a substitute for the approved estate layout. */
export function createRibbonStudy(block21=false,withSigns=true){
  const group=new THREE.Group();group.name='B3 / łamańce Rataje';
  const offsets=block21?{low:[-48,0],high:[0,0]} as const:{low:[-80,45],high:[0,0]} as const,members=new Map<RibbonVariant,THREE.Group>();
  for(const variant of (block21?['low']:['low','high']) as RibbonVariant[]){
    const definition=block21?BLOCK_21:variant,member=new THREE.Group(),plan=getRibbonPlan(definition),b=plan.bounds;member.name=block21?'Osiedle Słoneczne 21':'Ribbon study / '+variant;member.position.set(offsets[variant][0],0,offsets[variant][1]);member.add(createRibbonBuilding(definition));
    if(!block21){const base=new THREE.Mesh(new RoundedBoxGeometry(b.maxX-b.minX+8,.3,b.maxZ-b.minZ+10,2,.12),new THREE.MeshStandardMaterial({color:0xc8c2a9,roughness:1}));base.name='Ribbon / presentation base';base.position.set((b.minX+b.maxX)/2,-.13,(b.minZ+b.maxZ)/2);base.receiveShadow=true;member.add(base);}
    const poses=plan.entrances.filter((_,i)=>i===0||i===(block21?5:Math.floor(plan.entrances.length/2))).map(e=>({x:e.x+e.normal[0]*2,z:e.z+e.normal[1]*2,heading:Math.atan2(-e.normal[0],-e.normal[1]),floorY:block21?.045:.02}));const people=createScalePeople(poses);people.name='Ribbon / people';member.add(people);members.set(variant,member);group.add(member);
    if(block21){
      // Paving and lawn partition one surface instead of stacking coplanar faces.
      const paths=plan.entrances.map(e=>({id:`21/${e.letter}`,width:1.8,points:[[e.x+e.normal[0]*.04,e.z+e.normal[1]*.04],[e.x+e.normal[0]*1.5,e.z+e.normal[1]*1.5],[e.x+e.normal[0]*1.5,18]] as [number,number][]}));
      const patches=[...pavingStrip('front-walk',[[b.minX-3,18],[b.maxX+3,18]],2,0xd5cbb0),...paths.flatMap(p=>pavingStrip(p.id,p.points,p.width,0xd5cbb0)),{id:'lawn',points:pavingRectangle((b.minX+b.maxX)/2,3,b.maxX-b.minX+12,44),color:0x8e9b58}];
      const paving=createQuarterPaving(patches);member.add(paving);
      member.userData.entrancePaths=paths;
      if(withSigns)member.add(createBuildingAddresses(21,plan.entrances));
    }
  }
  let selection:RibbonSelection=block21?'low':'high';
  const select=(value:RibbonSelection)=>{selection=block21?'low':value;for(const [id,member]of members)member.visible=selection==='all'||id===selection;};select(selection);
  const cameraView=(rear:boolean)=>{const variant=selection==='low'?'low':'high',plan=getRibbonPlan(block21?BLOCK_21:variant),entry=plan.entrances[block21?5:Math.floor(plan.entrances.length/2)],n=entry.normal,o=offsets[variant],sign=rear?-1:1,depth=rear?-plan.thickness:0,x=entry.x+n[0]*depth+o[0],z=entry.z+n[1]*depth+o[1];return {p:[x+n[0]*sign*22+3,5.2,z+n[1]*sign*22] as [number,number,number],t:[x,4,z] as [number,number,number]};};
  return {group,select,getBounds(){group.updateMatrixWorld(true);const b=new THREE.Box3();for(const member of members.values())if(member.visible)b.union(new THREE.Box3().setFromObject(member));return b;},getStreetView(){return cameraView(false);},getRearView(){return cameraView(true);}};
}
