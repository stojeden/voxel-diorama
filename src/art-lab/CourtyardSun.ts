import {facadeFields,facadeVertex,renderRoom,renderPlaster} from './ApartmentFacade';
import {aerialPerspective} from './EstateAir';
import {groundContact,paneContact,slabBounce} from './CourtyardContact';
import {courtyardLight} from './FilmDay';
import * as THREE from 'three';

const {smoothstep}=THREE.MathUtils;

/** Fade the study out before the original twilight, storm and eclipse lighting. */
export function courtyardWeight(altitudeY:number,cover:number,eclipse:number){
  return smoothstep(altitudeY,.02,.22)*(1-smoothstep(cover,.16,.78))*
    (1-smoothstep(eclipse,0,.4))*(1-.78*smoothstep(altitudeY,.61,.89));
}

// Reconstruct the receiver from view space after instancing and wind displacement.
// A sloping break in a moving cloud bank projected along the same ray for every surface.
const illuminate=`
  vec3 cPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 cNormal=inverseTransformDirection(normal,viewMatrix);
  vec2 cRay=cSun.xz/max(.16,cSun.y);
  vec2 cPlane=cPoint.xz-cPoint.y*cRay+cWind;
  // Offset in the shared 256-square noise field selects the opening at dawn.
  // Three non-aligned scales avoid a repeated row of sun shafts during orbit.
  vec2 cOrigin=vec2(112.5,38.5)/256.;
  vec2 cUv=cPlane/256.;
  float cMass=.72*texture2D(cNoise,cOrigin+cUv*.038).r
             +.20*texture2D(cNoise,cOrigin+vec2(-cUv.y,cUv.x)*.084).r
             +.08*texture2D(cNoise,cOrigin+cUv*.21).r;
  float cGap=smoothstep(.32,.68,cMass);
  float cOpen=smoothstep(3.,31.,cPoint.y);
  float cFace=max(dot(cNormal,cSun.xyz),0.);
  float cWall=1.-abs(cNormal.y);
  #ifdef COURTYARD_SLAB
    // At grazing incidence the lower storeys see less of the open sky.
    // Soften the transition with the same moving cloud field.
    float cReveal=smoothstep(8.,26.,cPoint.y+12.*(cMass-.55));
    cGap*=mix(1.,.04+.96*cReveal,1.-smoothstep(.10,.5,cFace));
  #endif
  // Preserve shadow visibility in the direct lobe. The grazing term gives
  // broad sunlit plaster a warmer response than horizontal paving.
  vec3 cBeam=vec3(4.4,2.78,1.05)*(1.+4.4*cWall*(1.-cFace));
  reflectedLight.directDiffuse*=mix(vec3(1.),mix(vec3(.074,.106,.145),cBeam,cGap),cSun.w);
  reflectedLight.directSpecular*=mix(1.,.14+1.65*cGap,cSun.w);
  vec3 cSky=vec3(.57,.71,.96)*(.83+.29*cOpen);
  vec3 cGround=vec3(.31,.18,.075)*cWall*(.32+.68*cGap);
  reflectedLight.indirectDiffuse*=mix(vec3(1.),cSky+cGround,cSun.w);
  // Sunlit upper floors return warm diffuse light even at grazing incidence.
  reflectedLight.indirectDiffuse+=cSun.w*cOpen*cWall*diffuseColor.rgb*
    vec3(.72,.33,.072)*(.18+.82*cGap)*smoothstep(-.16,.14,dot(cNormal,cSun.xyz));
  // Sky bounce favours walls facing the bright southern horizon.
  float cSouth=max(0.,cNormal.z);
  reflectedLight.indirectDiffuse+=cSun.w*cSouth*cSouth*diffuseColor.rgb*
    vec3(1.13,.66,.23)*(.13+.87*cOpen)*(.44+.56*cGap);
  #ifdef COURTYARD_PANE
    vec3 cView=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
    vec3 cReflection=reflect(-cView,cNormal);
    float cHorizon=smoothstep(-.19,.25,cReflection.y);
    float cSheen=pow(1.-clamp(dot(cView,cNormal),0.,1.),3.);
    // The existing tint identifies the pane and keeps the response stable in motion.
    float cTint=smoothstep(.025,.25,diffuseColor.b);
    vec3 cGlass=mix(vec3(.026,.056,.091),vec3(.16,.33,.54),cHorizon);
    float cSpark=pow(max(0.,dot(cReflection,cSun.xyz)),9.);
    reflectedLight.indirectSpecular+=cSun.w*(cGlass*(.16+.75*cTint+1.6*cSheen)
      +vec3(4.1,1.83,.38)*cSpark*cGap*(.08+1.9*cTint*cTint));
  #endif
  #ifdef COURTYARD_VERGE
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*cSun.w*vec3(.69,.58,.32)*(.35+.65*cGap);
  #endif
  #ifdef COURTYARD_LAWN
    // Broken greens and straw on the same mipmapped field as the original turf.
    float cPatch=texture2D(cNoise,cPoint.xz*.0029).r;
    float cBlade=texture2D(cNoise,cPoint.xz*vec2(.042,.019)).r;
    float cDry=smoothstep(.35,.8,.62*cPatch+.38*cBlade);
    vec3 cGrass=mix(vec3(.55,.79,.78),vec3(1.06,1.08,.87),cDry);
    cGrass=mix(vec3(1.),cGrass*(.72+.56*cBlade),cSun.w*(1.-uSunnySnow)*(1.-smoothstep(80.,178.,length(cPoint.xz-vec2(67.,60.)))));
    reflectedLight.indirectDiffuse*=cGrass;
    reflectedLight.directDiffuse*=cGrass;
  #endif
  #ifdef COURTYARD_LEAVES
    float cRim=1.-abs(dot(normal,normalize(vViewPosition)));
    reflectedLight.indirectDiffuse+=cSun.w*diffuseColor.rgb*vec3(1.7,1.08,.23)*
      (.44+.56*cGap)*(.16+cFace+.88*cRim*cRim);
  #endif
  reflectedLight.indirectSpecular*=mix(vec3(1.),vec3(.64,.83,1.12),cSun.w);
`;

/** C1 / C2. Wrap the final weather materials once, preserving existing program keys. */
export function bindCourtyardSun(root:THREE.Object3D,noise:THREE.Texture,contact?:THREE.DataTexture,air?:THREE.Vector3,garden=false,apartments=false){
  const sun={value:new THREE.Vector4()},wind={value:new THREE.Vector2()};
  const undo=new Map<THREE.MeshStandardMaterial,()=>void>();
  function bind(mat:THREE.Material,kind:'LEAVES'|'PANE'|'SLAB'|'GROUND'|'VERGE'|'LAWN'|''){

    if(!(mat instanceof THREE.MeshStandardMaterial)||undo.has(mat))return;
    const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey;
    const base=key.call(mat);
    const local=contact&&(kind==='GROUND'||kind==='LAWN')?groundContact:contact&&kind==='SLAB'?slabBounce:contact&&kind==='PANE'?paneContact:'';
    const finish=apartments&&(kind==='SLAB'||kind==='PANE');
    mat.customProgramCacheKey=()=>base+'|courtyard-sun|'+kind+(local?'|contact':'')+(air?'|air':'')+(finish?'|homes':'');
    mat.onBeforeCompile=(shader,renderer)=>{
      compile.call(mat,shader,renderer);
      // Keep P5 texture and glass variables. Crossfade the original stylised
      // lighting out as the common direct and indirect terms take over.
      shader.fragmentShader=shader.fragmentShader.replace(courtyardLight,`
        vec3 cBase=outgoingLight;
        ${courtyardLight}
        outgoingLight=mix(outgoingLight,cBase*(1.+.24*tooth+.13*stain),cSun.w);
        gap=mix(gap,cGap,cSun.w);
      `);
      shader.uniforms.cNoise={value:noise};
      shader.uniforms.cSun=sun;
      shader.uniforms.cWind=wind;
      if(local===groundContact){
        shader.uniforms.cContact={value:contact};
        shader.uniforms.cBounds={value:contact!.userData.bounds};
        shader.fragmentShader='uniform vec4 cBounds;uniform sampler2D cContact;\n'+shader.fragmentShader
          .replace('#include <opaque_fragment>',`
            outgoingLight*=1.-.86*ambientLoss;
            #include <opaque_fragment>`);
      }
      if(local===paneContact){
        shader.vertexShader='varying vec2 cPane;\n'+shader.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\ncPane=position.xy;');
        shader.fragmentShader='varying vec2 cPane;\n'+shader.fragmentShader;
      }
      if(finish){
        shader.vertexShader=facadeFields+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+facadeVertex);
        shader.fragmentShader='#define APARTMENT_REVEAL\n'+facadeFields+shader.fragmentShader.replace('#include <opaque_fragment>',
          (kind==='PANE'?renderRoom:renderPlaster)+'\n#include <opaque_fragment>');
      }
      if(air){
        shader.uniforms.cAir={value:air};
        shader.fragmentShader='uniform vec3 cAir;\n'+shader.fragmentShader
          .replace('#include <fog_fragment>',aerialPerspective);
      }
      const define=kind?'#define COURTYARD_'+kind+'\n':'';
      shader.fragmentShader='#define COURTYARD_STUDY\n'+define+'uniform sampler2D cNoise; uniform vec4 cSun; uniform vec2 cWind;\n'+shader.fragmentShader
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+illuminate+local);
    };
    undo.set(mat,()=>{mat.onBeforeCompile=compile;mat.customProgramCacheKey=key;mat.needsUpdate=true;});
  }
  root.traverse(o=>{
    if(o instanceof THREE.Mesh){
      if(Array.isArray(o.material))o.material.forEach(m=>bind(m,''));
      else if(garden&&o.parent?.name==='27 / verge')bind(o.material,'VERGE');
      else if(garden&&o.name==='Quarter / continuous ground')bind(o.material,'LAWN');
      else if(contact&&(o.name==='Quarter / continuous ground'||o.parent?.name==='Quarter / disjoint paving'))bind(o.material,'GROUND');
      else if(o.name==='tree-crown')bind(o.material,'LEAVES');
      else if(o.name==='27 / glass')bind(o.material,'PANE');
      else if(o.name==='27 / prefab')bind(o.material,'SLAB');
      else bind(o.material,'');
    }
  });
  return {
    update(dir:THREE.Vector3,cover:number,eclipse:number,elapsed:number){
      sun.value.set(dir.x,dir.y,dir.z,courtyardWeight(dir.y,cover,eclipse));
      wind.value.set(.31*elapsed,.11*elapsed);
    },
    dispose(){undo.forEach(restore=>restore());undo.clear();},
  };
}
