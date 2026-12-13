import * as THREE from 'three';
import {createWorldRandom} from '../core/Random';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';

// Local street furniture for the two east-west roads bounding the pilot.
// Keep the road paint, pedestrian crossings and access to every bay clear.
export function curbRuns(){
  const runs:{start:number;end:number;z:number;side:number}[]=[];
  for(const road of SUNNY_QUARTER.roads){
    if(road.id!=='south-cross'&&road.id!=='west-central')continue;
    const axis=road.points[0][1];
    for(const side of [-1,1]){
      const z=axis+side*road.width/2;
      const gaps=SUNNY_QUARTER.crossings.filter(c=>c.z===axis).map(c=>[c.x-c.width/2,c.x+c.width/2]);
      for(const row of SUNNY_QUARTER.parking){
        if(Math.abs(row.z-z)<=row.depth/2+.01)gaps.push([row.x-row.width/2,row.x+row.width/2]);
      }
      let start=20;
      for(const [a,b] of gaps.sort((a,b)=>a[0]-b[0])){
        if(a>=110||b<start)continue;
        if(a-start>.3)runs.push({start,end:a-.1,z,side});
        start=Math.max(start,b+.1);
      }
      if(start<110)runs.push({start,end:110,z,side});
    }
  }
  return runs;
}

// Bevel across the top edges, darker concrete at ground level. All kerbs,
// parking stops and iron drain grilles share one static instance buffer.
function curbShape(){
  const section=new THREE.Shape();
  section.moveTo(-.5,0);
  for(const [x,y] of [[.5,0],[.5,.84],[.39,1],[-.39,1],[-.5,.84]])section.lineTo(x,y);
  section.closePath();
  const g=new THREE.ExtrudeGeometry(section,{depth:1,bevelEnabled:false});
  g.translate(0,0,-.5).rotateY(Math.PI/2);
  const p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const c=.48+.52*p.getY(i);
    colors.push(c,c,c);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return g;
}

export function streetEdges(){
  const rand=createWorldRandom(27).stream('worn-kerbs');
  const blocks:[x:number,y:number,z:number,width:number,height:number,depth:number,color:number][]=[];
  function strip(start:number,end:number,z:number,depth:number,height:number){
    const count=Math.ceil(end-start),step=(end-start)/count;
    for(let i=0;i<count;i++){
      const c=[0xb4a892,0xa99e8d,0xc3b79f,0x948e80,0xb7af9f][Math.floor(rand()*5)];
      blocks.push([start+step*(i+.5),.008,z,step-.014,height-.009*rand(),depth,c]);
    }
  }
  for(const {start,end,z,side} of curbRuns()){
    strip(start,end,z+side*.06,.175,.164);
    for(let x=start+6.3;x<end-1;x+=22.4){
      const drain=z-side*.226;
      blocks.push([x,.046,drain,.58,.012,.33,0x292d2b]);
      for(let j=-4;j<=4;j++)blocks.push([x+.061*j,.057,drain,.028,.012,.31,0x685d4b]);
      for(const s of [-1,1])blocks.push([x,.057,drain+s*.15,.58,.014,.025,0x796e58]);
    }
  }
  for(const row of SUNNY_QUARTER.parking.filter(p=>p.id.startsWith('north-27-'))){
    strip(row.x-row.width/2,row.x+row.width/2,row.z+row.depth/2+.055,.16,.17);
  }
  const mesh=new THREE.InstancedMesh(curbShape(),new THREE.MeshStandardMaterial({roughness:.93,vertexColors:true}),blocks.length);
  const m=new THREE.Matrix4(),color=new THREE.Color();
  blocks.forEach(([x,y,z,w,h,d,c],i)=>{
    mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(c));
  });
  mesh.name='27 / kerbs and drains';
  mesh.receiveShadow=mesh.castShadow=true;
  mesh.computeBoundingSphere();
  return mesh;
}

// The existing film shader provides metre coordinates and mipmapped grain.
// Shade the original surface before snow, wetness, shadows and puddle reflections.
const common=`
  vec2 st=filmPoint.xz;
  float zone6=1.-smoothstep(.76,1.,max(abs(st.x-65.)/66.,abs(st.y-63.)/42.));
  float grit6=texture2D(filmGrain,st*.128).r;
  float chip6=texture2D(filmGrain,st*.039).r;
  float patina6=texture2D(filmGrain,st*.0061).r;
  float blot6=texture2D(filmGrain,st*.0016).r;
  vec2 px6=max(fwidth(st),vec2(.0001));
  float wear6=.32*(grit6-.5)+.35*(chip6-.5)+.32*(patina6-.5)+.2*(blot6-.5);
`;

// Filter the seams separately along both axes so they survive oblique views.
const slabs=`
  #ifdef SERVICE_WALKS
    vec2 schoolDistance=abs(st-vec2(-35.,185.))/vec2(46.,36.);
    vec2 retailDistance=abs(st-vec2(299.,229.))/vec2(108.,24.);
    vec2 nightDistance=abs(st-vec2(317.,119.))/vec2(11.,10.);
    float precinct=min(max(schoolDistance.x,schoolDistance.y),
      min(max(retailDistance.x,retailDistance.y),max(nightDistance.x,nightDistance.y)));
    zone6=max(zone6,.88*(1.-smoothstep(.85,1.,precinct)));
  #endif
  // Four 50 cm flags on the wide frontage, three 60 cm flags in the yard.
  float pitch6=st.y<40.?.5:.6;
  vec2 origin6=st.y<40.?vec2(60.,39.):vec2(st.x<53.&&st.y>55.9&&st.y<78.1?46.3:60.3,55.3);
  vec2 tile6=(st-origin6)/pitch6;
  vec2 gap6=abs(fract(tile6+.5)-.5)*pitch6;
  vec2 half6=px6*.5;
  float width6=.007+.009*smoothstep(.57,.84,chip6);
  vec2 seam6=clamp((width6+half6-gap6)/px6,0.,1.)-clamp((half6-width6-gap6)/px6,0.,1.);
  seam6*=1.-smoothstep(vec2(.12),vec2(.44),px6);
  float joint6=max(seam6.x,seam6.y);
  float tint6=textureLod(filmGrain,(floor(tile6)+.5)/256.,0.).r;
  float fade6=1.-smoothstep(.16,.69,max(px6.x,px6.y));
  float aggregate6=.94+.75*wear6+.57*(tint6-.5)*fade6;
  vec3 limestone6=mix(vec3(.69,.75,.83),vec3(1.05,1.,.92),blot6);
  float moss6=smoothstep(.44,.8,.58*patina6+.42*chip6);
  vec3 slab6=mix(limestone6*aggregate6,vec3(.17,.18,.135),joint6);
  slab6*=1.-.25*moss6*(1.-smoothstep(.01,.09,min(gap6.x,gap6.y)))*fade6;
  diffuseColor.rgb*=mix(vec3(1.),slab6,zone6);
`;

const road=`
  float axis6=st.y<65.?45.:85.;
  float offset6=abs(st.y-axis6);
  float margin6=(axis6<65.?3.:2.75)-offset6;
  float track6=abs(abs(offset6-1.42)-.76);
  float tyre6=1.-smoothstep(.065,.34+px6.y,track6+.065*(patina6-.5));
  float dirt6=1.-smoothstep(.04,.44+px6.y,margin6+.11*(chip6-.5));
  float rut6=texture2D(filmGrain,st*vec2(.001,.019)).r;
  float stone6=texture2D(filmGrain,st*.231,-.68).r;
  vec3 tar6=vec3(.61,.69,.79)*(.99+.71*wear6+.14*(rut6-.5)+.47*(stone6-.5));
  tar6*=1.-tyre6*(.09+.15*blot6);
  tar6=mix(tar6,vec3(.33,.31,.26)*(.63+chip6),dirt6*.86);
  // A ragged longitudinal repair and darker bitumen at its edge.
  float weld6=abs(st.y-axis6+.38+.21*blot6+.071*patina6+.036*chip6);
  float split6=1.-smoothstep(.008,.025+px6.y,weld6);
  float repaired6=smoothstep(.35,.68,blot6+.22*(patina6-.5));
  tar6*=1.-.42*split6*repaired6*(1.-smoothstep(.055,.25,px6.y));
  vec2 patch6=abs(st-vec2(51.65,44.1))-vec2(1.97,.64);
  float repair6=1.-smoothstep(-.05,.05+max(px6.x,px6.y),max(patch6.x,patch6.y)+.11*(chip6-.5));
  tar6*=1.-.27*repair6;
  // Cast iron cover, rim and a diagonal tread, all flush with the road.
  vec2 lid6=st-vec2(49.2,45.55);
  float radius6=length(lid6);
  float aa6=max(px6.x,px6.y);
  float rim6=1.-smoothstep(.33,.35+aa6,radius6);
  float tread6=cos((lid6.x+lid6.y)*98.)*cos((lid6.x-lid6.y)*98.);
  float iron6=.24+.075*tread6*(1.-smoothstep(.018,.056,aa6))+.22*smoothstep(.258,.29,radius6);
  tar6=mix(tar6,vec3(1.,.87,.71)*iron6,rim6*(1.-smoothstep(.13,.5,aa6)));
  diffuseColor.rgb*=mix(vec3(1.),tar6,zone6);
`;

const bays=`
  float bay6=mod(st.x-(st.x<60.?43.75:65.),2.5)-1.25;
  float tracks6=1.-smoothstep(.03,.25+px6.x,abs(abs(bay6)-.83));
  float oil6=smoothstep(.36,.66,chip6*.3+patina6*.7)*(1.-smoothstep(.12,1.08,length(vec2(bay6,st.y-51.5))));
  vec3 lot6=vec3(.72,.72,.74)*(.93+wear6-.13*tracks6-.44*oil6);
  diffuseColor.rgb*=mix(vec3(1.),lot6,zone6);
`;

// A few ochre leaves caught by the kerb, in broken drifts rather than a border.
// Keep them on the pavement plane. Fade before subpixel shapes can shimmer.
const litter=`
  vec2 cell6=st*3.4;
  vec2 seed6=(floor(cell6)+.5)/256.;
  float pick6=textureLod(filmGrain,seed6,0.).r;
  float roll6=textureLod(filmGrain,seed6+.37,0.).r;
  vec2 local6=fract(cell6)-.5+.47*(vec2(roll6,fract(pick6*27.))-.5);
  vec2 axisLeaf6=normalize(vec2(roll6-.5,fract(roll6*7.)-.499));
  vec2 leaf6=vec2(dot(local6,axisLeaf6),dot(local6,vec2(axisLeaf6.y,-axisLeaf6.x)));
  float edgeLeaf6=abs(leaf6.x)+2.05*abs(leaf6.y);
  float aaLeaf6=3.4*max(px6.x,px6.y);
  float maskLeaf6=(1.-smoothstep(.15,.23+aaLeaf6,edgeLeaf6))*(1.-smoothstep(.11,.39,aaLeaf6));
  float drift6=smoothstep(.5,.75,patina6+.26*(blot6-.5));
  vec3 hue6=mix(vec3(.29,.16,.036),vec3(.81,.48,.092),roll6);
  diffuseColor.rgb=mix(diffuseColor.rgb,hue6,maskLeaf6*zone6*step(pick6,.33*drift6*catch6));
`;

export function streetFinish(color:number){
  const code=color===0xd5cbb0?slabs:color===0x777e78?road:color===0x909082?bays:'';
  if(!code)return '';
  const scatter=code===bays?'':(code===road?'float catch6=1.-smoothstep(.18,.92,margin6);':'float catch6=.37;')+litter;
  return ' {\n'+common+code+scatter+'\n}\n';
}
