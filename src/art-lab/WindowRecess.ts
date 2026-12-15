import * as THREE from 'three';
import {offsetRibbonOutline,type RibbonPlan} from './RibbonBuilding';
import type {FamilyEdge,FamilyPlan} from './BuildingFamily';

type Plan=FamilyPlan|RibbonPlan;
export interface Opening {edge:FamilyEdge;x:number;y:number;w:number;h:number;stair?:boolean}
export const paneFace=-.22;
export const cellarFace=-.046;

// Work in the building's own unrotated edge basis. The colour and night
// passes use this same front surface, including on mitred wings.
export function insetPane<T extends {x:number;z:number;d:number}>(p:T,e:FamilyEdge):T{
  const [nx,nz]=e.normal;
  const shift=paneFace-p.d/2-(p.x-e.from[0])*nx-(p.z-e.from[1])*nz;
  return {...p,x:p.x+shift*nx,z:p.z+shift*nz};
}

// Source geometries are shared by identical building plans. Match the
// opening layout too: 25, 26 and 27 share a hull but 27 has a custom rear.
const shells=new WeakMap<THREE.BufferGeometry,Map<string,THREE.BufferGeometry>>();

// Retain the source caps and bevels. Each vertical column is cut around its
// actual apertures, so a stair landing may straddle a storey boundary.
// The original closed hull is the shadow proxy, independent of trim detail.
export function recessedShell(mesh:THREE.Mesh,plan:Plan,openings:Opening[],cellar=false){
  const source=mesh.geometry;
  let layouts=shells.get(source);
  if(!layouts){layouts=new Map();shells.set(source,layouts);}
  const key=openings.map(o=>[o.edge.id,o.x,o.y,o.w,o.h,o.stair].join(',')).join('|');
  let geometry=layouts.get(key);
  if(!geometry){
    geometry=buildShell(source,plan,openings,cellar);
    layouts.set(key,geometry);
  }
  useShell(mesh,geometry,source.attributes.position.count);
}

function useShell(mesh:THREE.Mesh,geometry:THREE.BufferGeometry,shadowCount:number){
  const colourCount=geometry.index!.count-shadowCount;
  const restore=()=>geometry.setDrawRange(shadowCount,colourCount);
  restore();
  mesh.geometry=geometry;
  mesh.onBeforeShadow=()=>geometry.setDrawRange(0,shadowCount);
  mesh.onAfterShadow=restore;
}

function buildShell(source:THREE.BufferGeometry,plan:Plan,openings:Opening[],cellar:boolean){
  const pos=source.attributes.position,norm=source.attributes.normal;
  const coords:number[]=[],normals:number[]=[],finish:number[]=[],indices:number[]=[];
  const ribbon='spine' in plan;
  const face=cellar?.11:(ribbon?.045:.055);
  const height=cellar?(ribbon?.45:.48):plan.height;
  const back=cellar?cellarFace-.033:paneFace-.058;
  const corners=offsetRibbonOutline(plan.outline,face);
  for(let i=0;i<pos.count;i++){
    coords.push(pos.getX(i),pos.getY(i),pos.getZ(i));
    normals.push(norm.getX(i),norm.getY(i),norm.getZ(i));
    finish.push(255,0);
    indices.push(i);
  }
  for(let i=0;i<pos.count;i+=3)if(Math.abs(norm.getY(i))>.001)indices.push(i,i+1,i+2);
  for(const edge of plan.edges){
    const [ox,oz]=edge.from,[nx,nz]=edge.normal;
    const tx=(edge.to[0]-ox)/edge.length,tz=(edge.to[1]-oz)/edge.length;
    const forward=tx*nz-tz*nx>0;
    const along=(point:FamilyEdge['from'])=>{
      const i=plan.outline.findIndex(q=>Math.hypot(q[0]-point[0],q[1]-point[1])<1e-5);
      const [x,z]=corners[i];
      return (x-ox)*tx+(z-oz)*tz;
    };
    const start=along(edge.from),end=along(edge.to);
    const bays=openings.filter(o=>o.edge.id===edge.id);
    const bands=Array.from(new Set(bays.filter(o=>o.stair).map(o=>o.x)));
    const half=edge.role==='end'?.815:.675;
    const cuts=new Set([start,end]);
    for(const b of bays){cuts.add(b.x-b.w/2);cuts.add(b.x+b.w/2);}
    for(const x of bands){cuts.add(x-half);cuts.add(x+half);}
    const sorted=Array.from(cuts).filter(x=>x>=start&&x<=end).sort((a,b)=>a-b);
    // Compact two-byte finish: ambient access and stair paint coverage.
    const vertex=(x:number,y:number,d:number,a:number,b:number,c:number,light:number,core:boolean)=>{
      coords.push(ox+x*tx+d*nx,y,oz+x*tz+d*nz);
      normals.push(a*tx+c*nx,b,a*tz+c*nz);
      finish.push(light,core?255:0);
    };
    function quad(reverse=false){
      const i=coords.length/3-4;
      if(forward!==reverse)indices.push(i,i+1,i+2,i,i+2,i+3);
      else indices.push(i,i+2,i+1,i,i+3,i+2);
    }
    function panel(l:number,r:number,b:number,t:number,d:number,core=false){
      if(t-b<1e-5||r-l<1e-5)return;
      const light=d===face?255:54;
      vertex(l,b,d,0,0,1,light,core);vertex(r,b,d,0,0,1,light,core);
      vertex(r,t,d,0,0,1,light,core);vertex(l,t,d,0,0,1,light,core);
      quad();
    }
    for(let i=1;i<sorted.length;i++){
      const l=sorted[i-1],r=sorted[i],mid=(l+r)/2;
      const core=bands.some(x=>Math.abs(mid-x)<half);
      const holes=bays.filter(o=>Math.abs(o.x-mid)<o.w/2).sort((a,b)=>a.y-b.y);
      let y=0;
      for(const o of holes){
        panel(l,r,y,o.y-o.h/2,face,core);
        y=o.y+o.h/2;
      }
      panel(l,r,y,height,face,core);
    }
    for(const o of bays){
      const l=o.x-o.w/2,r=o.x+o.w/2,b=o.y-o.h/2,t=o.y+o.h/2;
      panel(l,r,b,t,back);
      for(const sign of [-1,1]){
        const x=sign===1?l:r,y=sign===1?b:t;
        vertex(x,b,face,sign,0,0,211,false);vertex(x,b,back,sign,0,0,68,false);
        vertex(x,t,back,sign,0,0,68,false);vertex(x,t,face,sign,0,0,211,false);
        quad(sign<0);
        vertex(l,y,face,0,sign,0,192,false);vertex(r,y,face,0,sign,0,192,false);
        vertex(r,y,back,0,sign,0,55,false);vertex(l,y,back,0,sign,0,55,false);
        quad(sign<0);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('wallFinish',new THREE.Uint8BufferAttribute(finish,2,true));
  geometry.setIndex(indices);
  return geometry;
}
