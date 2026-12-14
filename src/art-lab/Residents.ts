import type {createUmbrellas} from './SunnyUmbrellas';
import * as THREE from 'three';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {SUNNY_CITYBOUND_STOP} from './SunnyCompletion';

type Pose={matrix:THREE.Matrix4;seated:boolean;styleIndex?:number;grip?:boolean;entranceId?:string;lookDown?:boolean};
type Point=[number,number,number];
const outfits=[
  [0xb34b32,0x324654,0x422c26,0xe6b28b],
  [0x2d6872,0x383541,0x382f29,0xcf9469],
  [0xd39b39,0x45596b,0x8e552c,0xedc19e],
  [0x465581,0x594638,0xaca295,0xd9a07c],
  [0x698454,0x37484e,0x453222,0xc58b66],
  [0x943e52,0x394550,0x653f2d,0xe7b794],
];

// Build in figure space (+Z forward), then bake the complete crowd of each location
// into a single indexed mesh. Only one shared clock changes during playback.
function figures(poses:Pose[],offset:number,material:THREE.Material,watch=false,step=0,sit=false,rain?:ReturnType<typeof createUmbrellas>){
  const arms:{offset:number;dry:number[];wet:number[]}[]=[];
  const necks:number[]=[];
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],breath:number[]=[];
  const shade:number[]=[],opacity:number[]=[];
  const point=new THREE.Vector3(),tint=new THREE.Color();
  for(const [i,{matrix,seated}] of poses.entries()){
    const style=seated?3:(poses[i].styleIndex??i+offset)%outfits.length;
    const [coat,pants,hair,skin]=outfits[style],dark=0x342e2b,linen=0xefe1bb;
    const height=seated?1:[.96,1.04,.93,.97,1.01,.95][style];
    const pose=matrix.clone();
    if(seated)pose.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    pose.scale(new THREE.Vector3(style===1?1.06:1,height,1));
    const passing=Math.abs(step)===2;
    const stride=passing?0:step;
    const dy=seated||sit?-.39:-.03*Math.abs(stride),phase=poses[i].styleIndex??i*2.35+offset;
    const angle=poses[i].lookDown?-.36:seated?.03:style===1?.14:(style%2?-.32:.36)+.18*Math.sin(phase);
    const head=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(poses[i].lookDown?.82:seated?.86:style===1?.39:.045,angle,.055*Math.cos(phase),'YXZ')).setPosition(0,1.606+dy,seated?.092:.03);
    let frame=new THREE.Matrix4();
    function vertex(x:number,y:number,z:number,c:number,brightness:number){
      point.set(x,y,z).applyMatrix4(frame);
      breath.push(THREE.MathUtils.smoothstep(point.y,.83+dy,1.46+dy),phase);
      point.applyMatrix4(pose);vertices.push(point.x,point.y,point.z);
      tint.setHex(c).multiplyScalar(brightness);colors.push(tint.r,tint.g,tint.b);
    }
    // Rings describe height, width, depth and forward offset.
    function profile(c:number,rings:number[][],n=10,shift=0){
      const start=vertices.length/3;
      rings.forEach(([y,w,d,z=0],k)=>{
        for(let j=0;j<n;j++){
          const a=j*2*Math.PI/n+shift;
          vertex(w*Math.sin(a),y,z+d*Math.cos(a),c,.72+.35*k/(rings.length-1));
          const a0=start+k*n+j,b=start+k*n+(j+1)%n;
          if(k)indices.push(a0-n,b-n,b,b,a0,a0-n);
        }
      });
      const top=start+n*(rings.length-1);
      for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,top,top+j,top+j+1);
    }
    function limb(a:Point,b:Point,r:number,s:number,c:number){
      const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),l=axis.length(),prev=frame;
      frame=prev.clone().multiply(new THREE.Matrix4().makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize())).setPosition(...a));
      profile(c,[[-.27*r,.75*r,.75*r],[.18*r,r,r],[l-.2*s,s,s],[l+.22*s,.8*s,.8*s]],7);
      frame=prev;
    }
    function shape(x:number,y:number,z:number,w:number,h:number,d:number,c:number,box=false){
      const prev=frame;frame=prev.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z));
      if(box)profile(c,[[-h,w*1.41,d*1.41],[h,w*1.41,d*1.41]],4,Math.PI/4);
      else profile(c,[[-h,w*.32,d*.32],[-.47*h,w*.89,d*.89],[.24*h,w,d],[.8*h,w*.66,d*.66],[h,w*.18,d*.18]],8);
      frame=prev;
    }
    // Soft contact on the actual support plane, independent of sun direction.
    function contact(x:number,z:number,w:number,d:number,a:number){
      function corner(px:number,pz:number,alpha:number){
        point.set(px,.004,pz).applyMatrix4(pose);
        shade.push(point.x,point.y,point.z);opacity.push(.024,.017,.021,alpha);
      }
      for(let j=0;j<12;j++){
        const step=Math.PI/6;
        corner(x,z,a);
        for(const t of [j*step,(j+1)*step])corner(x+w*Math.sin(t),z+d*Math.cos(t),0);
      }
    }
    contact(0,seated?.31:0,.51,.51,.41);
    const hip=.91+dy;
    for(const side of [-1,1]){
      const footZ=seated||sit?.45:step?side*stride*.235:.115*side*(style%2?-1:1);
      contact(side*.127,footZ+.054,.145,.225,.84);
      const lift=passing&&side*step>0?.09:0;
      const knee:Point=[side*.104,seated||sit?.52:.497+lift*.5,seated||sit?.41:.035+footZ*.58+lift*1.35];
      limb([side*.083,hip,0],knee,.096,.073,pants);
      limb(knee,[side*.127,.095+lift,footZ],.075,.057,pants);
      shape(side*.127,.071+lift,footZ+.054,.073,.064,.136,style===2?linen:dark);
      shape(side*.127,.018+lift,footZ+.054,.073,.018,.133,0x392e2b);
    }
    shape(0,hip,.01,.181,.113,.126,pants);
    frame.makeTranslation(0,dy,0);
    if(style===5)profile(0x443545,[[.54,.237,.194],[.91,.191,.14],[1.04,.16,.13]]);
    profile(coat,[[.875,.198,.148],[.925,.194,.146],[1.08,.165,.126],[1.255,.198,.144,.012],[1.35,.221,.12],[1.405,.162,.09],[1.42,.075,.075]]);
    limb([0,1.38,0],[0,1.53,.022],.066,.062,skin);
    profile(style===0?0xe1aa41:linen,[[1.355,.105,.106,.017],[1.42,.093,.092],[1.45,.083,.086]]);
    for(let k=0;k<4;k++)shape(.014,1.29-.105*k,.151-.012*Math.sin(k),.012,.012,.008,linen);
    const reading=seated;
    for(const side of [-1,1]){
      const drawArm=(holding:boolean)=>{
        const checking=style===1&&side===1;
        const elbow:Point=[side*.249,1.075,reading?.118:checking||holding?.089:-.014];
        const hand:Point=holding?[.17,1.19/height,.205]:sit?[side*.135,1.015,.285]:checking?[.092,1.17,.301]:reading?[side*.159,1.185,.363]:side===1&&style===2?[.14,1.23,.177]:[side*.222,.814,.099-side*stride*.13];
        limb([side*.187,1.337,0],elbow,.084,.066,coat);
        shape(...elbow,.066,.066,.066,coat);
        limb(elbow,hand,.067,.048,coat);
        shape(...hand,.047,.067,.052,skin);
        if(checking)shape(holding?.17:.051,holding?1.19/height:1.195,holding?.205:.31,.053,.028,.004,0xf5c882,true);
      };
      const offset=vertices.length,n=indices.length;
      const holding=!!poses[i].grip&&side===1&&!sit;
      if(holding&&rain){
        // Keep only the small forearm patch; no extra mesh or full crowd morph texture.
        drawArm(true);
        const wet=vertices.splice(offset);
        colors.length=offset;breath.length=offset/3*2;indices.length=n;
        drawArm(false);
        arms.push({offset,wet,dry:vertices.slice(offset)});
      }else drawArm(holding);
    }
    if(reading){
      // Local +Z points away from the torso. Tilt the top edge away and
      // print the open spread on the face pointing up toward the reader.
      const prev=frame;
      frame=prev.clone().multiply(new THREE.Matrix4().makeRotationX(.86).setPosition(0,1.225,.41));
      shape(0,0,0,.165,.122,.005,linen,true);
      shape(.077,.058,-.006,.067,.036,.0015,0x476772,true);
      for(let k=0;k<8;k++)shape(-.073,.092-k*.024,-.006,.064,.005,.0015,0x807567,true);
      for(let k=0;k<4;k++)shape(.077,-.012-k*.025,-.006,.066,.005,.0015,0x807567,true);
      // The reverse has its own masthead and columns.
      shape(0,.081,.006,.136,.017,.0015,0x934637,true);
      for(const side of [-1,1])for(let k=0;k<6;k++)
        shape(side*.073,.038-k*.024,.006,.061,.004,.0015,0x81796b,true);
      frame=prev;
    }else if(style===2||style===0){
      shape(0,1.153,-.18,.15,.197,.093,0x315662,true);
      shape(0,1.087,-.277,.112,.075,.028,0xbd7538,true);
      for(const s of [-1,1]){
        limb([s*.127,1.39,-.122],[s*.125,1.387,.103],.025,.024,0x33474a);
        limb([s*.125,1.387,.103],[s*.13,1.009,.12],.024,.019,0x33474a);
      }
    }else{
      if(sit)frame.makeTranslation(0,dy+.27,.19);
      for(const z of [-.018,.205])limb([-.222,.806,.1],[-.255,.66,z],.013,.014,0x845132);
      shape(-.258,.53,.092,.084,.149,.17,0xab6535,true);
      shape(-.258,.622,.092,.089,.056,.177,0xc48749,true);
    }
    const headStart=vertices.length/3;
    frame=head;
    profile(skin,[[-.138,.048,.061,.035],[-.095,.087,.09,.019],[-.021,.106,.106,.01],[.065,.111,.112],[.119,.081,.083]]);
    shape(0,-.021,.119,.018,.026,.023,skin);
    shape(0,-.072,.111,.024,.004,.006,0x8a483b);
    for(const s of [-1,1]){
      shape(s*.102,-.017,0,.019,.032,.019,skin);
      shape(s*.042,.007,.11,.009,.012,.008,dark);
      shape(s*.043,.029,.109,.022,.005,.006,hair);
    }
    shape(0,.086,-.013,.122,.081,.132,hair);
    shape(0,.015,-.075,.115,.115,.067,hair);
    shape(-.052,.059,.079,.063,.029,.048,hair);
    if(style===0||style===5)shape(0,-.05,-.147,.068,.107,.063,hair);
    if(style===4||style===3){
      shape(0,.115,0,.131,.069,.139,style===4?0x344442:0x75624b);
      shape(0,.089,.11,.116,.016,.1,style===4?0x344442:0x75624b);
    }
    if(watch){
      const neck=new THREE.Vector3(0,1.505+dy,seated?.055:.018).applyMatrix4(pose);
      while(necks.length/4<headStart)necks.push(0,0,0,0);
      while(necks.length/4<vertices.length/3)necks.push(neck.x,neck.y,neck.z,seated?-.84:style===1?.39:.045);
    }
  }
  const geo=new THREE.BufferGeometry();
  if(watch)geo.setAttribute('neck',new THREE.Float32BufferAttribute(necks,4));
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('breath',new THREE.Float32BufferAttribute(breath,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  if(arms.length&&rain){
    const position=geo.getAttribute('position') as THREE.BufferAttribute;
    rain.bindGrip(v=>{
      for(const {offset,dry,wet} of arms){
        for(let i=0;i<dry.length;i++)position.array[offset+i]=dry[i]+(wet[i]-dry[i])*v;
        position.addUpdateRange(offset,dry.length);
      }
      position.needsUpdate=true;
    });
  }
  const mesh=new THREE.Mesh(geo,material);mesh.name='Sunny / people';mesh.castShadow=mesh.receiveShadow=true;
  const ground=new THREE.BufferGeometry();
  ground.setAttribute('position',new THREE.Float32BufferAttribute(shade,3));
  ground.setAttribute('color',new THREE.Float32BufferAttribute(opacity,4));
  const contact=new THREE.Mesh(ground,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  contact.name='Residents / contact';mesh.add(contact);
  return mesh;
}

// All targets share the same ring topology. Only weights and transforms change at runtime.
export function createQueueFigure(styleIndex:number,material:THREE.Material,grip=false,walker=false){
  const pose=[{matrix:new THREE.Matrix4(),seated:false}];
  const mesh=figures(pose,styleIndex,material);
  const geo=mesh.geometry;
  const targets=[-1,1,0,-2,2].map(step=>figures(pose,styleIndex,material,false,step,!step).geometry);
  if(grip){
    const raised=figures([{...pose[0],grip:true}],styleIndex,material).geometry;
    raised.getAttribute('position').name='umbrella';
    targets.push(raised);
  }
  if(walker){
    const glance=figures([{...pose[0],lookDown:true}],styleIndex,material).geometry;
    glance.getAttribute('position').name='glance';
    targets.push(glance);
  }
  for(const key of ['position','normal'] as const)geo.morphAttributes[key]=targets.map(t=>t.getAttribute(key) as THREE.BufferAttribute);
  mesh.updateMorphTargets();
  const contact=mesh.children[0];
  const weights=mesh.morphTargetInfluences!;
  return {mesh,pose(distance:number,motion:number,sitting:number,onGround:boolean){
    const cycle=distance/.47;
    const stride=(1-2*Math.abs(cycle%2-1))*motion*(1-sitting);
    const lift=(1-Math.abs(2*(cycle%1)-1))*motion*(1-sitting);
    weights[3]=cycle%2>=1?lift:0;weights[4]=cycle%2<1?lift:0;
    weights[0]=Math.max(0,-stride);weights[1]=Math.max(0,stride);weights[2]=sitting;
    contact.visible=onGround;
  }};
}

export function dressResidents(root:THREE.Object3D,livingStop=false,queue=false,rain?:ReturnType<typeof createUmbrellas>){
  const arrival={value:0};
  const time={value:0},material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  material.onBeforeCompile=shader=>{
    shader.uniforms.residentTime=time;
    shader.vertexShader='uniform float residentTime; attribute vec2 breath;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=.007*breath.x*sin(residentTime*1.73+breath.y);
      transformed.x+=.011*breath.x*sin(residentTime*.66+breath.y);
    `);
  };
  // The citybound platform faces local -Z. Look up from the paper or wrist,
  // then track the incoming bus (local -X). No extra scene nodes per joint.
  // Lighting later wraps each material independently. Capture the bare breathing pass.
  const breathe=material.onBeforeCompile;
  const platform=livingStop?material.clone():null;
  if(platform)platform.onBeforeCompile=(shader,renderer)=>{
    breathe(shader,renderer);
    shader.uniforms.secondsFromArrival=arrival;
    shader.vertexShader=`
      uniform float secondsFromArrival;
      attribute vec4 neck;
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat3 glance=mat3(1.);
      if(neck.w!=0.){
        float delay=1.2*sin(breath.y)+(neck.w<0.?1.6:0.);
        float t=secondsFromArrival-delay;
        float attention=smoothstep(-7.,-4.9,t)*(1.-smoothstep(3.,6.,t));
        float yaw=.12*sin(residentTime*.79+breath.y)+attention*mix(.86,.06,smoothstep(-4.,.5,t));
        float pitch=attention*abs(neck.w);
        float a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch);
        glance=mat3(a,0.,-b, 0.,1.,0., b,0.,a)*mat3(1.,0.,0., 0.,c,d, 0.,-d,c);
        objectNormal=glance*objectNormal;
      }
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=neck.xyz+glance*(transformed-neck.xyz);
    `);
  };
  const sets:THREE.Group[]=[];
  root.traverse(o=>{
    if(o instanceof THREE.Group&&(o.userData.residentPoses||o.children.some(p=>p.name.startsWith('adult-'))))sets.push(o);
  });
  let offset=0;
  for(const group of sets){
    const poses:Pose[]=group.userData.residentPoses??group.children.map(o=>{
      o.updateMatrix();return {matrix:o.matrix,entranceId:o.userData.entranceId,seated:o.name==='Transit / pasażer siedzący'};
    });
    const start=group.name==='Rail / oczekujący'?0:group.name==='Sunny services / people'?1:offset;
    // Keep distant entrances out of the near field's draw list.
    const cells=new Map<string,Pose[]>();
    poses.forEach(p=>{
      const e=p.matrix.elements;
      const key=poses.length>10?[Math.floor(e[12]/90),Math.floor(e[14]/90)].join('/'):'local';
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key)!.push(p);
    });
    group.clear();
    let index=start;
    for(const cell of cells.values()){
      const watch=!!platform&&group.parent?.name===SUNNY_CITYBOUND_STOP;
      const remaining=watch&&queue?cell.map((p,i)=>({...p,styleIndex:index+i})).filter((_,i)=>i!==1&&i!==2):cell;
      // Moving neighbours take over their own entrances. Preserve other outfits.
      const dressed=rain?remaining.flatMap((p,i)=>{
        if(p.entranceId==='21/entry-6'||p.entranceId==='21/entry-7')return [];
        const styleIndex=p.styleIndex??index+i;
        return [{...p,styleIndex,grip:rain.stationary(group,p.matrix,styleIndex,p.seated)}];
      }):remaining;
      if(!dressed.length){index+=cell.length;continue;}
      group.add(figures(dressed,index,watch?platform:material,watch,0,false,rain));
      index+=cell.length;
    }
    offset+=poses.length;
  }
  if(rain&&root instanceof THREE.Group){
    const readers:Pose[]=[];
    const readingRoom=new THREE.Group();
    for(const seat of SUNNY_QUARTER.benches){
      if(seat.id!=='east-garden-seat'&&seat.id!=='middle-west-seat')continue;
      const matrix=new THREE.Matrix4().makeRotationY(seat.rotation).setPosition(seat.x,.045,seat.z);
      readers.push({matrix,seated:true,grip:rain.stationary(root,matrix,3,true,()=>readingRoom.visible)});
    }
    const batch=figures(readers,3,material,false,0,false,rain);
    batch.name='Courtyard / readers';
    readingRoom.add(batch);root.add(readingRoom);
    if(rain.daily)readingRoom.name='Garden / reading hours';
  }
  return Object.assign(time,{arrival});
}
