import * as THREE from 'three';
import type {FamilyEdge} from './BuildingFamily';

type Box=(edge:FamilyEdge,x:number,y:number,depth:number,w:number,h:number,d:number,tint:number)=>void;

// Work from the anchored canopy, so the entrance stays at street level with either plinth.
export function entrance(add:Box,e:FamilyEdge,x:number,canopy:number,ribbon:boolean,core:number){
  const ground=canopy-(ribbon?2.65:2.72);
  const put=(u:number,y:number,z:number,w:number,h:number,d:number,c:number)=>add(e,x+u,ground+y,z,w,h,d,c);
  const front=ribbon?1.175:1.36,door=ribbon?.2525:.3675;
  const steel=0x394747,stone=0xc6b797;
  // Tiled returns, inset jambs and a ribbed kick plate.
  for(const side of [-1,1]){
    put(side*.866,1.29,.092,.52,2.54,.13,core);
    put(side*.61,1.27,.197,.105,2.5,.31,stone);
    put(side*.61,1.27,.359,.064,2.47,.026,0xe3d3b1);
    put(side*.83,.252,.185,.33,.46,.115,0x72685a);
    for(let i=1;i<6;i++)put(side*.888,.45+i*.33,.161,.44,.014,.013,0x69655a);
    put(side*.795,2.35,.49,.058,.057,.96,steel);
    put(side*.795,(2.35+canopy)/2,.935,.057,canopy-2.35,.057,steel);
  }
  put(0,(2.38+canopy)/2,.157,1.24,canopy-2.38,.245,steel);
  put(0,canopy-ground-.059,front+.025,2.04,.235,.1,0x6a726a);
  put(0,canopy-ground+.067,front/2,2.1,.052,front+.16,0xada68f);
  put(0,canopy-ground-.094,.62,.65,.065,.215,0xffedb5);
  put(0,.218,.76,1.25,.04,.48,0x514339);
  put(0,1.81,door+.026,.79,.048,.048,steel);
  put(-.176,1.476,door+.028,.044,1.3,.05,steel);
  put(0,.45,door-.008,.94,.38,.04,0x756750);
  for(let i=0;i<3;i++)put(0,.36+i*.082,door+.019,.8,.025,.024,0x534940);
  const u=ribbon?.79:1.01;
  put(u,1.5,.247,.194,.344,.052,steel);
  for(let i=0;i<4;i++)put(u,1.4+i*.047,.278,.112,.021,.014,0xd4c597);
  put(u,1.597,.278,.134,.045,.014,0x929e89);
}

export function balcony(add:Box,e:FamilyEdge,x:number,y:number,loggia:boolean,life:number,shade:number,core:number){
  const front=loggia?.95:1.33;
  const put=(u:number,v:number,z:number,w:number,h:number,d:number,c:number)=>add(e,x+u,y+v,front+z,w,h,d,c);
  // Folded metal flashing on the slab, split enamel screens and open railing.
  put(0,-1.13,.004,1.74,.092,.084,0x887f70);
  put(0,-1.061,.014,1.75,.044,.095,0xe3d6b8);
  put(0,-.974,.025,1.54,.052,.064,0x4c514a);
  for(const s of [-1,1])put(s*.697,-.532,.017,.041,.951,.047,0x4e514a);
  put(0,-.267,.012,1.52,.045,.072,0x545851);
  put(0,-.54,.012,.029,.915,.046,0x5e5f55);
  // A minority of households lower a canvas sun blind, at different heights.
  if(shade<.19){
    const drop=.38+shade*3.4;
    const c=life<.5?0xae5130:core;
    put(0,1.12,-.065,1.65,.126,.15,0x746556);
    put(0,1.1-drop/2,-.032,1.47,drop,.039,0xf2deb0);
    for(let j=-2;j<=2;j++)put(j*.3,1.1-drop/2,-.008,.141,drop,.021,c);
    put(0,1.1-drop,.004,1.51,.045,.065,0x71624a);
  }else if(life>.77){
    // Laundry, recessed inside the balcony so the handrail still reads in silhouette.
    put(0,.745,-.21,1.54,.019,.019,0x514b44);
    for(let j=0;j<3;j++){
      const length=[.53,.39,.61][j];
      put(-.45+j*.43,.75-length/2,-.205,.34,length,.032,[0xede1ca,0x8ba7ac,0xe2bf83][j]);
    }
  }
}

// Share the existing noise sampler and the original roof geometry across the district.
export function roofFelt(grain:THREE.Texture){
  const mat=new THREE.MeshStandardMaterial({color:0x70685e,roughness:.92});
  mat.customProgramCacheKey=()=>'estate-roof-felt';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.roofGrain={value:grain};
    shader.vertexShader='varying vec2 felt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      felt=position.xz;
    `);
    shader.fragmentShader='varying vec2 felt; uniform sampler2D roofGrain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float footprint=max(.002,fwidth(felt.y));
        float seam=abs(fract(felt.y+.5)-.5);
        float strip=floor(felt.y);
        vec2 sheet=vec2(floor(felt.x/5.+strip*.37),strip);
        float repair=fract(sin(dot(sheet,vec2(12.99,51.25)))*251.34);
        float fade=1.-smoothstep(.18,.65,footprint);
        float joint=(1.-smoothstep(0.,.04+footprint,seam))*min(1.,.04/footprint);
        diffuseColor.rgb*=.83+.34*texture2D(roofGrain,felt*.012).r
          +fade*(.24*(repair-.5)-.23*step(.91,repair)-.55*joint);
      `);
  };
  return mat;
}
