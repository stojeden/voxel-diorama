import type {finishServiceGround} from './ServiceGround';
import * as THREE from 'three';
import {transformQuarterPoint,type QuarterPose} from './QuarterLayout';
import {quarterBenchParts} from './QuarterBench';
import {getSunnyQuarterFootprints,SUNNY_QUARTER} from './SunnyQuarterLayout';

// One pilot tile in world metres. R is contact, G is the low obstruction,
// B is the upper car body and A is proximity to a wall. No sun is baked in.
// Residential district at 25 cm/texel. The original 12.5 cm pilot remains selectable.
export function contactBounds(estate:boolean,services=false){
  return estate?new THREE.Vector4(-96,-48,services?704:512,320):new THREE.Vector4(0,0,128,128);
}
interface Yard {cars:readonly QuarterPose[];planting:readonly {x:number;z:number;kind:string}[]}
export function courtyardContact({cars,planting}:Yard,estate=false,services?:ReturnType<typeof finishServiceGround>,fine=false){
  const bounds=contactBounds(estate,!!services),step=estate?.25:.125;
  const width=bounds.z/step,height=bounds.w/step;
  const pixels=new Uint8Array(width*height*4);
  function stamp(p:QuarterPose,x:number,z:number,w:number,d:number,blur:number,weight:number,channel=0){
    const [wx,wz]=transformQuarterPoint([x,z],p);
    const cx=wx-bounds.x,cz=wz-bounds.y;
    const c=Math.cos(p.rotation),s=Math.sin(p.rotation);
    const rx=(Math.abs(c)*w+Math.abs(s)*d)*.5+blur;
    const rz=(Math.abs(s)*w+Math.abs(c)*d)*.5+blur;
    const xmax=Math.min(width,Math.ceil((cx+rx)/step)),zmax=Math.min(height,Math.ceil((cz+rz)/step));
    for(let j=Math.max(0,Math.floor((cz-rz)/step));j<zmax;j++){
      for(let i=Math.max(0,Math.floor((cx-rx)/step));i<xmax;i++){
        const dx=(i+.5)*step-cx,dz=(j+.5)*step-cz;
        const u=Math.max(0,Math.abs(c*dx-s*dz)-w*.5),v=Math.max(0,Math.abs(s*dx+c*dz)-d*.5);
        const t=Math.max(0,1-Math.sqrt(u*u+v*v)/blur);
        const index=4*(i+j*width)+channel;
        pixels[index]=Math.max(pixels[index],Math.round(255*weight*t*t*(3-2*t)));
      }
    }
  }
  for(const p of services?[...cars,...services.cars]:cars){
    stamp(p,0,0,1.42,3.8,.85,.77);
    stamp(p,0,0,1.73,4.18,.27,1,1);
    stamp(p,0,-.1,1.46,2.1,.37,1,2);
    for(const x of [-.86,.86])for(const z of [-1.35,1.35])stamp(p,x,z,.17,.22,.27,.96);
  }
  const parts=quarterBenchParts();
  for(const p of services?[...SUNNY_QUARTER.benches,...services.benches]:SUNNY_QUARTER.benches){
    stamp(p,0,0,1.38,.32,.54,.49);
    stamp(p,0,0,1.64,.49,.21,.9,1);
    for(const b of parts)if(b.role==='leg'||b.role==='bin'){
      stamp(p,b.x,b.z,b.w,b.d,.22,.94);
      stamp(p,b.x,b.z,b.w,b.d,.17,.88,1);
    }
  }
  for(const tree of planting)if(tree.kind==='tree-trunk'){
    const p={...tree,rotation:0};
    stamp(p,0,0,.26,.26,.55,.88);
    stamp(p,0,0,.22,.22,.18,1,1);
  }
  // The pickets are 3.5 cm wide. Integrate their coverage into the
  // existing low-occluder field, sampled along the moving sun ray.
  if(fine)for(const p of SUNNY_QUARTER.playgrounds){
    for(const s of [-1,1]){
      stamp(p,0,s*p.depth/2,p.width,.1,.36,.41,1);
      stamp(p,s*p.width/2,0,.1,p.depth,.36,.41,1);
      stamp(p,0,s*p.depth/2,p.width,.1,.27,.25);
      stamp(p,s*p.width/2,0,.1,p.depth,.27,.25);
    }
  }
  const outlines=getSunnyQuarterFootprints().map(f=>f.points);
  if(services)outlines.push(...services.walls);
  for(const points of outlines){
    points.forEach(([x,z],i)=>{
      const [u,v]=points[(i+1)%points.length];
      const p={x:(x+u)/2,z:(z+v)/2,rotation:Math.atan2(z-v,u-x)};
      const length=Math.hypot(u-x,v-z);
      stamp(p,0,0,length,.28,.96,.85);
      stamp(p,0,0,length,.4,8,1,3);
    });
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.userData.bounds=bounds;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

export const groundContact=`
  vec2 localUV=(cPoint.xz-cBounds.xy)/cBounds.zw;
  vec2 margin=min(localUV,1.-localUV)*cBounds.zw;
  float tileFade=smoothstep(.0,7.04,min(margin.x,margin.y));
  vec4 yardMask=texture2D(cContact,localUV)*tileFade;
  vec2 reach=cSun.xz/max(.33,cSun.y)/cBounds.zw;
  float lowShade=max(texture2D(cContact,localUV+reach*.31).g,
                     texture2D(cContact,localUV+reach*.69).g);
  float roofShade=texture2D(cContact,localUV+reach*1.29).b;
  float intercept=max(lowShade,roofShade)*tileFade;
  float ambientLoss=yardMask.r;
  reflectedLight.directDiffuse*=1.-.91*intercept*cSun.w;
  reflectedLight.indirectDiffuse*=1.-.38*yardMask.a;
  // Diffuse return at the foot of the wall, dimmed under a cloud.
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.39,.21,.075)*
    yardMask.a*cSun.w*(.14+.86*cGap)*smoothstep(.0,.25,cSun.z+.1);
`;

export const slabBounce=`
  float cBaseHeight=max(0.,cPoint.y-1.35);
  float cGrassLight=exp(-cBaseHeight*.125)*cWall;
  #ifdef GROUND_BOUNCE_27
    cGrassLight*=1.-transfer27;
  #endif
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.29,.215,.085)*
    cGrassLight*cSun.w*(.26+.74*cGap);
  reflectedLight.indirectDiffuse*=1.-.37*exp(-cBaseHeight*3.);
`;

// Unit boxes carry the aperture coordinates before their instance transforms.
// Filter the sill and jamb shading as the opening shrinks in screen space.
export const paneContact=`
  vec2 widthPx=max(fwidth(cPane),vec2(.001));
  vec2 reveal=.5-abs(cPane);
  vec2 aperture=smoothstep(vec2(.0),vec2(.12,.17)+widthPx,reveal);
  float inner=aperture.x*aperture.y;
  float detail=1.-smoothstep(.13,.5,max(widthPx.x,widthPx.y));
  float skyAccess=mix(.83,.36+.64*inner,detail);
  reflectedLight.indirectDiffuse*=skyAccess;
  reflectedLight.indirectSpecular*=skyAccess;
  #ifdef ESTATE_ROOM
    vec2 across=vec2(dot(cSun.xyz,roomAxis),cSun.y);
    vec2 jambClearance=.5-sign(across)*cPane;
    vec2 depth=abs(across)*.27/vCell27.zw/max(.04,dot(cSun.xyz,cNormal));
  #else
  vec2 jambClearance=.5-sign(cSun.xy)*vec2(-cPane.x,cPane.y);
  #ifdef APARTMENT_REVEAL
    vec2 inset27=(vCell27.z>.9?vec2(.2825):vec2(.02))/vCell27.zw;
  #else
    vec2 inset27=vec2(.10,.13);
  #endif
  vec2 depth=abs(cSun.xy)*inset27/max(.04,cSun.z);
  #endif
  vec2 beam=smoothstep(depth-widthPx,depth+widthPx,jambClearance);
  reflectedLight.directDiffuse*=mix(1.,beam.x*beam.y,cSun.w*detail);
  float sill=exp(-max(0.,cPane.y+.5)*11.);
  reflectedLight.indirectSpecular+=vec3(.38,.185,.054)*sill*detail*cGap*cSun.w;
`;
