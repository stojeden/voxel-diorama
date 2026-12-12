import * as THREE from 'three';
import {subtractPaving,type PavingPatch,type PavingPoint} from './QuarterPaving';

export interface SunnyWalkSurface {
  readonly id:string;
  readonly kind:'pavement'|'crossing'|'ramp'|'platform';
  readonly source:string;
  readonly points:readonly PavingPoint[];
  /** Plane height in the assembled quarter's local metre coordinates. */
  heightAt(x:number,z:number):number;
}
export interface SunnyWalkObstacle {
  readonly id:string;
  readonly source:string;
  /** A projected static triangle; vertical walls can have zero-area footprints. */
  readonly points:readonly PavingPoint[];
  readonly minY:number;
  readonly maxY:number;
}
export interface SunnyWorldNavigation {
  readonly surfaces:readonly SunnyWalkSurface[];
  readonly obstacles:readonly SunnyWalkObstacle[];
  readonly coverage:{readonly staticRenderedSnapshot:true;readonly movingActors:false;readonly routeSearch:false;readonly upperPavilionGallery:false};
  surfaceAt(x:number,z:number):SunnyWalkSurface|null;
  isWalkable(x:number,z:number,radius?:number):boolean;
}
type Triangle=readonly [THREE.Vector3,THREE.Vector3,THREE.Vector3];
interface Bounds {minX:number;maxX:number;minZ:number;maxZ:number}
interface InternalObstacle extends SunnyWalkObstacle {triangle:Triangle}
const EPS=1e-7,CELL=8;
const bounds=(p:readonly PavingPoint[]):Bounds=>({minX:Math.min(...p.map(v=>v[0])),maxX:Math.max(...p.map(v=>v[0])),minZ:Math.min(...p.map(v=>v[1])),maxZ:Math.max(...p.map(v=>v[1]))});
const area=(p:readonly PavingPoint[])=>Math.abs(p.reduce((a,v,i)=>{const w=p[(i+1)%p.length];return a+v[0]*w[1]-w[0]*v[1];},0))/2;
function segmentDistance(x:number,z:number,a:PavingPoint,b:PavingPoint){
  const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz,t=d?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/d)):0;
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
function contains(points:readonly PavingPoint[],x:number,z:number){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[j],b=points[i];
    if(segmentDistance(x,z,a,b)<EPS)return true;
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
/** Small spatial hash: no per-frame scan through every window/bench in the city. */
class SpatialIndex<T extends {points:readonly PavingPoint[]}> {
  private cells=new Map<string,T[]>();
  add(item:T){const b=bounds(item.points);for(let x=Math.floor(b.minX/CELL);x<=Math.floor(b.maxX/CELL);x++)for(let z=Math.floor(b.minZ/CELL);z<=Math.floor(b.maxZ/CELL);z++){const key=`${x},${z}`,cell=this.cells.get(key)??[];cell.push(item);this.cells.set(key,cell);}}
  near(x:number,z:number,r=0):T[]{const found=new Set<T>();for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)for(const item of this.cells.get(`${i},${j}`)??[])found.add(item);return [...found];}
}
function ancestry(object:THREE.Object3D,root:THREE.Object3D){const names:string[]=[];for(let o:THREE.Object3D|null=object;o&&o!==root;o=o.parent)if(o.name)names.unshift(o.name);return names.join(' / ');}
function triangles(mesh:THREE.Mesh,matrix:THREE.Matrix4,visit:(triangle:Triangle)=>void){
  const p=mesh.geometry.getAttribute('position'),indices=mesh.geometry.index;if(!p)return;
  const start=mesh.geometry.drawRange.start,end=Math.min(indices?.count??p.count,start+mesh.geometry.drawRange.count);
  for(let i=start;i+2<end;i+=3){const vertices=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,indices?indices.getX(i+j):i+j).applyMatrix4(matrix));visit(vertices as unknown as Triangle);}
}
function clipHeight(points:readonly THREE.Vector3[],height:number,above:boolean):THREE.Vector3[]{
  const result:THREE.Vector3[]=[];
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],da=a.y-height,db=b.y-height,keepA=above?da>=-EPS:da<=EPS,keepB=above?db>=-EPS:db<=EPS;if(keepA)result.push(a);if(keepA!==keepB)result.push(a.clone().lerp(b,da/(da-db)));}
  return result;
}
const surfaceNames=new Set(['Hub / raised terminal platform','Hub / terminal accessible approach','Hub / market threshold ramps','Heating / office threshold ramp','Pavilion / shallow entry ramps','ĆMA / threshold ramps','Grocery / threshold ramp','P0 / accessible approach','Sunny / raised P0 platform','Rail / access ramp']);
function isSurfaceSource(mesh:THREE.Mesh,root:THREE.Group){
  for(let p:THREE.Object3D|null=mesh;p&&p!==root;p=p.parent)if(surfaceNames.has(p.name))return true;
  // The platform is one instance in the concrete finish batch. Only its large,
  // elevated, upward face qualifies below; office fittings do not become walks.
  return mesh.name==='Rail / concrete'&&ancestry(mesh,root).includes('przystanek kolejki do osadzenia');
}
function triangleSurface(triangle:Triangle,id:string,source:string,kind:SunnyWalkSurface['kind']):SunnyWalkSurface|null{
  const [a,b,c]=triangle,n=new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a)),length=n.length();
  if(!length||Math.abs(n.y)/length<.65||Math.max(a.y,b.y,c.y)<=.04)return null;
  const points=triangle.map(p=>[p.x,p.z] as const);if(area(points)<EPS)return null;
  return {id,source,kind,points,heightAt:(x,z)=>a.y-(n.x*(x-a.x)+n.z*(z-a.z))/n.y};
}
interface Stripe {center:THREE.Vector3;travel:THREE.Vector3;width:number;thickness:number;source:string}
function stripeFromMatrix(mesh:THREE.InstancedMesh,matrix:THREE.Matrix4,source:string):Stripe|null{
  const material=mesh.material;if(Array.isArray(material)||!('color' in material)||(material as THREE.MeshStandardMaterial).color.getHex()!==0xeee5cd)return null;
  mesh.geometry.computeBoundingBox();const box=mesh.geometry.boundingBox!;
  const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()).applyMatrix4(matrix),x=new THREE.Vector3().setFromMatrixColumn(matrix,0),z=new THREE.Vector3().setFromMatrixColumn(matrix,2),sx=x.length()*size.x,sz=z.length()*size.z,sy=new THREE.Vector3().setFromMatrixColumn(matrix,1).length()*size.y;
  const width=Math.max(sx,sz),thickness=Math.min(sx,sz);
  if(center.y<.04||center.y>.09||sy>.025||width<1.5||thickness<.3||thickness>.5)return null;
  const travel=(sx<sz?x:z).normalize();if(travel.x< -EPS||(Math.abs(travel.x)<EPS&&travel.z<0))travel.negate();
  return {center,travel,width,thickness,source};
}
/** Reconstruct the complete crossing strip from repeated paint instances, not
 * just its white pixels, and never promote an entire asphalt/parking polygon. */
function crossingSurfaces(stripes:Stripe[],height:number):SunnyWalkSurface[]{
  const groups:Stripe[][]=[];
  for(const stripe of stripes){const group=groups.find(g=>{const s=g[0],delta=stripe.center.clone().sub(s.center),across=new THREE.Vector3(-s.travel.z,0,s.travel.x);return s.source===stripe.source&&Math.abs(s.width-stripe.width)<.01&&s.travel.dot(stripe.travel)>.999&&Math.abs(delta.dot(across))<.01;});if(group)group.push(stripe);else groups.push([stripe]);}
  const surfaces:SunnyWalkSurface[]=[];
  for(const group of groups){const t=group[0].travel;group.sort((a,b)=>a.center.dot(t)-b.center.dot(t));let run:Stripe[]=[];
    const flush=()=>{if(run.length<4)return;const a=run[0],b=run[run.length-1],step=(b.center.dot(t)-a.center.dot(t))/(run.length-1);if(step<=a.thickness||step>2)return;
      // Stripe instance matrices are Float32, while paving is authored in
      // doubles. Absorb the microscopic seam at a connected curb.
      const center=a.center.clone().add(b.center).multiplyScalar(.5),across=new THREE.Vector3(-t.z,0,t.x),halfLength=(b.center.dot(t)-a.center.dot(t)+step)/2+.0001;
      const points=([[-1,-1],[1,-1],[1,1],[-1,1]] as const).map(([u,v])=>[center.x+across.x*u*a.width/2+t.x*v*halfLength,center.z+across.z*u*a.width/2+t.z*v*halfLength] as const);
      surfaces.push({id:`crossing/${surfaces.length}`,kind:'crossing',source:a.source,points,heightAt:()=>height});};
    for(const stripe of group){if(run.length&&stripe.center.dot(t)-run[run.length-1].center.dot(t)>2){flush();run=[];}run.push(stripe);}flush();
  }
  return surfaces;
}

/** Immutable navigation snapshot of the actually assembled art-lab world.
 * Rebuild after changing static geometry. It does not modify or activate actors,
 * promise global route connectivity, or provide collision with moving vehicles.
 */
export function createSunnyWorldNavigation(root:THREE.Group):SunnyWorldNavigation{
  const patches=root.userData.paving as PavingPatch[]|undefined;
  if(!Array.isArray(patches))throw new Error('Sunny navigation requires assembled disjoint paving');
  root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
  const paving=root.getObjectByName('Quarter / disjoint paving');
  const pavementMesh=paving?.children.find(o=>o instanceof THREE.Mesh) as THREE.Mesh|undefined;
  if(!pavementMesh)throw new Error('Sunny navigation requires rendered paving geometry');
  const pavementVertex=new THREE.Vector3().fromBufferAttribute(pavementMesh.geometry.getAttribute('position'),0).applyMatrix4(pavementMesh.matrixWorld).applyMatrix4(inverse),floorY=pavementVertex.y;
  const surfaces:SunnyWalkSurface[]=patches.filter(p=>[0xd5cbb0,0xaea17d,0xc9b98e].includes(p.color)).flatMap((p,i)=>{
    // Clipping can leave duplicate vertices. A zero-length edge must not
    // participate in the half-plane subtraction used for actor clearance.
    const points=p.points.filter(([x,z],j)=>{const prev=p.points[(j+p.points.length-1)%p.points.length];return Math.hypot(x-prev[0],z-prev[1])>EPS;});
    return points.length>=3&&area(points)>EPS?[{id:`paving/${p.id}/${i}`,kind:'pavement' as const,source:p.id,points,heightAt:()=>floorY}]:[];
  });
  const obstacles:InternalObstacle[]=[],stripes:Stripe[]=[];
  root.traverseVisible(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const source=ancestry(object,root);
    // Named active/animated content is not a static collision contract. Baked
    // anonymous figures remain part of the rendered snapshot, conservatively.
    if(/south meadow grasses|continuous ground|ground sides|disjoint paving|Skala \/|people|passengers|customers|ludzie|oczekujący|kolejka miejska — wzorzec|autobus 8 m|smoke|cloud|grazing cow/i.test(source))return;
    const base=new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld),instances=object instanceof THREE.InstancedMesh?object.count:1,surfaceSource=isSurfaceSource(object,root);
    for(let instance=0;instance<instances;instance++){
      const matrix=base.clone();if(object instanceof THREE.InstancedMesh){const m=new THREE.Matrix4();object.getMatrixAt(instance,m);matrix.multiply(m);const stripe=stripeFromMatrix(object,matrix,source);if(stripe)stripes.push(stripe);}
      triangles(object,matrix,triangle=>{
        if(surfaceSource){const candidate=triangleSurface(triangle,`geometry/${surfaces.length}`,source,/ramp|approach/i.test(source)?'ramp':'platform');if(candidate&&(!source.includes('Rail / concrete')||area(candidate.points)>100))surfaces.push(candidate);
          // Platform geometry still has walls. For the rail concrete batch only,
          // keep non-platform fixtures as obstacles rather than skipping them.
          if(!source.includes('Rail / concrete')||candidate&&area(candidate.points)>100)return;
        }
        const minY=Math.min(...triangle.map(p=>p.y)),maxY=Math.max(...triangle.map(p=>p.y));if(maxY<=.2||minY>=2.6)return;
        const clipped=clipHeight(clipHeight(triangle,.2,true),2.6,false);if(!clipped.length)return;
        obstacles.push({id:`static/${obstacles.length}`,source,triangle,points:clipped.map(p=>[p.x,p.z] as const),minY,maxY});
      });
    }
  });
  surfaces.push(...crossingSurfaces(stripes,floorY));
  const walks=new SpatialIndex<SunnyWalkSurface>(),blocks=new SpatialIndex<InternalObstacle>();surfaces.forEach(s=>walks.add(s));obstacles.forEach(o=>blocks.add(o));
  const surfaceAt=(x:number,z:number)=>{if(!Number.isFinite(x)||!Number.isFinite(z))return null;let selected:SunnyWalkSurface|null=null,y=-Infinity;for(const s of walks.near(x,z))if(contains(s.points,x,z)){const h=s.heightAt(x,z);if(h>y){selected=s;y=h;}}return selected;};
  return {
    surfaces,obstacles,coverage:{staticRenderedSnapshot:true,movingActors:false,routeSearch:false,upperPavilionGallery:false},surfaceAt,
    isWalkable(x:number,z:number,radius=.28){
      if(!Number.isFinite(radius)||radius<0||!Number.isFinite(x)||!Number.isFinite(z))return false;
      const surface=surfaceAt(x,z);if(!surface)return false;const floor=surface.heightAt(x,z);
      for(const obstacle of blocks.near(x,z,radius)){
        if(obstacle.maxY<=floor+.15||obstacle.minY>=floor+1.75)continue;
        const polygon=clipHeight(clipHeight(obstacle.triangle,floor+.15,true),floor+1.75,false).map(p=>[p.x,p.z] as const);if(!polygon.length)continue;
        if(contains(polygon,x,z)||polygon.some((a,i)=>segmentDistance(x,z,a,polygon[(i+1)%polygon.length])<=radius+EPS))return false;
      }
      if(radius===0)return true;
      // A circumscribed disk approximation is conservative, unlike checking a
      // handful of points which misses narrow lawn gaps and polygon corners.
      const n=12,r=radius/Math.cos(Math.PI/n),disk=Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)] as PavingPoint);
      let uncovered:readonly PavingPoint[][]=[disk];
      for(const candidate of walks.near(x,z,r)){
        if(Math.abs(candidate.heightAt(x,z)-floor)>.2)continue;
        uncovered=uncovered.flatMap(p=>subtractPaving(p,candidate.points));if(!uncovered.length)return true;
      }
      return uncovered.every(p=>area(p)<1e-8);
    },
  };
}
