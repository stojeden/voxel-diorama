import * as THREE from 'three';
import {addDetail,type Box} from './ServiceDetail';
import {towerDetail,towerMetal} from './TowerDetail';
import {heatingDetail} from './HeatingDetail';
import {railDetail} from './RailDetail';
import {shelterDetail} from './BusDetail';
import {articulate,busExtension} from './ArticulatedBus';
import {estateCars} from './EstateCars';
import {heatingParking} from './HeatingStudy';
import type {FilmPilot} from './FilmPilot';

const weathering=`
  vec3 p73=industrialWorld;
  vec3 n73=inverseTransformDirection(normalize(vNormal),viewMatrix);
  vec2 uv73=vec2(dot(p73.xz,vec2(n73.z,-n73.x)),p73.y);
  float patches73=texture2D(grain73,p73.xz*.014+p73.y*.003).r;
  float grit73=texture2D(grain73,uv73*.075).r;
  float drips73=texture2D(grain73,p73.xz*.054+p73.y*.00062).r;
  diffuseColor.rgb*=.91+.29*(patches73-.5)+.19*(grit73-.5)+.205*(drips73-.5);
  diffuseColor.rgb*=.67+.33*smoothstep(.15,2.4,p73.y+patches73);
`;
const shaft=`
  float height73=p73.y/1.82;
  float px73=max(.002,fwidth(height73));
  float seam73=abs(fract(height73+.5)-.5);
  float joint73=(1.-smoothstep(.004,.012+px73,seam73))*min(1.,.017/px73);
  diffuseColor.rgb*=1.-.56*joint73-.14*exp(-seam73*12.);
  diffuseColor.rgb*=.96+.08*fract(floor(height73)*.618);
`;
const crown=`
  float phase73=atan(industrialPoint.x,industrialPoint.z)*5.092958;
  float pane73=fract(phase73);
  float row73=fract(floor(phase73)*.61803);
  float y73=(industrialPoint.y-45.3)/2.8;
  vec3 normal73=inverseTransformDirection(normal,viewMatrix);
  vec3 gaze73=normalize(cameraPosition-industrialWorld);
  vec3 ray73=reflect(-gaze73,normal73);
  float sky73=smoothstep(-.23,.27,ray73.y);
  float sun73=pow(max(0.,dot(ray73,sunVector73.xyz)),60.);
  float day73=smoothstep(-.13,.14,sunVector73.y);
  float blinds73=smoothstep(.6,.65,row73)*smoothstep(.51,.55,y73);
  float edge73=smoothstep(0.,.09,min(pane73,1.-pane73));
  vec3 reflection73=mix(vec3(.045,.087,.104),vec3(.29,.48,.6),sky73);
  float band73=1.-smoothstep(.045,.072,abs(y73-.75));
  float on73=smoothstep(.44,.49,row73);
  vec3 room73=mix(vec3(.014,.029,.041),vec3(.55,.225,.063),on73);
  room73*=.38+.53*y73+.74*band73;
  outgoingLight+=edge73*(day73*(reflection73*(.46+.33*row73)+.16*blinds73)+sun73*sunVector73.w*vec3(1.,.65,.31)
    +(1.-day73)*room73);
`;
const pane=`
  vec3 normal73=inverseTransformDirection(normal,viewMatrix);
  vec3 ray73=reflect(normalize(industrialWorld-cameraPosition),normal73);
  float sky73=smoothstep(-.25,.25,ray73.y);
  float glint73=pow(max(0.,dot(ray73,sunVector73.xyz)),70.);
  outgoingLight+=sunVector73.w*(vec3(.16,.27,.39)*(.09+sky73*.55)+glint73*vec3(.87,.64,.31));
`;
const kinds:Record<string,string>={
  'Tower / shaft':'concrete','Tower / pod-upper':'copper','Tower / pod-lower':'concrete',
  'Tower / pod-glass':'crown','Tower / cream':'wall','Tower / glass':'pane',
  'Heating / chimney':'concrete','Heating / warm':'wall','Heating / cream':'wall',
  'Heating / glass':'pane','Heating / glassLight':'pane','Rail / glass':'pane',
  'Rail / glassLight':'pane','Bus / glass':'pane','Transit / glass':'pane','Transit / glazing':'pane',
};
function surface(base:THREE.MeshStandardMaterial,kind:string,pilot:FilmPilot){
  const mat=base.clone();
  if(kind==='copper'){mat.color.setHex(0x42796a);mat.roughness=.59;mat.metalness=.12;}
  if(kind==='crown'){mat.color.setHex(0x243b43);mat.roughness=.2;}
  mat.customProgramCacheKey=()=>'industrial-'+kind;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain73=pilot.grove!.grass.turf;
    shader.uniforms.sunVector73=pilot.sun;
    const vary='varying vec3 industrialWorld; varying vec3 industrialPoint;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 v73=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        v73=instanceMatrix*v73;
      #endif
      industrialPoint=v73.xyz;
      industrialWorld=(modelMatrix*v73).xyz;
      #include <project_vertex>`);
    const glazing=kind==='crown'||kind==='pane';
    const slot=glazing?'#include <opaque_fragment>':'#include <color_fragment>';
    const code=glazing?(kind==='crown'?crown:pane):weathering+(kind==='concrete'?shaft:'');
    shader.fragmentShader=vary+'uniform sampler2D grain73; uniform vec4 sunVector73;\n'+shader.fragmentShader.replace(slot,code+'\n'+slot);
  };
  return mat;
}

export function detailInfrastructure(root:THREE.Group,pilot:FilmPilot,withSigns=true,upgrade=false){
  const unit=new THREE.BoxGeometry(),paint=new THREE.MeshStandardMaterial({roughness:.72});
  const fit=(o:THREE.Object3D,build:(box:Box)=>void)=>addDetail(o,'Industrial / '+o.name,build,unit,paint);
  const tower=root.getObjectByName('Sunny / broadcast tower')!;
  towerMetal(tower);
  fit(tower,towerDetail);
  const plant=root.getObjectByName('Sunny / heating plant')!;
  fit(plant,heatingDetail);
  const cars=plant.getObjectByName('Heating / cars')!;
  const occupied=new Set(cars.userData.cars.map((p:{id:string})=>p.id));
  const models=estateCars(heatingParking().filter(slot=>occupied.has(slot.id)));
  cars.clear();cars.add(models);
  fit(root.getObjectByName('Sunny / municipal rail station')!,box=>railDetail(box,upgrade));
  const parked=root.getObjectByName('Transit / autobus 8 m — wzorzec skali') as THREE.Group;
  parked.position.x=busExtension/2;
  articulate(parked,false,withSigns);
  const cache=new Map<THREE.MeshStandardMaterial,THREE.MeshStandardMaterial>();
  for(const shelter of root.getObjectsByProperty('name','B3 / wiata do osadzenia'))fit(shelter,shelterDetail);
  root.traverse(o=>{
    const kind=kinds[o.name];
    if(!kind||!(o instanceof THREE.Mesh)||!(o.material instanceof THREE.MeshStandardMaterial))return;
    if(!cache.has(o.material))cache.set(o.material,surface(o.material,kind,pilot));
    o.material=cache.get(o.material);
  });
}
