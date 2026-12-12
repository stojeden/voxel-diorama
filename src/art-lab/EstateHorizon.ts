import {railVerge} from './RailVerge';
import {beyondGeometry,cityAir,inCorridor,outsideRelief} from './CityBeyond';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';

// A single static mesh outside the simulation. The inner loop shares the
// lawn boundary, the last two loops dissolve into the sky's lower hemisphere.
export function estateHorizon(lawn:THREE.MeshStandardMaterial,road?:THREE.MeshStandardMaterial){
  const {minX,maxX,minZ,maxZ}=SUNNY_QUARTER.bounds;
  const points:number[]=[],colors:number[]=[],faces:number[]=[],woods:number[]=[],fade:number[]=[];
  const tint=new THREE.Color(),far=new THREE.Color(0x667854);
  const {sin,cos}=Math;
  // Independent sequence, so building the horizon cannot affect the world.
  let seed=21793;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const vertex=(x:number,y:number,z:number,d:number)=>{
    points.push(x,y,z);colors.push(tint.r,tint.g,tint.b);
    fade.push(.44*THREE.MathUtils.smoothstep(d,0,115)+.56*THREE.MathUtils.smoothstep(d,130,570));
  };
  const relief=outsideRelief;
  const raw=new THREE.IcosahedronGeometry(1,0);
  raw.deleteAttribute('uv');
  const crown=mergeVertices(raw),p=crown.getAttribute('position'),index=crown.index!;
  raw.dispose();
  const steps=64;
  const edges=[ [minX,minZ,maxX,minZ,0,-1], [maxX,minZ,maxX,maxZ,1,0],
    [maxX,maxZ,minX,maxZ,0,1], [minX,maxZ,minX,minZ,-1,0] ];
  const rings=[0,12,24,40,58,80,105,130,160,195,230,270,315,370,440,520,620,740];
  for(const [x0,z0,x1,z1,nx,nz] of edges){
    const base=points.length/3;
    for(const [row,d] of rings.entries()){
      for(let i=0;i<=steps;i++){
        const t=i/steps,offset=d*(2*t-1);
        const x=x0+(x1-x0)*t+nx*d-nz*offset,z=z0+(z1-z0)*t+nz*d+nx*offset;
        tint.setHex(z<-37?0x84964f:0x8e9b58).lerp(far,Math.min(1,d/180))
          .multiplyScalar(.92+.15*sin(x*.058+z*.03)+rand()*.1);
        vertex(x,relief(x,z,d),z,d);
        const a=base+row*(steps+1)+i;
        if(row&&i<steps)faces.push(a-steps-1,a-steps,a,a-steps,a+1,a);
      }
    }
    for(let cluster=0;cluster<35;cluster++){
      const along=rand(),distance=49+rand()**1.5*215;
      const cx=x0+(x1-x0)*along+nx*distance,cz=z0+(z1-z0)*along+nz*distance;
      const slender=rand()<.22;
      for(let i=0;i<7;i++){
        const x=cx+rand()*42-21,z=cz+rand()*42-21,d=distance+(x-cx)*nx+(z-cz)*nz;
        const h=(slender?16:10)*(.61+rand()*.63),r=h*(slender?.14:.37);
        const y=relief(x,z,d),first=points.length/3;
        if(inCorridor(z))continue;
        tint.setHex(0x584535);
        for(let k=0;k<4;k++){
          const dx=Math.cos(k*Math.PI/2)*.34,dz=Math.sin(k*Math.PI/2)*.34;
          vertex(x+dx,y-4,z+dz,d);vertex(x+dx*.6,y+h*.68,z+dz*.6,d);
          const a=first+2*k,b=first+2*((k+1)%4);
          woods.push(a,a+1,b,b,a+1,b+1);
        }
        const leaf=rand()<.4?0x405e4c:0x748646;
        for(let k=0;k<3;k++){
          const ox=k?(k===1?-.54:.54)*r:0,oz=k?(rand()-.5)*r:0;
          const radius=r*(k?.71:1),top=y+h*(k?.57:.72);
          tint.setHex(leaf).multiplyScalar((k?.74:.99)+rand()*.26);
          const start=points.length/3;
          for(let j=0;j<index.count;j++)woods.push(start+index.getX(j));
          for(let j=0;j<p.count;j++){
            vertex(x+ox+p.getX(j)*radius,top+p.getY(j)*h*(slender?.38:.28),z+oz+p.getZ(j)*radius,d);
          }
        }
      }
    }
  }
  crown.dispose();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('airDepth',new THREE.Float32BufferAttribute(fade,1));
  g.setIndex(faces.concat(woods));g.computeVertexNormals();
  g.addGroup(0,faces.length,0);
  g.addGroup(faces.length,woods.length,1);
  const m=new THREE.MeshLambertMaterial({vertexColors:true});
  const grass=lawn.clone();
  grass.customProgramCacheKey=()=>lawn.customProgramCacheKey()+'-outer';
  // Field depth precedes the shared mist. Applying it last would draw
  // a bright strip of road against a darker field beyond the fog bank.
  for(const material of [grass,m]){
    material.onBeforeCompile=(s,renderer)=>{
      if(material===grass)lawn.onBeforeCompile(s,renderer);
      s.vertexShader='attribute float airDepth; varying float veilDepth;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        veilDepth=airDepth;`);
      s.fragmentShader='varying float veilDepth;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
        #include <fog_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,veilDepth);
        // city air`);
    };
  }
  const air=cityAir();
  air.paint(grass,'terrain');air.paint(m,'terrain');
  const mesh=new THREE.Mesh(g,[grass,m]);mesh.name='Słoneczne / distant woods';
  mesh.receiveShadow=true;
  const leaves=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  air.paint(leaves,'leaves');
  const verge=new THREE.Mesh(railVerge(),leaves);
  verge.castShadow=verge.receiveShadow=true;
  mesh.add(verge);
  const {g:city,asphalt}=beyondGeometry();
  const facades=new THREE.MeshLambertMaterial({vertexColors:true});
  air.paint(facades,'city');
  const skyline=new THREE.Mesh(city,facades);
  skyline.name='Słoneczne / northern skyline and railway';
  mesh.add(skyline);
  const asphaltFinish=road?.clone()??new THREE.MeshStandardMaterial({color:0x777e78});
  if(road)asphaltFinish.onBeforeCompile=road.onBeforeCompile;
  air.paint(asphaltFinish,'road');
  for(const strip of asphalt){
    const extension=new THREE.Mesh(strip,asphaltFinish);
    extension.receiveShadow=true;
    mesh.add(extension);
  }
  return {mesh,time:air.time,dispose(){
    mesh.removeFromParent();g.dispose();m.dispose();grass.dispose();
    verge.geometry.dispose();leaves.dispose();
    city.dispose();facades.dispose();asphaltFinish.dispose();asphalt.forEach(strip=>strip.dispose());
  }};
}
