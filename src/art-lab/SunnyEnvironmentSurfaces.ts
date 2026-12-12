import * as THREE from 'three';
import type {WindVector} from '../environment/wind';
import {getArtMaterials} from './ArtMaterials';

/** Per-world resources only: shared palettes from other art studies stay untouched. */
export function bindSunnyEnvironmentSurfaces(root:THREE.Group){
  const snow={value:0},wet={value:0},clones=new Map<THREE.MeshStandardMaterial,THREE.MeshStandardMaterial>(),palette=getArtMaterials();
  const replacements:{mesh:THREE.Mesh;original:THREE.Material|THREE.Material[]}[]=[];
  const crowns:THREE.Object3D[]=[];
  root.traverse(object=>{
    if(object.name==='tree-crown'&&object.parent)crowns.push(object.parent);
    if(!(object instanceof THREE.Mesh))return;
    let excluded=false;
    for(let p:THREE.Object3D|null=object;p&&p!==root;p=p.parent)if(/people|passengers|customers|ludzie|Skala|oczekujący|kolejka miejska|autobus|smoke|original environment light rig/i.test(p.name))excluded=true;
    if(excluded||/glass|glazing|clear|privacy/i.test(object.name))return;
    const change=(original:THREE.Material)=>{
      if(!(original instanceof THREE.MeshStandardMaterial)||original===palette.glass||original===palette.glassLight||original.transparent||original.metalness>.5||(original.emissive.getHex()!==0&&original.emissiveIntensity>.2))return original;
      let material=clones.get(original);if(material)return material;
      material=original.clone();
      const previous=original.onBeforeCompile;
      material.onBeforeCompile=(shader,renderer)=>{
        previous.call(material!,shader,renderer);shader.uniforms.uSunnySnow=snow;shader.uniforms.uSunnyWet=wet;
        shader.vertexShader='varying float vSunnyUp;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvSunnyUp = smoothstep(0.65, 0.95, inverseTransformDirection(transformedNormal, viewMatrix).y);');
        shader.fragmentShader='uniform float uSunnySnow;\nuniform float uSunnyWet;\nvarying float vSunnyUp;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.93, 0.98), uSunnySnow * vSunnyUp * 0.94);');
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, max(0.15, roughnessFactor * 0.48), uSunnyWet * (1.0 - uSunnySnow) * vSunnyUp);');
      };
      material.customProgramCacheKey=()=>`${original.customProgramCacheKey()}|sunny-snow-v1`;
      clones.set(original,material);return material;
    };
    const original=object.material,next=Array.isArray(original)?original.map(change):change(original);
    if(next!==original){replacements.push({mesh:object,original});object.material=next;}
  });
  return {
    snow,materialCount:clones.size,crownCount:crowns.length,
    update(cover:number,elapsed:number,wind:WindVector,wetness=0){
      snow.value=THREE.MathUtils.clamp(cover,0,1);
      wet.value=THREE.MathUtils.clamp(wetness,0,1);
      for(let i=0;i<crowns.length;i++){
        const lean=wind.strength*(.012+.003*Math.sin(elapsed*.8+i*1.7));
        crowns[i].rotation.z=-wind.x*lean;crowns[i].rotation.x=wind.z*lean;
      }
    },
    dispose(){for(const r of replacements)r.mesh.material=r.original;for(const m of clones.values())m.dispose();},
  };
}
