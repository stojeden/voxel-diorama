import {schoolGallery,schoolTrim} from './SchoolGallery';
import * as THREE from 'three';
import {joinSchoolRoof,schoolCeramics,schoolClock,lessons} from './SchoolRenewal';
import {schoolDetail,schoolMosaic} from './SchoolDetail';
import {pavilionDetail} from './PavilionDetail';
import {marketDetail,nightDetail} from './MarketDetail';
import {SHOP} from './ShopLayout';
import {SUNNY_SERVICE_POSES} from './SunnyQuarterServices';
import {SCHOOL} from './SchoolStudy';
import {getArtMaterials} from './ArtMaterials';
import type {FilmPilot} from './FilmPilot';

export type Box=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,rotationY?:number)=>void;

function groceryDetail(box:Box){
  const c=SHOP.center,front=c.z+SHOP.depth/2;
  for(const s of [-1,1]){
    box(c.x+s*2.7,1.52,front+.086,.112,2.95,.109,0xf5dfb1);
    box(c.x+s*2.773,.31,c.z,.062,.51,4.52,0x76513a);
    box(c.x+s*2.785,3.126,c.z,.082,.135,4.58,0xf5dfb1);
  }
  for(const x of [4.57,6.15]){
    box(x,1.94,front+.157,1.24,.056,.065,0xe3d5ab);
    box(x,.715,front+.258,1.293,.25,.318,0x914932);
    for(let i=0;i<7;i++){
      const u=x-.54+i*.18;
      box(u,.91,front+.27,.202,.187,.273,0x59723c,i*.41);
      box(u,1.014+.05*Math.sin(i),front+.34,.121,.156,.132,i%2?0xd3452c:0xe9aa4a);
    }
  }
  box(2.16,1.62,front+.082,.54,.72,.084,0x31524c);
  box(2.16,1.62,front+.132,.458,.63,.03,0xffde9d);
  for(let i=0;i<4;i++)box(2.16,1.79-i*.113,front+.154,.323,.039,.025,i===0?0xc65631:0x5b5946);
}

const sites=[
  ['Sunny / school',schoolDetail],['Sunny / service pavilion',pavilionDetail],
  ['Sunny / supermarket',marketDetail],['B3 / ĆMA do osadzenia',nightDetail],
  ['Sunny / grocery 06–23',groceryDetail],['quarter-grocery',groceryDetail],
] as const;

const plaster=`
  vec2 facade=vec2(dot(servicePoint.xz,vec2(serviceNormal.z,-serviceNormal.x)),servicePoint.y);
  float patches=texture2D(serviceGrain,facade*.004).r;
  float runoff=texture2D(serviceGrain,facade*vec2(.045,.002)).r;
  float grit=texture2D(serviceGrain,facade*.105).r;
  diffuseColor.rgb*=.91+.41*(patches-.5)+.22*(grit-.5)+.21*(runoff-.5);
  diffuseColor.rgb*=mix(vec3(.58,.52,.46),vec3(1.),smoothstep(.2,1.45,facade.y+patches*.36));
`;
const roof=`
  vec2 sheet=servicePoint.xz;
  float pixel=max(.01,fwidth(sheet.x));
  float seam=abs(fract(sheet.x+.5)-.5);
  float grit=texture2D(serviceGrain,sheet*.028).r;
  diffuseColor.rgb*=.79+.38*grit-.28*(1.-smoothstep(.01,.04+pixel,seam))*min(1.,.04/pixel);
`;
const glass=`
  vec3 ray=reflect(normalize(servicePoint-cameraPosition),serviceNormal);
  float light=serviceSun.w;
  float horizon=smoothstep(-.19,.25,ray.y);
  float sparkle=pow(max(0.,dot(serviceSun.xyz,ray)),85.);
  vec3 sky=mix(vec3(.041,.062,.045),vec3(.225,.384,.54),horizon);
  float grazing=pow(1.-clamp(dot(normalize(cameraPosition-servicePoint),serviceNormal),0.,1.),3.);
  outgoingLight+=light*(sky*(.36+grazing)+sparkle*vec3(1.,.73,.45));
`;
const classroom=`
  vec2 view=vec2(dot(ray.xz,vec2(serviceNormal.z,-serviceNormal.x)),ray.y);
  vec2 wall=vec2(dot(servicePoint.xz,vec2(serviceNormal.z,-serviceNormal.x)),servicePoint.y);
  vec2 room=wall+.52*view;
  float floorY=fract((room.y-.93)/3.6);
  float frame=abs(fract(room.x*.68)-.5);
  float softness=max(.02,fwidth(room.x));
  float shelving=(1.-smoothstep(.14,.21,floorY))*(1.-smoothstep(.33-softness,.33+softness,frame));
  float folds=cos(42.*wall.x)*(1.-smoothstep(.035,.12,softness));
  float curtain=smoothstep(.72,.86,sin(wall.x*2.54+floor(wall.y/3.6)*2.));
  float blind=step(.51,sin(floor(wall.x/5.+.5)*7.2+floor(wall.y/3.6)*4.37));
  float hem=fract((wall.y-.83)/3.6);
  float shade=blind*smoothstep(.36,.38,hem)*(1.-smoothstep(.58,.6,hem));
  outgoingLight=mix(outgoingLight,light*vec3(.39,.268,.124),shade*.66);
  outgoingLight+=light*(vec3(.095,.076,.044)*(1.-shelving)+curtain*vec3(.15,.128,.081)*(.83+.17*folds));
`;

function finish(original:THREE.MeshStandardMaterial,kind:'plaster'|'glass'|'class'|'roof',grain:THREE.Texture,sun:FilmPilot['sun'],renewal=false){
  const mat=original.clone();
  if(kind==='roof')mat.color.setHex(0x736658);
  if(kind==='class')mat.color.setHex(0x405964);
  mat.customProgramCacheKey=()=>'services-'+kind+(renewal?'76':'');
  mat.onBeforeCompile=shader=>{
    shader.uniforms.serviceGrain={value:grain};shader.uniforms.serviceSun=sun;
    shader.vertexShader='varying vec3 servicePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      servicePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 servicePoint; uniform sampler2D serviceGrain; uniform vec4 serviceSun;\n'+shader.fragmentShader;
    if(renewal&&kind==='class'){
      shader.vertexShader='varying vec3 schoolPane;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        // The two connector panes precede the paired classroom panes.
        float halfPane=mod(float(gl_InstanceID),2.);
        float u=instanceMatrix[0].x>instanceMatrix[2].z?position.x:position.z;
        schoolPane=vec3((u+.5+halfPane)*.5,position.y+.5,fract(floor(float(gl_InstanceID)*.5)*.618034));
        #include <project_vertex>`);
      shader.fragmentShader='varying vec3 schoolPane;\n'+shader.fragmentShader;
    }
    const slot=kind==='plaster'||kind==='roof'?'#include <color_fragment>':'#include <opaque_fragment>';
    shader.fragmentShader=shader.fragmentShader.replace(slot,`
      vec3 serviceNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
      ${kind==='plaster'?plaster:kind==='roof'?roof:glass+(kind==='class'?(renewal?lessons:classroom):'diffuseColor.a=min(.84,diffuseColor.a+.25*grazing);')}
      ${slot}`);
  };
  return mat;
}

// Paint the existing court in its original paving shader before weather and shadows.
function courtPaint(mat:THREE.MeshStandardMaterial){
  const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  const {court}=SCHOOL,{school}=SUNNY_SERVICE_POSES;
  const centre=new THREE.Vector2(school.x+(court.minX+court.maxX)/2,school.z+(court.minZ+court.maxZ)/2);
  mat.customProgramCacheKey=()=>key+'|school-court';
  mat.onBeforeCompile=(shader,renderer)=>{
    compile.call(mat,shader,renderer);
    shader.uniforms.courtCentre={value:centre};
    shader.fragmentShader='uniform vec2 courtCentre;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 courtUV=abs(filmPoint.xz-courtCentre);
      float scuff=texture2D(filmGrain,filmPoint.xz*.052).r;
      float wear=texture2D(filmGrain,filmPoint.xz*.007).r;
      float radius=length(courtUV);
      float stripe=min(abs(radius-2.),abs(length(courtUV-vec2(10.,0.))-1.73));
      float aa=max(.012,fwidth(stripe));
      if(courtUV.x<=14.01 && courtUV.y<=9.01){
        float keyArea=step(10.,courtUV.x)*step(courtUV.x,13.)*step(courtUV.y,3.5);
        vec3 surface=mix(vec3(.163,.259,.175),vec3(.39,.136,.065),max(keyArea,1.-smoothstep(1.95,2.,radius)));
        surface*=1.+.23*(scuff-.5)+.25*(wear-.5);
        surface=mix(surface,vec3(.34,.26,.159),.53*smoothstep(.52,.87,wear)*smoothstep(8.,12.,courtUV.x)*(1.-smoothstep(1.,4.,courtUV.y)));
        diffuseColor.rgb=mix(surface,vec3(.8,.71,.51),(1.-smoothstep(.025,.038+aa,stripe))*min(1.,.08/aa)*(.43+.48*scuff));
      }
      #include <color_fragment>`);
  };
}

export function detailServices(root:THREE.Group,pilot:FilmPilot,withSigns=true,renewal=false,gallery=false){
  const grain=pilot.grove!.grass.turf.value;
  const unit=new THREE.BoxGeometry(),paint=new THREE.MeshStandardMaterial({roughness:.83});
  const materials=new Map<THREE.MeshStandardMaterial,THREE.MeshStandardMaterial>();
  for(const [name,build] of sites){
    const site=root.getObjectByName(name)!;
    site.traverse(o=>{
      if(!(o instanceof THREE.InstancedMesh)||!(o.material instanceof THREE.MeshStandardMaterial))return;
      const base=o.material;
      const kind=renewal&&o.name==='School / glass'?'glass':o.name==='School / roof'?'roof':/^School \/ glass/.test(o.name)?'class':/clear|glazing/i.test(o.name)?'glass':
        /\/ (cream|green|warm|plum|concrete)(\/|$)/.test(o.name)?'plaster':undefined;
      if(!kind)return;
      if(!materials.has(base))materials.set(base,finish(base,kind,grain,pilot.sun,renewal&&kind==='class'));
      o.material=materials.get(base);
    });
    if(renewal&&build===schoolDetail){
      joinSchoolRoof(site);
      addDetail(site,'Services / '+name,box=>{schoolDetail(box,true,gallery);schoolCeramics(box);if(gallery)schoolTrim(box);},unit,paint);
      site.add(schoolClock());
      if(gallery)site.add(schoolGallery());
    }else addDetail(site,'Services / '+name,build,unit,paint);
    if(build===schoolDetail&&withSigns)site.add(schoolMosaic());
  }
  for(const mesh of root.getObjectByName('Quarter / disjoint paving')!.children){
    if(!(mesh instanceof THREE.Mesh))continue;
    if(mesh.material.color.equals(getArtMaterials().green.color))courtPaint(mesh.material);
    if(mesh.material.color.getHex()===0xd5cbb0){
      const mat:THREE.MeshStandardMaterial=mesh.material;
      const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>key+'|service-walks';
      mat.onBeforeCompile=(shader,renderer)=>{
        compile.call(mat,shader,renderer);
        shader.defines={...shader.defines,SERVICE_WALKS:1};
      };
    }
  }
}

export function addDetail(site:THREE.Object3D,name:string,build:(box:Box)=>void,unit:THREE.BoxGeometry,paint:THREE.MeshStandardMaterial){
  const parts:Parameters<Box>[]=[];
  build((...args)=>parts.push(args));
  const mesh=new THREE.InstancedMesh(unit,paint,parts.length);
  const m=new THREE.Matrix4(),v=new THREE.Vector3(),color=new THREE.Color();
  parts.forEach(([x,y,z,w,h,d,c,rotation=0],i)=>{
    mesh.setMatrixAt(i,m.makeRotationY(rotation).scale(v.set(w,h,d)).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(c));
  });
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
  mesh.computeBoundingSphere();site.add(mesh);return mesh;
}
