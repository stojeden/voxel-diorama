import * as THREE from 'three';
import type {FamilyEdge,FamilyPart,FamilyPlan} from './BuildingFamily';
import type {RibbonPart,RibbonPlan} from './RibbonBuilding';
import {getArtMaterials} from './ArtMaterials';

type Plan=FamilyPlan|RibbonPlan;
type Part=FamilyPart|RibbonPart;
export type Fittings=(group:THREE.Group,plan:Plan,parts:Part[])=>void;
type Sun={value:THREE.Vector4};

// Paint, stair cores and balcony screens from different rounds of renovation.
const schemes=new Map([
  ['21',{wall:0xe4c59b,band:0xd59951,core:0x727443,screens:[0x657350,0x829066,0xa69c74,0xcac1a3]}],
  ['11',{wall:0xe3d7bd,band:0x91aca8,core:0x507477,screens:[0x486367,0x87a5a2,0xa9b8ae,0xc6c7ae]}],
  ['6',{wall:0xe7cead,band:0xd39470,core:0x905e4a,screens:[0xb26b4c,0xa45438,0xc58460,0xd7b887]}],
]);

// No sequential RNG: adding a box or changing the order of wings cannot move a towel.
export function household(address:string,edge:string,u:number,floor:number,channel:string){
  const key=address+'/'+edge+'/'+Math.round(u*100)+'/'+floor+'/'+channel;
  let h=2166136261;
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  return ((h^(h>>>15))>>>0)/4294967296;
}

// Fit infill only in the blank masonry between full modules and at mitres.
// Reserve actual opening extents, the entrance canopy and a return at both ends.
export function infillBays(plan:Plan,e:FamilyEdge){
  if(e.role==='end')return [];
  const occupied=plan.openings.filter(o=>o.edgeId===e.id&&o.y>=3&&o.y<6)
    .map(o=>[o.along-o.width/2-.17,o.along+o.width/2+.17]);
  for(const entry of plan.entrances)if(entry.edgeId===e.id)occupied.push([entry.along-1.25,entry.along+1.25]);
  occupied.push([e.length-.38,e.length]);
  let start=.38;
  const bays:{x:number;w:number}[]=[];
  for(const [a,b] of occupied.sort((l,r)=>l[0]-r[0])){
    const width=a-start;
    // The short face at a mitre can take a narrower kitchen window.
    const count=width>=1.19?Math.max(1,Math.floor(width/1.82)):0;
    for(let i=0;i<count;i++)bays.push({x:start+(i+.5)*width/count,w:Math.min(1.22,width/count-.36)});
    start=Math.max(start,b);
  }
  return bays;
}

function finish(sun:Sun,kind:'wall'|'glass'|'paint',height=0,band=0){
  const mat=new THREE.MeshStandardMaterial({roughness:kind==='glass'?.16:.93,metalness:kind==='glass'?.29:0});
  mat.customProgramCacheKey=()=> 'estate-v1/'+kind;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.estateSun=sun;
    shader.uniforms.estateHeight={value:height};
    shader.uniforms.estateBand={value:new THREE.Color(band)};
    shader.vertexShader='varying vec3 estatePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 ep=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        ep=instanceMatrix*ep;
      #endif
      estatePoint=(modelMatrix*ep).xyz;
      ${kind==='wall'?'estatePoint.y=ep.y;':''}
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 estatePoint; uniform vec4 estateSun; uniform float estateHeight; uniform vec3 estateBand;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='wall'?plaster:''))
      .replace('#include <opaque_fragment>',`
        vec3 nEstate=inverseTransformDirection(normal,viewMatrix);
        float beam=estateSun.w*smoothstep(.15,.83,abs(estateSun.x));
        float warmth=smoothstep(.5,1.,estatePoint.y/estateHeight+.32*dot(nEstate,estateSun.xyz));
        outgoingLight*=mix(vec3(1.),mix(vec3(.64,.74,.92),vec3(1.7,1.14,.76),warmth),beam);
        ${kind==='glass'?reflection:''}
        #include <opaque_fragment>`);
  };
  return mat;
}

// Filter panel joints over the footprint of a pixel, then fade them in the overview.
const plaster=`
  vec3 wallN=inverseTransformDirection(normalize(vNormal),viewMatrix);
  vec2 panelUV=vec2(dot(estatePoint.xz,vec2(wallN.z,-wallN.x)),estatePoint.y);
  vec2 pixel=max(fwidth(panelUV),vec2(.001));
  vec2 dist=abs(fract(panelUV/vec2(3.6,3.)+.5)-.5)*vec2(3.6,3.);
  vec2 line=(1.-smoothstep(vec2(0.),pixel+.018,dist))*min(vec2(1.),.04/pixel);
  float joint=max(line.x,line.y);
  float age=sin(panelUV.x*2.7+sin(panelUV.y*.5))*sin(panelUV.y*.44);
  float tier=smoothstep(estateHeight-3.04,estateHeight-2.96,estatePoint.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,estateBand,tier);
  diffuseColor.rgb*=1.-.41*joint+.038*age-.13*(1.-smoothstep(0.,2.8,estatePoint.y));
`;
const reflection=`
  vec3 gaze=normalize(cameraPosition-estatePoint);
  vec3 skyRay=reflect(-gaze,nEstate);
  float sheen=pow(max(0.,1.-max(0.,dot(nEstate,gaze))),3.);
  float spark=pow(max(0.,dot(skyRay,estateSun.xyz)),90.);
  outgoingLight+=estateSun.w*(vec3(.12,.22,.33)*(sheen+.26*smoothstep(-.25,.25,skyRay.y))+vec3(1.,.72,.4)*spark);
`;

export function createEstateFacades(sun:Sun){
  const unit=new THREE.BoxGeometry(),palette=getArtMaterials();
  const finishes=new Map<number,THREE.MeshStandardMaterial[]>();
  function materials(height:number){
    if(!finishes.has(height))finishes.set(height,[finish(sun,'paint',height),finish(sun,'glass',height)]);
    return finishes.get(height)!;
  }
  return (address:string):Fittings|undefined=>{
    const scheme=schemes.get(address);
    if(!scheme)return;
    return (group,plan,parts)=>{
      const wall=finish(sun,'wall',plan.height,scheme.band);
      wall.color.setHex(scheme.wall);
      for(const child of group.children){
        if(!(child instanceof THREE.Mesh))continue;
        if(child.name==='continuous-body')child.material=wall;
        else child.material=child.name==='continuous-plinth'?palette.steel:palette.concrete;
      }
      const opaque:Part[]=[],panes:Part[]=[],extra:Part[]=[];
      const pairedGlass=new Map<Part,number>();
      const stairs=plan.openings.filter(o=>o.kind==='stair'&&o.y<3);
      const colors=new Map<Part,number>();
      const edges=new Map<string,FamilyEdge>(plan.edges.map(e=>[e.id,e]));
      const add=(e:FamilyEdge,x:number,y:number,depth:number,w:number,h:number,d:number,c:number,glass=false)=>{
        const tx=(e.to[0]-e.from[0])/e.length,tz=(e.to[1]-e.from[1])/e.length;
        const p:Part={edgeId:e.id,purpose:'window',finish:glass?'glass':'frame',x:e.from[0]+tx*x+e.normal[0]*depth,
          y,z:e.from[1]+tz*x+e.normal[1]*depth,w,h,d,rotation:-Math.atan2(tz,tx)};
        colors.set(p,c);(glass?panes:opaque).push(p);
        if(glass)extra.push(p);
      };
      for(const [index,p] of parts.entries()){
        if(p.finish==='curtain'||p.finish==='green'||(p.finish==='wood'&&p.purpose!=='entry'))continue;
        if(p.purpose==='trim'&&p.y<plan.height)continue;
        if(p.purpose==='stair'&&p.finish==='olive')continue;
        const e=edges.get(p.edgeId)!;
        const u=((p.x-e.from[0])*(e.to[0]-e.from[0])+(p.z-e.from[1])*(e.to[1]-e.from[1]))/e.length;
        const floor=Math.floor(p.y/3);
        // Replace rather than stack the old surrounds. Keep stair frames and mullions.
        if(p.purpose==='window'&&(p.finish==='dark'||p.finish==='frame')&&p.w>.056){
          const stair=stairs.some(o=>o.edgeId===e.id&&Math.abs(o.along-u)<.55);
          if(!stair)continue;
        }
        const chance=(channel:string)=>household(address,e.id,u,floor,channel);
        if(p.finish==='glass'||p.finish==='glassLight'){
          if(p.purpose==='balcony'||p.purpose==='loggia'){
            const loggia=p.purpose==='loggia',x=loggia?u:u+.25;
            const y=floor*3+1.5;
            // Roof the projecting loggias. The family generator only glazed the door.
            add(e,x,y+1.24,loggia?.5:.67,1.76,.12,loggia?.98:1.36,0xd3c6b1);
            if(!loggia){
              add(e,x+.43,y+.32,.23,.55,1.42,.035,0x405e72,true);
              pairedGlass.set(extra[extra.length-1],index);
            }
            add(e,x-.01,y+.18,.29,.052,1.92,.08,0xe6d7bd);
            if(chance('drape')<.27)add(e,x-.52,y+.27,.31,.27,1.75,.028,0xcac0a6);
          }
          panes.push(p);
          colors.set(p,[0x263645,0x3c5161,0x627889,0x334a60,0x415767][Math.floor(chance('glass')*5)]);
          continue;
        }
        if((p.purpose==='balcony'||p.purpose==='loggia')&&['ochre','olive'].includes(p.finish)){
          const repair=chance('repair')<.18;
          const screen=household(address,e.id,u,repair?floor:0,'screen');
          colors.set(p,scheme.screens[Math.floor(screen*4)]);
          const d=p.purpose==='loggia'?.975:1.35;
          const life=chance('outside');
          if(life<.17){
            add(e,u+.16,p.y+.56,d,.85,.18,.27,0x944125);
            add(e,u+.16,p.y+.69,d,.88,.17,.28,0x405e32);
            for(let i=0;i<4;i++)add(e,u-.15+i*.21,p.y+.8+chance('petal'+i)*.12,d+.06,.16,.17,.19,i%2?0xc51f15:0xe14526);
          }else if(life<.28){
            const cloth=[0x9e4034,0xe7d9a1,0x648ea0][Math.floor(chance('cloth')*3)];
            add(e,u-.23,p.y+.51,d-.04,.5,.065,.26,cloth);
            add(e,u-.23,p.y+.21,d+.07,.5,.61,.038,cloth);
            add(e,u-.23,p.y+.01,d+.095,.5,.05,.016,0xe6dccc);
          }
        }else if(p.finish==='olive')colors.set(p,scheme.core);
        else if(p.purpose==='roof')colors.set(p,p.h<.2?0x64594e:0xb5a490);
        opaque.push(p);
      }
      for(const e of plan.edges){
        const modules=plan.openings.filter(o=>o.edgeId===e.id&&o.kind==='window');
        const extraStart=extra.length;
        const fill=infillBays(plan,e);
        for(const {x,w} of fill)for(let f=0;f<plan.floors;f++){
          const y=f*3+1.55;
          add(e,x,y,.12,w,1.4,.035,household(address,e.id,x,f,'glass')<.45?0x435f73:0x283948,true);
          add(e,x+.12,y,.17,.052,1.4,.08,0xf1dfc7);
        }
        const bays=[...modules.map(o=>({x:o.along,y:o.y,w:o.width,h:o.height,depth:'spine' in plan?.1375:.2125})),
          ...extra.slice(extraStart).map(p=>({x:((p.x-e.from[0])*(e.to[0]-e.from[0])+(p.z-e.from[1])*(e.to[1]-e.from[1]))/e.length,y:p.y,w:p.w,h:p.h,depth:.1375}))];
        for(const {x,y,w,h,depth} of bays){
          const chance=(key:string)=>household(address,e.id,x,Math.floor(y/3),key);
          const inset=depth+.048;
          for(const side of [-1,1])add(e,x+side*(w/2+.048),y,inset,.095,h+.16,.33,side<0?0xcbb59a:0xebd8b8);
          add(e,x,y+h/2+.04,inset,w,.08,.33,0xab957e);
          add(e,x,y-h/2-.055,inset+.04,w+.24,.105,.41,0xe9dcc7);
          const r=chance('linen');
          if(r<.34){
            const side=chance('side')<.5?-1:1;
            const size=w*(.16+.2*chance('width'));
            add(e,x+side*(w-size)/2,y,depth+.019,size,h-.04,.017,r<.09?0xd4ac7d:0xb8bfc0);
          }else if(r>.92){
            const drop=h*(.23+.46*chance('blind'));
            add(e,x,y+(h-drop)/2,depth+.017,w-.04,drop,.015,0xb6aca1);
          }
        }
        if(e.role!=='end'){
          add(e,e.length/2,plan.height+.19,.07,e.length-.08,.16,.17,0x6a645c);
          for(const {along:x} of stairs.filter(o=>o.edgeId===e.id)){
            add(e,x,plan.height/2,.079,1.35,plan.height-.36,.034,scheme.core);
          }
        }
      }
      group.userData.extraGlazing=extra.map(p=>({...p,pairedIndex:pairedGlass.get(p)}));
      const matrix=new THREE.Matrix4(),scale=new THREE.Vector3(),color=new THREE.Color();
      for(const list of [opaque,panes]){
        const glass=list===panes;
        const mesh=new THREE.InstancedMesh(unit,materials(plan.height)[glass?1:0],list.length);
        mesh.name=glass?'Estate / glass':'Estate / fittings';
        list.forEach((p,i)=>{
          matrix.makeRotationY(p.rotation).scale(scale.set(p.w,p.h,p.d)).setPosition(p.x,p.y,p.z);
          mesh.setMatrixAt(i,matrix);
          const c=colors.get(p);
          mesh.setColorAt(i,c===undefined?palette[p.finish].color:color.setHex(c));
        });
        mesh.castShadow=!glass;mesh.receiveShadow=true;group.add(mesh);
      }
    };
  };
}
