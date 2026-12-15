import type {PlantCheck} from './DistrictGreenery';
import {pointSegmentDistance} from './CourtyardLayout';
import * as THREE from 'three';
import {createWorldRandom} from '../core/Random';
import type {WindVector} from '../environment/wind';

// Small, opaque strokes. The dark core keeps its mass in backlight. Open
// fans around it break the silhouette in both the beauty and shadow passes.
function spray(dense:boolean,natural=false){
  const rand=createWorldRandom(27).stream(dense?'lime':'grove');
  const positions:number[]=[],colors:number[]=[];
  const core=new THREE.IcosahedronGeometry(dense?.72:.62);
  const p=core.getAttribute('position');
  for(let i=0;i<p.count;i++){
    positions.push(p.getX(i),p.getY(i),p.getZ(i));
    colors.push(.46,.59,.65);
  }
  core.dispose();
  const count=dense?68:13;
  for(let i=0;i<count;i++){
    const a=2.39996*i,y=(i+.5)*2/count-1,r=Math.sqrt(1-y*y);
    const dir=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
    const base=dir.clone().multiplyScalar(.48+rand()*.24);
    const side=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)).applyAxisAngle(dir,rand()*3);
    const tip=dir.clone().multiplyScalar(.79+rand()*.28).addScaledVector(side,(rand()-.5)*.49);
    const w=(dense?.078:.123)*(.72+rand()*.81);
    // Give the upper and lower sprays a different habit without extra faces.
    if(natural){
      tip.y+=.16*y-.075+.065*Math.sin(a*3);
      tip.x+=.09*Math.max(0,y);
    }
    const tint=(.73+rand()*.94)*(natural?1+.19*y:1);
    for(const sign of [-1,1]){
      const flank=base.clone().lerp(tip,.57).addScaledVector(side,w*sign);
      flank.y+=.09*rand();
      positions.push(...base.toArray(),...flank.toArray(),...tip.toArray());
      colors.push(.34,.48,.52,tint*.87,tint,tint*.83,tint*1.52,tint*1.37,tint*.76);
    }
  }
  const g=geometry(positions,colors);
  g.userData.coreVertices=p.count;
  return g;
}

// Dense only on the short hedge rows. Each shoot has a shaded interior
// and several pairs of folded leaves reaching towards the light.
function hedge(){
  const rand=createWorldRandom(27).stream('privet');
  const points:number[]=[],colors:number[]=[];
  const core=new THREE.IcosahedronGeometry(1);
  const p=core.getAttribute('position');
  for(let i=0;i<19;i++){
    const a=2.39996*i,y=(i+.5)/15-.38,r=Math.sqrt(1-y*y);
    const dir=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
    const centre=dir.clone().multiplyScalar(.52+.1*rand());
    const size=.32+.12*rand();
    for(let j=0;j<p.count;j++){
      const v=new THREE.Vector3().fromBufferAttribute(p,j).multiplyScalar(size).add(centre);
      points.push(...v.toArray());
      const t=.52+.35*v.y;
      colors.push(t*.78,t,t*.85);
    }
    for(let j=0;j<13;j++){
      const b=j*2.4+a,side=new THREE.Vector3(-Math.sin(b),0,Math.cos(b));
      const shoot=new THREE.Vector3(Math.cos(b),rand()-.25,Math.sin(b)).add(dir).normalize();
      const base=centre.clone().addScaledVector(shoot,size*.64);
      const tip=base.clone().addScaledVector(shoot,.19+.1*rand());
      tip.y+=.09;
      const t=.66+rand()*.65+tip.y*.32;
      for(const sign of [-1,1]){
        const edge=base.clone().lerp(tip,.46).addScaledVector(side,sign*.08);
        edge.y-=.036;
        points.push(...base.toArray(),...edge.toArray(),...tip.toArray());
        colors.push(.23,.39,.28,t*.85,t,t*.8,t*1.35,t*1.24,t*.68);
      }
    }
  }
  core.dispose();
  return geometry(points,colors);
}

// Keep the coarse shadow caster. A single extra batch only carries foliage
// inside the camera neighbourhood, with a 5 m margin beyond the fade.
function nearHedges(root:THREE.Group,sources:THREE.InstancedMesh[]){
  const poses:{matrix:THREE.Matrix4;color:THREE.Color;point:THREE.Vector3}[]=[];
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  for(const source of sources){
    const local=inverse.clone().multiply(source.matrixWorld);
    for(let i=0;i<source.count;i++){
      const matrix=new THREE.Matrix4(),color=new THREE.Color();
      source.getMatrixAt(i,matrix);
      source.getColorAt(i,color);
      matrix.premultiply(local);
      poses.push({matrix,color,point:new THREE.Vector3().setFromMatrixPosition(matrix)});
    }
  }
  const material=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1,vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed*=1.-smoothstep(13.,23.,distance(cameraPosition,(modelMatrix*instanceMatrix[3]).xyz));
    `);
  };
  const mesh=new THREE.InstancedMesh(hedge(),material,poses.length);
  mesh.name='Garden / privet';mesh.receiveShadow=true;mesh.count=0;
  root.add(mesh);
  const last=new THREE.Vector3(Infinity,0,0),eye=new THREE.Vector3();
  return {
    update(camera:THREE.Vector3){
      eye.copy(camera).applyMatrix4(inverse);
      if(last.distanceToSquared(eye)<16)return;
      last.copy(eye);
      mesh.count=0;
      for(const pose of poses){
        if(pose.point.distanceToSquared(eye)>28*28)continue;
        mesh.setMatrixAt(mesh.count,pose.matrix);
        mesh.setColorAt(mesh.count++,pose.color);
      }
      mesh.visible=mesh.count>0;
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor!.needsUpdate=true;
        mesh.computeBoundingSphere();
      }
    },
    dispose(){mesh.removeFromParent();mesh.geometry.dispose();material.dispose();mesh.dispose();},
  };
}

function geometry(points:number[],colors:number[]){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

function tuft(flower:boolean,natural:boolean){
  const points:number[]=[],colors:number[]=[];
  for(let i=0;i<(natural?6:7);i++){
    const a=2.4*i,x=Math.cos(a),z=Math.sin(a),s=.16+.045*i;
    if(natural){
      const w=.033+.006*(i%4),h=.98-.087*i;
      const bx=x*s,bz=z*s,reach=s*(1.68+.21*(i%3));
      const tx=reach*x-z*.18,tz=reach*z+x*.18;
      const root=[.17,.29,.19],mid=[.64,.85,.51],tip=[1.57,1.44,.95];
      if(i===0){
        const mx=bx*.74+tx*.26,mz=bz*.74+tz*.26;
        const l=[bx-z*w,0,bz+x*w],r=[bx+z*w,0,bz-x*w];
        const u=[mx-z*w*.7,h*.67,mz+x*w*.7],v=[mx+z*w*.7,h*.67,mz-x*w*.7];
        points.push(...l,...r,...u,...u,...r,...v,...u,...v,tx,h,tz);
        colors.push(...root,...root,...mid,...mid,...root,...mid,...mid,...mid,...tip);
      }else{
        points.push(bx-z*w,0,bz+x*w,bx+z*w,0,bz-x*w,tx,h,tz);
        colors.push(...root,...root,...tip);
      }
      continue;
    }
    points.push(x*s-z*.098,0,z*s+x*.098,x*s+z*.098,0,z*s-x*.098,x*s*1.94,.97-.087*i,z*s*1.94);
    colors.push(.23,.36,.33,.31,.44,.32,1.63,1.48,.93);
  }
  if(flower){
    points.push(-.031,0,0,.031,0,0,0,1.26,0,0,0,-.031,0,0,.031,0,1.26,0);
    for(let i=0;i<6;i++)colors.push(.63,.77,.41);
    if(natural){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=a+Math.PI/4,c=(a+b)*.5;
        const r=.21+.024*(i%3);
        if(i%2===0){
          points.push(0,1.25,0,.089*Math.cos(a),1.26,.089*Math.sin(a),.089*Math.cos(a+Math.PI/2),1.26,.089*Math.sin(a+Math.PI/2));
          colors.push(4,1.55,.09,4,2,.14,4,2,.14);
        }
        points.push(.05*Math.cos(c),1.255,.05*Math.sin(c),r*Math.cos(c-.26),1.29+.03*(i%2),r*Math.sin(c-.26),r*Math.cos(c+.26),1.29,r*Math.sin(c+.26));
        colors.push(3.3,2.7,2,4,4,6,4,4,6);
      }
    }else for(let i=0;i<6;i++){
      const a=i*Math.PI/3,b=a+Math.PI/3;
      points.push(0,1.2,0,.24*Math.cos(a),1.32,.24*Math.sin(a),.24*Math.cos(b),1.32,.24*Math.sin(b));
      colors.push(4,1.5,.09,4,3.8,6,4,3.8,6);
    }
  }
  return geometry(points,colors);
}

export function courtyardGarden(root:THREE.Group,seed:number,allowed?:PlantCheck,natural=false,coreShadows=false){
  const rand=createWorldRandom(seed).stream('27-verge');
  const sprays=[spray(false),spray(true,natural)];
  const bushes:THREE.InstancedMesh[]=[];
  const leaves=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1,vertexColors:true});
  const restore:(()=>void)[]=[];
  root.traverse(o=>{
    if(!(o instanceof THREE.InstancedMesh)||!o.parent)return;
    const {x,z}=o.parent.position;
    const shrub=o.name==='Grove / shrubs'||o.name==='courtyard-hedge';
    if(!shrub&&(o.name!=='tree-crown'||x<20||x>186||z< -56||z>115))return;
    const {geometry,material}=o;
    if(allowed&&o.name==='courtyard-hedge'&&o.count)bushes.push(o);
    o.geometry=sprays[!shrub&&geometry.attributes.position.count>60?1:0];
    if(coreShadows&&o.castShadow){
      // The core closes the volume. Sub-texel leaf fans remain visible
      // in colour, but flicker across the shadow grid as the sun moves.
      const g=o.geometry,{start,count}=g.drawRange;
      const {onBeforeShadow,onAfterShadow}=o;
      o.onBeforeShadow=function(...args){
        onBeforeShadow.apply(this,args);
        g.setDrawRange(0,g.userData.coreVertices);
      };
      o.onAfterShadow=function(...args){
        g.setDrawRange(start,count);
        onAfterShadow.apply(this,args);
      };
      restore.push(()=>{o.onBeforeShadow=onBeforeShadow;o.onAfterShadow=onAfterShadow;});
    }
    o.material=leaves;
    o.computeBoundingSphere();
    restore.push(()=>{o.geometry=geometry;o.material=material;o.computeBoundingSphere();});
  });

  const detail=bushes.length?nearHedges(root,bushes):null;
  const gust={value:new THREE.Vector3()};
  const stems=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1,vertexColors:true});
  stems.customProgramCacheKey=()=>coreShadows?'courtyard-verge-centroid':'courtyard-verge';
  stems.onBeforeCompile=shader=>{
    shader.uniforms.vergeWind=gust;
    if(coreShadows){
      // A blade may cover a single MSAA sample. Interpolating at the pixel
      // centre outside the triangle extrapolates the bright tip colour.
      const centroid=(chunk:string)=>chunk.replace('varying vec4 vColor;', 'centroid varying vec4 vColor;');
      shader.vertexShader=shader.vertexShader.replace('#include <color_pars_vertex>',centroid(THREE.ShaderChunk.color_pars_vertex));
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_pars_fragment>',centroid(THREE.ShaderChunk.color_pars_fragment))
        .replace('#include <opaque_fragment>',`
          // Compress bright tips only when individual blades fall below a pixel.
          float fleck=smoothstep(12.,45.,vViewPosition.z);
          outgoingLight/=1.+fleck*max(0.,max(outgoingLight.r,outgoingLight.g)-.19)*2.;
          #include <opaque_fragment>
        `);
    }
    shader.vertexShader='uniform vec3 vergeWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 foot=instanceMatrix[3].xyz;
      transformed*=1.-smoothstep(80.,128.,distance(cameraPosition,foot));
    `).replace('#include <project_vertex>',`
      #include <project_vertex>
      float ripple=.54+.29*sin(dot(foot.xz,vec2(.55,.34))+vergeWind.z*1.72)+.17*sin(foot.z*1.93+vergeWind.z*3.35);
      vec3 bend=vec3(vergeWind.x,0.,vergeWind.y)*ripple*transformed.y*transformed.y*instanceMatrix[1].y*.35;
      mvPosition.xyz+=mat3(viewMatrix)*bend;
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
  const group=new THREE.Group();
  group.name='27 / verge';
  const strips=[
    [47.5,58.6,56.5,77.5,270],[61.5,92,56.5,77.5,450],[30,92,88.3,99.5,420],
    [48,93,32.7,37.4,260],[38,58.6,40.45,41.55,55],[61.5,95,40.45,41.55,90],
    [30,92,80.45,81.8,140],
  ];
  const clusters=strips.reduce((total,row)=>total+row[4],0);
  // One clearance test per island covers all its tufts, including tip sway.
  const islands:number[][]=[];
  if(allowed){
    const sample=createWorldRandom(seed).stream('yard-grass');
    // Short, irregular groups either side of the garden walk. The same
    // clearance check covers the tips as well as their fixed wind pivots.
    const verge=createWorldRandom(seed).stream('garden-walk');
    if(natural)for(let i=0;i<175;i++){
      const x=21+verge()*13,z=18+(i%2?1:-1)*(1.36+verge()*.69);
      if(allowed(x,z,.24))islands.push([x,z,.046+verge()*.082,verge()<.07?1:0,.12]);
    }
    for(let i=0;i<1580;i++){
      const x=21+sample()*24,z=-14+sample()*40;
      if(!allowed(x,z,.58))continue;
      const growth=.5+.24*Math.sin(x*1.7+z*.52)+.26*Math.cos(z*1.22-x*.31);
      islands.push([x,z,.065+.17*growth,sample()<.1?1:0]);
    }
  }
  const blades=new THREE.InstancedMesh(tuft(false,natural),stems,clusters*11);
  const flowers=new THREE.InstancedMesh(tuft(true,natural),stems,clusters*5);
  blades.count=flowers.count=0;
  flowers.name='Grove / flowers';
  const scale=new THREE.Vector3(),matrix=new THREE.Matrix4(),color=new THREE.Color();
  // Islands within the lawn strips of the pilot. Leave the pad and worn shortcut open.
  for(const [left,right,front,back,n] of strips){
    for(let i=0;i<n;i++){
      const cx=left+rand()*(right-left),cz=front+rand()*(back-front);
      const wild=rand()<.16,high=.11+rand()*.21;
      for(let j=0;j<11;j++){
        const a=rand()*6.28,r=rand()*1.23;
        const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.69;
        if(x<left||x>right||z<front||z>back||(x<50&&Math.abs(z-68)<2)||
           pointSegmentDistance(x,z,[46.9,75],[59.1,62])<1.38)continue;
        const bloom=wild&&j<5,mesh=bloom?flowers:blades;
        const h=high*(1.17-.48*r)*(.69+rand()*.54),w=.15+.16*rand();
        matrix.makeRotationY(a).scale(scale.set(w,h,w)).setPosition(x,0,z);
        mesh.setMatrixAt(mesh.count,matrix);
        mesh.setColorAt(mesh.count++,color.setHex(bloom?(i%3?0x899866:0xaa9229):[0x859144,0xa9b551,0xd4c674,0x718c48][j%4]));
      }
    }
  }
  const batches=[blades,flowers];
  if(islands.length){
    const grass=new THREE.InstancedMesh(blades.geometry,stems,islands.length*11);
    const daisies=new THREE.InstancedMesh(flowers.geometry,stems,islands.length*4);
    grass.count=daisies.count=0;
    daisies.name='Grove / flowers';
    batches.push(grass,daisies);
    const tones=[0x697f36,0x899939,0x9ca74c,0x567235,0xb6ac52];
    for(const [cx,cz,height,wild,radius=.34] of islands){
      const tone=Math.floor(rand()*tones.length);
      for(let i=0;i<11;i++){
        const a=i*2.4+rand()*.6,r=radius*Math.sqrt(rand());
        const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.76;
        const bloom=wild&&i<4,mesh=bloom?daisies:grass;
        const h=height*(1.1-r)*(.6+.54*rand())+(bloom?.07:0),w=radius<.2?.092:.09+.09*rand();
        matrix.makeRotationY(a).scale(scale.set(w,h,w)).setPosition(x,0,z);
        mesh.setMatrixAt(mesh.count,matrix);
        mesh.setColorAt(mesh.count++,color.setHex(bloom?0xa9a67d:tones[i%3?tone:i%tones.length]));
      }
    }
  }
  for(const m of batches){
    m.receiveShadow=true;m.computeBoundingSphere();m.boundingSphere!.radius+=.5;
    group.add(m);
  }
  root.add(group);
  return {
    update(time:number,wind:WindVector,camera:THREE.Vector3){
      detail?.update(camera);
      gust.value.set(wind.x*wind.strength,wind.z*wind.strength,time);
      group.visible=batches.some(m=>m.boundingSphere!.distanceToPoint(camera)<130);
    },
    dispose(){
      detail?.dispose();
      restore.forEach(fn=>fn());
      group.removeFromParent();
      for(const m of batches)m.dispose();
      blades.geometry.dispose();flowers.geometry.dispose();
      sprays.forEach(g=>g.dispose());leaves.dispose();stems.dispose();
    },
  };
}
