import {pointSegmentDistance} from './CourtyardLayout';
import * as THREE from 'three';
import {createWorldRandom} from '../core/Random';
import type {WindVector} from '../environment/wind';

// Small, opaque strokes. The dark core keeps its mass in backlight. Open
// fans around it break the silhouette in both the beauty and shadow passes.
function spray(dense:boolean){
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
    const tint=.73+rand()*.94;
    for(const sign of [-1,1]){
      const flank=base.clone().lerp(tip,.57).addScaledVector(side,w*sign);
      flank.y+=.09*rand();
      positions.push(...base.toArray(),...flank.toArray(),...tip.toArray());
      colors.push(.34,.48,.52,tint*.87,tint,tint*.83,tint*1.52,tint*1.37,tint*.76);
    }
  }
  return geometry(positions,colors);
}

function geometry(points:number[],colors:number[]){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

function tuft(flower:boolean){
  const points:number[]=[],colors:number[]=[];
  for(let i=0;i<7;i++){
    const a=2.4*i,x=Math.cos(a),z=Math.sin(a),s=.16+.045*i;
    points.push(x*s-z*.098,0,z*s+x*.098,x*s+z*.098,0,z*s-x*.098,x*s*1.94,.97-.087*i,z*s*1.94);
    colors.push(.23,.36,.33,.31,.44,.32,1.63,1.48,.93);
  }
  if(flower){
    points.push(-.031,0,0,.031,0,0,0,1.26,0,0,0,-.031,0,0,.031,0,1.26,0);
    for(let i=0;i<6;i++)colors.push(.63,.77,.41);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,b=a+Math.PI/3;
      points.push(0,1.2,0,.24*Math.cos(a),1.32,.24*Math.sin(a),.24*Math.cos(b),1.32,.24*Math.sin(b));
      colors.push(4,1.5,.09,4,3.8,6,4,3.8,6);
    }
  }
  return geometry(points,colors);
}

export function courtyardGarden(root:THREE.Group,seed:number){
  const rand=createWorldRandom(seed).stream('27-verge');
  const sprays=[spray(false),spray(true)];
  const leaves=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1,vertexColors:true});
  const restore:(()=>void)[]=[];
  root.traverse(o=>{
    if(!(o instanceof THREE.InstancedMesh)||!o.parent)return;
    const {x,z}=o.parent.position;
    const shrub=o.name==='Grove / shrubs'||o.name==='courtyard-hedge';
    if(!shrub&&(o.name!=='tree-crown'||x<20||x>186||z< -56||z>115))return;
    const {geometry,material}=o;
    o.geometry=sprays[!shrub&&geometry.attributes.position.count>60?1:0];
    o.material=leaves;
    o.computeBoundingSphere();
    restore.push(()=>{o.geometry=geometry;o.material=material;o.computeBoundingSphere();});
  });

  const gust={value:new THREE.Vector3()};
  const stems=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1,vertexColors:true});
  stems.customProgramCacheKey=()=>'courtyard-verge';
  stems.onBeforeCompile=shader=>{
    shader.uniforms.vergeWind=gust;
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
  const blades=new THREE.InstancedMesh(tuft(false),stems,clusters*11);
  const flowers=new THREE.InstancedMesh(tuft(true),stems,clusters*5);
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
  for(const m of [blades,flowers]){
    m.receiveShadow=true;m.computeBoundingSphere();m.boundingSphere!.radius+=.5;
    group.add(m);
  }
  root.add(group);
  return {
    update(time:number,wind:WindVector,camera:THREE.Vector3){
      gust.value.set(wind.x*wind.strength,wind.z*wind.strength,time);
      group.visible=blades.boundingSphere!.distanceToPoint(camera)<130;
    },
    dispose(){
      restore.forEach(fn=>fn());
      group.removeFromParent();
      for(const m of [blades,flowers]){m.geometry.dispose();m.dispose();}
      sprays.forEach(g=>g.dispose());leaves.dispose();stems.dispose();
    },
  };
}
