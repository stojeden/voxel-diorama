import * as THREE from 'three';
import {RAIL} from './RailStudy';

type Point=[number,number,number];
type Project=(u:number,y:number,d:number)=>Point;
const {train,track}=RAIL;
const end=train.carLength/2,side=train.width/2;
const navy=0x164264,ochre=0xf2ab32,ivory=0xffe6af,ink=0x192528,zinc=0x91968e,steel=0x465152;

// One indexed shell and one reflective window batch, shared by both driving cars.
class Panels {
  xyz:number[]=[]; rgb:number[]=[]; indices:number[]=[];
  color=new THREE.Color();
  face(points:Point[],tint:number,top=tint){
    const base=this.xyz.length/3;
    for(const [x,y,z] of points){
      this.xyz.push(x,y,z);
      const c=this.color.setHex(y>points[0][1]?top:tint);
      this.rgb.push(c.r,c.g,c.b);
    }
    for(let i=2;i<points.length;i++)this.indices.push(base,base+i-1,base+i);
  }
  finish(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
    geo.setIndex(this.indices);geo.computeVertexNormals();
    return geo;
  }
}

function carriage(){
  const body=new Panels(),glass=new Panels(),lights=new Panels();
  // Horizontal sections carry the livery continuously around the curved cab.
  function ring(y:number,w:number,x:number):Point[]{
    const r=Math.min(w*.5,.405);
    return [[-end,y,w],[x-r,y,w],[x-.5*r,y,w-.134*r],[x-.134*r,y,w-.5*r],[x,y,w-r],
      [x,y,r-w],[x-.134*r,y,.5*r-w],[x-.5*r,y,.134*r-w],[x-r,y,-w],[-end,y,-w]];
  }
  let prev=ring(.69,1.3,end-.09);
  body.face([...prev].reverse(),ink);
  for(const [y,w,x,color] of [
    [.78,side,end-.04,ink],[1.3,side,end,navy],[1.365,side,end,ivory],
    [1.71,side,end,ochre],[1.754,side,end,navy],[2.91,side,end,ochre],
    [3.02,side,end-.018,ochre],[3.094,side+.013,end-.024,navy],
    [3.18,1.38,end-.045,steel],[3.37,1.24,end-.11,0x939b95],
    [3.51,.99,end-.19,0xa9aea0],[3.59,.66,end-.32,0xc0c1ae],[3.63,.32,end-.42,0xc7c8b6],
  ]){
    const next=ring(y,w,x);
    for(let i=0;i<prev.length;i++){
      const j=(i+1)%prev.length;
      body.face([prev[i],prev[j],next[j],next[i]],color);
    }
    prev=next;
  }
  body.face(prev,0xc7c8b6);

  // Local u is screen-right when looking squarely at a panel, d points out.
  const cab:Project=(u,y,d)=>[end+d,y,-u];
  function rect(p:Project,u:number,y:number,d:number,w:number,h:number,c:number,depth=0){
    const a=u-w/2,b=u+w/2,l=y-h/2,t=y+h/2;
    const face=(z:number)=>[p(a,l,z),p(b,l,z),p(b,t,z),p(a,t,z)];
    const front=face(d);body.face(front,c);
    if(depth){
      const back=face(d-depth);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        body.face([back[i],back[j],front[j],front[i]],c);
      }
      body.face(back.reverse(),c);
    }
  }
  function window(p:Project,u:number,y:number,d:number,w:number,h:number,trim:number){
    const border=(depth:number,inset:number)=>{
      const a=w/2-inset,b=h/2-inset,r=trim*1.1;
      return [[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]]
        .map(([x,v])=>p(u+x,y+v,depth));
    };
    body.face(border(d,0),ink);
    glass.face(border(d+.009,trim),0x1d343a,0x83a6a6);
  }
  function disc(u:number,y:number,d:number,r:number,c:number,depth=0,batch=body){
    const edge=(z:number)=>Array.from({length:16},(_,i)=>cab(u+Math.cos(i*Math.PI/8)*r,y+Math.sin(i*Math.PI/8)*r,z));
    const front=edge(d);
    batch.face(front,c);
    if(depth){
      const back=edge(d-depth);
      for(let i=0;i<16;i++){
        const j=(i+1)%16;
        body.face([back[i],back[j],front[j],front[i]],c);
      }
    }
  }

  // Gangway, buffer beam and automatic coupling.
  rect(cab,0,1.85,-2*end+.01,1.79,2.1,ink,Math.abs(train.carCenters[0])-end+.01);
  rect(cab,0,.62,-.09,2.48,.21,ink,train.carLength-.18);
  rect(cab,0,.66,.42,.24,.21,steel,.56);
  rect(cab,0,.66,.49,.33,.27,ink,.1);
  rect(cab,0,.73,.507,.18,.045,zinc);
  for(const s of [-1,1]){
    const flank:Project=(u,y,d)=>[s*u,y,s*(side+d)];
    const strip=(x:number,y:number,d:number,w:number,h:number,c:number,depth=0)=>rect(flank,s*x,y,d,w,h,c,depth);
    for(const [x,n,w] of [[-5.56,3,1.32],[0,3,1.32],[4.69,2,1.13],[6.68,1,.95]]){
      for(let i=0;i<n;i++){
        const at=x+(i-(n-1)/2)*(w+.086);
        window(flank,s*at,2.32,.014,w,.951,.062);
        strip(at,2.532,.035,w-.075,.047,zinc);
        strip(at,1.824,.033,w-.046,.029,ivory);
      }
    }
    strip(6.035,1.905,.012,.033,2.17,navy);
    strip(6.155,1.535,.039,.037,.365,ivory,.042);
    for(const x of train.doorOffsets){
      strip(x,1.806,.015,train.doorWidth+.108,2.125,ink);
      for(const q of [-1,1]){
        const mid=x+q*train.doorWidth/4;
        strip(mid,1.805,.024,.565,2.06,0x29665c);
        window(flank,s*mid,2.254,.033,.465,.996,.041);
        strip(x+q*.087,1.507,.057,.032,.285,ivory,.035);
        strip(mid,1.015,.035,.54,.07,ivory);
      }
      strip(x,.77,.073,1.27,.064,zinc,.093);
      strip(x,2.892,.065,1.37,.095,steel,.08);
    }
    for(const x of train.axleOffsets){
      strip(x,.499,-.367,1.81,.238,ink,.31);
      for(const q of [-1,1]){
        strip(x+q*.48,.521,-.288,.265,.233,zinc,.093);
        strip(x+q*.48,.521,-.27,.15,.13,steel);
        for(let i=0;i<3;i++)strip(x+q*.21,.466+i*.063,-.319,.15,.029,zinc);
      }
      for(let i=0;i<5;i++)strip(x-.424+i*.212,2.947,.017,.155,.076,ink);
    }
    strip(0,.468,-.365,3.546,.31,steel,.625);
    for(const x of [-5.525,0,5.324])for(const y of [.91,1.04,1.17])
      strip(x,y,.008,x===0?4.235:3.774,.032,0x416580);

    // Rubber surrounds, parked wipers and winged enamel crest.
    window(cab,s*.517,2.326,.024,.984,.976,.069);
    const blade:Project=(u,y,d)=>cab(s*.517+u,y+.54*u,d);
    rect(blade,0,2.209,.057,.697,.033,ink);
    const arm=[cab(s*.258,1.846,.052),cab(s*.297,1.846,.052),cab(s*.54,2.23,.052),cab(s*.506,2.23,.052)];
    body.face(s>0?arm:arm.reverse(),ink);
    for(let i=0;i<3;i++)rect(cab,s*(.405-.031*i),1.63-.081*i,.028,.53-i*.078,.045,0x983925);
    disc(s*.765,.795,.252,.119,steel,.329);
    disc(s*.765,.795,.31,.167,ink,.06);
    disc(s*.765,.795,.314,.133,steel);
    disc(s*.94,1.553,.048,.083,ink,.054);
    disc(s*.94,1.553,.056,.055,0xe64226);
  }
  disc(0,1.554,.05,.156,ivory,.054);
  disc(0,1.554,.057,.126,navy);
  rect(cab,0,1.554,.064,.148,.038,ivory);
  rect(cab,0,2.994,.055,1.382,.289,ink,.091);
  for(const [u,y,r] of [[-.805,1.132,.203],[.805,1.132,.203],[0,3.347,.186]]){
    disc(u,y,.088,r+.02,ink,y>3?.363:.125);
    disc(u,y,.119,r,zinc,.032);
    disc(u,y,.126,r*.817,ink);
    disc(u,y,.13,r*.673,0xffdb94,0,lights);
    disc(u-.018,y+.028,.134,r*.382,0xfff8d7,0,lights);
  }
  for(const x of [-4.6,-2.3,2.3,4.6]){
    rect(cab,0,3.682,x-end+.47,1.19,.208,steel,.94);
    rect(cab,0,3.798,x-end+.503,1.262,.065,zinc,1.006);
  }
  return {body,glass,lights};
}

function markings(group:THREE.Object3D,painted:boolean){
  // One small atlas for the roller blinds and the faded spray paint.
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
  const ctx=canvas.getContext('2d')!;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ffedbe';ctx.font='bold 92px sans-serif';ctx.fillText('CENTRUM',384,65,688);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  if(painted){
    const art=new Image();
    art.onload=()=>{
      ctx.drawImage(art,0,129,768,126);
      map.needsUpdate=true;
    };
    art.src=new URL('./rosa.webp',import.meta.url).href;
  }else{
  ctx.lineJoin='round';ctx.font='italic 1000 134px sans-serif';
  let seed=74;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const paints=['#ff815e','#f2ca65','#75c7b1','#dc8bb1'];
  for(let i=0;i<122;i++){
    ctx.fillStyle=paints[i%4];ctx.globalAlpha=.46;
    ctx.beginPath();ctx.arc(90+rand()*588,143+rand()*100,1+rand()*5,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=.92;
  for(let pass=0;pass<3;pass++)for(let i=0;i<4;i++){
    ctx.save();ctx.translate(205+i*119,195+[2,-4,5,-2][i]);ctx.scale(1.37,.85);
    ctx.rotate([-.101,.082,-.08,.12][i]);
    ctx.strokeStyle=['#ece4bf','#272737','#271b3a'][pass];ctx.lineWidth=[22,14,7][pass];
    ctx.strokeText('ROSA'[i],0,0);
    if(pass===2){ctx.fillStyle=paints[i];ctx.fillText('ROSA'[i],0,0);}
    ctx.restore();
  }
  ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=.42;
  for(let i=0;i<950;i++)ctx.fillRect(rand()*768,130+rand()*126,rand()*8,rand()*3);
  }
  const xyz:number[]=[],uv:number[]=[],idx:number[]=[];
  function label(p:Project,w:number,h:number,v:number){
    const a=xyz.length/3;
    xyz.push(...p(-w,-h,0),...p(w,-h,0),...p(w,h,0),...p(-w,h,0));
    uv.push(0,v,1,v,1,v+.5,0,v+.5);
    idx.push(a,a+1,a+2,a,a+2,a+3);
  }
  for(const x of train.carCenters){
    const s=Math.sign(x);
    label((u,y)=>[x+s*(end+.064),2.994+y,track.z-s*u],.641,.112,.5);
  }
  label((u,y)=>[train.carCenters[0]-u,1.248+y,track.z-side-.019],2.13,.436,0);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const labels=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.8}));
  labels.name='Rail / CENTRUM · ROSA';labels.receiveShadow=true;group.add(labels);
}

export function upgradeTrain(station:THREE.Object3D,withSigns:boolean,painted=false){
  const group=station.getObjectByName('Rail / kolejka miejska — wzorzec statyczny');
  if(!group||group.getObjectByName('Rail / EZT'))return;
  const original=group.getObjectByName('Rail / glass') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
  const glazing=original.material.clone();
  glazing.onBeforeCompile=original.material.onBeforeCompile;
  glazing.customProgramCacheKey=original.material.customProgramCacheKey;
  glazing.color.setHex(0xffffff);glazing.vertexColors=true;
  const rods=group.children.filter((o):o is THREE.Mesh<THREE.CylinderGeometry>=>o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&o.geometry instanceof THREE.CylinderGeometry);
  const pantographs=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),rods[0].material,rods.length);
  rods.forEach((rod,i)=>{
    const {radiusTop:r,height}=rod.geometry.parameters;
    pantographs.setMatrixAt(i,new THREE.Matrix4().compose(rod.position,rod.quaternion,new THREE.Vector3(r,height,r)));
  });
  const wheel=group.getObjectByName('Rail / wheels')!;
  group.clear();group.add(wheel,pantographs);pantographs.castShadow=true;
  pantographs.name='Rail / pantographs';
  function pair(name:string,panels:Panels,material:THREE.Material,shadow=false){
    const cars=new THREE.InstancedMesh(panels.finish(),material,train.carCenters.length);
    train.carCenters.forEach((x,i)=>cars.setMatrixAt(i,new THREE.Matrix4().makeRotationY(x<0?Math.PI:0).setPosition(x,0,track.z)));
    cars.name=name;cars.castShadow=shadow;cars.receiveShadow=true;group!.add(cars);
  }
  const {body,glass,lights}=carriage();
  pair('Rail / EZT',body,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.08}),true);
  pair('Rail / glass',glass,glazing);
  pair('Rail / headlights',lights,new THREE.MeshBasicMaterial({vertexColors:true}));
  if(withSigns)markings(group,painted);
}
