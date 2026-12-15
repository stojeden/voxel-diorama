import * as THREE from 'three';

const tailored=new WeakSet<THREE.Material>();

// Rest positions keep the nap attached to each garment during morphs. The
// derivatives remove both thread and fleck patterns before they alias.
export function tailor(material:THREE.Material,unitMesh=false){
  if(tailored.has(material))return;
  tailored.add(material);
  const original=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+(unitMesh?'|wool-single':'|wool-crowd');
  material.onBeforeCompile=(shader,renderer)=>{
    original.call(material,shader,renderer);
    const varying='varying vec3 yardCloth;\n';
    shader.vertexShader=varying+(unitMesh?'':'attribute float textile;\n')+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      yardCloth=vec3(position.x+.75*position.z,position.y+.22*position.z,${unitMesh?'1.':'textile'})*vec3(${unitMesh?'.25,.34':'1.,1.'},1.);
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 thread=yardCloth.xy*185.;
      float pixel=max(fwidth(thread.x),fwidth(thread.y));
      float warp=sin((thread.x+thread.y)*3.14159)*sin((thread.x-thread.y)*3.14159);
      vec3 seed=fract(floor(thread*.7).xyx*vec3(.1031,.103,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      float nap=fract((seed.x+seed.y)*seed.z)-.5;
      float weave=warp*.10*(1.-smoothstep(.17,.65,pixel))+nap*.27*(1.-smoothstep(.35,1.3,pixel));
      diffuseColor.rgb*=1.+weave*yardCloth.z;
    `);
  };
}
