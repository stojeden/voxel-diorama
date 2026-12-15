import * as THREE from 'three';
import {createWorldRandom} from '../core/Random';
import {pointSegmentDistance} from './CourtyardLayout';
import type {QuarterPath} from './QuarterLayout';

// Red repeats every four metres. Green is sampled separately, once across
// the central gardens. Sharing a sampler keeps headroom for snow and shadows.
const size=512,span=128,left=-32,front=-40;
export function lawnDetail(paths:readonly QuarterPath[]){
  const data=new Uint8Array(size*size*2),rand=createWorldRandom(27).stream('fescue');
  for(let i=0;i<data.length;i+=2)data[i]=119;
  for(let i=0;i<10800;i++){
    const x=rand()*size,z=rand()*size;
    const a=rand()*3.14+Math.sin(z*.036)*.6,len=4+rand()*12;
    const dx=Math.cos(a),dz=Math.sin(a),value=rand()<.46?43:227;
    for(let j=0;j<len;j++){
      const u=Math.floor(x+j*dx)&(size-1),v=Math.floor(z+j*dz)&(size-1);
      const k=2*(u+size*v);
      data[k]=Math.round(data[k]+(value-data[k])*(1-j/len));
    }
  }
  const scale=size/span;
  for(const {points,width} of paths)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],margin=width/2+.68;
    const x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-left-margin)*scale));
    const x1=Math.min(size,Math.ceil((Math.max(a[0],b[0])-left+margin)*scale));
    const z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-front-margin)*scale));
    const z1=Math.min(size,Math.ceil((Math.max(a[1],b[1])-front+margin)*scale));
    for(let v=z0;v<z1;v++)for(let u=x0;u<x1;u++){
      const d=pointSegmentDistance(left+(u+.5)/scale,front+(v+.5)/scale,a,b)-width/2;
      const k=2*(v*size+u)+1;
      data[k]=Math.max(data[k],Math.round(255*(1-THREE.MathUtils.smoothstep(d,-.08,.61))));
    }
  }
  const map=new THREE.DataTexture(data,size,size,THREE.RGFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

export const paintLawn=`
  vec2 bedUV=(lawn-vec2(${left}.,${front}.))/${span}.;
  float border=max(abs(bedUV.x-.5),abs(bedUV.y-.5));
  float trodden=texture2D(lawnInk,bedUV).g*(1.-smoothstep(.475,.499,border));
  float blades=texture2D(lawnInk,lawn*.25).r-.47;
  float detail=1.-smoothstep(8.,32.,distance(cameraPosition,filmPoint));
  float straw=smoothstep(.48,.79,coarse*.35+mid*.39+flecks*.26);
  float exposed=smoothstep(.08,.81,trodden+.34*(flecks-.5)+.19*(grain-.5));
  vec3 turfTint=mix(vec3(.76,1.02,.92),vec3(1.48,1.19,.78),straw);
  turfTint=mix(turfTint,vec3(1.45,.95,.59),smoothstep(.1,.65,undergrowth));
  diffuseColor.rgb*=mix(vec3(1.),turfTint,.84);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.245,.097)*(.55+.55*grain+.34*mid),exposed*.86);
  diffuseColor.rgb*=1.+detail*blades*(.97-.55*exposed);
`;
