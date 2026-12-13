import * as THREE from 'three';

type Pose={matrix:THREE.Matrix4;seated:boolean};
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
function figures(poses:Pose[],offset:number,material:THREE.Material){
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],breath:number[]=[];
  const shade:number[]=[],opacity:number[]=[];
  const point=new THREE.Vector3(),tint=new THREE.Color();
  for(const [i,{matrix,seated}] of poses.entries()){
    const style=seated?3:(i+offset)%outfits.length;
    const [coat,pants,hair,skin]=outfits[style],dark=0x342e2b,linen=0xefe1bb;
    const height=seated?1:[.96,1.04,.93,.97,1.01,.95][style];
    const pose=matrix.clone();
    if(seated)pose.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    pose.scale(new THREE.Vector3(style===1?1.06:1,height,1));
    const dy=seated?-.39:0,phase=i*2.35+offset;
    const angle=seated?.03:style===1?.14:(style%2?-.32:.36)+.18*Math.sin(phase);
    const head=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(seated?.54:style===1?.39:.045,angle,.055*Math.cos(phase),'YXZ')).setPosition(0,1.606+dy,seated?.092:.03);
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
      const footZ=seated?.45:.115*side*(style%2?-1:1);
      contact(side*.127,footZ+.054,.145,.225,.84);
      const knee:Point=[side*.104,seated?.52:.497,seated?.41:.035+footZ*.58];
      limb([side*.083,hip,0],knee,.096,.073,pants);
      limb(knee,[side*.127,.095,footZ],.075,.057,pants);
      shape(side*.127,.071,footZ+.054,.073,.064,.136,style===2?linen:dark);
      shape(side*.127,.018,footZ+.054,.073,.018,.133,0x392e2b);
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
      const checking=style===1&&side===1;
      const elbow:Point=[side*.249,1.075,reading||checking?.089:-.014];
      const hand:Point=checking?[.092,1.17,.301]:reading?[side*.159,1.15,.332]:side===1&&style===2?[.14,1.23,.177]:[side*.222,.814,.099];
      limb([side*.187,1.337,0],elbow,.084,.066,coat);
      shape(...elbow,.066,.066,.066,coat);
      limb(elbow,hand,.067,.048,coat);
      shape(...hand,.047,.067,.052,skin);
      if(checking)shape(.051,1.195,.31,.053,.028,.004,0xf5c882,true);
    }
    if(reading){
      const prev=frame;frame=prev.clone().multiply(new THREE.Matrix4().makeRotationX(-.52).setPosition(0,1.185,.345));
      shape(0,0,0,.165,.122,.014,linen,true);
      shape(-.077,.058,.016,.067,.036,.003,0x476772,true);
      for(let k=0;k<8;k++)shape(.073,.092-k*.024,.016,.064,.005,.002,0x807567,true);
      for(let k=0;k<4;k++)shape(-.077,-.012-k*.025,.016,.066,.005,.002,0x807567,true);
      frame=prev;
    }else if(style===2||style===0){
      shape(0,1.153,-.18,.15,.197,.093,0x315662,true);
      shape(0,1.087,-.277,.112,.075,.028,0xbd7538,true);
      for(const s of [-1,1]){
        limb([s*.127,1.39,-.122],[s*.125,1.387,.103],.025,.024,0x33474a);
        limb([s*.125,1.387,.103],[s*.13,1.009,.12],.024,.019,0x33474a);
      }
    }else{
      for(const z of [-.018,.205])limb([-.222,.806,.1],[-.255,.66,z],.013,.014,0x845132);
      shape(-.258,.53,.092,.084,.149,.17,0xab6535,true);
      shape(-.258,.622,.092,.089,.056,.177,0xc48749,true);
    }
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
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('breath',new THREE.Float32BufferAttribute(breath,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.name='Sunny / people';mesh.castShadow=mesh.receiveShadow=true;
  const ground=new THREE.BufferGeometry();
  ground.setAttribute('position',new THREE.Float32BufferAttribute(shade,3));
  ground.setAttribute('color',new THREE.Float32BufferAttribute(opacity,4));
  const contact=new THREE.Mesh(ground,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  contact.name='Residents / contact';mesh.add(contact);
  return mesh;
}

export function dressResidents(root:THREE.Object3D){
  const time={value:0},material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  material.onBeforeCompile=shader=>{
    shader.uniforms.residentTime=time;
    shader.vertexShader='uniform float residentTime; attribute vec2 breath;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=.007*breath.x*sin(residentTime*1.73+breath.y);
      transformed.x+=.011*breath.x*sin(residentTime*.66+breath.y);
    `);
  };
  const sets:THREE.Group[]=[];
  root.traverse(o=>{
    if(o instanceof THREE.Group&&(o.userData.residentPoses||o.children.some(p=>p.name.startsWith('adult-'))))sets.push(o);
  });
  let offset=0;
  for(const group of sets){
    const poses:Pose[]=group.userData.residentPoses??group.children.map(o=>{
      o.updateMatrix();return {matrix:o.matrix,seated:o.name==='Transit / pasażer siedzący'};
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
      group.add(figures(cell,index,material));
      index+=cell.length;
    }
    offset+=poses.length;
  }
  return time;
}
