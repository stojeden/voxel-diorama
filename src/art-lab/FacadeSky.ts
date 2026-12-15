import type {ShadowStudy} from './QuarterShadow';
import * as THREE from 'three';
import type {RibbonPlan} from './RibbonBuilding';

// C8.1. Two shallow strips in the straight slab's own coordinates. One byte
// per cell, zero for open sky. The last slice in each strip stays open.
const density=10,front=15,rear=8;
const fields='varying vec3 skyLocal; varying vec3 skyFacing;\n';

export function bakeFacadeSky(building:THREE.Group,maxSize=Infinity){
  const plan=building.userData.plan as RibbonPlan;
  const half=plan.thickness/2,lift=building.userData.residentialLift??0;
  const span=plan.edges.find(e=>e.id==='front-0')!.length;
  const scale=Math.min(density,maxSize/Math.max(span,plan.height+lift+1));
  const width=Math.ceil(span*scale),height=Math.ceil((plan.height+lift+1)*scale);
  const area=width*height,data=new Uint8Array(area*(front+rear));
  const matrix=new THREE.Matrix4();
  for(const name of ['Estate / fittings','27 / prefab']){
    const mesh=building.getObjectByName(name) as THREE.InstancedMesh;
    const back=name==='27 / prefab',base=back?front:0,layers=back?rear:front;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const m=matrix.elements;
      // The pilot walls are parallel. Ignore gable fittings, fine rails,
      // foliage, aerials and angled decorations smaller than a voxel.
      const w=m[0],h=m[5],d=m[10],x=m[12],y=m[13]+mesh.position.y;
      const z=(back?-m[14]:m[14])-half;
      if(w<.07||h<.065||d<.07||z+d/2<.09||z-d/2>1.3)continue;
      const x0=Math.max(0,Math.round((x-w/2)*scale)),x1=Math.min(width,Math.max(x0+1,Math.round((x+w/2)*scale)));
      const y0=Math.max(0,Math.round((y-h/2)*scale)),y1=Math.min(height,Math.max(y0+1,Math.round((y+h/2)*scale)));
      const z0=Math.max(0,Math.round((z-d/2)*density)),z1=Math.min(layers-1,Math.round((z+d/2)*density));
      if(x+w/2<=0||y+h/2<=0||x0>=x1)continue;
      for(let k=z0;k<z1;k++)for(let j=y0;j<y1;j++){
        const row=(base+k)*area+j*width;
        data.fill(255,row+x0,row+x1);
      }
    }
  }
  // Propagate blocked sky from outside toward the wall. A wider, upward-
  // weighted cone gives a penumbra under shelves without baking the sun.
  for(const [base,count] of [[0,front],[front,rear]]){
    for(let z=base+count-2;z>=base;z--){
      const end=(z+1)*area-width;
      for(let row=z*area+width;row<end;row+=width)for(let i=row+1;i<row+width-1;i++){
        if(data[i])continue;
        const p=i+area;
        const upper=data[p+width-1]+2*data[p+width]+data[p+width+1];
        const centre=data[p-1]+2*data[p]+data[p+1];
        const lower=data[p-width-1]+2*data[p-width]+data[p-width+1];
        data[i]=Math.round((5*upper+3*centre+lower)*.965/36);
      }

    }
  }
  const map=new THREE.Data3DTexture(data,width,height,front+rear);
  map.format=THREE.RedFormat;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return {map,half,extent:new THREE.Vector3(width/scale,height/scale,(front+rear)/density)};
}

// A grazing ray can hit the slab before escaping over the roof or past
// its gable. The estate map alone cannot resolve this on narrow jambs.
// Limit leaked direct light without overriding shadows from other casters.
const slabShadow=(bothSides:boolean)=>`
  float intoSlab=${bothSides?'sign(skyLocal.z)*cSun.z':'cSun.z'};
  if(${bothSides?'relief>0.':'skyLocal.z>skyHalf'} && intoSlab>0. && cSun.y>0.){
    float edgeDistance=cSun.x>0.?skyLocal.x:skyExtent.x-skyLocal.x;
    float escape=max(0.,min(edgeDistance/max(.001,abs(cSun.x)),(slabRoof-skyLocal.y)/max(.001,cSun.y)));
    float spread=.14+.012*escape;
    float visibility=smoothstep(-spread,spread,relief-escape*intoSlab);
    float shade=1.-(1.-visibility)*smoothstep(0.,.015,intoSlab)*smoothstep(0.,.14,cSun.y);
    reflectedLight.directDiffuse*=shade;
    reflectedLight.directSpecular*=shade;
  }
`;

const sampleSky=`
  // Sample on the air side of the surface. Side returns see progressively
  // less sky toward their attachment, even if the outer face is unobstructed.
  vec3 nSky=normalize(skyFacing);
  float relief=abs(skyLocal.z)-skyHalf;
  float outZ=nSky.z*sign(skyLocal.z);
  bool rearSky=skyLocal.z<0.;
  float strip=rearSky?${front/density}:0.;
  float limit=rearSky?${rear/density}: ${front/density};
  vec3 probe=vec3(skyLocal.xy+.105*nSky.xy,strip+clamp(relief+.105*outZ+.035,.05,limit-.05));
  float blocked=texture(skyVolume,probe/skyExtent).r;
  float sideSky=1.-abs(nSky.z);
  float attachment=sideSky*(1.-smoothstep(.0,rearSky?.51:1.04,relief));
  float soffit=max(0.,-nSky.y);
  float loss=1.-(1.-.81*blocked)*(1.-.58*attachment)*(1.-.47*soffit);
  // The rear prefab already shades deep returns. Do not treat the
  // backing plate visible in narrow expansion joints as a second cavity.
  if(rearSky){
    loss*=mix(.12,1.,smoothstep(.085,.18,relief))*(1.-.52*sideSky);
  }
  float daySky=smoothstep(-.09,.11,cSun.y);
  float coverage=daySky*smoothstep(-.02,.04,relief)*(1.-smoothstep(80.,160.,length(vViewPosition)));
  reflectedLight.indirectDiffuse*=1.-coverage*min(.84,loss);
`;

// The tiles store the cosine-weighted lower half of a vertical receiver.
// Project the courtyard's sun onto horizontal sources, then apply rho/pi.
const sampleGround=`
  vec2 groundUV=vec2(1.-skyLocal.x/48.,(clamp(skyLocal.y,.5,19.5)+(rearSky?20.:0.))/40.);
  vec4 ground=mix(texture2D(groundA,groundUV),texture2D(groundB,groundUV),groundBlend);
  vec3 albedo27=mix(ground.rgb*(1.-.38*uSunnyWet),ground.a*vec3(.88,.93,.98),uSunnySnow);
  float cloud27=smoothstep(.32,.68,cMass);
  vec3 sun27=groundBeam*smoothstep(.0,.08,cSun.y);
  vec3 beam27=sun27*max(0.,cSun.y)*mix(vec3(1.),vec3(4.4,2.78,1.05)*(.5+.5*cloud27),cSun.w);
  float facing27=max(outZ,0.)+.65*abs(nSky.x)+1.55*soffit;
  vec3 fromGround=albedo27*beam27*.5*transfer27*facing27*(1.-.62*loss);
  // A perpendicular return sees up to half a hemisphere of plaster.
  // Limit that view to the attached strip, and reject the lee side.
  float cosine27=max(0.,rearSky?cSun.z:-cSun.z);
  float exposed27=smoothstep(-.23,.23,dot(cNormal.xy,cSun.xy));
  float wallView27=.5*attachment*exposed27*(1.-.65*blocked)*coverage;
  vec3 wallBeam27=sun27*cosine27*mix(vec3(1.),vec3(4.4,2.78,1.05)*cloud27,cSun.w);
  vec3 fromWall=plaster27*wallBeam27*wallView27;
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*(fromGround+fromWall)/PI;
`;

export function bindFacadeSky(building:THREE.Group,maxSize:number,bounce?:ReturnType<typeof import('./GroundBounce').createGroundBounce>,stableSun:ShadowStudy=false){
  const {map,half,extent}=bakeFacadeSky(building,maxSize);
  const roof=building.userData.plan.height+(building.userData.residentialLift??0);
  const plaster=(building.getObjectByName('continuous-body') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>).material.color;
  const receivers:Array<{mesh:THREE.Mesh;original:THREE.MeshStandardMaterial;mat:THREE.MeshStandardMaterial;lit?:THREE.MeshStandardMaterial}>=[];
  for(const name of ['continuous-body','Estate / fittings','27 / prefab']){
    const mesh=building.getObjectByName(name) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    // Paint is shared across addresses. Retain the weather and courtyard hooks
    // but give these three receivers their own shader key and uniforms.
    const original=mesh.material,mat=original.clone();
    const key=original.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'|local-sky-1'+(stableSun==='district'?'|both-slab-shadows':stableSun?'|slab-shadow':'');
    mat.onBeforeCompile=(shader,renderer)=>{
      original.onBeforeCompile(shader,renderer);
      if(stableSun){
        shader.uniforms.slabRoof={value:roof};
        shader.fragmentShader='uniform float slabRoof;\n'+shader.fragmentShader;
      }
      Object.assign(shader.uniforms,{skyVolume:{value:map},skyExtent:{value:extent},
        skyHalf:{value:half},skyLift:{value:mesh.position.y}});
      shader.vertexShader=fields+'uniform float skyLift;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        skyLocal=transformed;
        skyFacing=normal;
        #ifdef USE_INSTANCING
          skyLocal=(instanceMatrix*vec4(skyLocal,1.)).xyz;
          skyFacing=mat3(instanceMatrix)*normal;
        #endif
        skyLocal.y+=skyLift;
        #include <project_vertex>`);
      shader.fragmentShader=fields+'uniform highp sampler3D skyVolume; uniform vec3 skyExtent; uniform float skyHalf;\n'+shader.fragmentShader
        .replace('#include <aomap_fragment>',sampleSky+(stableSun?slabShadow(stableSun==='district'):'')+'\n#include <aomap_fragment>');
    };
    const lit=bounce?original.clone():undefined;
    if(lit&&bounce){
      lit.customProgramCacheKey=()=>mat.customProgramCacheKey()+'|ground-1';
      lit.onBeforeCompile=(shader,renderer)=>{
        mat.onBeforeCompile(shader,renderer);
        Object.assign(shader.uniforms,bounce.uniforms,{plaster27:{value:plaster}});
        shader.fragmentShader='#define GROUND_BOUNCE_27\nuniform sampler2D groundA,groundB; uniform float groundBlend; uniform vec3 groundBeam,plaster27;\n'+shader.fragmentShader
          .replace('#include <aomap_fragment>',sampleGround+'\n#include <aomap_fragment>');
      };
    }
    mesh.material=lit??mat;
    receivers.push({mesh,original,mat,lit});
  }
  function setEnabled(enabled:boolean,reflected=false){
    for(const {mesh,original,mat,lit} of receivers)mesh.material=enabled?(reflected&&lit?lit:mat):original;
  }
  return {setEnabled,dispose(){
    setEnabled(false);
    for(const {mat,lit} of receivers){mat.dispose();lit?.dispose();}
    map.dispose();
  }};
}
