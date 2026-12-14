import * as THREE from 'three';
import {createGreenery} from './Greenery';

export const skwerTrees=[
  {x:502,z:95,h:8.6,r:2.55},{x:499,z:99,h:7.3,r:2.15},
  {x:495,z:102,h:9.8,r:2.45},{x:502,z:120,h:8.2,r:2.35},
  {x:518,z:101,h:7.6,r:2.28},{x:524,z:100,h:9.4,r:2.7},
  {x:520,z:123,h:9.2,r:2.45},
];

export type PlantCheck=(x:number,z:number,r:number)=>boolean;

// Only the old 23-lobe crowns. The C4 garden has its own species and wind pivots.
export function districtGreenery(root:THREE.Group,allowed:PlantCheck,tuft:(x:number,z:number,h:number)=>void,publicSpace=false){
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
  function renew(old:THREE.InstancedMesh,underplant=true){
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
    if(underplant)for(let j=0;j<5;j++){
      const a=turn+j*2.4,d=.8+rand()*1.6;
      banks.push([x+d*Math.cos(a),z+d*Math.sin(a),.78]);
    }
  }
  for(const old of crowns)renew(old);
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
  // Keep the original random stream intact. The small public gardens are
  // planted last, in curved ribbons interrupted at paths and service openings.
  if(publicSpace){
    // Grow after the original beds, so their seed stream and all older silhouettes stay intact.
    const extra=createGreenery({trees:skwerTrees,clusters:[],patchCentres:[],hedges:[],canPlant:allowed}).group;
    extra.name='Sunny / tower garden';
    const newCrowns=extra.getObjectsByProperty('name','tree-crown') as THREE.InstancedMesh[];
    for(const crown of newCrowns)renew(crown,false);
    root.add(extra);
    for(const [x,z,r,phase] of serviceBeds(allowed)){
      stamp(x,z,r*1.95,156);
      const hue=phase<.33?0xf9aa2c:phase<.63?0xc85542:phase<.82?0xfaf0c6:0x9b86be;
      for(let j=0;j<8;j++){
        const a=j*2.4,rho=r*.68*Math.sqrt(rand());
        const px=x+rho*Math.cos(a),pz=z+rho*Math.sin(a);
        const h=.18+.14*rand()+.13*(1-rho/r);
        shrubs.push(new THREE.Matrix4().makeScale(.181,h*.73,.166).setPosition(px,h*.48,pz));
        if(j%3===0){tuft(px,pz,h*1.46);continue;}
        const y=h*1.24;
        flowers.push(new THREE.Matrix4().makeScale(.076,.056,.076).setPosition(px,y,pz));
        tones.push(j===2?0xffdda3:hue);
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

export function serviceBeds(allowed:PlantCheck){
  const sites:[number,number,number,number][]=[];
  // World-space starts, tangent, length, bend. The estate reservations
  // include the pads and links to the four benches in the tower garden.
  for(const [x,z,dx,dz,length,bend] of [
    [506,85,0,1,47,1.14],[514,83,0,1,48,-1.34],
    [484,105,1,0,50,.78],[484,111,1,0,50,-.88],
    [218,240,1,0,49,.55],[224,244,1,0,36,.94],
    [295,234,0,1,14,-.94],[304,234,0,1,14,.68],
    [354,232,1,0,27,1.03],[351,214,0,1,26,.95],
    [429,53,0,1,34,1.22],[479,55,0,1,31,-1.18],
    [506,187,0,1,49,1.05],[512,244,1,0,68,.89],
    [307,110,1,0,15,.47],[307,128,1,0,15,-.52],
  ]){
    for(let i=0;i<length;i++){
      const offset=bend*Math.sin(i*.32)+.16*Math.sin(i*1.9);
      const u=x+i*dx-dz*offset,v=z+i*dz+dx*offset;
      if(Math.sin(i*.48+x)>.83||!allowed(u,v,.83))continue;
      sites.push([u,v,.83,.5+.49*Math.sin(i*.36+z)]);
    }
  }
  return sites;
}
