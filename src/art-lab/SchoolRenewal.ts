import * as THREE from 'three';
import type {Box} from './ServiceDetail';
import {SCHOOL} from './SchoolStudy';

// Keep the L junction flush: the main roof already covers the first 44 cm.
export function joinSchoolRoof(site:THREE.Object3D){
  const roofs=site.getObjectByName('School / roof') as THREE.InstancedMesh;
  const m=new THREE.Matrix4();
  for(let i=0;i<roofs.count;i++){
    roofs.getMatrixAt(i,m);
    if(m.elements[12]!==SCHOOL.wing.x||m.elements[14]!==SCHOOL.wing.z)continue;
    m.elements[10]=SCHOOL.wing.d;m.elements[14]=.22;
    roofs.setMatrixAt(i,m);
  }
  roofs.instanceMatrix.needsUpdate=true;
  roofs.computeBoundingSphere();
  const building=site.getObjectByName('B3 / szkoła do osadzenia')!;
  const sign=building.children.find(o=>o.position.x===SCHOOL.gym.x&&o.position.y===3.25);
  if(sign)sign.position.z=-5.66;
}

export function schoolCeramics(box:Box){
  const ivory=0xf2deb7,blue=0x23515a,clay=0xa35032,green=0x30665f;
  // Fluted ceramic clock pier and narrow ribs around the existing mosaic.
  box(-10.94,7.36,-7.889,2.52,6.83,.18,0x85402b);
  for(let j=0;j<14;j++){
    const x=-12.11+j*.18;
    box(x,7.36,-7.78,.139,6.81,.097,[clay,0xc86b3e,0xb85b36][j%3]);
  }
  for(const x of [-15.84,-12.58])box(x,5.64,-7.867,.099,9.17,.155,ivory);
  for(const y of [1.1,10.18])box(-14.21,y,-7.857,3.35,.115,.172,ivory);
  // Door surround, low brass kick plates and glazed sidelights.
  for(const s of [-1,1]){
    box(-7+s*1.529,1.52,-7.735,.164,2.98,.39,blue);
    box(-7+s*.724,.26,-7.701,1.296,.226,.041,0xb99655);
    box(-7+s*.724,1.71,-7.694,.047,1.14,.056,ivory);
    box(-7+s*2.345,1.634,-7.883,1.37,2.602,.191,blue);
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const c=[0x86afa9,0x5d918d,0x709b98,0xa0bdb0][(i*7+j*j+j*i)%4];
      box(-7+s*(1.875+i*.312),.551+j*.31,-7.764,.29,.286,.068,c);
    }
    box(-7+s*3.3,.345,-5.7,.26,.61,.26,blue);
    box(-7+s*3.3,2.905,-5.7,.36,.25,.38,ivory);
  }
  box(-7,2.834,-7.736,2.926,.286,.192,blue);
  box(-7,3.292,-5.46,7.48,.104,.18,ivory);
  box(-7,3.047,-5.445,7.42,.066,.173,0xcd853f);
  for(let j=0;j<21;j++)box(-10.12+j*.312,3.007,-6.703,.133,.05,2.194,0x996c43);
  // Raised horizontal rails and glazed brick infills between the classroom floors.
  for(const y of [3.54,7.14]){
    for(const x of [0,5,10]){
      box(x,y,-7.888,2.82,.954,.166,0x91452d);
      for(let j=0;j<8;j++)box(x-1.228+j*.351,y,-7.783,.326,.898,.081,j%3?0xb35b38:0xc17143);
    }
    box(4.64,y+.526,-7.89,14.61,.083,.32,ivory);
    box(-15.879,y+.526,.17,.285,.083,15.77,ivory);
  }
  for(const y of [3.014,6.614,10.214]){
    box(4.64,y,-7.889,14.62,.107,.342,blue);
    box(-15.879,y,.17,.299,.107,15.77,blue);
  }
  box(27,3.25,-5.714,5.52,.535,.094,green);
  for(const s of [-1,1])box(27+s*1.12,1.45,-5.763,.184,2.86,.47,clay);
}

// A single dial. Its hands follow the same civil time as transport and the HUD.
export function schoolClock(){
  const time={value:new THREE.Vector2()};
  const mat=new THREE.MeshStandardMaterial({roughness:.72});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.dial=time;
    shader.vertexShader='varying vec2 clockPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclockPoint=position.xy;');
    shader.fragmentShader='varying vec2 clockPoint;uniform vec2 dial;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=clockPoint;
      float radius=length(p),aa=max(.002,fwidth(radius));
      vec3 ink=vec3(.012,.036,.038);
      float ticks=abs(sin(6.*atan(p.x,p.y)))*radius;
      float mark=(1.-smoothstep(.105,.105+6.*aa,ticks))*smoothstep(.686,.686+aa,radius);
      vec3 face=mix(vec3(.94,.836,.593),ink,max(mark,smoothstep(.851,.851+aa,radius)));
      for(int i=0;i<2;i++){
        vec2 axis=vec2(sin(dial[i]),cos(dial[i]));
        float d=length(p-axis*clamp(dot(axis,p),-.115,i==0?.46:.702));
        float w=i==0?.041:.026;
        face=mix(face,ink,1.-smoothstep(w,w+aa,d));
      }
      diffuseColor.rgb=mix(vec3(.64,.082,.021),face,smoothstep(.062,.062+aa,radius));
    `);
  };
  const clock=new THREE.Mesh(new THREE.CircleGeometry(1,64),mat);
  clock.name='School / clock';clock.position.set(-10.94,8.82,-7.669);
  clock.receiveShadow=true;clock.userData.dial=time;
  return clock;
}

export function setSchoolTime(dial:THREE.Vector2,seconds:number){
  dial.set((seconds%43200)*Math.PI/21600,(seconds%3600)*Math.PI/1800);
}

// Pane-local offsets keep the curtains attached to the jambs while the rear
// wall and blackboard move in parallax during camera travel.
export const lessons=`
  vec2 pane=schoolPane.xy;
  vec2 facing=vec2(dot(ray.xz,vec2(serviceNormal.z,-serviceNormal.x)),ray.y);
  vec2 back=pane-.38*facing;
  float day=clamp(serviceSun.w*1.5,0.,1.);
  float variant=schoolPane.z;
  float aa=max(.012,fwidth(pane.x));
  float drape=(1.-smoothstep(.09,.09+aa,pane.x)) + smoothstep(.83+.08*variant,.83+.08*variant+aa,pane.x);
  // Fade the pleats as the screen footprint approaches half a period.
  float folds=.74+.25*cos(85.*pane.x)*(1.-smoothstep(.017,.037,aa));
  float blind=smoothstep(.82-.29*variant,.82-.29*variant+aa,pane.y)*step(.57,variant);
  float board=(1.-smoothstep(.26,.26+aa,abs(back.x-.49)))*(1.-smoothstep(.19,.19+aa,abs(back.y-.51)));
  float lamp=(1.-smoothstep(.017,.017+aa,abs(back.y-.81)))*(1.-smoothstep(.27,.27+aa,abs(back.x-.52)));
  vec3 roomTint=mix(vec3(.179,.128,.081),vec3(.027,.073,.059),board);
  roomTint=mix(roomTint,vec3(.57,.48,.29),lamp);
  roomTint=mix(roomTint,vec3(.52,.432,.282)*folds,clamp(drape+blind,0.,1.));
  float edge=smoothstep(.0,.075,min(pane.x,1.-pane.x))*smoothstep(0.,.16,1.-pane.y);
  outgoingLight=mix(outgoingLight,outgoingLight*.63+roomTint*day*(.34+.42*edge),.87);
`;
