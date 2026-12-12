import * as THREE from 'three';
import type {Sky} from 'three/addons/objects/Sky.js';

const {smoothstep}=THREE.MathUtils;
export function daylightWeights(x:number,y:number,cover:number,eclipse:number){
  const clear=(1-smoothstep(cover,.16,.9))*(1-smoothstep(eclipse,0,.65));
  const low=(1-smoothstep(y,.16,.55))*smoothstep(y,-.13,.05);
  const west=1-smoothstep(x,-.35,.35);
  return {clear,evening:low*west*clear,dawn:low*(1-west)*clear,day:smoothstep(y,-.12,.12)};
}

// Use the existing Sky noise and sun direction. A shallow projection gives
// separate ranks of cloud at the horizon without the singularity at y=0.
const summerSky=`
  float air=clamp(direction.y,0.,1.);
  float dayMix=filmAir.x, dusk=filmAir.y, morning=filmAir.z;
  float facing=max(0.,dot(direction,vSunDirection));
  vec3 horizon=mix(vec3(.047,.088,.19),vec3(.69,.94,1.22),dayMix);
  horizon+=vec3(.21,.17,.09)*dusk+vec3(.45,.16,.11)*morning;
  vec3 blue=mix(vec3(.008,.028,.091),vec3(.085,.37,.84),dayMix);
  vec3 airLight=mix(horizon,blue,1.-exp(-air*10.));
  airLight+=vec3(2.4,1.35,.65)*pow(facing,14.)*(.14+morning+.65*dusk);
  vec2 layer=direction.xz*7.5/(.40+air)+filmDrift;
  float mass=fbm(layer)+.19*fbm(3.2*layer+3.1);
  float veil=smoothstep(.59,.72,mass)*smoothstep(.0,.075,air);
  float silver=clamp(.26+2.55*(mass-fbm(layer+.16*vSunDirection.xz)),0.,1.);
  vec3 shade=mix(vec3(.04,.066,.14),vec3(.48,.62,.86),dayMix);
  vec3 crest=mix(vec3(.095,.12,.19),vec3(1.65,1.69,1.75),dayMix);
  crest+=vec3(1.45,.17,-.55)*(dusk+morning);
  airLight=mix(airLight,mix(shade,crest,silver),veil*.89);
  float keepSun=smoothstep(.987,1.,facing);
  texColor=mix(texColor,airLight,filmAir.w*(1.-keepSun));
`;

const cool=new THREE.Color(0x9ac4ff),bounce=new THREE.Color(0x947557);
const mist=new THREE.Color(0x9dbed7),blueHour=new THREE.Color(0x345385);
const amber=new THREE.Color(0xffc270);

export function createFilmDay(scene:THREE.Scene,sky:Sky,fog:THREE.FogExp2,drift:THREE.Vector2){
  // The study's temporary preview lights are removed after the cycle mounts.
  const hemi=scene.children.filter(o=>o instanceof THREE.HemisphereLight).pop()!;
  const ambient=scene.children.find(o=>o instanceof THREE.AmbientLight)!;
  const air=new THREE.Vector4();
  const mat=sky.material;
  mat.uniforms.filmAir={value:air};mat.uniforms.filmDrift={value:drift};
  // Replace stock clear clouds only while the estate layer supplies them.
  const stockCover=mat.uniforms.cloudCoverage.value;
  mat.fragmentShader='uniform vec4 filmAir; uniform vec2 filmDrift;\n'+mat.fragmentShader
    .replace('texColor = mix(texColor, estateHazeColor',summerSky+'texColor = mix(texColor, estateHazeColor');
  return (sun:THREE.DirectionalLight,dir:THREE.Vector3,cover:number,eclipse:number,night:number,time:number,distance:number)=>{
    const {clear,evening,dawn,day}=daylightWeights(dir.x,dir.y,cover,eclipse);
    air.set(day,evening,dawn,clear);
    mat.uniforms.cloudCoverage.value=stockCover*(1-clear);
    drift.set(time*.006,time*.002);
    // DayNightCycle resets the physical intensities and colours every frame.
    sun.intensity*=1+.36*clear+3.45*evening+.68*dawn+1.15*clear*day*(1-smoothstep(dir.y,.35,.72));
    sun.color.lerp(amber,.58*evening+.38*clear*day*(1-smoothstep(dir.y,.4,.7)));
    ambient.color.lerp(cool,clear*(.53+.31*night));
    ambient.intensity*=1-.37*clear+.55*night*clear;
    hemi.color.lerp(cool,clear*.82);
    hemi.groundColor.copy(bounce);
    hemi.intensity*=1-.28*clear+.75*night*clear;
    scene.environmentIntensity*=1-.42*clear;
    fog.color.lerp(mist,clear*.91).lerp(blueHour,night*clear);
    fog.density+=clear*(.00058+.00112*dawn+.00021*evening)*Math.min(1,110/Math.max(1,distance));
    return 1-.05*clear+.27*night*clear;
  };
}

// A drifting cloud edge projected along the beam. In shade the skylight
// remains blue. The broad bounce and fine texture share the material pass.
export const courtyardLight=`
  vec2 yard=filmPoint.xz;
  float low=1.-smoothstep(.18,.67,filmSun.y);
  vec2 beamRay=filmSun.xz/max(.20,filmSun.y);
  vec2 cloud=yard+(16.-filmPoint.y)*beamRay+filmDrift*85.;
  float scallop=3.8*sin(cloud.y*.24)+1.2*sin(cloud.y*.52+cloud.x*.18);
  float gap=smoothstep(-.42,.26,sin((cloud.x+scallop)*.077+cloud.y*.045)+.35*sin(cloud.y*.14));
  float strength=filmSun.w*(.32+.68*low);
  vec3 beamLight=reflectedLight.directDiffuse;
  vec3 surfaceN=inverseTransformDirection(normal,viewMatrix);
  // Light returned from the open sky above the neighbouring roof line.
  float skyView=smoothstep(8.,30.,filmPoint.y+.21*(filmPoint.x-69.));
  float edge=smoothstep(17.,22.,filmPoint.y+.29*(filmPoint.x-69.)+.36*scallop);
  float highWall=low*strength*(.25*skyView+1.93*edge);
  outgoingLight+=diffuseColor.rgb*vec3(1.55,.81,.21)*highWall*max(0.,surfaceN.z);
  vec2 grainUV=abs(surfaceN.y)>.65?yard:vec2(dot(yard,vec2(surfaceN.z,-surfaceN.x)),filmPoint.y);
  float tooth=texture2D(filmGrain,grainUV*.028).r-.5;
  float stain=texture2D(filmGrain,grainUV*vec2(.006,.0018)).r-.5;
  outgoingLight*=1.+.24*tooth+.13*stain;
  float leafRim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
  outgoingLight+=diffuseColor.rgb*vec3(1.24,.91,.29)*leafRim*low*strength*gap;
  float pasture=1.-smoothstep(.35,1.3,filmPoint.y);
  float streak=smoothstep(-.4,.32,sin(yard.x*.116+yard.y*.15+.29*scallop+filmDrift.x*13.));
  outgoingLight+=diffuseColor.rgb*vec3(1.12,.73,.19)*low*strength*pasture*streak*gap;
  outgoingLight+=beamLight*low*1.55*gap;
  outgoingLight*=mix(vec3(1.),mix(vec3(.48,.62,.86),vec3(1.22,1.04,.91),gap),strength);
`;
