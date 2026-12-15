import * as THREE from 'three';
import {cellarFace,recessedShell,type Opening} from './WindowRecess';
import type {FamilyPlan,FamilyPart} from './BuildingFamily';
import type {RibbonPlan,RibbonPart} from './RibbonBuilding';

export const BASEMENT_HEIGHT=1.35;
type Plan=FamilyPlan|RibbonPlan;

// Parts are freshly generated, in coordinates relative to the residential floor.
// The outside door, canopy and intercom stay at the pavement. The rise is inside.
export function anchorDoors(parts:(FamilyPart|RibbonPart)[],lift:number){
  if(!lift)return;
  for(const p of parts)if(p.purpose==='entry'){
    if(p.h>3){p.h+=lift;p.y-=lift/2;} // full-height stair stripe
    else p.y-=lift;
  }
}

export function cellarBays(plan:Plan){
  return plan.edges.flatMap(edge=>{
    const doors=plan.entrances.filter(d=>d.edgeId===edge.id);
    let last=-Infinity;
    return plan.openings.filter(o=>o.edgeId===edge.id&&o.kind==='window'&&o.y<3)
      .sort((a,b)=>a.along-b.along).flatMap(({along})=>{
        if(along<1||along>edge.length-1||along-last<2.8||doors.some(d=>Math.abs(d.along-along)<2.05))return [];
        last=along;
        return [{edge,along}];
      });
  });
}

const unit=new THREE.BoxGeometry();
const concrete=new THREE.MeshStandardMaterial({color:0x847d70,roughness:1});
const paint=new THREE.MeshStandardMaterial({roughness:.88});
export function finishGroundFloor(group:THREE.Group,plan:Plan,lift:number){
  if(!lift)return group;
  group.userData.residentialLift=lift;
  for(const child of group.children){
    if(child.name==='continuous-plinth'&&child instanceof THREE.Mesh){
      // Keep the original footprint (including concave corners) and shared geometry.
      child.geometry.computeBoundingBox();
      child.scale.y=lift/child.geometry.boundingBox.max.y;
      child.material=concrete;
    }else child.position.y+=lift;
  }
  const cuts:Opening[]=[];
  const plinth=group.getObjectByName('continuous-plinth') as THREE.Mesh;
  const boxes:{matrix:THREE.Matrix4;color:number}[]=[];
  for(const [i,{edge,along}] of cellarBays(plan).entries()){
    const tx=(edge.to[0]-edge.from[0])/edge.length,tz=(edge.to[1]-edge.from[1])/edge.length;
    const box=(dx:number,y:number,depth:number,w:number,h:number,d:number,color:number)=>{
      const x=edge.from[0]+tx*(along+dx)+edge.normal[0]*depth;
      const z=edge.from[1]+tz*(along+dx)+edge.normal[1]*depth;
      const matrix=new THREE.Matrix4().makeRotationY(-Math.atan2(tz,tx)).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z);
      boxes.push({matrix,color});
    };
    const w=i%5===3?.79:.98,y=.78;
    if(group.userData.recessed){
      cuts.push({edge,x:along,y:y/plinth.scale.y,w:w+.085,h:.53/plinth.scale.y});
      box(0,y,cellarFace-.009,w,.43,.018,[0x19252a,0x38454a,0x273337,0x202524][i%4]);
      for(const side of [-1,1])box(side*(w+.025)/2,y,-.007,.068,.54,.085,0xaaa18d);
      box(0,y+.24,-.007,w+.066,.067,.088,0x9b927f);
      box(0,y-.25,.07,w+.18,.08,.24,0xc0b29b);
      box(0,y,-.015,.039,.44,.043,0x948e7e);
      if(i%3===0)for(const side of [-1,1])box(side*w*.25,y,.022,.025,.46,.028,0x403e36);
      continue;
    }
    box(0,y,.09,w+.12,.54,.055,0x423e37);
    box(0,y,.122,w,.43,.018,[0x19252a,0x38454a,0x273337,0x202524][i%4]);
    for(const side of [-1,1])box(side*(w+.05)/2,y,.145,.05,.48,.095,0xaaa18d);
    box(0,y+.245,.145,w+.12,.06,.10,0x9b927f);
    box(0,y-.255,.17,w+.18,.08,.19,0xc0b29b);
    box(0,y,.146,.039,.44,.036,0x948e7e);
    if(i%3===0)for(const side of [-1,1])box(side*w*.25,y,.174,.025,.46,.028,0x403e36);
  }
  if(!boxes.length)return group;
  if(cuts.length)recessedShell(plinth,plan,cuts,true);
  const mesh=new THREE.InstancedMesh(unit,paint,boxes.length);
  mesh.name='Estate / cellar windows';
  boxes.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(color));});
  mesh.receiveShadow=true;
  group.add(mesh);
  return group;
}
