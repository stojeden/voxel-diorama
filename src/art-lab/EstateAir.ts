import * as THREE from 'three';
import type {Sky} from 'three/addons/objects/Sky.js';

const {smoothstep}=THREE.MathUtils;
export function airWeight(y:number,cover:number,eclipse:number){
  return smoothstep(y,-.045,.105)*(1-smoothstep(cover,.16,.68))*(1-smoothstep(eclipse,0,.7));
}

// One small repeatable volume. Trilinear interpolation in hardware, no history
// buffer or jitter: the same ray at the same simulation time gives the same sky.
function cloudNoise(){
  const n=64,data=new Uint8Array(n**3);
  let seed=8127;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const map=new THREE.Data3DTexture(data,n,n,n);
  map.format=THREE.RedFormat;
  map.wrapS=map.wrapT=map.wrapR=THREE.RepeatWrapping;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const cloudFunctions=`
uniform highp sampler3D airNoise;
uniform vec3 airState;
float cloudBody(vec3 p){
  return .62*texture(airNoise,p).r+.25*texture(airNoise,p*2.13).r+
         .13*texture(airNoise,p*4.49).r;
}
vec3 estateClouds(vec3 ray,vec3 sun,vec3 mist){
  float up=max(ray.y,0.);
  float alignment=max(dot(sun,ray),0.);
  float towards=pow(alignment,6.);
  float lowSun=1.-smoothstep(.42,.85,sun.y);
  vec3 horizon=mix(vec3(.67,1.03,1.47),vec3(1.86,1.38,1.13),towards*lowSun);
  vec3 sky=mix(horizon,vec3(.082,.38,.84),1.-exp(-up*9.));
  sky+=vec3(.69,.45,.21)*towards*lowSun*exp(-up*5.);
  // Intersect a curved layer. The shallow lower bank compresses towards
  // the horizon, with the larger lobes overhead and a sun-facing rim.
  vec3 drift=vec3(airState.y,0.,airState.y*.35);
  vec3 origin=vec3(.39,.17,.48)+drift+vec3(cameraPosition.x,0.,cameraPosition.z)*.000012;
  float opacity=0.;
  vec3 light=vec3(0.);
  float steps=airState.z;
  for(int i=0;i<16;i++){
    if(float(i)>=steps||opacity>.988)break;
    float h=(float(i)+.5)/steps;
    float r=(1.14+.24*h)/(.67+.55*up);
    vec3 p=origin+ray*r*.113;
    p.y+=h*.005;
    p+=.005*(texture(airNoise,p*2.7).r-.5);

    float profile=.18*abs(2.*h-1.)*abs(2.*h-1.);
    float body=cloudBody(p);
    float detail=texture(airNoise,p*10.4).r-.5;
    float wisp=texture(airNoise,p*23.6).r-.5;
    float density=smoothstep(.566,.64,body+detail*.105+wisp*.042-profile);
    float lit=clamp(.20+3.85*(body-cloudBody(p+sun*.011))+.30*h+.32*detail+.13*wisp,0.,1.);
    vec3 base=mix(vec3(.25,.39,.61),vec3(1.46,1.53,1.72),lit);
    vec3 rim=mix(vec3(2.15,2.24,2.54),vec3(8.15,3.15,.88),lowSun);
    vec3 colour=mix(base,rim,pow(lit,3.)*(.36+1.23*towards));
    float a=(1.-opacity)*density*min(.92,13./steps);
    light+=colour*a;
    opacity+=a;
  }
  float depth=smoothstep(.026,.154,up);
  sky+=(light-opacity*sky)*(.08+.92*depth);
  // Thin forward glow below the cumulus, continuous across the horizon.
  sky+=vec3(1.47,.72,.24)*lowSun*towards*exp(-abs(up-.056)*13.);
  return mix(mist,sky,smoothstep(-.037,.048,ray.y));
}
`;

export function estateAir(sky:Sky,state:THREE.Vector3){
  const map=cloudNoise();
  const mat=sky.material;
  mat.uniforms.airNoise={value:map};
  mat.uniforms.airState={value:state};
  // Place the expensive sky last among opaque objects so covered pixels fail depth.
  sky.renderOrder=900;
  mat.fragmentShader=cloudFunctions+mat.fragmentShader.replace('// C3_SKY_LAYER',`
    if(airState.x>0. && direction.y>-.04){
      airLight=mix(airLight,estateClouds(direction,vSunDirection,estateHazeColor),airState.x);
    }
`);
  return {
    update(weight:number,elapsed:number,low:boolean){
      state.set(weight,elapsed*.00026,low?7:16);
    },
    dispose(){map.dispose();},
  };
}

// Preserve the underlying weather fog. Add cool ground haze and selective
// forward scattering, with clearer air above the tree line.
export const aerialPerspective=`
  #ifdef USE_FOG
    vec3 airRay=cPoint-cameraPosition;
    float airDist=length(airRay);
    float airForward=pow(max(0.,dot(airRay/max(.01,airDist),cSun.xyz)),5.);
    float airLow=exp(-max(0.,cPoint.y)*.105);
    float airRange=smoothstep(48.,270.,airDist);
    float airNear=smoothstep(12.,100.,airDist);
    float airAmount=cAir.x*airRange;
    float airFades=1.-smoothstep(330.,600.,airDist);
    vec3 airCast=mix(vec3(.17,.43,.76),vec3(1.1,.94,.71),airForward);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,airCast,
      airAmount*airFades*(.035+.23*airLow));
    // Grazing sunlight scattered by the air along distant sun-facing edges.
    float litSide=max(0.,cNormal.z)*smoothstep(.02,.23,cSun.y);
    gl_FragColor.rgb+=cAir.x*airRange*airFades*litSide*(1.-airLow)*
      vec3(1.8,.89,.23)*(.35+airForward)*(.32+.68*cGap);
    gl_FragColor.rgb+=cAir.x*airNear*airFades*vec3(.34,.21,.094)*airForward*
      (.13+.87*airLow)*(.36+.64*cGap);
  #endif
  #include <fog_fragment>
`;
