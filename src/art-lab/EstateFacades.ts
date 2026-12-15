import {fitWindow} from './ApartmentFacade';
import {insetPane,paneFace,recessedShell,type Opening} from './WindowRecess';
import {roofDetails} from './RoofDetails';
import {entrance,balcony,roofFelt} from './HousingDetails';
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

// The pilot rear at 27 keeps its own geometry. Address-based paint survives
// reordering of the district and shares programs across identical heights.
const renovations=[
  {wall:0xe9d5af,band:0xd59951,core:0x787434,screens:[0x987536,0xc88d46,0xd4b574,0x89935b]},
  {wall:0xdcd2bf,band:0x75a3a2,core:0x3f7579,screens:[0x446769,0x7ca19d,0xafbdad,0xe6d6ba]},
  {wall:0xe3c9ad,band:0xca7653,core:0x974f36,screens:[0xa95136,0xc68767,0x904737,0xebc584]},
  {wall:0xe2dabe,band:0x9ca66a,core:0x647449,screens:[0x57644e,0x868c52,0xa4ad78,0xcfbd91]},
  {wall:0xead8bc,band:0x7791ac,core:0x465f76,screens:[0x556b80,0x839da9,0xc0ad8e,0x9baeb0]},
];

// Separate the two gables that frame the eastern side of the courtyard.
export function renovationIndex(address:number){
  return address===19?0:address%renovations.length;
}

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

function finish(sun:Sun,kind:'wall'|'glass'|'paint',height=0,band=0,grain?:THREE.Texture,housing=false,edgeShadows=false,core?:number){
  const mat=new THREE.MeshStandardMaterial({roughness:kind==='glass'?.16:.93,metalness:kind==='glass'?.29:0});
  mat.customProgramCacheKey=()=> 'estate-v1/'+kind+(grain?'|renovated':'')+(housing?'|housing':'')+(edgeShadows?'|wall-edge':'')+(core!==undefined?'|recess-wall':'');
  mat.onBeforeCompile=shader=>{
    if(grain&&kind==='glass'){
      shader.vertexShader='varying vec3 paneLocal; varying vec3 paneEye;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        ${housing?`
          mat4 paneWorld=modelMatrix*instanceMatrix;
          vec3 ray=cameraPosition-paneWorld[3].xyz;
          paneEye=vec3(dot(ray,normalize(paneWorld[0].xyz)),dot(ray,normalize(paneWorld[1].xyz)),abs(dot(ray,normalize(paneWorld[2].xyz))));
        `:''}
        paneLocal=vec3(position.xy+.5,fract(dot(instanceMatrix[3].xyz,vec3(.317,.461,.269))));
      `);
      shader.fragmentShader='varying vec3 paneLocal; varying vec3 paneEye;\n'+shader.fragmentShader;
    }
    if(grain&&kind==='wall'){
      shader.uniforms.estateGrain={value:grain};
      shader.fragmentShader='uniform sampler2D estateGrain;\n'+shader.fragmentShader;
    }
    if(core!==undefined){
      shader.uniforms.corePaint={value:new THREE.Color(core)};
      shader.vertexShader='attribute vec2 wallFinish; varying vec2 revealFinish;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nrevealFinish=wallFinish;');
      shader.fragmentShader='uniform vec3 corePaint; varying vec2 revealFinish;\n'+shader.fragmentShader;
    }
    if(edgeShadows){
      shader.vertexShader='attribute vec4 wallEdge; varying vec3 wallClearance; uniform vec4 estateSun; uniform float estateHeight;\n'+shader.vertexShader;
      shader.fragmentShader='varying vec3 wallClearance;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
        // A ray must pass this wall before the wider shadow map matters.
        float edgeBlocked=smoothstep(-.13,.13,min(wallClearance.x,wallClearance.y))*wallClearance.z;
        reflectedLight.directDiffuse*=1.-edgeBlocked;
        reflectedLight.directSpecular*=1.-edgeBlocked;
        #include <aomap_fragment>`);
    }
    shader.uniforms.estateSun=sun;
    shader.uniforms.estateHeight={value:height};
    shader.uniforms.estateBand={value:new THREE.Color(band)};
    shader.vertexShader='varying vec3 estatePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 ep=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        ep=instanceMatrix*ep;
      #endif
      ${edgeShadows?`
        // Oriented endpoints in building space, encoded at 1/256 metre.
        // Project to the wall in the vertex stage. Keep the two signed
        // clearances linear across a triangle, even at the roof corner.
        vec4 edge=wallEdge/256.;
        vec2 span=edge.zw-edge.xy;
        float len=length(span);
        vec2 axis=span/max(.001,len),outward=vec2(axis.y,-axis.x);
        vec3 wallRay=estateSun.xyz*mat3(modelMatrix);
        float into=-dot(wallRay.xz,outward);
        float along=dot(wallRay.xz,axis);
        vec2 foot=ep.xz-edge.xy;
        float u=dot(foot,axis),relief=dot(foot,outward);
        float side=along>0.?len-u:u;
        wallClearance=vec3(
          into*side/max(.001,abs(along))-relief,
          into*(estateHeight-ep.y)/max(.001,wallRay.y)-relief,
          smoothstep(0.,.025,into)*smoothstep(0.,.14,wallRay.y));
      `:''}
      estatePoint=(modelMatrix*ep).xyz;
      ${kind==='wall'?'estatePoint.y=ep.y;':''}
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 estatePoint; uniform vec4 estateSun; uniform float estateHeight; uniform vec3 estateBand;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='wall'?plaster+(core!==undefined?revealPaint:'')+(grain?weathered:''):grain&&kind==='glass'?(housing?room+curtains:curtains):''))
      .replace('#include <opaque_fragment>',`
        vec3 nEstate=inverseTransformDirection(normal,viewMatrix);
        float estateBeam=estateSun.w*smoothstep(.15,.83,abs(estateSun.x));
        float warmth=smoothstep(.5,1.,estatePoint.y/estateHeight+.32*dot(nEstate,estateSun.xyz));
        outgoingLight*=mix(vec3(1.),mix(vec3(.64,.74,.92),vec3(1.7,1.14,.76),warmth),estateBeam);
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
const revealPaint=`
  diffuseColor.rgb=mix(diffuseColor.rgb,corePaint*(1.-.24*joint),revealFinish.y);
  diffuseColor.rgb*=revealFinish.x;
`;
const weathered=`
  float castNoise=texture2D(estateGrain,panelUV*.037).r;
  float runoff=texture2D(estateGrain,panelUV*vec2(.016,.0018)).r;
  float stain=texture2D(estateGrain,panelUV*.0033).r;
  float underJoint=exp(-dist.y*3.);
  vec3 panelTint=mix(vec3(.86,.87,.89),vec3(1.11,1.05,.94),stain);
  float weathering=.96+.32*(castNoise-.5)+.22*(stain-.5)-.28*underJoint*runoff;
  diffuseColor.rgb*=panelTint*weathering;
`;
// Parallax on a second plane behind the glazing. Keep the curtains at the window.
const room=`
  vec2 inside=paneLocal.xy-.32*paneEye.xy/max(.35,paneEye.z);
  float aaRoom=max(.008,length(fwidth(inside)));
  float style=fract(paneLocal.z*17.);
  vec2 edgeRoom=abs(inside-.5);
  float back=1.-smoothstep(.59-aaRoom,.59+aaRoom,max(edgeRoom.x,edgeRoom.y));
  float cabinet=smoothstep(.57-aaRoom,.57+aaRoom,inside.x+.21*style)
               *(1.-smoothstep(.57-aaRoom,.57+aaRoom,inside.y));
  float frame=1.-smoothstep(.12-aaRoom,.12+aaRoom,max(abs(inside.x-.28),abs(inside.y-.64)*1.3));
  vec3 plasterRoom=mix(vec3(.15,.23,.26),vec3(.46,.29,.15),style)*(.41+.59*back);
  plasterRoom*=1.-.6*cabinet-.55*frame;
  diffuseColor.rgb=mix(diffuseColor.rgb,plasterRoom,.66*(1.-smoothstep(.08,.27,aaRoom)));
`;
// Suppress the folds before they shimmer at distance.
const curtains=`
  vec2 pane=paneLocal.xy;
  float home=paneLocal.z;
  float gap=abs(pane.x-.5+.13*sin(home*37.));
  float px=max(fwidth(pane.x),.002);
  float veil=smoothstep(.04+home*.46-px,.04+home*.46+px,gap);
  float pleats=cos(pane.x*76.+sin(pane.y*3.+home*16.))*(1.-smoothstep(.012,.065,px));
  vec3 cloth=mix(vec3(.24,.21,.17),vec3(.56,.49,.39),home)*(.78+.18*pleats);
  diffuseColor.rgb=mix(diffuseColor.rgb,cloth,.76*veil);
  diffuseColor.rgb*=.54+.46*smoothstep(0.,.24,min(1.-pane.y,.5-abs(pane.x-.5)));
`;
const reflection=`
  vec3 gaze=normalize(cameraPosition-estatePoint);
  vec3 skyRay=reflect(-gaze,nEstate);
  float sheen=pow(max(0.,1.-max(0.,dot(nEstate,gaze))),3.);
  float spark=pow(max(0.,dot(skyRay,estateSun.xyz)),90.);
  outgoingLight+=estateSun.w*(vec3(.12,.22,.33)*(sheen+.26*smoothstep(-.25,.25,skyRay.y))+vec3(1.,.72,.4)*spark);
`;

export function createEstateFacades(sun:Sun,grain?:THREE.Texture,pilotRear?:(group:THREE.Group,plan:RibbonPlan)=>void,edgeShadows=false,recessed=false){
  const unit=new THREE.BoxGeometry(),palette=getArtMaterials();
  const roofing=pilotRear&&grain?roofFelt(grain):undefined;
  const finishes=new Map<number,THREE.MeshStandardMaterial[]>();
  function materials(height:number){
    if(!finishes.has(height))finishes.set(height,[finish(sun,'paint',height,0,undefined,false,edgeShadows),finish(sun,'glass',height,0,recessed?undefined:grain,!!pilotRear,edgeShadows)]);
    return finishes.get(height)!;
  }
  return (address:string):Fittings|undefined=>{
    const index=Number(address);
    const pilot=address==='27'&&pilotRear;
    const scheme=pilot?renovations[0]:schemes.get(address)??(grain&&index>=1&&index<27?renovations[renovationIndex(index)]:undefined);
    if(!scheme)return;
    return (group,plan,parts)=>{
      const cuts:Opening[]=[];
      const wall=finish(sun,'wall',plan.height,scheme.band,grain,false,false,recessed?scheme.core:undefined);
      wall.color.setHex(scheme.wall);
      for(const child of group.children){
        if(!(child instanceof THREE.Mesh))continue;
        if(child.name==='continuous-body')child.material=wall;
        else if(roofing&&child.name==='single-roof-cap')child.material=roofing;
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
      if(pilotRear){
        group.userData.addressMount='spine' in plan?{height:2.591,depth:1.256}:{height:2.661,depth:1.441};
        roofDetails(plan,address,(x,y,z,w,h,d,c,rotation=0)=>{
          const part:Part={x,y,z,w,h,d,rotation,edgeId:plan.edges[0].id,purpose:'roof',finish:'concrete'};
          colors.set(part,c);opaque.push(part);
        });
      }
      for(const [index,p] of parts.entries()){
        if(pilot&&p.edgeId==='rear-0')continue;
        if(recessed&&(p.purpose==='window'||p.purpose==='stair')){
          if(p.finish==='glass'||p.finish==='glassLight'){
            const q=insetPane(p,edges.get(p.edgeId)!);
            panes.push(q);colors.set(q,p.finish==='glass'?0x2d4556:0x516776);
          }
          continue;
        }
        if(recessed&&p.purpose==='balcony'&&(p.finish==='dark'||p.finish==='frame'))continue;
        if(p.finish==='curtain'||p.finish==='green'||(p.finish==='wood'&&p.purpose!=='entry'))continue;
        if(p.purpose==='trim'&&p.y<plan.height)continue;
        if(p.purpose==='stair'&&p.finish==='olive')continue;
        const e=edges.get(p.edgeId)!;
        const u=((p.x-e.from[0])*(e.to[0]-e.from[0])+(p.z-e.from[1])*(e.to[1]-e.from[1]))/e.length;
        const floor=Math.floor(p.y/3);
        if(pilotRear&&p.purpose==='entry'&&p.finish==='olive'&&p.h<.2)
          entrance(add,e,u,p.y,'spine' in plan,scheme.core);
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
              add(e,x+.43,y+.32,recessed?paneFace-.0175:.23,.55,1.42,.035,0x405e72,true);
              pairedGlass.set(extra[extra.length-1],index);
            }
            if(recessed){
              // A single opening behind the rail, with a solid lower
              // panel under the narrower pane alongside the balcony door.
              const center=loggia?x:x+.05,width=loggia?1.5:1.35;
              cuts.push({edge:e,x:center,y:p.y,w:width+.026,h:p.h+.026});
              const frame=paneFace+.0375,paint=0xdecfb8;
              for(const sign of [-1,1]){
                add(e,center+sign*(width/2-.022),p.y,frame,.085,p.h+.05,.075,paint);
                add(e,center,p.y+sign*(p.h/2-.02),frame,width-.12,.084,.075,paint);
              }
              add(e,loggia?x:x+.127,p.y,frame,.095,p.h-.12,.075,paint);
              if(!loggia){
                add(e,x+.43,y-.73,frame,.56,.69,.075,0xb7ac94);
                add(e,x+.43,y-.39,frame+.01,.56,.072,.076,paint);
              }
              if(chance('drape')<.27)add(e,x-.43,y+.27,paneFace+.019,.23,1.75,.028,0xcac0a6);
              const q=insetPane(p,e);
              panes.push(q);colors.set(q,0x324961);
              continue;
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
          if(pilotRear){
            balcony(add,e,u,floor*3+1.5,p.purpose==='loggia',life,chance('shade'),scheme.core);
            // Lower only the infill. Preserve the original balcony handrail.
            const screenPart={...p,h:p.h-.19,y:p.y-.095};
            colors.set(screenPart,colors.get(p)!);
            opaque.push(screenPart);
          }else{
            opaque.push(p);
          }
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
          continue;
        }else if(p.finish==='olive')colors.set(p,scheme.core);
        else if(p.purpose==='roof')colors.set(p,p.h<.2?0x64594e:0xb5a490);
        opaque.push(p);
      }
      for(const e of plan.edges){
        if(pilot&&e.id==='rear-0')continue;
        const modules=plan.openings.filter(o=>o.edgeId===e.id&&o.kind==='window');
        const extraStart=extra.length;
        const fill=infillBays(plan,e);
        for(const {x,w} of fill)for(let f=0;f<plan.floors;f++){
          const y=f*3+1.55;
          add(e,x,y,recessed?paneFace-.0175:.12,w,1.4,.035,household(address,e.id,x,f,'glass')<.45?0x435f73:0x283948,true);
          if(!recessed)add(e,x+.12,y,.17,.052,1.4,.08,0xf1dfc7);
        }
        const bays=[...modules.map(o=>({x:o.along,y:o.y,w:o.width,h:o.height,depth:'spine' in plan?.1375:.2125})),
          ...extra.slice(extraStart).map(p=>({x:((p.x-e.from[0])*(e.to[0]-e.from[0])+(p.z-e.from[1])*(e.to[1]-e.from[1]))/e.length,y:p.y,w:p.w,h:p.h,depth:.1375}))];
        if(recessed){
          // Stair landings, gable lights and infill all need true openings.
          const stairBays=plan.openings.filter(o=>o.edgeId===e.id&&o.kind==='stair')
            .map(o=>({x:o.along,y:o.y,w:o.width,h:o.height,stair:true}));
          for(const {x,y,w,h,stair} of [...bays.map(b=>({...b,stair:false})),...stairBays]){
            cuts.push({edge:e,x,y,w:w+.026,h:h+.026,stair:stair||e.role==='end'});
            const chance=(key:string)=>household(address,e.id,x,Math.floor(y/3),key);
            const trim=Math.min(chance('joinery'),w<1.09?.93:1);
            const small=stair||w<.95;
            // Reuse the profiles from the courtyard at 27. Convert its
            // absolute example depths to the new plane behind the plaster.
            const origin=small?.24:.1375;
            fitWindow((u,v,width,height,back,front,color)=>{
              const depth=paneFace+(front+back)/2-origin;
              add(e,u,v,depth,width,height,front-back,color);
            },x,y,w,h,small,trim,false);
            add(e,x,y-h/2-.055,-.02,w+.18,.086,.36,0xe2d6c1);
            if(!small&&chance('box')<.07&&(trim<=.39||trim>=.51)&&trim<=.93){
              add(e,x,y-h/2+.085,.012,w*.72,.16,.22,0x90412a);
              add(e,x,y-h/2+.174,.012,w*.76,.042,.24,0xb96841);
              for(let j=-3;j<=3;j++){
                const u=x+j*w*.093,v=y-h/2+.243+.079*chance('buds'+j);
                add(e,u,v-.063,.014,.14,.164,.17,j%2?0x54652f:0x78803f);
                add(e,u,v+.028,.056,.104,.09,.116,j%2?0xdb3122:0xb11e1a);
              }
            }
          }
          add(e,e.length/2,plan.height+.19,.07,e.length-.08,.16,.17,0x6a645c);
          continue;
        }
        for(const {x,y,w,h,depth} of bays){
          const chance=(key:string)=>household(address,e.id,x,Math.floor(y/3),key);
          const inset=depth+.048;
          for(const side of [-1,1])add(e,x+side*(w/2+.048),y,inset,.095,h+.16,.33,side<0?0xcbb59a:0xebd8b8);
          add(e,x,y+h/2+.04,inset,w,.08,.33,0xab957e);
          add(e,x,y-h/2-.055,inset+.04,w+.24,.105,.41,0xe9dcc7);
          if(grain&&chance('box')<.07&&w>1){
            add(e,x,y-h/2+.102,depth+.19,.84,.16,.22,0x91442d);
            add(e,x,y-h/2+.22,depth+.19,.89,.13,.23,0x4c6030);
            for(let j=-2;j<=2;j++)add(e,x+j*.16,y-h/2+.31+chance('bloom'+j)*.1,depth+.22,.125,.129,.15,j%2?0xd53c21:0xa92519);
          }
          if(pilotRear){
            const trim=chance('trim');
            if(trim<.38)add(e,x,y+h*.225,depth+.07,w,.046,.069,trim<.12?0x976548:0xede2c9);
            add(e,x,y-h/2-.092,inset+.254,w+.24,.055,.046,0x897e6b);
          }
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
        if(grain&&e.role==='end'){
          // Narrow stair window axis with a painted return and a roof drip.
          add(e,e.length/2,plan.height/2,.067,1.63,plan.height-.1,.036,scheme.core);
          add(e,e.length/2,plan.height+.16,.095,e.length-.04,.13,.19,0x877b69);
          for(const side of [-1,1]){
            add(e,e.length/2+side*.87,plan.height/2,.085,.075,plan.height-.1,.08,0xb7ac94);
          }
          for(let f=1;f<plan.floors;f++)add(e,e.length/2,f*3,.11,1.64,.075,.09,0xbeb296);
        }
        if(e.role!=='end'){
          add(e,e.length/2,plan.height+.19,.07,e.length-.08,.16,.17,0x6a645c);
          for(const {along:x} of stairs.filter(o=>o.edgeId===e.id)){
            if(pilotRear){
              for(const s of [-1,1])add(e,x+s*.695,plan.height/2,.124,.062,plan.height-.08,.13,0x716756);
              for(let i=1;i<plan.floors;i++)add(e,x,i*3-.12,.112,1.31,.079,.059,0xb7ac94);
            }
            add(e,x,plan.height/2,.079,1.35,plan.height-.36,.034,scheme.core);
          }
        }
      }
      if(recessed){
        recessedShell(group.getObjectByName('continuous-body') as THREE.Mesh,plan,cuts);
        group.userData.recessed=true;
      }
      if(pilot&&'spine' in plan)pilot(group,plan);
      group.userData.extraGlazing=extra.map(p=>({...p,pairedIndex:pairedGlass.get(p)}));
      const matrix=new THREE.Matrix4(),scale=new THREE.Vector3(),color=new THREE.Color();
      for(const list of [opaque,panes]){
        const glass=list===panes;
        // Eight bytes per instance. Zero length skips rooftops and the
        // existing pilot at 27 which has its own local visibility test.
        const wallEdge=edgeShadows?new THREE.InstancedBufferAttribute(new Int16Array(4*list.length),4):null;
        const geometry=wallEdge?unit.clone():unit;
        if(wallEdge)geometry.setAttribute('wallEdge',wallEdge);
        const mesh=new THREE.InstancedMesh(geometry,materials(plan.height)[glass?1:0],list.length);
        if(recessed&&glass)mesh.userData.roomPanes=true;
        if(recessed&&!glass&&edgeShadows){
          // Partition once, keeping the colour pass in a single draw. Skip
          // only trim already rejected by the fine QuarterShadow shader.
          const total=list.length;
          let casters=0;
          for(let i=0;i<total;i++){
            const p=list[i];
            if(p.d<.05999||(p.d<.57999&&Math.min(p.w,p.h)<.28999))continue;
            list[i]=list[casters];list[casters++]=p;
          }
          mesh.onBeforeShadow=()=>{mesh.count=casters;};
          mesh.onAfterShadow=()=>{mesh.count=total;};
        }
        mesh.name=glass?'Estate / glass':'Estate / fittings';
        list.forEach((p,i)=>{
          if(wallEdge&&!pilot&&p.purpose!=='roof'){
            const {from,to,normal}=edges.get(p.edgeId)!;
            const forward=(to[1]-from[1])*normal[0]-(to[0]-from[0])*normal[1]>0;
            const [a,b]=forward?[from,to]:[to,from];
            wallEdge.setXYZW(i,Math.round(a[0]*256),Math.round(a[1]*256),Math.round(b[0]*256),Math.round(b[1]*256));
          }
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
