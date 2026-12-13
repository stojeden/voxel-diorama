import * as THREE from 'three';
import type {QuarterPose} from './QuarterLayout';

type Point=[number,number,number];
const ivory=0xf3e7c2, steel=0xbcb9ab, rubber=0x262727, dark=0x35383a;
const palette=[0x88a4aa,0xd7b879,0xa54a34,0x75876a,0xd1c9ad,0xb65737,0x527581,0x923e35,0xd9d3ba];

// Build two reusable indexed models. The enamel takes an instance tint,
// while chrome, rubber, lights and shaded glazing retain their own colours.
function coachwork(hatch:boolean){
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
  const tint=new THREE.Color();
  function quad(a:Point,b:Point,c:Point,d:Point,base:number,top=base){
    const i=vertices.length/3;
    vertices.push(...a,...b,...c,...d);
    for(const paint of [base,base,top,top]){
      tint.setHex(paint);colors.push(tint.r,tint.g,tint.b);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices.slice());g.computeVertexNormals();
    vertices.length=colors.length=indices.length=0;
    return g;
  }
  // Horizontal sections, clockwise viewed from below. Nose points toward +Z.
  function ring(y:number,w:number,back:number,front:number,cut=.09):Point[]{
    return [[-w+cut,y,front],[w-cut,y,front],[w,y,front-cut],[w,y,back+cut],
      [w-cut,y,back],[-w+cut,y,back],[-w,y,back+cut],[-w,y,front-cut]];
  }
  function join(a:Point[],b:Point[],paint:number,top=paint){
    for(let i=0;i<a.length;i++){
      const n=(i+1)%a.length;
      quad(a[i],a[n],b[n],b[i],paint,top);
    }
  }
  function cap(r:Point[],paint:number){
    quad(r[0],r[1],r[4],r[5],paint);
    quad(r[1],r[2],r[3],r[4],paint);
    quad(r[5],r[6],r[7],r[0],paint);
  }
  const tail=hatch?-1.98:-2.1,nose=hatch?1.98:2.1;
  const roofBack=hatch?-1.42:-.94,roofFront=hatch?.56:.69;
  const rear=hatch?-1.87:-1.55,front=1.21,high=hatch?1.41:1.35;
  const sill=ring(.32,.79,tail+.07,nose-.07),waist=ring(.7,.873,tail,nose);
  const lip=ring(.84,.848,tail,nose-.025),deck=ring(.89,.811,tail+.05,nose-.093);
  join(sill,waist,0xbababa,0xffffff);join(waist,lip,0xffffff);join(lip,deck,0xffffff);cap(deck,0xffffff);
  const roof=ring(high,.706,roofBack,roofFront),crown=ring(high+.065,.65,roofBack+.06,roofFront-.06);
  join(roof,crown,0xffffff);cap(crown,0xffffff);
  // A, B and rear pillars follow the rake of the windows.
  for(const s of [-1,1]){
    const pillar=(z0:number,z1:number,width:number)=>{
      const x=s*.817,u=s*.714;
      quad([x,.89,z0],[x,.89,z0-s*width],[u,high,z1-s*width],[u,high,z1],0xffffff);
    };
    pillar(front-.075+(s<0?-.065:0),roofFront-.075+(s<0?-.065:0),.065);
    pillar(rear+.09+(s>0?.15:0),roofBack+.09+(s>0?.15:0),.15);
  }
  const body=finish();

  function box(x:number,y:number,z:number,w:number,h:number,d:number,paint:number){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,p=z-d/2,q=z+d/2;
    const ringAt=(v:number):Point[]=>[[a,v,q],[b,v,q],[b,v,p],[a,v,p]];
    join(ringAt(l),ringAt(t),paint);
    quad([a,t,q],[b,t,q],[b,t,p],[a,t,p],paint);
    quad([a,l,p],[b,l,p],[b,l,q],[a,l,q],paint);
  }
  join(ring(.888,.812,rear,front),roof,0x26373a,0x76959e);
  for(const s of [-1,1]){
    const x=s*.816,u=s*.71;
    quad([x,.89,-.11],[x,.89,-.11-s*.065],[u,high,-.11-s*.065],[u,high,-.11],rubber);
    box(.856*s,.825,(front+rear)/2,.024,.032,front-rear,steel);
    box(.868*s,.602,0,.027,.049,3.8,rubber);
    box(.859*s,.75,.035,.038,.047,.18,steel);
    if(!hatch)box(.859*s,.75,-.995,.038,.047,.18,steel);
    box(.858*s,.978,.889,.184,.102,.127,dark);
    box(.902*s,.982,.82,.087,.076,.018,steel);
    box(.761*s,.918,.889,.065,.11,.061,dark);
    const end=s>0?nose:tail;
    box(0,.437,end+s*.024,1.71,.122,.11,dark);
    box(0,.461,end+s*.08,1.55,.038,.013,steel);
    box(0,.426,end+s*.091,.42,.109,.016,0x22252a);
    box(0,.426,end+s*.101,.32,.034,.009,ivory);
    box(.61*s,.664,tail-.011,.36,.158,.046,0xac3320);
    box(.733*s,.681,tail-.037,.11,.09,.015,0xf19333);
    box(.59*s,.664,nose+.008,.285,.175,.038,ivory);
    box(.773*s,.656,nose+.005,.073,.118,.026,0xf1a037);
  }
  box(0,.65,nose+.012,.862,.194,.028,rubber);
  for(const y of [.598,.651,.704])box(0,y,nose+.03,.8,.014,.017,steel);
  box(0,.651,nose+.042,.078,.099,.01,ivory);
  box(0,.324,0,1.53,.145,3.67,rubber);
  // Keep the original wheel centres, contact height and 1.90 m width.
  for(const side of [-1,1])for(const z of [-1.35,1.35]){
    function point(i:number,r:number,x:number):Point{
      const a=i*Math.PI/6*side;
      return [side*x,.36+r*Math.cos(a),z+r*Math.sin(a)];
    }
    for(let i=0;i<12;i++){
      const band=(r:number,x:number,t:number,u:number,col:number)=>
        quad(point(i,r,x),point(i+1,r,x),point(i+1,t,u),point(i,t,u),col);
      band(.31,.77,.31,.932,rubber);
      band(.31,.932,.277,.95,0x202126);
      band(.277,.95,.184,.95,rubber);
      band(.184,.95,.151,.943,steel);
      band(.151,.943,.111,.943,dark);
      band(.111,.943,.0,.95,0xd3cbb6);
    }
  }
  return {body,detail:finish()};
}

export function estateCars(cars:readonly QuarterPose[]):THREE.Group{
  const group=new THREE.Group();group.name='Słoneczne / parked cars';
  const m=new THREE.Matrix4(),color=new THREE.Color();
  for(const hatch of [false,true]){
    const parked=cars.map((slot,i)=>({slot,i})).filter(({i})=>(i%5===1||i%5===3)===hatch);
    if(!parked.length)continue;
    const {body,detail}=coachwork(hatch);
    for(const geometry of [body,detail]){
      const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:geometry===body?.46:.59,metalness:.12});
      const mesh=new THREE.InstancedMesh(geometry,material,parked.length);
      mesh.name=(hatch?'Hatchback':'Sedan')+(geometry===body?' / paint':' / fittings');
      parked.forEach(({slot,i},j)=>{
        mesh.setMatrixAt(j,m.makeRotationY(slot.rotation).setPosition(slot.x,0,slot.z));
        if(geometry===body)mesh.setColorAt(j,color.setHex(palette[i%palette.length]));
      });
      mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
    }
  }
  return group;
}
