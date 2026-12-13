import * as THREE from 'three';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {getRibbonPlan} from './RibbonBuilding';
import {getFamilyPlan} from './BuildingFamily';
import {renovationIndex} from './EstateFacades';
import {BASEMENT_HEIGHT} from './RaisedGroundFloor';
import {SHOP_BOUNDS} from './ShopLayout';
import {quarterBenchParts} from './QuarterBench';
import {transformQuarterPoint} from './QuarterLayout';

// One atlas and one draw for painted gable numbers and the grocer's enamel sign.
function estateLettering(raised:boolean){
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=768;
  const ctx=atlas.getContext('2d')!;
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function panel(cell:number,x:number,y:number,z:number,nx:number,nz:number,w:number,h:number){
    const u=(cell%6)/6,v=1-Math.floor(cell/6)/6,i=positions.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      positions.push(x+a*nz*w/2,y+b*h/2,z-a*nx*w/2);
      uv.push(u+(.5+.48*a)/6,v-(.5-.48*b)/6);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  ctx.scale(atlas.width/6/160,atlas.height/6/160);
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,b] of SUNNY_QUARTER.buildings.entries()){
    ctx.save();ctx.translate(i%6*160,Math.floor(i/6)*160);
    ctx.fillStyle=['#856445','#44706f','#a9573a','#617550','#4c667d'][renovationIndex(Number(b.id))];
    ctx.fillRect(0,0,160,160);
    ctx.fillStyle='#ffedc5';ctx.font='bold 108px sans-serif';ctx.fillText(b.id,80,82,140);
    ctx.fillRect(17,135,126,4);ctx.restore();
    const plan=b.kind==='ribbon'?getRibbonPlan(b.variant):getFamilyPlan(b.variant);
    for(const edge of plan.edges.filter(e=>e.role==='end')){
      const size=Math.min(2.56,edge.length*.26);
      const [x,z]=transformQuarterPoint([edge.from[0]+(edge.to[0]-edge.from[0])*.21+edge.normal[0]*.072,
        edge.from[1]+(edge.to[1]-edge.from[1])*.21+edge.normal[1]*.072],b);
      const [nx,nz]=transformQuarterPoint(edge.normal,{rotation:b.rotation,x:0,z:0});
      panel(i,x,(raised?BASEMENT_HEIGHT:0)+plan.height-4.85,z,nx,nz,size,size);
    }
  }
  const shop=SUNNY_QUARTER.shop;
  ctx.save();ctx.translate(0,800);
  ctx.fillStyle='#f0da9c';ctx.fillRect(0,0,160,160);
  ctx.fillStyle='#b14727';ctx.beginPath();ctx.ellipse(80,73,28,44,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#f0da9c':'#d0802c';ctx.fillRect(10,58+i*10,140,6);}
  ctx.fillStyle='#275c4c';ctx.fillRect(0,97,160,63);
  ctx.font='bold 45px sans-serif';ctx.fillStyle='#fff0c4';ctx.fillText('SPOŻYWCZY',80,122,142);ctx.restore();
  panel(30,shop.x+SHOP_BOUNDS.minX-.047,1.98,shop.z-2.55,-1,0,3.55,1.52);
  const texture=new THREE.CanvasTexture(atlas);texture.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const signs=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:texture,roughness:.92}));
  signs.receiveShadow=true;signs.name='Słoneczne / painted numbers';
  return signs;
}

export function streetFurniture(withSigns:boolean,raised:boolean){
  const group=new THREE.Group();group.name='Słoneczne / street furniture';
  const matrices:THREE.Matrix4[]=[],colors:number[]=[];
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0){
    matrices.push(new THREE.Matrix4().makeRotationY(angle).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z));
    colors.push(tint);
  }
  const wood=[0x9e653c,0xbd8451,0x956646,0xa37253,0xb8845e];
  const parts=quarterBenchParts();
  for(const [index,b] of SUNNY_QUARTER.benches.entries()){
    function local(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
      const [u,v]=transformQuarterPoint([x,z],b);box(u,y,v,w,h,d,tint,b.rotation);
    }
    for(const [i,p] of parts.entries()){
      const slat=p.role==='back'||p.role==='seat';
      local(p.x,p.y,p.z,p.w,p.h,p.d,slat?wood[(index+3*i)%wood.length]:p.finish);
    }
    for(const s of [-1,1]){
      local(s*.68,.622,-.152,.042,.25,.04,0x344c47);
      local(s*.68,.749,.014,.078,.048,.384,0x3e554b);
      for(let j=0;j<4;j++)local(s*.61,.75+j*.105,.184,.023,.023,.021,0x615549);
    }
    local(1.03,.689,.16,.29,.047,.31,0x667565);
    local(1.03,.715,.16,.21,.012,.22,0x222922);
    for(let i=-2;i<=2;i++)local(1.03+i*.05,.37,.017,.024,.52,.025,0x776b50);
  }
  const shop=SUNNY_QUARTER.shop;
  const west=shop.x+SHOP_BOUNDS.minX,z=shop.z-2.55;
  box(west-.04,.24,z,.095,.34,4.52,0x717265);
  box(west-.085,3.24,z,.2,.125,4.83,0x5d4934);
  for(const side of [-1,1]){
    box(west-.055,1.71,z+side*2.15,.095,3.08,.105,0xc0ad83);
    box(west-.055,1.98,z+side*1.79,.084,1.57,.055,0x806039);
  }
  for(const y of [1.19,2.77])box(west-.054,y,z,.082,.068,3.62,0x806039);
  // Two low wooden fruit crates by the solid west return. Keep the entrance free.
  for(const s of [-1,1]){
    const cz=z+s*.58;
    for(const side of [-1,1]){
      box(west-.55+side*.31,.31,cz,.06,.52,.96,0x876142);
      for(let j=0;j<3;j++)box(west-.55,.135+j*.17,cz+side*.49,.67,.129,.054,0xb38450);
    }
    box(west-.55,.47,cz,.61,.09,.94,0x684d27);
    for(let i=0;i<4;i++)for(let j=0;j<7;j++)
      box(west-.76+i*.14,.55+.03*Math.sin(i+3*j),cz-.39+j*.13,.12,.128,.114,
        s<0?(i%2?0xa9a23c:0x899635):(j%2?0xbf4320:0xe98b34),i+j);
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.88}),matrices.length);
  const c=new THREE.Color();
  matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(colors[i]));});
  mesh.castShadow=mesh.receiveShadow=true;mesh.name='Słoneczne / benches and shop';
  group.add(mesh);
  if(withSigns)group.add(estateLettering(raised));
  return group;
}
