import * as THREE from 'three';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { SHOP } from './ShopLayout';

export interface GroceryPart {
  finish:ArtFinish;
  role:'wall'|'frame'|'glazing'|'furniture'|'goods'|'floor'|'awning'|'trim';
  x:number;y:number;z:number;w:number;h:number;d:number;
  rx?:number;
}
export const GROCERY_SIGN={x:SHOP.center.x,y:3.18,z:SHOP.center.z+SHOP.depth/2+.215,width:SHOP.width-.2,height:.255};

/** Actual pieces consumed by the renderer, including genuine apertures in the shell. */
export function groceryParts():GroceryPart[]{
  const s=SHOP,c=s.center,t=s.wallThickness;
  const x0=c.x-s.width/2,x1=c.x+s.width/2,z0=c.z-s.depth/2,z1=c.z+s.depth/2;
  const parts:GroceryPart[]=[];
  const add=(finish:ArtFinish,role:GroceryPart['role'],x:number,y:number,z:number,w:number,h:number,d:number)=>{
    if(w>0&&h>0&&d>0)parts.push({finish,role,x,y,z,w,h,d});
  };
  add('concrete','floor',c.x,s.floorY/2,c.z,s.width+.1,s.floorY,s.depth+.1);
  add('cream','floor',c.x,s.floorY+.015,c.z,s.width-2*t,.03,s.depth-2*t);
  add('green','wall',c.x,s.wallHeight/2,z0+t/2,s.width,s.wallHeight,t);
  add('green','wall',x0+t/2,s.wallHeight/2,c.z,t,s.wallHeight,s.depth);
  add('pale','trim',c.x,s.wallHeight-.055,c.z,s.width-2*t,.1,s.depth-2*t);
  // Front panels are emitted around openings, not behind a full opaque box.
  const frontOpenings=[
    {left:s.door.x-s.door.width/2,right:s.door.x+s.door.width/2,bottom:s.door.bottom,top:s.door.bottom+s.door.height,door:true},
    {left:3.95,right:5.2,bottom:.7,top:2.3,door:false},
    {left:5.5,right:6.8,bottom:.7,top:2.3,door:false},
  ];
  let cursor=x0;
  for(const o of frontOpenings){
    add('green','wall',(cursor+o.left)/2,s.wallHeight/2,z1-t/2,o.left-cursor,s.wallHeight,t);
    add('green','wall',(o.left+o.right)/2,o.bottom/2,z1-t/2,o.right-o.left,o.bottom,t);
    add('green','wall',(o.left+o.right)/2,(o.top+s.wallHeight)/2,z1-t/2,o.right-o.left,s.wallHeight-o.top,t);
    const x=(o.left+o.right)/2,w=o.right-o.left,h=o.top-o.bottom,y=(o.bottom+o.top)/2;
    add('glassLight','glazing',x,y,z1+.11,w,h,.025);
    add('frame','frame',o.left-.035,y,z1+.13,.07,h+.14,.1);
    add('frame','frame',o.right+.035,y,z1+.13,.07,h+.14,.1);
    add('frame','frame',x,o.top+.035,z1+.13,w+.14,.07,.1);
    if(!o.door){
      add('ochre','frame',x,o.bottom-.045,z1+.17,w+.2,.09,.24);
      add('green','frame',x,y,z1+.16,.045,h,.07);
    }else{
      add('steel','frame',o.right-.1,1.2,z1+.22,.035,.3,.06);
      add('green','frame',x,s.floorY+.1,z1+.14,w,.19,.06);
    }
    cursor=o.right;
  }
  add('green','wall',(cursor+x1)/2,s.wallHeight/2,z1-t/2,x1-cursor,s.wallHeight,t);
  // Side display window: room depth remains visible when the model turns.
  const sideA=-3.5,sideB=-1.45,bottom=.8,top=2.3;
  add('green','wall',x1-t/2,s.wallHeight/2,(z0+sideA)/2,t,s.wallHeight,sideA-z0);
  add('green','wall',x1-t/2,s.wallHeight/2,(sideB+z1)/2,t,s.wallHeight,z1-sideB);
  add('green','wall',x1-t/2,bottom/2,(sideA+sideB)/2,t,bottom,sideB-sideA);
  add('green','wall',x1-t/2,(top+s.wallHeight)/2,(sideA+sideB)/2,t,s.wallHeight-top,sideB-sideA);
  add('glassLight','glazing',x1+.1,(bottom+top)/2,(sideA+sideB)/2,.025,top-bottom,sideB-sideA);
  for(const z of [sideA-.035,sideB+.035])add('frame','frame',x1+.13,(bottom+top)/2,z,.1,top-bottom+.14,.07);
  add('frame','frame',x1+.13,top+.035,(sideA+sideB)/2,.1,.07,sideB-sideA+.14);
  add('ochre','frame',x1+.18,bottom-.045,(sideA+sideB)/2,.24,.09,sideB-sideA+.2);
  // Shelves, counter and stock are small enough to leave a real customer/staff aisle.
  for(const y of [.38,.97,1.56]){
    add('wood','furniture',4.5,y,-4.34,4.65,.07,.42);
    add('wood','furniture',2.05,y,-2.7,.36,.07,2.35);
    for(let i=0;i<12;i++)add(i%3?'warm':'awning','goods',2.38+i*.38,y+.18,-4.34,.23,.29,.22);
    for(let i=0;i<6;i++)add(i%2?'roof':'warm','goods',2.05,y+.16,-3.65+i*.36,.21,.25,.22);
  }
  add('green','furniture',5.82,.57,-2.65,1.85,.9,.62);
  add('wood','furniture',5.82,1.065,-2.65,1.98,.09,.72);
  add('steel','goods',5.55,1.2,-2.65,.34,.18,.26);
  // Fascia lettering stays wholly above the canvas and its valance.
  add('green','trim',c.x,3.11,z1+.13,s.width+.08,.43,.15);
  add('ochre','trim',c.x,s.wallHeight+.035,c.z,s.width+.32,.12,s.depth+.32);
  const stripes=12,stripeWidth=s.awning.width/stripes;
  for(let i=0;i<stripes;i++){
    const x=c.x-s.awning.width/2+(i+.5)*stripeWidth;
    add(i%3?'awning':'pale','awning',x,s.awning.underside+.18,z1+s.awning.depth/2,stripeWidth+.003,.06,s.awning.depth);
    parts[parts.length-1].rx=.1;
    add(i%3?'awning':'pale','awning',x,s.awning.underside+.09,z1+s.awning.depth,stripeWidth+.003,.18,.05);
  }
  return parts;
}

export function createGrocery(withSigns=true):THREE.Group{
  const group=new THREE.Group();group.name='B3 / pełnowymiarowy spożywczy';
  group.userData.shop=SHOP;
  const shared=getArtMaterials(),parts=groceryParts();
  const clearGlass=new THREE.MeshStandardMaterial({color:0x9fb7a6,roughness:.18,metalness:.02,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide});
  const batches=new Map<string,{material:THREE.Material;parts:GroceryPart[]}>();
  for(const part of parts){
    const key=part.role==='glazing'?'clearGlass':part.finish;
    if(!batches.has(key))batches.set(key,{material:key==='clearGlass'?clearGlass:shared[part.finish],parts:[]});
    batches.get(key)!.parts.push(part);
  }
  const unit=new THREE.BoxGeometry(1,1,1),transform=new THREE.Object3D();
  for(const [key,batch]of batches){
    const mesh=new THREE.InstancedMesh(unit,batch.material,batch.parts.length);mesh.name=`shop / ${key}`;
    batch.parts.forEach((p,i)=>{transform.position.set(p.x,p.y,p.z);transform.rotation.set(p.rx??0,0,0);transform.scale.set(p.w,p.h,p.d);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);});
    mesh.castShadow=key!=='clearGlass';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  const c=SHOP.center,w=SHOP.width/2+.18,d=SHOP.depth/2+.18,y=SHOP.wallHeight+.1;
  const peak=SHOP.wallHeight+SHOP.roofHeight;
  const corners=[[c.x-w,c.z+d],[c.x+w,c.z+d],[c.x+w,c.z-d],[c.x-w,c.z-d]];
  const vertices:number[]=[];
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];vertices.push(a[0],y,a[1],b[0],y,b[1],c.x,peak,c.z);
  }
  const roofGeometry=new THREE.BufferGeometry();roofGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));roofGeometry.computeVertexNormals();
  const roof=new THREE.Mesh(roofGeometry,shared.roof);roof.castShadow=roof.receiveShadow=true;group.add(roof);
  if(withSigns){
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=160;
    const ctx=canvas.getContext('2d')!;ctx.fillStyle='#305b49';ctx.fillRect(0,0,1536,160);
    ctx.strokeStyle='#c0c798';ctx.lineWidth=6;ctx.strokeRect(4,4,1528,152);
    ctx.fillStyle='#fff1ca';ctx.font='600 88px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('SKLEP SPOŻYWCZY',768,83,1450);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(GROCERY_SIGN.width,GROCERY_SIGN.height),new THREE.MeshStandardMaterial({map,roughness:.85}));
    sign.name='shop / sign';sign.position.set(GROCERY_SIGN.x,GROCERY_SIGN.y,GROCERY_SIGN.z);group.add(sign);
  }
  return group;
}
