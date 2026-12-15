import {streetEdges,streetFinish} from './StreetFinish';
import {fitParapet,fitWindow} from './ApartmentFacade';
import {courtyardLight} from './FilmDay';
import * as THREE from 'three';
import {createGrove,plantGrove} from './EstateGrove';
import {createEstateFacades} from './EstateFacades';
import {createGreenery, type GreeneryOptions} from './Greenery';
import type {RibbonPlan} from './RibbonBuilding';

// A single directional sample shared by masonry, glazing, leaves and turf.
export const pilotTrees=[{x:49.8,z:58.8,h:10.8,r:1.55},{x:68,z:71,h:5.8,r:1.6}];

export function createFilmPilot(extend=false,plant=false,raisedGroundFloor=plant,cinematic=false,apartments=false,streets=false,neighbourhood=false,housing=false,estate=false,fineShadows=false,windowStudy=false){
  const drift={value:new THREE.Vector2()};
  const grove=plant||cinematic?createGrove(estate):undefined;
  const sun={value:new THREE.Vector4()};
  function light(material:THREE.MeshStandardMaterial,lawn=false,pane=false,paving=0){
    const surface=streets&&cinematic?streetFinish(paving):'';
    material.customProgramCacheKey=()=>(cinematic?'cycle-':'')+(lawn?'film-lawn':pane?'film-glass':'film-local')+(surface?'|street-'+paving:'');
    material.onBeforeCompile=shader=>{
      shader.uniforms.filmSun=sun;
      if(cinematic){
        shader.uniforms.filmDrift=drift;
        shader.uniforms.filmGrain=grove!.grass.turf;
      }
      shader.vertexShader='varying vec3 filmPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 filmLocal = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          filmLocal = instanceMatrix * filmLocal;
        #endif
        filmPoint = (modelMatrix * filmLocal).xyz;
        #include <project_vertex>`);
      shader.fragmentShader='varying vec3 filmPoint; uniform vec4 filmSun; uniform vec2 filmDrift; uniform sampler2D filmGrain;\n'+shader.fragmentShader
        .replace('#include <color_fragment>', surface+'\n#include <color_fragment>\n'+(lawn?lawnColour:''))
        .replace('#include <opaque_fragment>',`
          ${cinematic?courtyardLight:`
          // Project a soft break in the cloud layer along the current solar ray.
          vec2 yard = filmPoint.xz;
          float area = 1.-smoothstep(.57,1.,length((yard-vec2(64.,60.))/vec2(61.,52.)));
          vec2 cloud = yard + (55.-filmPoint.y)*filmSun.xz/max(.16,filmSun.y);
          float rim = cloud.x + 4.*sin(cloud.y*.24) + 1.1*sin(cloud.y*.51+cloud.x*.17);
          float gap = mix(1.-smoothstep(118.,137.,rim),smoothstep(124.,140.,rim),smoothstep(43.,62.,cloud.y));
          gap = mix(gap, .74, smoothstep(1.,8.,filmPoint.y)*smoothstep(54.,63.,yard.y));
          float strength = area * filmSun.w * smoothstep(.16,.76,abs(filmSun.x));
          outgoingLight *= mix(vec3(1.),mix(vec3(.35,.45,.65),vec3(1.86,1.24,.72),gap),strength);`}
          ${pane?glassReflection:''}
          #include <opaque_fragment>`);
    };
    return material;
  }
  function dressYard(root:THREE.Group,canPlant:NonNullable<GreeneryOptions['canPlant']>){
    // Separate stream preserves the existing estate's planting and wind order.
    const extra=createGreenery({trees:pilotTrees,clusters:[[51,71.5]],patchCentres:[[51,71],[51.6,72]],hedges:[],canPlant});
    root.add(extra.group);
    root.userData.planting.push(...extra.group.userData.planting);
    const ground=root.getObjectByName('Quarter / continuous ground') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    light(ground.material,true);
    grove?.grass.lawn(ground.material);
    grove?.canopy.shade(ground.material,cinematic);
    root.getObjectByName('Quarter / disjoint paving')!.children.forEach(child=>{
      if(child instanceof THREE.Mesh){light(child.material,false,false,child.material.color.getHex());grove?.canopy.shade(child.material,cinematic);}
    });
    if(streets)root.add(streetEdges());
    if(grove){
      grove.grass.shadeBlades(light);
      plantGrove(root,light,canPlant);
      if(!estate)grove.canopy.capture(root);
      return;
    }
    const leaves=light(new THREE.MeshStandardMaterial({roughness:1,flatShading:true}));
    root.traverse(object=>{
      if(!(object instanceof THREE.InstancedMesh)||object.name!=='tree-crown')return;
      const {x,z}=object.parent!.position;
      if(!(x===53&&[37,63,73].includes(z))&&!pilotTrees.some(t=>t.x===x&&t.z===z))return;
      object.material=leaves;
      const palette=z===73?[0x839635,0x646e29,0x91a343,0x445627]:[0x8caa49,0x526831,0xa9b859,0x526e38];
      const m=new THREE.Matrix4(),colour=new THREE.Color();
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,m);
        const e=m.elements;
        e[13]+=(z===58.8?2.45:z===37?1.8:z===63?.75:.22)*(1-i/object.count);
        e[12]+=.23*Math.sin(i*31);
        object.setMatrixAt(i,m);
        object.setColorAt(i,colour.setHex(palette[i%4]));
      }
      object.computeBoundingSphere();
      if(z===73||z===71){
        const berries=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1),leaves,96);
        berries.name='27 / jarzębina';
        const dummy=new THREE.Object3D();
        for(let i=0;i<berries.count;i++){
          object.getMatrixAt(Math.floor(i/6)+7,m);
          dummy.position.setFromMatrixPosition(m);
          const angle=Math.atan2(dummy.position.z,dummy.position.x)+.8*Math.sin(i*13);
          const radius=.92*Math.hypot(m.elements[8],m.elements[9],m.elements[10]);
          dummy.position.addScaledVector(new THREE.Vector3(Math.cos(angle),.5*Math.cos(i*7),Math.sin(angle)).normalize(),radius);
          dummy.scale.set(.145,.115,.14).multiplyScalar(1+.34*Math.sin(i*3));
          dummy.updateMatrix();
          berries.setMatrixAt(i,dummy.matrix);
          berries.setColorAt(i,colour.setHex(i%3?0xb93114:0xea5218));
        }
        berries.receiveShadow=true;
        object.add(berries);
      }
    });
  }
  const facade=(group:THREE.Group,plan:RibbonPlan)=>buildFacade(group,plan,light,raisedGroundFloor?.12:.7,apartments);
  return {fineShadows,cinematic,neighbourhood,drift,raisedGroundFloor,grove,sun,fittings:extend?createEstateFacades(sun,neighbourhood?grove?.grass.turf.value:undefined,housing?facade:undefined,fineShadows,windowStudy):undefined,dressYard,facade,
    update(direction:THREE.Vector3,direct:number){
      sun.value.set(direction.x,direction.y,direction.z,THREE.MathUtils.clamp(direct,0,1));
    }};
}
export type FilmPilot=ReturnType<typeof createFilmPilot>;

// A cool reflection at grazing angles. The specular lobe follows the sun.
const glassReflection=`
  vec3 eye = normalize(cameraPosition-filmPoint);
  vec3 n = inverseTransformDirection(normal,viewMatrix);
  vec3 reflected = reflect(-eye,n);
  float glint = pow(max(0.,dot(reflected,filmSun.xyz)),64.);
  float fresnel = pow(1.-clamp(dot(n,eye),0.,1.),3.);
  outgoingLight += filmSun.w*(vec3(.11,.23,.4)*fresnel + vec3(1.,.72,.35)*glint*gap);
`;

// Colour the existing ground, keeping the shortcut flush with both paths.
const lawnColour=`
  vec2 p = filmPoint.xz;
  float footprint = fwidth(p.y);
  if (p.x>28. && p.x<106. && p.y>30. && p.y<94.) {
    vec2 route = vec2(12.2,-13.);
    float t = clamp(dot(p-vec2(46.9,75.),route)/dot(route,route),0.,1.);
    float d = length(p-vec2(46.9,75.)-t*route+vec2(.24*sin(6.283*t)));
    float grain = fract(52.982*fract(dot(floor(p*13.),vec2(.06711,.005837))));
    grain = mix(grain,.5,smoothstep(.08,.38,footprint));
    float wear = 1.-smoothstep(.19,.68,d+.19*(grain-.5));
    float turf = sin(p.x*.9+sin(p.y*1.3))*sin(p.y*.7+p.x*.2)+grain;
    float blend = 1.-smoothstep(.65,1.,max(abs(p.x-67.)/39.,abs(p.y-62.)/31.));
    diffuseColor.rgb *= 1.+blend*(.09*turf-.07);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.49,.35,.17)*(.87+.22*grain),wear);
  }
`;

function buildFacade(group:THREE.Group,plan:RibbonPlan,light:(m:THREE.MeshStandardMaterial,lawn:boolean,pane:boolean)=>THREE.MeshStandardMaterial,skirt:number,apartments:boolean){
  // Local rear of the straight slab. Depth zero is the concrete core.
  type Part=[x:number,y:number,width:number,height:number,back:number,front:number,colour:number,tilt?:number];
  const solid:Part[]=[],glass:Part[]=[];
  const box=(x:number,y:number,w:number,h:number,back:number,front:number,color:number)=>
    solid.push([x,y,w,h,back,front,color]);
  const span=plan.edges.find(e=>e.id==='rear-0')!.length;
  const openings=plan.openings.filter(o=>o.edgeId==='rear-0');
  // Divide each storey at the midpoints between adjacent openings.
  const row=openings.filter(o=>o.y<3).map(o=>o.along).sort((a,b)=>a-b);
  const hash=(x:number,y:number)=>Math.abs(Math.sin(x*378.2+y*143.9)*8243.7)%1;
  box(span/2,skirt/2,span,skirt,.04,.34,0x72695d);
  box(span/2,plan.height/2,span,plan.height,.05,.083,0x89765a);
  for(const [j,entry] of plan.entrances.entries()){
    const x=entry.rearAlong;
    box(x,(plan.height+skirt)/2,1.44,plan.height-skirt,.05,.22,[0x777239,0x73773d,0x59613a,0x7d8048,0x656938][j]);
  }
  const face=apartments?.42:.32;
  if(apartments)fitParapet(plan,span,box);
  for(const o of openings){
    const {along:x,y,width:w,height:h}=o;
    const stair=o.kind==='stair',floor=Math.floor(y/3),r=hash(x,y);
    if(!stair){
      const cream=[0xe6c79e,0xdec299,0xe3c9a7,0xe8cda5];
      const colour=floor===11?0xd6a05c:cream[Math.floor(hash(Math.floor(x/4),floor)*4)];
      const i=row.indexOf(x),prev=row[i-1],next=row[i+1];
      const start=i===0?0:plan.entrances.some(e=>e.rearAlong===prev)?prev+.72:(x+prev)/2;
      const end=i===row.length-1?span:plan.entrances.some(e=>e.rearAlong===next)?next-.72:(x+next)/2;
      const bottom=floor?floor*3+.018:skirt,top=floor*3+2.982;
      const a=x-w/2-.06,b=x+w/2+.06;
      const panel=(l:number,u:number,lo:number,hi:number)=>box((l+u)/2,(lo+hi)/2,u-l,hi-lo,.08,face,colour);
      panel(start+.009,a,bottom,top);
      panel(b,end-.009,bottom,top);
      panel(a,b,bottom,y-h/2-.06);
      panel(a,b,y+h/2+.06,top);
      // Painted inner returns and a drip edge catch grazing light.
      box(a+.025,y,.05,h+.12,apartments?.145:.19,face,0x957e68);
      box(b-.025,y,.05,h+.12,apartments?.145:.19,face,0xbda387);
      box(x,y+h/2+.03,w+.02,.06,apartments?.145:.19,face,0x806f60);
      box(x,y-h/2-.055,w+.19,.08,.19,apartments?.54:.43,0xe4d6be);
    }
    // Match the existing night cohort plane, 4 mm beyond the original glass.
    const depth=stair?.24:.1375;
    glass.push([x,y,w,h,depth-.04,depth,stair?0x3c545a:[0x283e51,0x435768,0x5c7582,0x354757,0x78949a][Math.floor(r*5)]]);
    if(apartments)fitWindow(box,x,y,w,h,stair,r);
    else {
      for(const s of [-1,1]){
        box(x+s*(w/2+.03),y,.06,h+.12,depth-.04,depth+.045,0xffefd6);
        box(x,y+s*(h/2+.03),w,.06,depth-.04,depth+.045,0xffefd6);
      }
      box(x+.11,y,.052,h,depth,depth+.04,0xffefd6);
    }
    if(stair)continue;
    if(!apartments&&r>.67)box(x-.42,y,.39,h-.03,.145,.153,r>.88?0xcfad83:0xb1b5b1);
    if(apartments&&r<.068){
      box(x,y-.612,1.04,.209,.265,.524,0x90412a);
      box(x,y-.506,1.09,.043,.25,.548,0xb96841);
      for(let j=0;j<13;j++){
        const dx=(j-6)*.076,t=hash(x+j,y+.67);
        solid.push([x+dx,y-.437+.061*t,.117,.146,.32,.49+.06*t,j%3?0x47632c:0x708036,j*2.4]);
        const top=y-.386+.187*t;
        solid.push([x+dx,top,.094,.084,.33,.46,j%3?0xd82318:0x9b151b,j*2.1]);
        solid.push([x+dx+.022,top+.035,.065,.055,.38,.48,j%2?0xf8502e:0xe83220,-j]);
      }
    }else if(r<.037){
      box(x,y-.59,1.06,.18,.27,.54,0x893e26);
      for(let i=-2;i<=2;i++){
        box(x+i*.19,y-.46,.18,.17,.34,.55,0x42602c);
        box(x+i*.19,y-.37+hash(x+i,y)*.12,.15,.16,.41,.58,i%2?0xf03616:0xb31912);
      }
    }
  }
  const geo=new THREE.BoxGeometry();
  for(const parts of [solid,glass]){
    const pane=parts===glass;
    const mat=light(new THREE.MeshStandardMaterial({roughness:pane?.135:.93,metalness:pane?.35:0}),false,pane);
    const mesh=new THREE.InstancedMesh(geo,mat,parts.length);
    mesh.name=pane?'27 / glass':'27 / prefab';
    const matrix=new THREE.Matrix4(),color=new THREE.Color();
    const scale=new THREE.Vector3();
    parts.forEach(([x,y,w,h,back,front,c,tilt],i)=>{
      if(tilt)matrix.makeRotationZ(tilt).scale(scale.set(w,h,front-back));
      else matrix.makeScale(w,h,front-back);
      mesh.setMatrixAt(i,matrix.setPosition(x,y,-(plan.thickness+front+back)/2));
      mesh.setColorAt(i,color.setHex(c));
    });
    mesh.receiveShadow=true;mesh.castShadow=!pane;group.add(mesh);
  }
}
