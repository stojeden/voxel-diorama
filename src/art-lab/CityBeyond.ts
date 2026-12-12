import * as THREE from 'three';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {RAIL} from './RailStudy';

const {minX,maxX,maxZ}=SUNNY_QUARTER.bounds;
const street=SUNNY_QUARTER.roads.find(r=>r.id==='sloneczna')!;
const roadZ=street.points[0][1],trackZ=285;
export const beyondLength=415;

// Keep the whole embankment level, including the triangles whose vertices
// straddle the verges on the coarser rings.
export function outsideRelief(x:number,z:number,d:number){
  const outside=Math.max(minX-x,x-maxX);
  const channel=outside>0?THREE.MathUtils.smoothstep(Math.max(roadZ-z,z-trackZ),28,80):1;
  return channel*(z>maxZ?.56:1)*Math.min(1,d/155)*(8+6*Math.sin(x*.023+Math.cos(z*.03))+5*Math.sin(z*.039+x*.008)+2*Math.cos(x*.068-z*.022));
}

export function inCorridor(z:number){
  return Math.abs(z-roadZ)<10||Math.abs(z-trackZ)<8;
}

// Only the north edge is urban. These are skyline masses, not destinations,
// addresses or participants in the simulation. Metres in the estate frame.
export function northSkyline(){
  let seed=90337;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const blocks=[];
  for(const [row,depth] of [120,192,261,335].entries()){
    for(let x=minX-350;x<maxX+370;){
      const tower=rand()<.21;
      const w=tower?17+rand()*7:32+rand()*48;
      const z=maxZ+depth+rand()*42;
      const floors=tower?9+Math.floor(rand()*5):4+Math.floor(rand()*(3+row));
      const h=1.6+floors*2.88;
      blocks.push({x,z,w,h,depth:tower?18:13,y:outsideRelief(x,z,z-maxZ),tower});
      x+=w+42+rand()*57;
    }
  }
  return blocks;
}

export function beyondGeometry(){
  const cube=new THREE.BoxGeometry(),v=cube.getAttribute('position'),n=cube.getAttribute('normal');
  const indices:number[]=[],positions:number[]=[],colors:number[]=[],kind:number[]=[];
  const tint=new THREE.Color();
  // One batch. Positive tags identify residential elevations. -1 is lit glass.
  function box(x:number,y:number,z:number,w:number,h:number,d:number,hex:number,tag=0){
    const first=positions.length/3;
    tint.setHex(hex);
    for(let j=0;j<v.count;j++){
      positions.push(x+w*v.getX(j),y+h*v.getY(j),z+d*v.getZ(j));
      colors.push(tint.r,tint.g,tint.b);
      kind.push(tag>0&&n.getY(j)!==0?0:tag);
    }
    for(let j=0;j<cube.index!.count;j++)indices.push(first+cube.index!.getX(j));
  }
  const roads=new THREE.PlaneGeometry(beyondLength,street.width);
  roads.rotateX(-Math.PI/2);
  const asphalt=[minX-beyondLength/2,maxX+beyondLength/2].map(x=>roads.clone().translate(x,.045,roadZ));
  roads.dispose();
  for(const side of [-1,1]){
    const edge=side<0?minX:maxX;
    const c=edge+side*beyondLength/2;
    box(c,.024,trackZ,beyondLength,.042,4,0x8c8879);
    for(const s of [-1,1]){
      box(c,.195,trackZ+s*RAIL.track.gauge/2,beyondLength,.06,.075,0x4b5650);
      box(c,.048,roadZ+s*(street.width/2+.1),beyondLength,.096,.2,0xa9a48e);
    }
    for(let i=.5;i<190;i+=.8)box(edge+side*i,.1,trackZ,.22,.08,2.5,0x886440);
    box(c,5.2,trackZ,beyondLength,.035,.035,0x474e51);
    for(let i=side<0?20:30;i<beyondLength;i+=35){
      box(edge+side*i,2.7,288.4,.14,5.4,.14,0x76785b);
      box(edge+side*i,5.35,286.65,.09,.09,3.5,0x4b5650);
    }
    for(let i=17;i<310;i+=31){
      const x=edge+side*i;
      box(x,3.9,249.6,.15,7.8,.15,0x4b5355);
      box(x,7.8,250.7,.12,.1,2.35,0x454954);
      box(x,7.74,251.87,.44,.17,1.1,0x606360);
      box(x,7.62,251.87,.41,.09,.97,0xffefd0,-1);
    }
  }
  for(const [i,b] of northSkyline().entries()){
    const {x,y,z,h,w,depth}=b,roof=y+h;
    const wall=[0xbba68b,0x8c928e,0xe3cdab,0xc0b8a7,0xb7b2a1][i%5];
    box(x,y+h/2-5,z,w,h+10,depth,wall,1);
    box(x,roof+.24,z,w+.45,.48,depth+.48,0x565960);
    for(let j=-w/2+6;j<w/2-2;j+=14){
      box(x+j,roof+.86,z,2.1,1.6,1.8,0x777471);
      if(!b.tower)box(x+j,y+h/2,z-depth/2,3.15,h,1.35,0x868986,2);
    }
    if(b.tower){
      box(x,roof+1.6,z,w*.55,3.2,depth*.64,0x8a8882);
      if(i%2===0){
        box(x,roof+6,z,.25,8,.25,0x485261);
        box(x,roof+10,z,.42,.45,.42,0xff542a,-1);
      }
    }
  }
  cube.dispose();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('cityKind',new THREE.Float32BufferAttribute(kind,1));
  g.setIndex(indices);g.computeVertexNormals();
  return {g,asphalt};
}

// Optical depth measured from the mapped boundary, independent of orbit
// distance. The same bank passes through the embankment, trees and facades.
export function cityAir(){
  const time=new THREE.Vector3();
  const bounds=new THREE.Vector4(minX,maxX,SUNNY_QUARTER.bounds.minZ,maxZ);
  function paint(material:THREE.Material,role:'city'|'leaves'|'terrain'|'road'){
    const buildings=role==='city';
    const previous=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-beyond-'+role;
    material.onBeforeCompile=(s,renderer)=>{
      previous.call(material,s,renderer);
      s.uniforms.cityTime={value:time};s.uniforms.mapEdge={value:bounds};
      const varying='varying vec3 outerPoint; uniform vec3 cityTime; uniform vec4 mapEdge;\n';
      s.vertexShader=varying+(buildings?'attribute float cityKind; varying float outerKind;\n':'')+s.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          outerPoint=position;
          ${buildings?`
          outerKind=cityKind;
          // The camera can orbit behind the scene. Lower the silhouettes
          // into the mist before the orbit reaches the first roofs.
          if(position.z>mapEdge.w){
            transformed.y-=115.*smoothstep(mapEdge.w-14.,mapEdge.w+66.,cameraPosition.z);
          }`:''}`);
      s.fragmentShader=varying+(buildings?'varying float outerKind;\n':'')+s.fragmentShader
        .replace(role==='terrain'?'// city air':'#include <fog_fragment>',`
          vec2 place=outerPoint.xz;
          float d=max(max(mapEdge.x-place.x,place.x-mapEdge.y),place.y-mapEdge.w);
          float drift=cityTime.x*.043;
          float roll=sin(place.x*.044+sin(place.y*.067)+drift)+.48*cos(place.y*.109-place.x*.071-drift);
          float height=outerPoint.y-4.*roll;
          float cloudlet=sin(.095*place.x+.067*place.y+drift)*cos(.19*place.y+.13*place.x);
          height+=2.4*cloudlet;
          float bank=1.-smoothstep(2.,39.,height);
          float cityEdge=smoothstep(0.,37.,d);
          float mist=(.46*bank+.48)*smoothstep(2.,92.,d+roll*12.);
          mist+=.25*smoothstep(86.,322.,d);
          mist+=.06*cloudlet*smoothstep(10.,70.,d);
          mist=mix(mist,1.,bank*smoothstep(65.,138.,d));
          mist=mix(min(mist,.97),1.,smoothstep(170.,359.,d));
          float lights=cityTime.y;
          // A staggered run of lights survives the mist for a few metres.
          ${role==='road'?`
            vec2 pool=vec2(mod(d-1.5,31.)-15.5,place.y-252.5);
            gl_FragColor.rgb+=lights*vec3(.46,.29,.12)*exp(-dot(pool,pool)*.06);
          `:''}
          ${role==='leaves'?`
            float rim=1.-abs(dot(normal,normalize(vViewPosition)));
            float leaf=smoothstep(.22,1.,outerPoint.y);
            gl_FragColor.rgb+=diffuseColor.rgb*(vec3(.11,.18,.27)+
              vec3(1.42,.82,.22)*cityTime.z*(.12+rim*rim)*leaf)*(1.-lights);
            gl_FragColor.rgb+=vec3(.12,.12,.038)*(1.-leaf)*(1.-lights);
          `:''}
          ${buildings?`
            if(outerKind>.5){
              vec2 grid=vec2((place.x+place.y)/3.35,outerPoint.y/2.88);
              vec2 win=abs(fract(grid)-.5);
              vec2 px=min(fwidth(grid)*.55,vec2(.48));
              vec2 mask=1.-smoothstep(vec2(.26,.24)-px,vec2(.26,.24)+px,win);
              float seed=fract(sin(dot(floor(grid),vec2(12.9898,78.233)))*4375.5);
              float aperture=mask.x*mask.y;
              float glint=smoothstep(.945,.99,seed)*cityTime.z;
              gl_FragColor.rgb*=1.-.56*aperture;
              gl_FragColor.rgb+=vec3(4.5,1.92,.4)*glint*aperture;
              gl_FragColor.rgb+=vec3(3.9,1.58,.48)*lights*aperture*smoothstep(.72,.76,seed);
            }else if(outerKind<-.5){
              gl_FragColor.rgb+=vec3(7.,3.4,1.15)*lights;
            }`:''}
          ${role==='terrain'?'':'#include <fog_fragment>'}
          vec3 hazeTint=mix(fogColor,vec3(1.12,.78,.50),.50*cityTime.z*(.85+.22*roll+.13*cloudlet));
          hazeTint+=vec3(.039,.051,.081)*(1.-lights);
          hazeTint+=vec3(.028,.071,.115)*bank*(1.-lights);
          // Blend distant roofs toward skylight and keep the lower layers cooler.
          float high=smoothstep(9.,54.,height)*(1.-smoothstep(235.,420.,d));
          hazeTint+=vec3(.11,.155,.205)*high*(1.-lights);
          hazeTint=mix(hazeTint,fogColor,smoothstep(290.,570.,d));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeTint,cityEdge*mist);`);
    };
  }
  return {paint,time};
}
