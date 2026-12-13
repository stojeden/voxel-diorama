import * as THREE from 'three';

export type PlantCheck=(x:number,z:number,r:number)=>boolean;

// Only the old 23-lobe crowns. The C4 garden has its own species and wind pivots.
export function districtGreenery(root:THREE.Group,allowed:PlantCheck,tuft:(x:number,z:number,h:number)=>void){
  let seed=74219;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const unit=new THREE.IcosahedronGeometry(1,0);
  const leaves=new THREE.MeshStandardMaterial({roughness:.98,flatShading:true});
  const m=new THREE.Matrix4(),dummy=new THREE.Object3D(),color=new THREE.Color();
  const size=1024,shade=new Uint8Array(size*size);
  // One metre-scale field of contact and soil moisture, independent of solar azimuth.
  function stamp(x:number,z:number,r:number,weight:number){
    const u=(x+80)*size/700,v=(z+150)*size/700,d=r*size/700;
    for(let i=Math.max(0,Math.floor(u-d));i<u+d&&i<size;i++)
      for(let j=Math.max(0,Math.floor(v-d));j<v+d&&j<size;j++){
        const f=Math.max(0,1-((i+.5-u)**2+(j+.5-v)**2)/(d*d));
        shade[i+j*size]=Math.max(shade[i+j*size],Math.round(weight*f*f));
      }
  }
  const banks:[number,number,number][]=[];
  const crowns:THREE.InstancedMesh[]=[];
  root.traverse(o=>{if(o instanceof THREE.InstancedMesh&&o.name==='tree-crown'&&o.count===23)crowns.push(o);});
  const palettes=[
    [0x294638,0x446132,0x68883a,0x9ca74b], // lime
    [0x394a29,0x697433,0x97a342,0xc0ba59], // silver birch
    [0x233d34,0x375d3e,0x57783b,0x93a451], // columnar
  ];
  for(const old of crowns){
    const pivot=old.parent!,{x,y,z}=pivot.position,h=y/.48;
    let r=0;
    for(let i=0;i<old.count;i++){
      old.getMatrixAt(i,m);
      r=Math.max(r,Math.hypot(m.elements[12],m.elements[14]));
    }
    r/=.86;
    const type=rand()<.25?2:rand()<.45?1:0,ink=palettes[type];
    const tree=new THREE.InstancedMesh(unit,leaves,36*5);
    tree.name='tree-crown';tree.castShadow=tree.receiveShadow=true;
    const lean=(rand()-.5)*r*.65,turn=rand()*6.28;
    let index=0;
    function clump(px:number,py:number,pz:number,w:number,rise:number,tone:number){
      dummy.position.set(px,py,pz);dummy.scale.set(w,rise,w*(.72+rand()*.45));
      dummy.rotation.set(rand()-.5,rand()*6,rand()-.5);dummy.updateMatrix();
      tree.setMatrixAt(index,dummy.matrix);
      tree.setColorAt(index++,color.setHex(ink[Math.min(3,Math.floor(tone))]).multiplyScalar(.82+.34*rand()));
    }
    for(let i=0;i<36;i++){
      const t=i/35,a=i*2.39996+turn;
      const width=type===2?.79-.52*t:Math.sqrt(1-t*t)*1.06;
      const rad=width*r*(i%6===0?.29:.68+.39*rand());
      const level=h*(type===2?.44+.68*t:.54+.42*t)-y+r*(rand()-.5)*.36;
      const px=rad*Math.cos(a)+lean*t,pz=rad*Math.sin(a);
      const w=r*(.37+.22*rand())*(1-.35*t);
      const tone=t*2.32+rand()*1.23;
      clump(px,level,pz,w,type===2?h*.12:w*1.12,tone);
      for(let j=0;j<4;j++){
        const b=a+rand()*3-1.5,s=w*(.21+rand()*.38);
        clump(px+w*Math.cos(b)*.91,level+w*(rand()-(type===1?.96:.48)),pz+w*Math.sin(b)*.91,s,s*(type===1?2.1:1.13),tone+rand()*.83);
      }
    }
    pivot.remove(old);old.dispose();pivot.add(tree);
    stamp(x,z,r*1.92,193);
    for(let j=0;j<5;j++){
      const a=turn+j*2.4,d=.8+rand()*1.6;
      banks.push([x+d*Math.cos(a),z+d*Math.sin(a),.78]);
    }
  }
  // Loose drifts, denser on the school lawns and along the railway embankment.
  for(const [x,z,w,d,n] of [[-75,-32,680,338,1400],[-60,174,60,37,240],[165,289,58,8,90],[212,228,55,18,80]]){
    for(let i=0;i<n;i++)banks.push([x+w*rand(),z+d*rand(),.68+rand()*.55]);
  }
  const shrubs:THREE.Matrix4[]=[],flowers:THREE.Matrix4[]=[],tones:number[]=[];
  for(const [x,z,r] of banks){
    if((x>40&&x<99&&z>15&&z<79)||!allowed(x,z,r))continue;
    const high=rand(),bloom=rand()<.23,petal=[0xffe6a3,0xf5c345,0xfff5dc,0xd99082][Math.floor(rand()*4)];
    stamp(x,z,r*2,high>.85?128:58);
    for(let j=0;j<14;j++){
      const a=j*2.4,rho=Math.sqrt(rand())*r*.7;
      const px=x+rho*Math.cos(a),pz=z+rho*Math.sin(a),h=.08+(.08+.27*high)*rand();
      tuft(px,pz,h);
      if(high>.85&&j<10){
        const s=.11+.17*rand();
        shrubs.push(new THREE.Matrix4().makeScale(s,s*1.28,s).setPosition(px,s*.83,pz));
      }
      if(bloom&&j%2===0&&high<.85){
        shrubs.push(new THREE.Matrix4().makeScale(.012,h*.45,.012).setPosition(px,h*.45,pz));
        flowers.push(new THREE.Matrix4().makeScale(.046,.032,.046).setPosition(px,h*.89,pz));tones.push(petal);
      }
    }
  }
  for(const list of [shrubs,flowers]){
    const flower=list===flowers;
    const mesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshStandardMaterial({roughness:1}),list.length);
    mesh.name=flower?'Grove / flowers':'Grove / shrubs';mesh.receiveShadow=true;
    list.forEach((matrix,i)=>{
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(flower?tones[i]:[0x475e30,0x81933c,0x617732][i%3]));
    });
    root.add(mesh);
  }
  const map=new THREE.DataTexture(shade,size,size,THREE.RedFormat);
  map.generateMipmaps=true;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map;
}
