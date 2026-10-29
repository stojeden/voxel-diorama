import * as THREE from 'three';
import { createCourtyardStudy } from './CourtyardStudy';
import { COURTYARD, transformCourtyardPoint } from './CourtyardLayout';

/** A repeatable load fixture, NOT the geography of the future estate. */
export const SCALE_PLACEMENTS=[
  {id:'quarter-a',x:0,z:0,rotation:0},
  {id:'quarter-b',x:80,z:0,rotation:Math.PI},
  {id:'quarter-c',x:0,z:74,rotation:Math.PI/2},
] as const;
export type ScaleCount=1|3;

export function scaleQuarterFootprints(){
  const b=COURTYARD.bounds;
  return SCALE_PLACEMENTS.map(pose=>({id:pose.id,points:[
    [b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ],
  ].map(point=>transformCourtyardPoint(point as [number,number],pose))}));
}

interface CourtyardTemplate {group:THREE.Group;update:(t:number)=>void}

/** Share static buffers/materials, but retain every detail and every draw object.
 * This intentionally does NOT pretend cloned quarters are cross-quarter batching.
 */
export function assembleScaleStudy(template:CourtyardTemplate){
  const group=new THREE.Group();group.name='B3 / próba skali — nie plan osiedla';
  const quarters=SCALE_PLACEMENTS.map((pose,index)=>{
    const quarter=index===0?template.group:template.group.clone(true);
    quarter.name=pose.id;quarter.position.set(pose.x,0,pose.z);quarter.rotation.y=pose.rotation;
    group.add(quarter);return quarter;
  });
  // A crown is the sole wind-animated transform in the approved greenery. Cache
  // corresponding groups once; do not traverse or recreate geometry each frame.
  const crowns=quarters.map(quarter=>{
    const items:THREE.Object3D[]=[];
    quarter.traverse(object=>{if(object.name==='tree-crown'&&object.parent)items.push(object.parent);});
    return items;
  });
  let count:ScaleCount=3;
  let carsPerQuarter=0;
  template.group.traverse(object=>{
    if(Array.isArray(object.userData.cars))carsPerQuarter+=object.userData.cars.length;
  });
  return {
    group,
    setCount(next:ScaleCount){
      count=next;quarters.forEach((quarter,index)=>{quarter.visible=index<count;});
    },
    get count(){return count;},
    get counts(){return {
      quarters:count,buildings:count*COURTYARD.buildings.length,shops:count,
      trees:count*COURTYARD.trees.length,benches:count*COURTYARD.benches.length,
      parkingSpaces:count*COURTYARD.carSlots.length,cars:count*carsPerQuarter,
    };},
    update(t:number){
      template.update(t);
      for(let q=1;q<count;q++)for(let i=0;i<crowns[0].length;i++){
        crowns[q][i].rotation.copy(crowns[0][i].rotation);
      }
    },
    getBounds(){
      group.updateMatrixWorld(true);
      const bounds=new THREE.Box3();
      for(let i=0;i<count;i++)bounds.union(new THREE.Box3().setFromObject(quarters[i]));
      return bounds;
    },
  };
}

export function createScaleStudy(){return assembleScaleStudy(createCourtyardStudy());}
