import * as THREE from 'three';
import type {Clock01,Radians} from '../units';
import {sunDirectionAt} from '../environment/sky';
import {pointInPolygon,type CourtyardPoint} from './CourtyardLayout';
import type {PavingPatch} from './QuarterPaving';
import {getSunnyQuarterFootprints} from './SunnyQuarterLayout';

// Block 27 has two straight 48 m elevations. Each half of a tile runs from
// west to east, through the lower storeys. Ground patches extend 18 m past both ends.
const step=.75,columns=64,rows=20,pad=24,stride=columns+2*pad;
const samples=256,slots=96;
type CrownShade=ReturnType<typeof import('./Canopy').createCanopy>['crownShade'];
type Wall={points:readonly CourtyardPoint[];height:number};

// Test the ray to the sun against vertical extrusions of the estate outlines.
// The receiver's own block is essential: it can shade the entire front lawn.
export function sunMask(walls:Wall[],sun:THREE.Vector3,region?:THREE.Box3){
  if(sun.y<=0)return ()=>0;
  const edges:{x:number;z:number;dx:number;dz:number;inv:number;reach:number}[]=[];
  for(const {points,height} of walls){
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[u,v]=points[(i+1)%points.length];
      const dx=u-x,dz=v-z,det=sun.x*dz-sun.z*dx;
      if(Math.abs(det)<1e-8)continue;
      const reach=height/sun.y;
      // Skip edges whose entire shadow misses both strips.
      if(region){
        const sx=-sun.x*reach,sz=-sun.z*reach;
        if(Math.max(x,u)+Math.max(0,sx)<region.min.x||Math.min(x,u)+Math.min(0,sx)>region.max.x
          ||Math.max(z,v)+Math.max(0,sz)<region.min.z||Math.min(z,v)+Math.min(0,sz)>region.max.z)continue;
      }
      edges.push({x,z,dx,dz,inv:1/det,reach});
    }
  }
  return (x:number,z:number)=>{
    for(const e of edges){
      const a=e.x-x,b=e.z-z,t=(a*e.dz-b*e.dx)*e.inv;
      if(t<0||t>e.reach)continue;
      const along=(a*sun.z-b*sun.x)*e.inv;
      if(along>=0&&along<=1)return 0;
    }
    return 1;
  };
}

// A cosine-weighted half disk projected from each height onto the ground.
// Offsets repeat along the facade. Rays beyond this sector contribute zero.
function groundRays(){
  return Array.from({length:rows},(_,j)=>{
    const offsets:number[]=[];
    for(let i=0;i<samples;i++){
      const r=Math.sqrt((i+.5)/samples);
      let f=0,weight=.5;
      for(let k=i;k;k>>=1){f+=(k&1)*weight;weight*=.5;}
      const angle=Math.PI*(f+.5/samples);
      const distance=(j+.5)/(step*r*Math.sin(angle));
      const x=Math.round(distance*r*Math.cos(angle)),z=Math.floor(distance*Math.sqrt(1-r*r));
      if(Math.abs(x)<=pad&&z<pad)offsets.push(x+z*stride);
    }
    return Int32Array.from(offsets);
  });
}

export function bounceTile(paving:readonly PavingPatch[],walls:Wall[],bounds:THREE.Box3,lawn=0x8e9b58){
  const west=bounds.min.x,region=bounds.clone().expandByScalar(pad*step);
  const local=paving.filter(({points})=>{
    return !points.every(([x])=>x<region.min.x)&&!points.every(([x])=>x>region.max.x)
      &&!points.every(([,z])=>z<region.min.z)&&!points.every(([,z])=>z>region.max.z);
  });
  const sources=new Float32Array(stride*pad*2*3),lit=new Uint8Array(stride*pad*2);
  const xAt=(i:number)=>west+(i%stride-pad+.5)*step;
  const zAt=(i:number)=>{
    const d=(Math.floor(i/stride)%pad+.5)*step;
    return i<stride*pad?bounds.min.z-d:bounds.max.z+d;
  };
  const color=new THREE.Color();
  for(let i=0;i<lit.length;i++){
    const x=xAt(i),z=zAt(i);
    const patch=local.find(p=>pointInPolygon(x,z,p.points));
    color.setHex(patch?.color??lawn).toArray(sources,i*3);
  }
  const rays=groundRays();
  return (sun:THREE.Vector3,data:Uint8Array,shade?:CrownShade)=>{
    const visible=sunMask(walls,sun,region);
    // Resolve transmission once per ground cell, not per facade ray. Keep
    // the existing one-byte mask and the two interpolated RGBA8 textures.
    const slope=1/Math.max(.22,sun.y),sx=sun.x*slope,sz=sun.z*slope;
    for(let i=0;i<lit.length;i++){
      const x=xAt(i),z=zAt(i);
      lit[i]=!visible(x,z)?0:shade?Math.round(255*(1-shade(x,z,sx,sz))):255;
    }
    for(let side=0;side<2;side++)for(let j=0;j<rows;j++){
      const offsets=rays[j];
      for(let x=0;x<columns;x++){
        const start=side*stride*pad+pad+x;
        let r=0,g=0,b=0,w=0;
        for(let i=0;i<offsets.length;i++){
          const index=start+offsets[i];
          const light=lit[index]/255;
          if(!light)continue;
          r+=sources[3*index]*light;g+=sources[3*index+1]*light;b+=sources[3*index+2]*light;w+=light;
        }
        // RGB stores linear reflected colour, alpha tracks sunlit solid
        // angle for snow. The shader supplies current beam energy and cosine.
        const k=4*((side*rows+j)*columns+x),scale=255/samples;
        data[k]=Math.round(r*scale);data[k+1]=Math.round(g*scale);
        data[k+2]=Math.round(b*scale);data[k+3]=Math.round(w*scale);
      }
    }
  };
}

export function createGroundBounce(root:THREE.Group,crownShade?:CrownShade){
  const outlines=getSunnyQuarterFootprints();
  const bounds=new THREE.Box3();
  for(const [x,z] of outlines.find(o=>o.id==='27')!.points)bounds.expandByPoint(new THREE.Vector3(x,0,z));
  const walls=outlines.map(({id,points})=>{
    const model=root.getObjectByName(id)?.userData;
    return {points,height:(model?.plan?.height??4)+(model?.residentialLift??0)};
  });
  const bake=bounceTile(root.userData.paving,walls,bounds);
  const tiles=[0,1].map(()=>{
    const pixels=new Uint8Array(columns*rows*2*4);
    const map=new THREE.DataTexture(pixels,columns,rows*2);
    map.magFilter=map.minFilter=THREE.LinearFilter;
    return {pixels,map,slot:-1,season:NaN};
  });
  const uniforms={groundA:{value:tiles[0].map},groundB:{value:tiles[1].map},
    groundBlend:{value:0},groundBeam:{value:new THREE.Color()}};
  const ray=new THREE.Vector3();
  let shade=crownShade;
  return {uniforms,setCanopyEnabled(enabled:boolean){
    const next=enabled?crownShade:undefined;
    if(next===shade)return;
    shade=next;
    for(const tile of tiles)tile.slot=-1;
  },update(time:Clock01,declination:Radians,light:THREE.DirectionalLight){
    const t=time*slots,start=Math.floor(t);
    for(let i=0;i<2;i++){
      const slot=(start+i)%slots,tile=tiles[slot%2];
      if(tile.slot!==slot||tile.season!==declination){
        sunDirectionAt((slot/slots) as Clock01,declination,ray);
        if(ray.y<=0)tile.pixels.fill(0);
        else bake(ray,tile.pixels,shade);
        tile.map.needsUpdate=true;
        tile.slot=slot;tile.season=declination;
      }
    }
    uniforms.groundBlend.value=start%2?1-(t-start):t-start;
    uniforms.groundBeam.value.copy(light.color).multiplyScalar(light.intensity);
  },dispose(){tiles.forEach(t=>t.map.dispose());}};
}
