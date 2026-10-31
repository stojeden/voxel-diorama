import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type PavingPoint=readonly [number,number];
export interface PavingPatch {id:string;points:readonly PavingPoint[];color:number}
const cross=(a:PavingPoint,b:PavingPoint,p:PavingPoint)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const area=(p:readonly PavingPoint[])=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
function clip(points:readonly PavingPoint[],a:PavingPoint,b:PavingPoint,inside:boolean):PavingPoint[]{
  const output:PavingPoint[]=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length],cp=cross(a,b,p),cq=cross(a,b,q);
    const keepP=inside?cp>=-1e-8:cp<=1e-8,keepQ=inside?cq>=-1e-8:cq<=1e-8;
    if(keepP)output.push(p);
    if(keepP!==keepQ){const t=cp/(cp-cq);output.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}
  }
  return output;
}
/** Convex polygon subtraction; surfaces own disjoint areas, not stacked coplanar faces. */
export function subtractPaving(subject:readonly PavingPoint[],cut:readonly PavingPoint[]):PavingPoint[][]{
  const boundary=area(cut)>0?cut:[...cut].reverse(),pieces:PavingPoint[][]=[];
  let remaining=[...subject];
  for(let i=0;i<boundary.length&&remaining.length>=3;i++){
    const a=boundary[i],b=boundary[(i+1)%boundary.length],outside=clip(remaining,a,b,false);
    if(outside.length>=3&&Math.abs(area(outside))>1e-7)pieces.push(outside);
    remaining=clip(remaining,a,b,true);
  }
  return pieces;
}
/** Priority order: first surface owns an intersection. All input patches must be convex. */
export function partitionPaving(patches:readonly PavingPatch[]):PavingPatch[]{
  const result:PavingPatch[]=[];
  for(let i=0;i<patches.length;i++){
    let fragments=[patches[i].points];
    for(let j=0;j<i&&fragments.length;j++)fragments=fragments.flatMap(p=>subtractPaving(p,patches[j].points));
    for(const points of fragments)result.push({...patches[i],points});
  }
  return result;
}
export function pavingRectangle(x:number,z:number,width:number,depth:number,rotation=0):PavingPoint[]{
  const c=Math.cos(rotation),s=Math.sin(rotation);
  return [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]].map(([px,pz])=>[x+c*px+s*pz,z-s*px+c*pz]);
}
export function pavingStrip(id:string,points:readonly PavingPoint[],width:number,color:number):PavingPatch[]{
  const patches:PavingPatch[]=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<1e-6)continue;
    patches.push({id,points:pavingRectangle((a[0]+b[0])/2,(a[1]+b[1])/2,width,length,Math.atan2(b[0]-a[0],b[1]-a[1])),color});
  }
  // Round junctions stay within the reserved path half-width.
  for(const [x,z]of points.slice(1,-1))patches.push({id,color,points:Array.from({length:12},(_,i)=>[x+Math.cos(i*Math.PI/6)*width/2,z+Math.sin(i*Math.PI/6)*width/2] as PavingPoint)});
  return patches;
}
export function createQuarterPaving(patches:readonly PavingPatch[]):THREE.Group{
  const group=new THREE.Group();group.name='Quarter / disjoint paving';
  const surfaces=partitionPaving(patches);group.userData.surfaces=surfaces;
  const batches=new Map<number,THREE.BufferGeometry[]>();
  for(const surface of surfaces){
    const shape=new THREE.Shape(surface.points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(-Math.PI/2);geometry.translate(0,.045,0);
    const list=batches.get(surface.color)??[];list.push(geometry);batches.set(surface.color,list);
  }
  for(const [color,geometries]of batches){
    const geometry=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());
    if(!geometry)throw new Error('Cannot merge quarter paving');
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.97}));mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}
