import * as THREE from 'three';
import {SUNNY_WATERS} from './SunnyLandscape';
import {declinationForDayOfYear} from '../environment/sky';
import {eclipseViewCameraPosition} from '../experience/EclipseView';

export function weatherViews(){
  const water=SUNNY_WATERS.map(({x,z,rx})=>[[x+rx+49,7,z+8],[x,3,z]]);
  const sun=eclipseViewCameraPosition(declinationForDayOfYear(172));
  return [
    [[3,18,103],[67,11,68]], [[40,2.4,46],[70,1.3,42]],
    ...water, [[67+sun.x,37,68+sun.z],[67,36,68]],
    [[46,3.8,42],[65,2.1,34]],
    [[-30,7,258],[-78,5,256]], [[542,19,303],[608,10.6,277.2]],
    [[34,12,242],[-42,6,298]],
  ];
}

// Same surface and depth as the dry paving. Noise is sampled in metres, so
// puddles retreat into the same hollows regardless of the orbit or frame rate.
export function estateSurface(o:THREE.Object3D){
  if(o.parent?.name==='Quarter / disjoint paving')return 'paving';
  if(o.name==='Quarter / continuous ground')return 'lawn';
  if(o.name==='Sunny / meadow lake'||o.name==='Sunny / meadow puddle')return 'water';
  return null;
}
type Shader=Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0];
export function weatherFinish(shader:Shader,kind:NonNullable<ReturnType<typeof estateSurface>>,noise:THREE.Texture,state:THREE.Vector4){
  shader.uniforms.weatherNoise={value:noise};
  shader.uniforms.weatherState={value:state};
  shader.vertexShader='varying vec3 rainPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    rainPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`);
  shader.fragmentShader='varying vec3 rainPoint; uniform sampler2D weatherNoise; uniform vec4 weatherState;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
      if(uSunnyWet+uSunnySnow+weatherState.y>.0001){
        vec2 place=rainPoint.xz;
        float basins=texture2D(weatherNoise,place*.0017).r*.56+
          texture2D(weatherNoise,place*.0051).r*.31+texture2D(weatherNoise,place*.027).r*.13;
        float wetPatch=smoothstep(.93,1.08,basins+.48*uSunnyWet);
        float liquid=uSunnyWet*(1.-uSunnySnow);
        ${kind==='lawn'?`
          outgoingLight*=mix(vec3(1.),vec3(.48,.64,.71),liquid*(.4+.6*basins));
          outgoingLight*=1.+uSunnySnow*.27*(basins-.5);
        `:`
          vec3 look=normalize(cameraPosition-rainPoint);
          float glancing=pow(1.-clamp(look.y,0.,1.),3.);
          float pool=${kind==='water'?'1.-uSunnySnow':'wetPatch*liquid'};
          float air=weatherState.z;
          vec3 reflected=mix(vec3(.018,.041,.086),vec3(.58,.68,.79),air);
          float shimmer=texture2D(weatherNoise,place*vec2(.004,.044)+weatherState.x*.001).r;
          ${kind==='paving'?`
            outgoingLight*=mix(vec3(1.),vec3(.23,.27,.31),liquid*(.88+.12*wetPatch));
            outgoingLight*=1.-.39*uSunnySnow*(.52+.48*basins);
          `:`
            outgoingLight*=1.-.36*uSunnySnow;
          `}
          outgoingLight=mix(outgoingLight,reflected*(.72+.43*shimmer),
            pool*(.07+.56*glancing));
          // Expanding rings fade well before the circle falls below a pixel.
          vec2 uv=place*1.68;
          float widthPx=length(fwidth(uv));
          if(weatherState.y>.01&&widthPx<.19){
            vec2 tile=floor(uv);
            vec2 seed=vec2(texture2D(weatherNoise,(tile+.5)/256.).r,
              texture2D(weatherNoise,(tile+37.5)/256.).r);
            float age=fract(weatherState.x*(.52+seed.x*.63)+seed.y*13.)*1.85;
            float radius=length(fract(uv)-.5-(seed-.5)*.49);
            float ring=1.-smoothstep(.007,.017+widthPx,abs(radius-min(1.,age)*.21));
            float drop=ring*max(0.,1.-age)*(1.-smoothstep(.035,.19,widthPx));
            outgoingLight+=reflected*drop*weatherState.y*(.08+.48*pool);
          }
        `}
      }
      #include <opaque_fragment>`);
}
