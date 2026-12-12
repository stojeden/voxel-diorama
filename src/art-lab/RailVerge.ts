import * as THREE from 'three';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {outsideRelief} from './CityBeyond';

// Broken rows of poplars, rowans and wild grass along the two approaches.
// One mesh so even the scattered seed heads share the trees' shadow pass.
export function railVerge(){
  const {minX,maxX}=SUNNY_QUARTER.bounds;
  const xyz:number[]=[],colors:number[]=[],faces:number[]=[];
  const color=new THREE.Color();
  let state=42832;
  const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const v=(x:number,y:number,z:number,gain=1)=>{
    xyz.push(x,y,z);colors.push(color.r*gain,color.g*gain,color.b*gain);
  };
  const ico=new THREE.IcosahedronGeometry(1),pos=ico.getAttribute('position');
  function tuft(x:number,y:number,z:number,w:number,h:number){
    for(let i=0;i<pos.count;i++){
      faces.push(xyz.length/3);
      v(x+w*pos.getX(i),y+h*pos.getY(i),z+w*pos.getZ(i),.87+.28*pos.getY(i));
    }
  }
  for(const side of [-1,1]){
    const edge=side<0?minX:maxX;
    for(const z0 of [243,269,299]){
      for(let d=z0===243?14:-85;d<165;d+=6+r()*19){
        const x=edge+d*side,z=z0+7*r()-3.5;
        if((z0===269&&d< -32&&d> -68)||r()<.13)continue;
        const y=outsideRelief(x,z,Math.max(d,0));
        const tall=r()<.25,h=tall?9+r()*7:4+r()*5,w=tall?h*.134:h*.38;
        const start=xyz.length/3;
        color.setHex(0x594534);
        for(let i=0;i<5;i++){
          const dx=Math.cos(i*1.257)*h*.021,dz=Math.sin(i*1.257)*h*.021;
          v(x+dx,y-.4,z+dz);v(x+dx*.53,y+h*.68,z+dz*.53);
          const a=start+2*i,b=start+2*((i+1)%5);
          faces.push(a,a+1,b,b,a+1,b+1);
        }
        const red=!tall&&r()<.09;
        const leaf=red?0x994825:r()<.5?0x728634:0x536d39;
        const count=d<90?39:14;
        for(let j=0;j<count;j++){
          const radial=Math.sqrt(j/count),a=j*2.4,spread=radial*(.72+.41*r());
          color.setHex(leaf).multiplyScalar((1.48-.83*radial)+r()*.82);
          const span=w*(count>20?.17+r()*.34:.39+r()*.31);
          tuft(x+Math.sin(a)*w*spread,y+h*(.91-.39*radial*radial+r()*.14),z+Math.cos(a)*w*spread,span,tall?span*2.15:span);
        }
        for(let j=0;j<4;j++){
          color.setHex(j%2?0x788435:0x415831);
          tuft(x+7*r()-3.5,y+.21,z+3*r()-1.5,.47+r()*.74,.28+r()*.68);
        }
      }
    }
    for(let i=0;i<8400;i++){
      const d=r()*194-103,x=edge+side*d,z=260+r()*22;
      if(Math.sin(x*.45+Math.sin(z*1.6))+Math.cos(z*.75+x*.3)<-.65)continue;
      const h=.045+r()*.20,w=.008+h*.045;
      const j=xyz.length/3;
      color.setHex(r()<.26?0xffdd85:0xaeb945).multiplyScalar(.52+r()*.77);
      v(x-w,0,z-w,.51);v(x+w,0,z+w,.57);v(x+.07,h,z,1.92);
      faces.push(j,j+1,j+2);
    }
  }
  ico.dispose();
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}
