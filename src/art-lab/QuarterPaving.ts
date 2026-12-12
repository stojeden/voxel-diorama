import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type PavingPoint=readonly [number,number];
export interface PavingPatch {id:string;points:readonly PavingPoint[];color:number}
export interface PavingRoute {id:string;points:readonly PavingPoint[];width:number;color:number}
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
/** Butt ends remain at real route ends. Only connected bends receive a mitre.
 * Patches stay convex so the disjoint-area partitioner can remove every overlap. */
export function pavingNetwork(routes:readonly PavingRoute[]):PavingPatch[]{
  const patches:PavingPatch[]=[];
  const segments:Array<{route:PavingRoute;a:PavingPoint;b:PavingPoint;length:number}>=[];
  const nodes=new Map<string,{point:PavingPoint;color:number;id:string}>();
  for(const route of routes){
    if(!Number.isFinite(route.width)||route.width<=0||route.points.some(p=>!p.every(Number.isFinite)))throw new Error('Invalid paving route');
    for(let i=1;i<route.points.length;i++){
      const a=route.points[i-1],b=route.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(length<1e-6)continue;
      segments.push({route,a,b,length});
      patches.push({id:route.id,points:pavingRectangle((a[0]+b[0])/2,(a[1]+b[1])/2,route.width,length,Math.atan2(b[0]-a[0],b[1]-a[1])),color:route.color});
      for(const point of [a,b])nodes.set(`${route.color}/${point[0].toFixed(6)}/${point[1].toFixed(6)}`,{point,color:route.color,id:route.id});
    }
  }
  for(const {point,color,id}of nodes.values()){
    const rays:Array<{x:number;z:number;half:number;angle:number}>=[];
    for(const {route,a,b,length}of segments){
      if(route.color!==color)continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],t=((point[0]-a[0])*dx+(point[1]-a[1])*dz)/(length*length);
      if(t< -1e-7||t>1+1e-7||Math.abs(cross(a,b,point))/length>1e-6)continue;
      for(const end of [a,b]){
        const vx=end[0]-point[0],vz=end[1]-point[1],distance=Math.hypot(vx,vz);
        if(distance<1e-6)continue;
        const x=vx/distance,z=vz/distance,existing=rays.find(ray=>ray.x*x+ray.z*z>1-1e-9);
        if(existing)existing.half=Math.max(existing.half,route.width/2);
        else rays.push({x,z,half:route.width/2,angle:Math.atan2(z,x)});
      }
    }
    if(rays.length<2)continue;
    rays.sort((a,b)=>a.angle-b.angle);
    for(let i=0;i<rays.length;i++){
      const a=rays[i],b=rays[(i+1)%rays.length],gap=(b.angle-a.angle+Math.PI*2)%(Math.PI*2);
      // Only the unoccupied outer sector needs filling. T/cross junctions are
      // already covered by their strips; filling inner sectors creates bulges.
      if(gap<=Math.PI+1e-7)continue;
      const p:PavingPoint=[point[0]-a.z*a.half,point[1]+a.x*a.half];
      const q:PavingPoint=[point[0]+b.z*b.half,point[1]-b.x*b.half];
      const det=a.x*b.z-a.z*b.x;
      const t=((q[0]-p[0])*b.z-(q[1]-p[1])*b.x)/det;
      const m:PavingPoint=[p[0]+a.x*t,p[1]+a.z*t];
      // Near-hairpin paths bevel instead of creating a distant needle.
      const triangles:readonly PavingPoint[][]=Math.hypot(m[0]-point[0],m[1]-point[1])<=4*Math.max(a.half,b.half)
        ?[[point,p,m],[point,m,q]]:[[point,p,q]];
      for(const triangle of triangles)if(Math.abs(area(triangle))>1e-7)patches.push({id,color,points:triangle});
    }
  }
  return patches;
}
export function pavingStrip(id:string,points:readonly PavingPoint[],width:number,color:number):PavingPatch[]{
  return pavingNetwork([{id,points,width,color}]);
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
    // At estate-wide camera distances a 4.5cm ground separation can quantize
    // into the same depth value. Keep paving ahead without raising kerbs/doors.
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.97,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}
