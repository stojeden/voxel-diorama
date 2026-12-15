import {lawnDetail,paintLawn} from './LawnDetail';
import {districtGreenery,type PlantCheck} from './DistrictGreenery';
import * as THREE from 'three';
import type {WindVector} from '../environment/wind';
import {pointSegmentDistance} from './CourtyardLayout';
import {meadowBladePoint} from './MeadowStudy';

// One mipmapped, world-anchored field. Two scales give broad variations and fine
// blades without leaving unfiltered subpixel noise on the horizon.
function turfMap(){
  const bytes=new Uint8Array(256*256);
  let seed=339;
  for(let i=0;i<bytes.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    bytes[i]=seed>>>24;
  }
  const map=new THREE.DataTexture(bytes,256,256,THREE.RedFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

const carpet=(district:boolean)=>`
  vec2 lawn=filmPoint.xz;
  float field=1.-smoothstep(-44.,-24.,lawn.y);
  float near27=1.-smoothstep(.72,1.,length((lawn-vec2(67.,53.))/vec2(65.,57.)));
  float meadow=field*(1.-smoothstep(80.,128.,abs(lawn.x-105.)));
  float zone=${district?'1.':'max(near27,meadow)'};
  float coarse=texture2D(turf,lawn*.00089).r;
  float mid=texture2D(turf,lawn*.0081).r;
  float flecks=texture2D(turf,lawn*.047).r;
  float grain=texture2D(turf,lawn*.152).r;
  float warm=clamp(.42*coarse+.34*mid+.33*flecks-.05,0.,1.);
  vec3 moss=mix(vec3(.085,.15,.046),vec3(.39,.385,.088),warm);
  moss*=.67+.29*flecks+.36*grain;
  moss=mix(moss,moss*vec3(1.13,1.04,.8),field);

  diffuseColor.rgb*=mix(vec3(1.),moss/vec3(.27,.32,.1),zone*.88);
`;

// Both the leaf vertex and the centre of its drop are bent in world space.
// Convert the offset back to the local axes of these orthogonal instance matrices.
const bend=`
  vec3 grassPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
  float range=length(cameraPosition-instanceMatrix[3].xyz);
  float level=grassPoint.y;
  float wave=.48+.31*sin(dot(grassPoint.xz,vec2(.55,.34))+gust.z*1.72)+.21*sin(grassPoint.z*1.93+gust.z*3.35);
  vec3 delta=vec3(gust.x,0.,gust.y)*wave*level*level*1.35;

  vec3 basisX=instanceMatrix[0].xyz,basisY=instanceMatrix[1].xyz,basisZ=instanceMatrix[2].xyz;
  transformed+=vec3(dot(delta,basisX)/dot(basisX,basisX),dot(delta,basisY)/dot(basisY,basisY),dot(delta,basisZ)/dot(basisZ,basisZ));
`;

export function createEstateGrass(){
  const gust={value:new THREE.Vector3()},turf={value:turfMap()};
  const patches:{mesh:THREE.InstancedMesh;bounds:THREE.Box3;dew:boolean}[]=[];
  const drops=new THREE.MeshPhysicalMaterial({color:0xe9f9ff,roughness:.08,clearcoat:1,transparent:true,opacity:.8,depthWrite:false});
  const blades=new THREE.MeshStandardMaterial({roughness:.94,side:THREE.DoubleSide});
  for(const mat of [drops,blades]){
    mat.customProgramCacheKey=()=>mat===drops?'grove-drops':'grove-grass';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.gust=gust;
      const deform=bend+(mat===drops?'\ntransformed*=1.-smoothstep(8.,20.,range);':'\ntransformed*=1.-smoothstep(42.,74.,range);');
      shader.vertexShader='uniform vec3 gust;\n'+shader.vertexShader.replace('#include <project_vertex>',deform+'\n#include <project_vertex>');
    };
  }
  function shadeBlades(paint:(m:THREE.MeshStandardMaterial)=>THREE.MeshStandardMaterial){
    const deform=blades.onBeforeCompile;
    paint(blades);
    const illuminate=blades.onBeforeCompile;
    blades.customProgramCacheKey=()=> 'grove-lit-blades';
    blades.onBeforeCompile=(shader,renderer)=>{
      illuminate.call(blades,shader,renderer);
      deform.call(blades,shader,renderer);
    };
  }
  let soil:THREE.DataTexture|undefined;
  let ink:THREE.DataTexture|undefined;
  function paint(paths:Parameters<typeof lawnDetail>[0]){
    ink?.dispose();
    ink=lawnDetail(paths);
  }
  function lawn(material:THREE.MeshStandardMaterial){
    const original=material.onBeforeCompile;
    material.customProgramCacheKey=()=>ink?'garden-ground':soil?'district-ground':'grove-ground';
    material.onBeforeCompile=(shader,renderer)=>{
      original.call(material,shader,renderer);
      shader.uniforms.turf=turf;
      if(ink){
        shader.uniforms.lawnInk={value:ink};
        shader.fragmentShader='uniform sampler2D lawnInk;\n'+shader.fragmentShader;
      }
      if(soil){
        shader.uniforms.soil={value:soil};
        shader.fragmentShader='uniform sampler2D soil;\n'+shader.fragmentShader;
      }
      shader.fragmentShader='uniform sampler2D turf;\n'+shader.fragmentShader.replace('#include <color_fragment>',(soil?carpet(true)+`
        float undergrowth=texture2D(soil,(lawn+vec2(80.,150.))/700.).r;
        float turfPatch=texture2D(turf,lawn*.00032).r;
        vec3 summer=mix(vec3(.64,.83,.94),vec3(1.43,1.21,.86),smoothstep(.2,.8,.68*turfPatch+.32*mid));
        diffuseColor.rgb*=mix(summer,vec3(1.),max(near27,meadow))*(1.-.78*undergrowth);
      `+(ink?paintLawn:''):carpet(false))+'\n#include <color_fragment>');
    };
  }

  function mount(root:THREE.Group,walk:readonly (readonly [number,number])[],district?:PlantCheck,publicSpace=false){
    // Reserve the complete width, including the offset of the curved blade tips.
    const onWalk=(x:number,z:number,r:number)=>z< -37&&x>=67&&x<=86&&z>=-64&&
      walk.some((a,i)=>i>0&&pointSegmentDistance(x,z,walk[i-1],a)<.8+r);
    const meadow=root.getObjectByName('Sunny / meadow grass') as THREE.InstancedMesh;
    const dew=root.getObjectByName('Sunny / meadow dew') as THREE.InstancedMesh;
    const matrix=new THREE.Matrix4(),color=new THREE.Color();
    const dropShape=new THREE.IcosahedronGeometry(1,1);
    type Point={matrix:THREE.Matrix4;color:THREE.Color};
    const cells=new Map<string,Point[]>();
    function push(m:THREE.Matrix4,c:THREE.Color,wet:boolean){
      const key=[wet?'dew':'grass',Math.floor(m.elements[12]/52),Math.floor(m.elements[14]/52)].join('/');
      let cell=cells.get(key);
      if(!cell){cell=[];cells.set(key,cell);}
      cell.push({matrix:m.clone(),color:c.clone()});
    }
    // Preserve the full meadow population. Cull only after a tile has faded.
    const skipped=new Set<number>();
    for(const source of [meadow,dew]){
      for(let i=0;i<source.count;i++){
        source.getMatrixAt(i,matrix);
        if(source===meadow){
          if(onWalk(matrix.elements[12],matrix.elements[14],.56)){skipped.add(i);continue;}
          source.getColorAt(i,color);
        }else if(skipped.has(i*17%meadow.count))continue;
        push(matrix,color,source===dew);
      }
      source.removeFromParent();
      source.dispose();
    }
    dew.geometry.dispose();
    let seed=64346;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const dummy=new THREE.Object3D(),leaf=meadowBladePoint(.75);
    // Open grass strips between reserved paths. The banks and lake are outside these rectangles.
    const areas=[
      [47.5,58.6,56.5,77.5,1150],[61.5,79,56.5,77.5,850],
      [48,93,32.7,37.4,680],[79,99,-53,-40,1950],[80,85,-46,-41,540],
    ];
    for(const [x0,x1,z0,z1,count] of areas)for(let i=0;i<count;i++){
      const x=x0+(x1-x0)*rand(),z=z0+(z1-z0)*rand();
      if(onWalk(x,z,.35))continue;
      if(z>0&&x<59&&(Math.abs(z-68)<2&&x<50||Math.abs((x-46.9)*13+(z-75)*12.2)<19))continue;
      const tall=z<0,h=(tall?.14:.05)+rand()*(tall?.37:.16);
      const w=tall?.32:.18,angle=rand()*Math.PI*2;
      dummy.position.set(x,0,z);dummy.scale.set(w,h,w);dummy.rotation.set(0,angle,0);dummy.updateMatrix();
      push(dummy.matrix,color.setHex([0x687638,0x839641,0xadb151,0x516f35,0xb7af5f][i%5]),false);
      if(tall&&rand()<.22){
        const p=new THREE.Vector3(...leaf).applyMatrix4(dummy.matrix);
        push(matrix.makeScale(.006,.006,.006).setPosition(p),color,true);
      }
    }
    if(district)soil=districtGreenery(root,district,(x,z,h)=>{
      dummy.position.set(x,0,z);dummy.scale.set(.24,h,.24);dummy.rotation.set(0,rand()*6.28,0);
      dummy.updateMatrix();
      push(dummy.matrix,color.setHex([0x657835,0x899444,0xb4ad59,0x4c683c][Math.floor(rand()*4)]),false);
    },publicSpace);
    for(const [key,cell] of cells){
      const wet=key.startsWith('dew');
      const mesh=new THREE.InstancedMesh(wet?dropShape:meadow.geometry,wet?drops:blades,cell.length);
      mesh.name='Grove / '+key;
      for(let i=0;i<cell.length;i++){
        mesh.setMatrixAt(i,cell[i].matrix);
        if(!wet)mesh.setColorAt(i,cell[i].color);
      }
      mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.boundingSphere!.radius+=.5;
      mesh.receiveShadow=!wet;
      patches.push({mesh,bounds:mesh.boundingBox!,dew:wet});root.add(mesh);
    }
  }
  function update(time:number,wind:WindVector,snow:number,camera:THREE.Vector3,sun:THREE.Vector4){
    gust.value.set(wind.x*wind.strength,wind.z*wind.strength,time);
    const dewLight=THREE.MathUtils.smoothstep(sun.x,.15,.72)*sun.w*(1-snow);
    drops.opacity=dewLight*.89;
    drops.emissive.setRGB(.21,.32,.38).multiplyScalar(dewLight);
    for(const {mesh,bounds,dew} of patches)mesh.visible=(!dew||dewLight>.005)&&bounds.distanceToPoint(camera)<(dew?22:76);
  }
  return {turf,mount,lawn,paint,get painted(){return !!ink;},shadeBlades,update,dispose:()=>{turf.value.dispose();soil?.dispose();ink?.dispose();}};
}
