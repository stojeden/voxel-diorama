import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getArtMaterials, type ArtFinish } from './ArtMaterials';
import { createGreenery } from './Greenery';
import { createScalePeople } from './ScalePeople';

type Finish=ArtFinish|'blue'|'brick'|'clear'|'privacy'|'apple'|'carrot';
export interface PavilionPart {name:string;unit:string;role:'wall'|'floor'|'glass'|'frame'|'roof'|'sign'|'canopy'|'stair'|'railing'|'support'|'furniture'|'goods';finish:Finish;x:number;y:number;z:number;w:number;h:number;d:number;shape?:'sphere'|'cylinder';rx?:number;surface?:'without-top'|'coping'}
const retail=[
  {id:'pharmacy',label:'APTEKA',finish:'green'},
  {id:'produce',label:'WARZYWA I OWOCE',finish:'awning'},
  {id:'kiosk',label:'KIOSK',finish:'blue'},
  {id:'german',label:'ARTYKUŁY Z NIEMIEC',finish:'steel'},
  {id:'milkbar',label:'BAR MLECZNY',finish:'blue'},
  {id:'toys',label:'ZABAWKI',finish:'brick'},
] as const;
const clubRoofSize={baseW:14.4,baseD:11.4,capW:14.5,capD:11.5} as const;
export const PAVILION={floorY:.12,upperY:3.72,wallHeight:3.5,front:4,tile:{w:64,d:40},
  clinic:{minX:-23,maxX:-9,rear:-7},
  units:retail.map((u,i)=>({...u,x:-9+5.4*(i+.5),width:5.4,depth:8})),
  stairs:{x:-25.3,width:2.4,count:20,rise:.18,tread:.43,topZ:6.2},
  gallery:{minX:-26.5,maxX:-9,minZ:4,maxZ:6.2},
} as const;
export function pavilionEntrances(){return [
  {unit:'clinic',id:'clinic-front',kind:'customer',level:0,x:-20,z:4,width:1.6,height:2.4,bottom:.12},
  {unit:'clinic',id:'clinic-rear',kind:'delivery',level:0,x:-21,z:-7,width:1.2,height:2.4,bottom:.12},
  {unit:'club',id:'club-front',kind:'customer',level:1,x:-21,z:4,width:1.3,height:2.4,bottom:3.72},
  ...PAVILION.units.flatMap(u=>[
    {unit:u.id,id:`${u.id}-front`,kind:'customer',level:0,x:u.x-u.width/2+.9,z:4,width:1.2,height:2.4,bottom:.12},
    {unit:u.id,id:`${u.id}-rear`,kind:'delivery',level:0,x:u.x-u.width/2+.9,z:-4,width:1.2,height:2.4,bottom:.12},
  ]),
];}
export function pavilionWalkPaths(){return pavilionEntrances().filter(e=>e.level===0).map(e=>({id:e.id,unit:e.unit,width:Math.min(e.unit==='clinic'?1.4:1,e.width-.2),points:[[e.x,e.z+(e.kind==='customer'?2:-1.5)],[e.x,e.kind==='customer'?1.5:e.z+1]] as [number,number][]}));}
export function pavilionPaving(){return [
  {name:'forecourt',x:.2,z:10.6,w:53.4,d:8.8,y:.05,h:.14},
  {name:'arcade-walk',x:.2,z:5.1,w:53.4,d:2.2,y:.05,h:.14},
  {name:'rear-delivery',x:.2,z:-9,w:53.4,d:4,y:.05,h:.14},
  {name:'retail-rear-walk',x:7.2,z:-5.5,w:32.4,d:3,y:.05,h:.14},
  {name:'west-access',x:-28,z:0,w:3,d:14,y:.05,h:.14},
];}
export function pavilionParts():PavilionPart[]{
  const out:PavilionPart[]=[];
  const add=(name:string,unit:string,role:PavilionPart['role'],finish:Finish,x:number,y:number,z:number,w:number,h:number,d:number,shape?:PavilionPart['shape'],rx?:number)=>{if(Math.min(w,h,d)>0)out.push({name,unit,role,finish,x,y,z,w,h,d,shape,rx});};
  const wall=(name:string,unit:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(name,unit,'wall','cream',x,y,z,w,h,d);
  function front(unit:string,left:number,right:number,bottom:number,finish:Finish,doorX:number,doorW:number,windowLeft:number){
    const top=bottom+3.5,front=4,t=.18;
    const openings=[{a:doorX-doorW/2,b:doorX+doorW/2,lo:bottom,hi:bottom+2.4,door:true},{a:windowLeft,b:right-.3,lo:bottom+.65,hi:bottom+2.5,door:false}];
    let cursor=left;
    for(const o of openings){
      const x=(o.a+o.b)/2,w=o.b-o.a;
      wall('front-wall',unit,(cursor+o.a)/2,(bottom+top)/2,front-t/2,o.a-cursor,top-bottom,t);
      wall('front-sill',unit,x,(bottom+o.lo)/2,front-t/2,w,o.lo-bottom,t);
      wall('front-header',unit,x,(o.hi+top)/2,front-t/2,w,top-o.hi,t);
      add(o.door?'front-door':'front-pane',unit,'glass','clear',x,(o.lo+o.hi)/2,4.012,w,o.hi-o.lo,.024);
      for(const xx of [o.a-.035,o.b+.035])add('front-jamb',unit,'frame',finish,xx,(o.lo+o.hi)/2,4.055,.07,o.hi-o.lo+.14,.1);
      for(const yy of [o.lo-.035,o.hi+.035])add('front-frame',unit,'frame',finish,x,yy,4.055,w+.14,.07,.1);
      if(o.door)add('door-handle',unit,'frame','steel',o.b-.13,bottom+1.2,4.14,.04,.32,.05);
      else{
        const count=Math.max(1,Math.floor(w/1.6));for(let i=1;i<=count;i++)add('window-mullion',unit,'frame',finish,o.a+w*i/(count+1),(o.lo+o.hi)/2,4.06,.05,o.hi-o.lo,.1);
        if(unit==='clinic')add('privacy-pane',unit,'glass','privacy',x,bottom+1.05,4.04,w,.8,.015);
      }
      cursor=o.b;
    }
    wall('front-wall',unit,(cursor+right)/2,(bottom+top)/2,front-t/2,right-cursor,top-bottom,t);
    add('sign-board',unit,'sign',finish,(left+right)/2,bottom+3.11,4.11,right-left-.25,.52,.16);
  }
  function rear(unit:string,left:number,right:number,z:number,doorX:number){
    const a=doorX-.6,b=doorX+.6;
    for(const [l,r]of [[left,a],[b,right]])wall('rear-wall',unit,(l+r)/2,1.87,z+.09,r-l,3.5,.18);
    wall('rear-header',unit,doorX,3.07,z+.09,1.2,1.1,.18);
    add('rear-door',unit,'frame','steel',doorX,1.32,z-.025,1.2,2.4,.05);
    for(const x of [a-.035,b+.035])add('rear-door-jamb',unit,'frame','frame',x,1.32,z-.06,.07,2.47,.08);
    add('rear-door-top',unit,'frame','frame',doorX,2.555,z-.06,1.34,.07,.08);
  }
  // The clinic is the larger ground-floor anchor; its public entrance is flush.
  add('clinic-floor','clinic','floor','concrete',-16,.06,-1.5,14,.12,11);
  front('clinic',-23,-9,.12,'blue',-20,1.6,-18.75);rear('clinic',-23,-9,-7,-21);
  wall('clinic-west-wall','clinic',-22.91,1.87,-1.5,.18,3.5,10.64);
  wall('clinic-east-return','clinic',-9.09,1.87,-5.5,.18,3.5,3);
  // One intermediate slab is both clinic ceiling and club floor.
  add('upper-floor','club','floor','concrete',-16,3.67,-1.5,14,.1,11);
  front('club',-23,-9,3.72,'blue',-21,1.3,-19.9);
  for(const x of [-22.91,-9.09])wall('club-end-wall','club',x,5.47,-1.5,.18,3.5,10.64);
  wall('club-rear-wall','club',-16,5.47,-6.91,14,3.5,.18);
  add('club-roof','club','roof','concrete',-16,7.32,-1.5,clubRoofSize.baseW,.2,clubRoofSize.baseD);
  out[out.length-1].surface='without-top';
  add('club-roof-coping','club','roof','pale',-16,7.445,-1.5,clubRoofSize.capW,.05,clubRoofSize.capD);
  out[out.length-1].surface='coping';
  // Retail has one floor, one roof, and a single owner for every party wall.
  add('retail-floor','retail','floor','concrete',7.2,.06,0,32.4,.12,8);
  for(const u of PAVILION.units){
    const l=u.x-2.7,r=u.x+2.7;
    front(u.id,l,r,.12,u.finish,l+.9,1.2,l+1.8);rear(u.id,l,r,-4,l+.9);
    wall('party-wall',u.id,l,1.87,0,.18,3.5,7.64);
    add('shop-counter',u.id,'furniture',u.finish,u.x+.65,.65,.2,2.1,1.06,.65);
    add('counter-top',u.id,'furniture','wood',u.x+.65,1.23,.2,2.2,.1,.75);
  }
  wall('retail-east-wall','retail',23.31,1.87,0,.18,3.5,7.64);
  // The pale front coping owns this strip; no concrete top beneath it.
  add('retail-roof','retail','roof','concrete',7.2,3.72,-.075,32.4,.2,8.2);
  add('retail-roof-front-trim','retail','roof','pale',7.2,3.745,4.1,32.4,.25,.15);
  add('retail-canopy','retail','canopy','concrete',7.2,2.79,4.9,32.4,.18,1.8);
  for(const x of [-8.9,1.8,12.6,23.2])add('arcade-column','retail','support','concrete',x,1.41,5.65,.22,2.58,.22);
  // Gallery at the clinic wing, directly supported instead of a floating balcony.
  add('gallery-slab','club','floor','concrete',-17.75,3.62,5.1,17.5,.2,2.2);
  for(const x of [-22.7,-15.2,-9.3])add('gallery-column','club','support','concrete',x,1.82,6,.24,3.4,.24);
  const s=PAVILION.stairs;
  const run=s.count*s.tread,rise=s.count*s.rise,angle=Math.atan2(rise,run),postHeight=1.05-s.rise/2-.075*Math.cos(angle)/2;
  for(let i=0;i<s.count;i++){
    const top=.12+(i+1)*s.rise,z=s.topZ+(s.count-i-.5)*s.tread;
    add('stair-tread','club','stair','concrete',s.x,(.12+top)/2,z,s.width,top-.12,s.tread);
    for(const side of [-1,1])add('stair-post','club','railing','steel',s.x+side*(s.width/2-.06),top+postHeight/2,z,.06,postHeight,.06);
  }
  for(const side of [-1,1])add('stair-handrail','club','railing','steel',s.x+side*(s.width/2-.06),.12+rise/2+1.05,s.topZ+run/2,.075,.075,Math.hypot(run,rise),undefined,angle);
  // The stair arrival stays open; no front rail runs across its walking width.
  for(let x=-24.05;x<=-9.3;x+=.85)add('gallery-baluster','club','railing','steel',x,4.245,6.13,.045,1.05,.045);
  add('gallery-handrail','club','railing','steel',-16.6,4.77,6.13,15.2,.07,.07);
  for(const x of [-26.43,-9.07]){add('gallery-end-rail','club','railing','steel',x,4.77,5.1,.07,.07,2.2);for(const z of [4.1,5.1])add('gallery-end-post','club','railing','steel',x,4.245,z,.05,1.05,.05);}
  // The gallery extends west of the building. Its back edge is exposed too:
  // return the guard to the wall, without closing the stair arrival opposite it.
  add('gallery-return-rail','club','railing','steel',-24.67,4.77,4.035,3.52,.07,.07);
  for(const x of [-26.43,-25.73,-25.03,-24.33,-23.63,-22.93])add('gallery-return-post','club','railing','steel',x,4.245,4.035,.05,1.05,.05);
  // Clear reception and waiting area; no treatment rooms on public display.
  add('reception','clinic','furniture','blue',-12.3,.67,1.15,3,1.1,.75);
  add('reception-top','clinic','furniture','wood',-12.3,1.27,1.15,3.1,.1,.85);
  for(const x of [-17.4,-16.4,-15.4]){
    add('waiting-seat','clinic','furniture','blue',x,.58,.4,.68,.12,.65);
    add('waiting-back','clinic','furniture','blue',x,.95,.11,.68,.65,.1);
    for(const dx of [-.25,.25])for(const dz of [-.22,.22])add('waiting-leg','clinic','furniture','steel',x+dx,.32,.4+dz,.05,.4,.05);
  }
  add('privacy-screen','clinic','furniture','pale',-15.5,1.2,-2.7,10,2.16,.12);
  // Shop-specific stock, all placed on emitted shelves/crates.
  for(const u of PAVILION.units){
    if(u.id==='milkbar'){
      for(const z of [1.6,-1.6]){
        add('milkbar-table',u.id,'furniture','pale',u.x+.5,.89,z,1.4,.1,.9);
        add('milkbar-table-leg',u.id,'furniture','steel',u.x+.5,.505,z,.14,.77,.14);
        for(const dx of [-.95,.95]){add('milkbar-seat',u.id,'furniture','blue',u.x+.5+dx,.57,z,.48,.1,.48);for(const dz of [-.17,.17])add('milkbar-chair-leg',u.id,'furniture','steel',u.x+.5+dx,.32,z+dz,.05,.4,.05);}
      }
      continue;
    }
    for(const y of [.5,1.1,1.7]){
      add('stock-shelf',u.id,'furniture','wood',u.x+.55,y,-3.15,3,.08,.55);
      for(let i=0;i<7;i++){
        const x=u.x-.65+i*.4,base=y+.04;
        if(u.id==='produce'){
          add('produce-crate',u.id,'goods','wood',x,base+.06,-3.15,.35,.12,.4);
          for(const dz of [-.1,.1])add('produce-fruit',u.id,'goods',i%2?'apple':'carrot',x,base+.2,-3.15+dz,.16,.16,.16,'sphere');
        }else if(u.id==='german'){
          add('detergent-bottle',u.id,'goods',i%2?'blue':'pale',x,base+.18,-3.15,.23,.36,.23);
          add('detergent-cap',u.id,'goods','brick',x,base+.385,-3.15,.1,.05,.1);
        }else add(u.id==='pharmacy'?'medicine-box':u.id==='kiosk'?'newspaper':'toy-box',u.id,'goods',i%2?'pale':u.finish,x,base+.14,-3.15,.28,.28,.3);
      }
    }
    if(u.id==='produce')for(let i=0;i<3;i++){
      add('outdoor-crate',u.id,'furniture','wood',u.x+.3+i*.65,.4,4.85,.58,.56,.6);
      for(const dx of [-.13,.13])add('outdoor-fruit',u.id,'goods','apple',u.x+.3+i*.65+dx,.77,4.85,.18,.18,.18,'sphere');
    }
    if(u.id==='toys'){
      add('teddy-body',u.id,'goods','warm',u.x+.6,1.58,.2,.42,.6,.3,'sphere');
      add('teddy-head',u.id,'goods','warm',u.x+.6,1.99,.2,.36,.36,.3,'sphere');
      for(const dx of [-.15,.15])add('teddy-ear',u.id,'goods','warm',u.x+.6+dx,2.14,.2,.14,.14,.12,'sphere');
    }
  }
  for(const x of [-17,-12]){
    add('club-table','club','furniture','wood',x,4.55,-.8,2,.12,1.3);
    for(const dx of [-.7,.7])for(const dz of [-.4,.4])add('club-table-leg','club','furniture','steel',x+dx,4.105,-.8+dz,.08,.77,.08);
  }
  add('club-noticeboard','club','furniture','wood',-16,5.4,-6.76,4,1.6,.08);
  for(let i=0;i<5;i++)add('club-notice','club','goods','pale',-17.45+i*.7,5.4,-6.71,.5,1.1,.02);
  return out;
}

/** Remove buried roof contact faces, retaining only the cap's exposed underside rim. */
export function pavilionRoofGeometry(surface:'without-top'|'coping'){
  const source=new THREE.BoxGeometry(1,1,1),box=source.toNonIndexed();source.dispose();
  const position=box.getAttribute('position'),normal=box.getAttribute('normal'),uv=box.getAttribute('uv');
  const positions:number[]=[],normals:number[]=[],uvs:number[]=[];
  for(let i=0;i<position.count;i+=3){
    if(surface==='without-top'?normal.getY(i)>.5:normal.getY(i)<-.5)continue;
    for(let j=i;j<i+3;j++){positions.push(position.getX(j),position.getY(j),position.getZ(j));normals.push(normal.getX(j),normal.getY(j),normal.getZ(j));uvs.push(uv.getX(j),uv.getY(j));}
  }
  if(surface==='coping'){
    const a=clubRoofSize.baseW/clubRoofSize.capW/2,b=clubRoofSize.baseD/clubRoofSize.capD/2;
    for(const [x1,x2,z1,z2]of [[-.5,-a,-.5,.5],[a,.5,-.5,.5],[-a,a,-.5,-b],[-a,a,b,.5]]){
      for(const [x,z]of [[x1,z1],[x2,z1],[x2,z2],[x1,z1],[x2,z2],[x1,z2]]){positions.push(x,-.5,z);normals.push(0,-1,0);uvs.push(x+.5,z+.5);}
    }
  }
  box.dispose();const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  return geometry;
}

export function createPavilion(withSigns=true){
  const group=new THREE.Group();group.name='B3 / pawilon usługowy do osadzenia';
  const shared=getArtMaterials(),materials:Record<Finish,THREE.MeshStandardMaterial>={...shared,
    blue:new THREE.MeshStandardMaterial({color:0x537c89,roughness:.82}),brick:new THREE.MeshStandardMaterial({color:0xa37359,roughness:.9}),
    clear:new THREE.MeshStandardMaterial({color:0xb1c2b4,transparent:true,opacity:.15,depthWrite:false,roughness:.2,side:THREE.DoubleSide}),
    privacy:new THREE.MeshStandardMaterial({color:0xd4dfcc,transparent:true,opacity:.68,depthWrite:false,roughness:.8,side:THREE.DoubleSide}),
    apple:new THREE.MeshStandardMaterial({color:0x8d9c49,roughness:.8}),carrot:new THREE.MeshStandardMaterial({color:0xb67e41,roughness:.85}),
  };
  const batches=new Map<string,PavilionPart[]>();for(const p of pavilionParts()){const key=`${p.finish}/${p.surface??p.shape??'box'}`;if(!batches.has(key))batches.set(key,[]);batches.get(key)!.push(p);}
  const geometries={box:new THREE.BoxGeometry(1,1,1),sphere:new THREE.SphereGeometry(.5,10,7),cylinder:new THREE.CylinderGeometry(.5,.5,1,10),'without-top':pavilionRoofGeometry('without-top'),coping:pavilionRoofGeometry('coping')},dummy=new THREE.Object3D();
  for(const [key,parts]of batches){const mesh=new THREE.InstancedMesh(geometries[parts[0].surface??parts[0].shape??'box'],materials[parts[0].finish],parts.length);mesh.name=`Pawilon / ${key}`;parts.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx??0,0,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=!['clear','privacy'].includes(parts[0].finish);mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);}
  if(withSigns){
    const signs=[{id:'clinic',label:'PRZYCHODNIA POZ',x:-16,width:13.2,y:3.23,color:'#537c89'},{id:'club',label:'KLUB OSIEDLOWY SŁONECZNY',x:-16,width:13.2,y:6.83,color:'#537c89'},...PAVILION.units.map(u=>({id:u.id,label:u.label,x:u.x,width:4.95,y:3.23,color:u.id==='pharmacy'?'#386958':u.id==='toys'?'#a37359':u.id==='milkbar'||u.id==='kiosk'?'#537c89':'#66765b'}))];
    for(const s of signs){const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=Math.round(1536*.36/s.width);const ctx=canvas.getContext('2d')!;ctx.fillStyle=s.color;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff0cc';ctx.font=`600 ${Math.floor(canvas.height*.68)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.label,768,canvas.height*.53,1450);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(s.width,s.width*canvas.height/canvas.width),new THREE.MeshStandardMaterial({map,roughness:.85}));sign.name=`Pawilon / szyld ${s.id}`;sign.position.set(s.x,s.y,4.198);group.add(sign);}
  }
  // A green pharmacy cross, not the protected red-cross emblem.
  const pharmacy=PAVILION.units[0];for(const [w,h]of [[.55,.18],[.18,.55]]){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,.06),materials.green);mesh.position.set(pharmacy.x+1.8,2.05,4.19);mesh.name='Pawilon / pharmacy cross';group.add(mesh);}
  group.userData.entrances=pavilionEntrances();return group;
}
export function createPavilionStudy(withSigns=true){
  const group=new THREE.Group();group.name='B3 / przychodnia i pawilony';
  const tile=new THREE.Mesh(new RoundedBoxGeometry(64,.6,40,2,.14),new THREE.MeshStandardMaterial({color:0x89974e,roughness:1}));tile.position.y=-.32;tile.receiveShadow=true;group.add(tile);
  for(const p of pavilionPaving()){const mesh=new THREE.Mesh(new THREE.BoxGeometry(p.w,p.h,p.d),getArtMaterials().concrete);mesh.position.set(p.x,p.y,p.z);mesh.name=`Pawilon / ${p.name}`;mesh.receiveShadow=true;group.add(mesh);}
  group.add(createPavilion(withSigns));
  const people=createScalePeople([{x:-20,z:5.2,heading:Math.PI,floorY:.12},{x:-17,z:5,heading:0,floorY:3.72},{x:7.8,z:7,heading:Math.PI/2,floorY:.12},{x:-12.3,z:.1,heading:0,floorY:.12}]);people.name='Pawilon / people';group.add(people);
  const greenery=createGreenery({trees:[{x:-29.9,z:16,h:6.8,r:1.4},{x:29,z:7,h:7,r:1.6},{x:13,z:17,h:6.3,r:1.4},{x:-5,z:17,h:6.1,r:1.5}],clusters:[[-17,17],[22,17],[29,-8]],patchCentres:[],hedges:[],canPlant:(x,z,r)=>z-r>15.3||x-r>27||x+r< -29.5});group.add(greenery.group);
  for(const x of [-9,8]){const seat=new THREE.Mesh(new THREE.BoxGeometry(2.6,.15,.6),getArtMaterials().wood);seat.position.set(x,.63,13);seat.castShadow=true;group.add(seat);for(const dx of [-.95,.95]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.435,.5),getArtMaterials().steel);leg.position.set(x+dx,.3375,13);group.add(leg);}}
  return {group,update(t:number){greenery.update(t);},getBounds(){group.updateMatrixWorld(true);return new THREE.Box3().setFromObject(group);},getStreetView(){return {p:[7.2,3.5,14] as [number,number,number],t:[7.2,1.8,4] as [number,number,number]};},getClinicView(){return {p:[-23,3.2,19] as [number,number,number],t:[-17,1.7,4] as [number,number,number]};},getClubView(){return {p:[-33,10,20] as [number,number,number],t:[-21,4.6,5] as [number,number,number]};}};
}
