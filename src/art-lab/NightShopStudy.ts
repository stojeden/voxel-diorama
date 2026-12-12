import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';

type Finish=ArtFinish|'plum'|'copper'|'amber'|'bottle'|'clear'|'lamp';
export interface NightShopPart {name:string;role:'wall'|'floor'|'frame'|'glass'|'furniture'|'goods'|'sign'|'canopy'|'trim';finish:Finish;x:number;y:number;z:number;w:number;h:number;d:number;shape?:'cylinder'}
export const NIGHT_SHOP={name:'ĆMA',width:8,depth:6,wallHeight:3.5,floorY:.12,wallThickness:.18,front:3,rear:-3,tile:{w:22,d:18},sign:{x:0,y:3.17,z:3.198,w:7.6,h:7.6*144/1536},canopy:{y:2.69,h:.12,z:3.54,d:1.32},counter:{x:1.15,z:.05,w:3.3,d:.7},seller:{x:1.1,z:-.95,floorY:.12}} as const;
/** A one-metre stock route bends around the fridge instead of going through it. */
export function nightShopWalkPaths(){return [{id:'stock-access',width:1,points:[[-2.55,3.8],[-2.55,1.3],[-2.24,.6],[-2.24,-2.2],[-2.7,-2.2],[-2.7,-3.6]] as [number,number][]}];}
export function nightShopEntrances(){return [
  {id:'customer',x:-2.55,z:3,width:1.2,height:2.4,bottom:.12,normal:1},
  {id:'delivery',x:-2.7,z:-3,width:1.2,height:2.4,bottom:.12,normal:-1},
];}
export function nightShopParts():NightShopPart[]{
  const out:NightShopPart[]=[];
  const add=(name:string,role:NightShopPart['role'],finish:Finish,x:number,y:number,z:number,w:number,h:number,d:number,shape?:'cylinder')=>{if(w>0&&h>0&&d>0)out.push({name,role,finish,x,y,z,w,h,d,shape});};
  const {floorY:f,wallHeight:H,wallThickness:t}=NIGHT_SHOP,top=f+H;
  add('shop-floor','floor','warm',0,.06,0,8,.12,6);
  add('left-wall','wall','cream',-4+t/2,(f+top)/2,0,t,H,6-2*t);
  // Right-side aperture lends depth without a transparent whole building.
  for(const [a,b]of [[-3,-.8],[1.8,3]])add('right-wall','wall','cream',4-t/2,(f+top)/2,(a+b)/2,t,H,b-a);
  add('right-sill-wall','wall','cream',4-t/2,(f+.8)/2,.5,t,.8-f,2.6);
  add('right-header-wall','wall','cream',4-t/2,(2.5+top)/2,.5,t,top-2.5,2.6);
  add('right-glass','glass','clear',4.012,1.65,.5,.024,1.7,2.6);
  for(const z of [-.835,1.835])add('right-window-jamb','frame','plum',4.04,1.65,z,.1,1.84,.07);
  for(const y of [.765,2.535])add('right-window-rail','frame','plum',4.04,y,.5,.1,.07,2.74);
  // Genuine front openings. No opaque wall lies behind a pane or door.
  const openings=[{a:-3.15,b:-1.95,lo:f,hi:2.52,door:true},{a:-1.55,b:.65,lo:.62,hi:2.52,door:false},{a:1,b:3.6,lo:.62,hi:2.52,door:false}];
  let cursor=-4;
  for(const o of openings){
    const x=(o.a+o.b)/2,w=o.b-o.a,y=(o.lo+o.hi)/2,h=o.hi-o.lo;
    add('front-wall','wall','cream',(cursor+o.a)/2,(f+top)/2,3-t/2,o.a-cursor,H,t);
    add('front-sill-wall','wall','cream',x,(f+o.lo)/2,3-t/2,w,o.lo-f,t);
    add('front-header-wall','wall','cream',x,(o.hi+top)/2,3-t/2,w,top-o.hi,t);
    add(o.door?'customer-door-glass':'display-glass','glass','clear',x,y,3.012,w,h,.024);
    for(const edge of [o.a-.035,o.b+.035])add('front-jamb','frame','plum',edge,y,3.05,.07,h+.14,.1);
    for(const yy of [o.lo-.035,o.hi+.035])add('front-rail','frame','plum',x,yy,3.05,w+.14,.07,.1);
    if(o.door){add('customer-door-kickplate','frame','plum',x,.26,3.075,w,.28,.06);add('customer-door-handle','frame','copper',o.b-.13,1.3,3.14,.035,.36,.05);}
    else {add('window-sill','trim','copper',x,o.lo-.06,3.11,w+.18,.08,.3);add('display-mullion','frame','plum',x,y,3.055,.045,h,.1);}
    cursor=o.b;
  }
  add('front-wall','wall','cream',(cursor+4)/2,(f+top)/2,3-t/2,4-cursor,H,t);
  const back=nightShopEntrances()[1],a=back.x-.6,b=back.x+.6;
  for(const [l,r]of [[-4,a],[b,4]])add('rear-wall','wall','cream',(l+r)/2,(f+top)/2,-3+t/2,r-l,H,t);
  add('rear-header-wall','wall','cream',back.x,(2.52+top)/2,-3+t/2,1.2,top-2.52,t);
  add('delivery-door','frame','plum',back.x,1.32,-3.015,1.2,2.4,.07);
  for(const x of [a-.04,b+.04])add('delivery-jamb','frame','copper',x,1.32,-3.06,.08,2.48,.08);
  add('delivery-header','frame','copper',back.x,2.56,-3.06,1.36,.08,.08);
  add('delivery-handle','frame','steel',b-.14,1.3,-3.09,.035,.3,.055);
  add('ceiling','trim','pale',0,3.655,0,7.64,.07,5.64);
  // The copper top is the roof itself, not a second full plate4cm above it.
  add('roof','trim','copper',0,3.77,0,8.42,.16,6.42);
  for(const side of [-1,1]){
    add('roof-coping','trim','copper',side*4.2,3.87,0,.08,.04,6.48);
    add('roof-coping','trim','copper',0,3.87,side*3.2,8.32,.04,.08);
  }
  add('sign-fascia','sign','plum',0,3.17,3.105,8.1,.78,.17);
  add('canopy','canopy','plum',0,NIGHT_SHOP.canopy.y,3.54,8.3,.12,1.32);
  add('canopy-front-edge','trim','copper',0,2.69,4.215,8.32,.13,.03);
  add('canopy-downlight','trim','lamp',0,2.615,3.6,6.8,.025,.055);
  // Stock stays behind the counter; the western lane connects both entrances.
  for(const y of [.48,1.08,1.68]){
    add('alcohol-shelf','furniture','wood',.75,y,-2.54,4.9,.08,.5);
    for(let i=0;i<14;i++){
      const x=-1.5+i*.345,base=y+.04;
      add('alcohol-bottle','goods',i%3?'bottle':'amber',x,base+.15,-2.54,.16,.3,.16,'cylinder');
      add('alcohol-bottle-neck','goods',i%3?'bottle':'amber',x,base+.345,-2.54,.065,.09,.065,'cylinder');
      add('alcohol-bottle-cap','goods','copper',x,base+.402,-2.54,.073,.024,.073,'cylinder');
      add('alcohol-label','goods','pale',x,base+.15,-2.449,.11,.115,.013);
    }
  }
  add('counter-body','furniture','plum',1.15,.65,.05,3.3,1.06,.7);
  add('counter-top','furniture','wood',1.15,1.225,.05,3.46,.09,.84);
  add('till','furniture','steel',.15,1.36,.06,.4,.18,.28);
  add('payment-terminal','furniture','dark',.65,1.32,.16,.16,.1,.2);
  add('tobacco-display-back','furniture','plum',3.32,1.78,-1.8,.95,1.55,.14);
  for(let row=0;row<4;row++){
    const y=1.2+row*.35;add('tobacco-shelf','furniture','copper',3.32,y,-1.68,.95,.045,.3);
    for(let i=0;i<5;i++)add('tobacco-pack','goods',i%2?'pale':'warm',2.96+i*.18,y+.1375,-1.65,.13,.23,.11);
  }
  add('fridge-body','furniture','pale',-3.3,1.2,-.8,.95,2.16,1.2);
  add('fridge-front','glass','clear',-3.3,1.23,-.185,.77,1.72,.024);
  add('fridge-handle','frame','plum',-2.95,1.25,-.14,.04,.6,.05);
  add('fridge-light','trim','lamp',-3.3,2.24,-.165,.8,.06,.03);
  // Small snack rack beside, not across, the front display aisle.
  for(const y of [.38,.85,1.32]){
    add('snack-shelf','furniture','wood',3.32,y,1.55,.8,.06,.55);
    for(let i=0;i<4;i++)add('snack-packet','goods',i%2?'ochre':'amber',3.03+i*.19,y+.175,1.55,.14,.29,.2);
  }
  for(const x of [2.95,3.69])for(const z of [1.31,1.79])add('snack-rack-leg','furniture','plum',x,.72,z,.035,1.2,.035);
  return out;
}

function mothLogo():THREE.Group{
  const group=new THREE.Group();group.name='ĆMA / moth emblem';
  const material=new THREE.MeshStandardMaterial({color:0xe6bf80,emissive:0xe6a85b,emissiveIntensity:.25,roughness:.6,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const wing=(side:number)=>{const shape=new THREE.Shape();shape.moveTo(0,.06);shape.bezierCurveTo(side*.17,.13,side*.25,.29,side*.46,.28);shape.lineTo(side*.38,.02);shape.lineTo(side*.27,-.04);shape.lineTo(side*.21,-.22);shape.lineTo(side*.06,-.09);shape.closePath();const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);group.add(mesh);};
  wing(-1);wing(1);const body=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.22,3,8),material);group.add(body);
  for(const side of [-1,1]){const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.16,5),material);antenna.position.set(side*.04,.2,0);antenna.rotation.z=-side*.45;group.add(antenna);}
  group.position.set(-2.7,3.17,3.204);return group;
}

export function createNightShop(withSigns=true):THREE.Group{
  const group=new THREE.Group();group.name='B3 / ĆMA do osadzenia';const shared=getArtMaterials();
  const materials:Record<Finish,THREE.MeshStandardMaterial>={...shared,
    plum:new THREE.MeshStandardMaterial({color:0x443b48,roughness:.81}),
    copper:new THREE.MeshStandardMaterial({color:0xbd9360,roughness:.66,metalness:.16}),
    amber:new THREE.MeshStandardMaterial({color:0xb97b3f,roughness:.5}),
    bottle:new THREE.MeshStandardMaterial({color:0x496d59,roughness:.3,metalness:.05}),
    clear:new THREE.MeshStandardMaterial({color:0xb4c7bc,transparent:true,opacity:.14,roughness:.16,depthWrite:false,side:THREE.DoubleSide}),
    lamp:new THREE.MeshStandardMaterial({color:0xffdeb1,emissive:0xffbc76,emissiveIntensity:.75,roughness:.8}),
  };
  const batches=new Map<string,NightShopPart[]>(),dummy=new THREE.Object3D();
  for(const p of nightShopParts()){const key=`${p.finish}/${p.shape??'box'}`;if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(p);}
  const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,10);
  for(const [key,parts]of batches){
    const mesh=new THREE.InstancedMesh(key.endsWith('cylinder')?cylinder:box,materials[parts[0].finish],parts.length);mesh.name=`ĆMA / ${key}`;
    for(const [i,p]of parts.entries()){dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
    mesh.castShadow=parts[0].finish!=='clear';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  group.add(mothLogo());
  if(withSigns){
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=144;const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#443b48';ctx.fillRect(0,0,1536,144);ctx.fillStyle='#ffe5b5';ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.font='600 96px Georgia, serif';ctx.fillText('ĆMA',335,77);
    ctx.font='500 28px sans-serif';ctx.fillStyle='#d3bb95';ctx.fillText('ALKOHOL · TYTOŃ · PRZEKĄSKI',725,80);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    // A real sign decal: local depth ordering against its supporting fascia.
    const material=new THREE.MeshStandardMaterial({map,color:0xffffff,roughness:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.2,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    const s=NIGHT_SHOP.sign,sign=new THREE.Mesh(new THREE.PlaneGeometry(s.w,s.h),material);sign.position.set(s.x,s.y,s.z);sign.name='ĆMA / wordmark';group.add(sign);
  }
  const light=new THREE.PointLight(0xffcf94,3,8,2);light.position.set(0,2.9,1.7);light.name='ĆMA / interior light';group.add(light);
  group.userData.entrances=nightShopEntrances();group.userData.nightLight=light;group.userData.lampMaterial=materials.lamp;
  return group;
}

export function createNightShopStudy(withSigns=true){
  const group=new THREE.Group();group.name='B3 / sklep ĆMA';
  const tile=new THREE.Mesh(new RoundedBoxGeometry(22,.6,18,2,.13),new THREE.MeshStandardMaterial({color:0x89964f,roughness:1}));tile.position.y=-.32;tile.receiveShadow=true;group.add(tile);
  const slab=(name:string,x:number,z:number,w:number,d:number,color:number)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,.14,d),new THREE.MeshStandardMaterial({color,roughness:.95}));mesh.name=name;mesh.position.set(x,.05,z);mesh.receiveShadow=true;group.add(mesh);};
  // Shared edges, not overlapping top faces: building and access sit at floorY.
  slab('ĆMA / forecourt',0,5.5,13,5,0xc8c1a5);
  slab('ĆMA / rear service path',0,-4.2,11,2.4,0xa7a494);
  slab('ĆMA / side access',-4.8,0,1.6,6,0xa7a494);
  const shop=createNightShop(withSigns);group.add(shop);
  const people=createScalePeople([{x:-2.55,z:4.15,heading:Math.PI,floorY:.12},{...NIGHT_SHOP.seller,heading:0},{x:.8,z:1.4,heading:Math.PI,floorY:.12}]);people.name='ĆMA / people';group.add(people);
  const greenery=createGreenery({trees:[{x:-8.3,z:3.9,h:5.8,r:1.4},{x:8.4,z:-2.8,h:6.2,r:1.5}],clusters:[[7.8,4.5],[-7.9,-3.8]],patchCentres:[],hedges:[],canPlant:(x,z,r)=>Math.abs(x)-r>6.7});group.add(greenery.group);
  const bin=new THREE.Mesh(new THREE.CylinderGeometry(.25,.22,.8,10),getArtMaterials().steel);bin.position.set(5.3,.52,4.3);bin.name='ĆMA / waste bin';bin.castShadow=bin.receiveShadow=true;group.add(bin);
  const setNight=(night:boolean)=>{(shop.userData.nightLight as THREE.PointLight).intensity=night?14:3;(shop.userData.lampMaterial as THREE.MeshStandardMaterial).emissiveIntensity=night?1.8:.75;const sign=shop.getObjectByName('ĆMA / wordmark') as THREE.Mesh|undefined;if(sign)(sign.material as THREE.MeshStandardMaterial).emissiveIntensity=night?.9:.2;};
  return {group,update(t:number){greenery.update(t);},setNight,getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},getStreetView(){return {p:[8,4,14] as [number,number,number],t:[0,1.9,1.5] as [number,number,number]};},getCounterView(){return {p:[-.5,2.05,5.8] as [number,number,number],t:[.8,1.45,-1.6] as [number,number,number]};}};
}
