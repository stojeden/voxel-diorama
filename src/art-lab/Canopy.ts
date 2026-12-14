import * as THREE from 'three';

// Three height slices of the actual crowns for soft, directional understory
// shade below the resolution of the estate shadow map. Alpha is root contact.
export function createCanopy(estate=false){
  const width=estate?1536:512,height=estate?1024:512,step=estate?.5:208/512;
  const x0=estate?-112:2,z0=estate?-176:-96;
  const bounds=new THREE.Vector4(x0,z0,width*step,height*step);
  const pixels=new Uint8Array(width*height*4);
  const texture=new THREE.DataTexture(pixels,width,height);
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  function stamp(x:number,z:number,r:number,channel:number,weight:number){
    const u=(x-x0)/step-.5,v=(z-z0)/step-.5,span=r/step;
    for(let i=Math.max(1,Math.floor(u-span));i<=Math.min(width-2,u+span);i++){
      for(let j=Math.max(1,Math.floor(v-span));j<=Math.min(height-2,v+span);j++){
        const d=((i-u)**2+(j-v)**2)/(span*span);
        if(d>=1)continue;
        const offset=(i+j*width)*4+channel;
        pixels[offset]=Math.max(pixels[offset],Math.round(weight*(1-d*d)));
      }
    }
  }
  function capture(root:THREE.Group){
    const m=new THREE.Matrix4(),point=new THREE.Vector3(),scale=new THREE.Vector3();
    root.traverse(obj=>{
      if(!(obj instanceof THREE.InstancedMesh)||obj.name!=='tree-crown'||!obj.parent)return;
      const origin=obj.parent.position;
      if(!estate&&(origin.x<23||origin.x>202||origin.z< -90||origin.z>100))return;
      stamp(origin.x,origin.z,1.52,3,179);
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,m);
        point.setFromMatrixPosition(m).add(origin);scale.setFromMatrixScale(m);
        const r=Math.max(scale.x,scale.z);
        if(r<.28)continue;
        stamp(point.x,point.z,r+.32,point.y<7?0:point.y<12?1:2,215);
      }
    });
    for(const p of root.userData.planting)if(p.kind==='shrub')stamp(p.x,p.z,p.radius+.38,3,142);
    texture.needsUpdate=true;
  }
  function shade(material:THREE.MeshStandardMaterial,cinematic=false){
    const original=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-understory';
    material.onBeforeCompile=(shader,renderer)=>{
      original.call(material,shader,renderer);
      shader.uniforms.groveMask={value:texture};
      shader.uniforms.groveBounds={value:bounds};
      shader.fragmentShader='uniform vec4 groveBounds; uniform sampler2D groveMask;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 uvGrove=(filmPoint.xz-groveBounds.xy)/groveBounds.zw;
        vec2 ray=filmSun.xz/max(.22,filmSun.y)/groveBounds.zw;
        float shade=max(texture2D(groveMask,uvGrove+ray*5.).r,
          max(texture2D(groveMask,uvGrove+ray*9.5).g,texture2D(groveMask,uvGrove+ray*15.).b));
        ${cinematic?`
          // Fill the gaps between slices at grazing incidence and carry the
          // foot of the trunk towards its crown without another depth pass.
          float stem=0.;
          for(int i=1;i<=4;i++){
            float s=float(i);
            stem=max(stem,texture2D(groveMask,uvGrove+ray*s*.245).a);
            shade=max(shade,texture2D(groveMask,uvGrove+ray*(2.3+s*.83)).r);
          }
          shade=max(shade,.49*smoothstep(.48,.71,stem));
          shade=min(1.,shade*1.12);
        `:''}
        float contact=texture2D(groveMask,uvGrove).a;
        shade=max(shade,.61*texture2D(groveMask,uvGrove+ray*3.4).r);
        #ifdef COURTYARD_STUDY
          // Keep the contact term separate. In cloud shade the canopy mostly
          // blocks diffuse sky, and the directional shadow is already present.
          shade*=mix(1.,.15+.34*cGap,cSun.w);
        #endif
        outgoingLight*=mix(vec3(1.),vec3(.29,.44,.68),shade*filmSun.w);
        ${cinematic?'outgoingLight*=mix(vec3(1.),vec3(.38,.51,.73),shade*smoothstep(.0,.44,filmSun.w));':''}
        outgoingLight*=1.-.56*contact;
        #include <opaque_fragment>`);
    };
  }
  return {estate,capture,shade,dispose:()=>texture.dispose()};
}
