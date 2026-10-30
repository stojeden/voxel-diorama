import * as THREE from 'three';
import {createFamilyBuilding,getFamilyPlan} from './BuildingFamily';
import {createScalePeople} from './ScalePeople';

export const MEADOW={seed:203071,patch:{minX:-110,maxX:110,minZ:-35,maxZ:220},horizon:{minX:-900,maxX:900,minZ:-400,maxZ:1700},building:{x:-11,z:-20,rotation:Math.PI},pond:{x:27,z:43,rx:9,rz:5.4,waterY:-.1},grassCount:12500,dewCount:680} as const;
const familyPlan=getFamilyPlan('long');
type V3=[number,number,number];
export interface MeadowGrass {x:number;y:number;z:number;h:number;w:number;angle:number;tone:number}
export interface MeadowDew {x:number;y:number;z:number;r:number;grassIndex:number}
const smooth=(x:number)=>{const t=THREE.MathUtils.clamp(x,0,1);return t*t*(3-2*t);};
export function meadowPondScale(angle:number){return 1+.09*Math.sin(angle*3+.4)+.055*Math.sin(angle*5-1);}
export function meadowPondBoundary(){const p=MEADOW.pond;return Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2,r=meadowPondScale(a);return [p.x+Math.cos(a)*p.rx*r,p.z+Math.sin(a)*p.rz*r] as [number,number];});}
function pondDistance(x:number,z:number){const p=MEADOW.pond,dx=(x-p.x)/p.rx,dz=(z-p.z)/p.rz;return Math.hypot(dx,dz)/meadowPondScale(Math.atan2(dz,dx));}
export function insideMeadowPuddle(x:number,z:number,margin=0){return pondDistance(x,z)<1+margin;}
export function meadowHeight(x:number,z:number){
  const p=MEADOW.pond,r=pondDistance(x,z);
  if(r<=1)return p.waterY-.58*(1-r*r);
  const fade=smooth((z+14)/35)*(1-smooth((z-165)/55))*(1-smooth((Math.abs(x)-80)/30));
  const field=fade*(.23*Math.sin(x*.055+z*.026)+.12*Math.cos(z*.07-x*.019)+.045*Math.sin(x*.19+z*.11));
  if(r<1.6)return THREE.MathUtils.lerp(p.waterY,field,smooth((r-1)/.6));
  return field;
}
export function meadowBuildingPoint(x:number,z:number){return {x:MEADOW.building.x-x,z:MEADOW.building.z-z};}
export function meadowEntry(){const p=familyPlan.entrances[1];return meadowBuildingPoint(p.x,p.z);}
export function meadowPathX(z:number){return -8.5+2.8*smooth((z+18)/45)+1.4*Math.sin((z+18)*.045)*smooth((z+18)/10);}
export function meadowPathPoints(){const e=meadowEntry();return [[e.x,e.z],[e.x,-27.2],[-8.5,-27.2],[-8.5,-18],...Array.from({length:50},(_,i)=>{const z=-17+i;return [meadowPathX(z),z];})] as [number,number][];}
const accessRoute=meadowPathPoints();
export function onMeadowPath(x:number,z:number,margin=0){
  if(z< -28.1-margin||z>33+margin)return false;
  for(let i=1;i<accessRoute.length;i++){const [ax,az]=accessRoute[i-1],[bx,bz]=accessRoute[i],dx=bx-ax,dz=bz-az,t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-ax-t*dx,z-az-t*dz)<.82+margin)return true;}return false;
}
export function meadowPlacements(seed:number=MEADOW.seed){
  let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)|0;return (state>>>0)/4294967296;};
  const grass:MeadowGrass[]=[],dew:MeadowDew[]=[];
  let attempts=0;
  while(grass.length<MEADOW.grassCount&&attempts++<60000){
    const close=grass.length<7500,x=close?(random()+random()+random()-1.5)*17:(random()-.5)*208,z=close?12+(random()+random()+random()-1.5)*20:-15+random()*216;
    if(insideMeadowPuddle(x,z,.16)||onMeadowPath(x,z,.3))continue;
    const patch=.6+.22*Math.sin(x*.19+z*.07)+.15*Math.cos(z*.27-x*.09);
    if(random()>patch)continue;
    const g={x,y:meadowHeight(x,z),z,h:.17+random()*.4,w:.10+random()*.13,angle:random()*Math.PI*2,tone:Math.floor(random()*7)};grass.push(g);
  }
  const closeDew=grass.filter(g=>Math.abs(g.x)<8&&g.z>2&&g.z<20),used=new Set<MeadowGrass>();
  const drop=(g:MeadowGrass)=>{if(used.has(g))return;used.add(g);const point=meadowBladePoint(.83),lx=point[0]*g.w,lz=point[2]*g.w;dew.push({x:g.x+lx*Math.cos(g.angle)+lz*Math.sin(g.angle),y:g.y+g.h*.83,z:g.z-lx*Math.sin(g.angle)+lz*Math.cos(g.angle),r:.0025+random()*.003,grassIndex:grass.indexOf(g)});};
  for(const g of closeDew.slice(0,450))drop(g);
  for(let i=0;dew.length<MEADOW.dewCount&&i<grass.length;i++)drop(grass[(i*197)%grass.length]);
  return {grass,dew};
}
export function meadowWindowAnchor(){
  const plan=familyPlan,edge=plan.edges.find(e=>e.role==='rear')!;
  const opening=plan.openings.find(o=>o.edgeId===edge.id&&o.kind==='window'&&o.y>7&&o.y<9)!;
  const localX=edge.from[0]+(edge.to[0]-edge.from[0])*opening.along/edge.length,localZ=edge.from[1]+(edge.to[1]-edge.from[1])*opening.along/edge.length;
  const {x,z}=meadowBuildingPoint(localX,localZ);
  return {x,y:opening.y,z,normal:[-edge.normal[0],-edge.normal[1]] as [number,number],opening,edge};
}

/** Subdivide a triangulated polygon, preserving the exact water rim. */
function terrainGeometry(){
  const b=MEADOW.patch,shape=new THREE.Shape();shape.moveTo(b.minX,-b.minZ);shape.lineTo(b.maxX,-b.minZ);shape.lineTo(b.maxX,-b.maxZ);shape.lineTo(b.minX,-b.maxZ);shape.closePath();
  const boundary=meadowPondBoundary(),hole=new THREE.Path();hole.moveTo(boundary[0][0],-boundary[0][1]);for(const [x,z]of boundary.slice(1))hole.lineTo(x,-z);hole.closePath();shape.holes.push(hole);
  const source=new THREE.ShapeGeometry(shape),a=source.getAttribute('position'),index=source.index!,positions:number[]=[],colours:number[]=[];
  type Vertex={x:number;z:number;rim:boolean};
  const initial=(i:number):Vertex=>({x:a.getX(i),z:-a.getY(i),rim:i>=4});
  const emit=(v:Vertex)=>{const h=v.rim?MEADOW.pond.waterY:meadowHeight(v.x,v.z);positions.push(v.x,h,v.z);const p=.5+.21*Math.sin(v.x*.06+v.z*.04)+.16*Math.cos(v.z*.09-v.x*.025),fade=smooth((v.z+35)/25)*(1-smooth((v.z-165)/55))*(1-smooth((Math.abs(v.x)-80)/30));const c=new THREE.Color(0x7b8a4c).lerp(new THREE.Color(0x627c3f).lerp(new THREE.Color(0x9aa65d),p),fade*.75);if(pondDistance(v.x,v.z)<1.22)c.lerp(new THREE.Color(0x9a9673),.6);colours.push(c.r,c.g,c.b);};
  const split=(v:Vertex,w:Vertex,u:Vertex,depth=0)=>{
    const points=[v,w,u],lengths=points.map((q,i)=>Math.hypot(q.x-points[(i+1)%3].x,q.z-points[(i+1)%3].z));const k=lengths.indexOf(Math.max(...lengths));
    if(lengths[k]<=2||depth>22){emit(v);emit(w);emit(u);return;}
    const p=points[k],q=points[(k+1)%3],r=points[(k+2)%3],mid={x:(p.x+q.x)/2,z:(p.z+q.z)/2,rim:p.rim&&q.rim};split(p,mid,r,depth+1);split(mid,q,r,depth+1);
  };
  for(let i=0;i<index.count;i+=3)split(initial(index.getX(i)),initial(index.getX(i+1)),initial(index.getX(i+2)));
  source.dispose();const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));const normals:number[]=[],normal=new THREE.Vector3();for(let i=0;i<positions.length;i+=3){const x=positions[i],z=positions[i+2],dx=(meadowHeight(x+.1,z)-meadowHeight(x-.1,z))/.2,dz=(meadowHeight(x,z+.1)-meadowHeight(x,z-.1))/.2;normal.set(-dx,1,-dz).normalize();normals.push(normal.x,normal.y,normal.z);}geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));return geometry;
}
function farGeometry(){const o=MEADOW.horizon,b=MEADOW.patch,positions:number[]=[];const quad=(x0:number,x1:number,z0:number,z1:number)=>positions.push(x0,0,z0,x0,0,z1,x1,0,z1,x0,0,z0,x1,0,z1,x1,0,z0);quad(o.minX,o.maxX,o.minZ,b.minZ);quad(o.minX,o.maxX,b.maxZ,o.maxZ);quad(o.minX,b.minX,b.minZ,b.maxZ);quad(b.maxX,o.maxX,b.minZ,b.maxZ);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();return g;}
const bladeLevels=[0,.45,.75,1] as const;
/** Centre on the same piecewise-curved leaf surface emitted below. */
export function meadowBladePoint(t:number,blade=0):V3{
  const a=blade*2.399963,cs=Math.cos(a),sn=Math.sin(a);
  const point=(y:number):V3=>{const lean=y*y*(.32+blade*.045);return [( .22+lean)*cs-.1*y*y*sn,y,(.22+lean)*sn+.1*y*y*cs];};
  const k=bladeLevels.findIndex((y,i)=>i>0&&t<=y),i=k<0?3:k;
  const lo=bladeLevels[i-1],hi=bladeLevels[i],f=(t-lo)/(hi-lo),p=point(lo),q=point(hi);
  return [THREE.MathUtils.lerp(p[0],q[0],f),t,THREE.MathUtils.lerp(p[2],q[2],f)];
}
function grassGeometry(){
  const positions:number[]=[];
  for(let blade=0;blade<4;blade++){
    const a=blade*2.399963,cs=Math.cos(a),sn=Math.sin(a);
    const edges=bladeLevels.map(t=>{const c=meadowBladePoint(t,blade),half=.052*(1-t)*(.7+.6*Math.sin(t*Math.PI));return [[c[0]-cs*half,c[1],c[2]-sn*half],[c[0]+cs*half,c[1],c[2]+sn*half]] as [V3,V3];});
    for(let i=0;i<edges.length-1;i++){
      const [l,r]=edges[i],[nl,nr]=edges[i+1];positions.push(...l,...r,...nl);
      if(i<edges.length-2)positions.push(...r,...nr,...nl);
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();return geometry;
}
export function createMeadowLandscape(){
  const group=new THREE.Group();group.name='B3 / południowa łąka';const ground=new THREE.Mesh(terrainGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.name='Meadow / detailed ground';ground.receiveShadow=true;group.add(ground);
  const far=new THREE.Mesh(farGeometry(),new THREE.MeshStandardMaterial({color:0x7b8a4c,roughness:1}));far.name='Meadow / horizon continuation';far.receiveShadow=true;group.add(far);
  const boundary=meadowPondBoundary(),p=MEADOW.pond,waterShape=new THREE.Shape();waterShape.moveTo(boundary[0][0],-boundary[0][1]);for(const [x,z]of boundary.slice(1))waterShape.lineTo(x,-z);waterShape.closePath();
  const waterGeo=new THREE.ShapeGeometry(waterShape);const wa=waterGeo.getAttribute('position');for(let i=0;i<wa.count;i++)wa.setXYZ(i,wa.getX(i),p.waterY,-wa.getY(i));waterGeo.computeVertexNormals();
  const water=new THREE.Mesh(waterGeo,new THREE.MeshPhysicalMaterial({color:0x769d91,roughness:.16,metalness:.22,clearcoat:.75,clearcoatRoughness:.12}));water.name='Meadow / puddle water';water.receiveShadow=true;group.add(water);
  const basinPositions:number[]=[];for(let i=0;i<boundary.length;i++){const v=boundary[i],w=boundary[(i+1)%boundary.length];basinPositions.push(p.x,p.waterY-.58,p.z,w[0],p.waterY,w[1],v[0],p.waterY,v[1]);}const basinGeo=new THREE.BufferGeometry();basinGeo.setAttribute('position',new THREE.Float32BufferAttribute(basinPositions,3));basinGeo.computeVertexNormals();const basin=new THREE.Mesh(basinGeo,new THREE.MeshStandardMaterial({color:0x7a7e59,roughness:1}));basin.name='Meadow / depressed pond basin';group.add(basin);
  const placements=meadowPlacements(),dummy=new THREE.Object3D(),colour=new THREE.Color(),time={value:0};
  const grassMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x61783d,emissiveIntensity:.12,roughness:.9,side:THREE.DoubleSide});grassMaterial.onBeforeCompile=shader=>{shader.uniforms.meadowTime=time;shader.vertexShader='uniform float meadowTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(meadowTime * 0.65 + instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.08) * position.y * position.y * 0.012;');};grassMaterial.customProgramCacheKey=()=> 'b3-meadow-wind-v2';
  const grass=new THREE.InstancedMesh(grassGeometry(),grassMaterial,placements.grass.length);grass.name='Meadow / grass clumps';const tones=[0x768b43,0x8b994e,0x647f3d,0x9ca65c,0x536f39,0x7a9149,0xa1aa69];
  for(const [i,g]of placements.grass.entries()){dummy.position.set(g.x,g.y,g.z);dummy.rotation.set(0,g.angle,0);dummy.scale.set(g.w,g.h,g.w);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,colour.setHex(tones[g.tone]));}grass.receiveShadow=true;grass.computeBoundingSphere();group.add(grass);
  const dew=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshPhysicalMaterial({color:0xe9f3e0,transparent:true,opacity:.7,depthWrite:false,roughness:.07,metalness:0,clearcoat:1,clearcoatRoughness:.03,specularIntensity:1.5}),placements.dew.length);dew.name='Meadow / dew droplets';
  for(const [i,d]of placements.dew.entries()){dummy.position.set(d.x,d.y,d.z);dummy.rotation.set(0,0,0);dummy.scale.set(d.r,d.r*.82,d.r);dummy.updateMatrix();dew.setMatrixAt(i,dummy.matrix);}dew.computeBoundingSphere();group.add(dew);
  // Low, sparse meadow flowers, not a uniform floral carpet.
  const flowers=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshStandardMaterial({color:0xe5d9a8,roughness:.9}),95);flowers.name='Meadow / small flowers';for(let i=0;i<95;i++){const g=placements.grass[(i*113+199)%placements.grass.length],p=meadowBladePoint(.76),lx=p[0]*g.w,lz=p[2]*g.w;dummy.position.set(g.x+lx*Math.cos(g.angle)+lz*Math.sin(g.angle),g.y+g.h*.76,g.z-lx*Math.sin(g.angle)+lz*Math.cos(g.angle));dummy.scale.set(.015,.006,.015);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);}flowers.computeBoundingSphere();group.add(flowers);
  const pathPositions:number[]=[],pathColors:number[]=[],sides=accessRoute.map(([x,z],i)=>{const a=accessRoute[Math.max(0,i-1)],b=accessRoute[Math.min(accessRoute.length-1,i+1)],before=new THREE.Vector2(x-a[0],z-a[1]),after=new THREE.Vector2(b[0]-x,b[1]-z);if(!before.lengthSq())before.copy(after);if(!after.lengthSq())after.copy(before);before.normalize();after.normalize();const n=new THREE.Vector2(-before.y-after.y,before.x+after.x).normalize(),width=.82*(1-smooth((z-20)/13)),miter=width/Math.max(.5,n.dot(new THREE.Vector2(-after.y,after.x)));return [[x+n.x*miter,z+n.y*miter],[x-n.x*miter,z-n.y*miter]] as [[number,number],[number,number]];});
  for(let i=1;i<sides.length;i++){const a=sides[i-1],b=sides[i];for(const [x,z]of [a[0],b[0],b[1],a[0],b[1],a[1]]){pathPositions.push(x,meadowHeight(x,z)+.008,z);const c=new THREE.Color(0xa1a075).lerp(new THREE.Color(0x7d914c),smooth((z-16)/16));pathColors.push(c.r,c.g,c.b);}}
  const pathGeo=new THREE.BufferGeometry();pathGeo.setAttribute('position',new THREE.Float32BufferAttribute(pathPositions,3));pathGeo.setAttribute('color',new THREE.Float32BufferAttribute(pathColors,3));pathGeo.computeVertexNormals();const path=new THREE.Mesh(pathGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));path.name='Meadow / fading footpath';path.receiveShadow=true;group.add(path);
  group.userData.placements=placements;group.userData.seed=MEADOW.seed;
  return {group,update(t:number){time.value=t;}};
}
export function createMeadowStudy(){
  const landscape=createMeadowLandscape(),group=new THREE.Group();group.name='B3 / łąka za osiedlem';group.add(landscape.group);
  const building=createFamilyBuilding('long');building.position.set(MEADOW.building.x,0,MEADOW.building.z);building.rotation.y=MEADOW.building.rotation;building.name='Meadow / estate edge building';group.add(building);
  const people=createScalePeople([{x:-8.5,z:-17.3,heading:0,floorY:meadowHeight(-8.5,-17.3)}]);people.name='Meadow / scale reference';group.add(people);
  const view=(p:V3,t:V3)=>({p,t});const anchor=meadowWindowAnchor();
  const drops=landscape.group.userData.placements.dew as MeadowDew[];
  const dewFocus=drops.reduce((best,d)=>Math.hypot(d.x-1,d.z-5)<Math.hypot(best.x-1,best.z-5)?d:best,drops[0]);
  return {group,update:landscape.update,
    // Deliberate focus bounds: the cheap distant continuation must not shrink the useful view.
    getBounds(){return new THREE.Box3(new THREE.Vector3(-100,-1,-28),new THREE.Vector3(100,13,185));},
    getMeadowView(){return view([-65,18,-65],[-5,1,55]);},
    getWindowView(){return view([anchor.x,anchor.y,anchor.z+.5],[anchor.x+8,.4,120]);},
    getDewView(){return view([dewFocus.x-.55,dewFocus.y+.45,dewFocus.z-1.1],[dewFocus.x,dewFocus.y,dewFocus.z]);},
    getPuddleView(){return view([50,8,24],[MEADOW.pond.x,-.1,43]);},
  };
}
