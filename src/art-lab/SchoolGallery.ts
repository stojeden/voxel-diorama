import * as THREE from 'three';
import type {Box} from './ServiceDetail';

// The tile panels and children's pictures share one atlas, generated once.
const bays=[19.28,23,31,34.72];
const sizes=[3.14,3.54,3.54,3.14];
export function schoolTrim(box:Box){
  bays.forEach((x,i)=>{
    const w=sizes[i];
    box(x,2.18,-5.956,w+.07,2.48,.104,0x325755);
    for(const s of [-1,1])box(x,2.18+s*1.243,-5.91,w+.12,.064,.175,0xd5bf91);
  });
  // Recessed strip under the canopy and enamel trim around the notice case.
  box(-7,2.984,-5.61,7.19,.049,.12,0x233d40);
  for(const s of [-1,1]){
    box(-10.96+s*1.018,1.765,-7.684,.057,1.48,.109,0x31534e);
    box(-10.96,1.765+s*.715,-7.68,2.088,.062,.121,0xd7b781);
  }
  for(const x of [0,5,10])for(const y of [1.9,5.5,9.1]){
    box(x,y+.944,-7.777,2.85,.067,.38,0xd6c4a0);
    box(x,y-.997,-7.739,2.89,.061,.32,0xc1b499);
  }
}

export function schoolGallery(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d')!;
  const ink='#183f4a',teal='#377778',sun='#efae41',cream='#ffedc5',red='#c65331';
  const poly=(fill:string,...xy:number[])=>{
    c.fillStyle=fill;c.beginPath();
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath();c.fill();
  };
  const disc=(color:string,x:number,y:number,r:number)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const positions:number[]=[],uv:number[]=[],index:number[]=[];
  function panel(x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number,angle=0){
    const first=positions.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=w*(a-.5),dy=h*(b-.5);
      positions.push(x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dy*Math.cos(angle)+dx*Math.sin(angle),z);
      uv.push((u+2+a*(du-4))/1024,1-(v+2+(1-b)*(dv-4))/512);
    }
    index.push(first,first+1,first+2,first,first+2,first+3);
  }
  bays.forEach((x,i)=>{
    c.save();c.translate(i*256,0);c.beginPath();c.rect(0,0,256,192);c.clip();
    if(i>1){c.translate(256,0);c.scale(-1,1);}
    c.fillStyle=i%2?teal:ink;c.fillRect(0,0,256,192);
    disc(i%2?red:sun,126,91,74);
    poly('#52958b',0,108,256,23,256,90,0,173);
    poly(ink,0,178,256,94,256,192,0,192);
    for(let j=0;j<3;j++)poly(j===1?red:sun,0,166+j*10,256,115+j*11,256,118+j*11,0,169+j*10);
    // Relay runners, seen at four points in a stride.
    const knee=[92,122,104,116][i],reach=[57,40,47,63][i];
    poly('#c9c4a1',111,98,133,103,87,143,32,115,41,111,85,123);
    poly(cream,107,94,128,93,185,knee,211,154,196,151,171,knee+14,113,116);
    poly(cream,100,105,139,49,164,54,132,108);
    poly(ink,137,57,99,51,59,80,98,65,123,76);
    poly(cream,147,59,181,78,214,reach,189,94,137,76);
    disc(cream,164,35,13);
    poly(cream,64,78,41,48,44,45,68,74);
    for(let j=0;j<192;j+=6)for(let k=0;k<256;k+=6){
      c.fillStyle='rgba(25,30,29,.37)';c.fillRect(k,j,6,.8);c.fillRect(k,j,.8,6);
      c.fillStyle=Math.sin(j*39+k*7)>.1?'rgba(255,244,218,.12)':'rgba(34,24,16,.12)';
      c.fillRect(k+1,j+1,5,5);
    }
    c.restore();panel(x,2.18,-5.891,sizes[i],2.42,i*256,0,256,192);
  });
  for(let i=0;i<8;i++){
    c.save();c.translate(i*128,192);
    c.fillStyle=[cream,'#bed2c8','#f0c482','#e7d4b8'][i%4];c.fillRect(0,0,128,160);
    disc(i%2?red:sun,30+i*8,36,19);
    poly(teal,5,136,18,101,58,120,119,99,121,145,5,147);
    if(i===2){
      poly(ink,4,125,124,111,118,151,7,152);
      poly(red,12,104,116,97,88,122,37,122);
      poly(cream,25,97,69,28,69,93);
      poly(teal,73,30,106,82,74,93);
    }else if(i===3){
      for(const [x,h] of [[6,74],[44,102],[84,59]]){
        c.fillStyle=x===44?teal:ink;c.fillRect(x,135-h,34,h);
        c.fillStyle=sun;
        for(let j=0;j<h-14;j+=19)for(let k=0;k<2;k++)c.fillRect(x+6+13*k,142-h+j,8,11);
      }
    }else if(i===4){
      poly(red,16,58,51,19,88,48,68,101);
      poly(sun,51,19,88,48,68,101);
      poly(ink,67,98,69,99,77,122,108,136,75,125);
    }else if(i===5){
      for(const [x,y] of [[32,65],[85,87],[67,49]]){
        poly(teal,x,y,x+4,y,x+8,137,x+1,137);
        for(let j=0;j<7;j++)disc(red,x+17*Math.cos(j),y+17*Math.sin(j),10);
        disc(sun,x,y,12);
      }
    }else if(i===6){
      for(const [j,color] of [red,sun,teal,ink].entries()){
        c.beginPath();c.arc(65,110,57-j*11,Math.PI,2*Math.PI);c.lineWidth=11;c.strokeStyle=color;c.stroke();
      }
    }else if(i===7){
      poly(ink,6,92,120,31,53,128);
      poly(red,53,128,120,31,42,94);
      poly(cream,42,94,120,31,13,64);
    }else if(i%2){
      c.fillStyle=red;c.fillRect(39,81,56,48);
      poly(ink,21,89,61,46,109,85);
      c.fillStyle=cream;c.fillRect(51,97,14,15);c.fillRect(75,101,12,28);
    }else{
      poly(ink,64,131,55,72,76,66,72,134);
      for(let j=0;j<6;j++)disc(j%2?teal:'#728446',63+25*Math.cos(j),70+23*Math.sin(j),21);
    }
    c.restore();
  }
  for(const [x,y,n] of [[0,1.9,3],[5,5.5,2],[10,1.9,4],[0,9.1,2],[-7,5.5,4]]){
    for(let i=0;i<n;i++){
      const u=x===-7?(i-1.5)*.875:(i<2?-.96:.28)+i%2*.48;
      panel(x+u,y-.34+.086*Math.sin(i+x),-7.851,.35,.432,128*((x+10+i)%8),192,128,160,.12*Math.sin(i*4+y));
    }
  }
  c.fillStyle='#755039';c.fillRect(0,352,256,160);
  for(let i=0;i<6;i++)c.drawImage(canvas,i*128+2,194,124,156,9+82*(i%3),357+75*Math.floor(i/3),52,66);
  c.fillStyle=cream;c.font='bold 15px sans-serif';c.save();c.translate(237,500);c.rotate(-Math.PI/2);c.fillText('NASZE PRACE',8,0);c.restore();
  panel(-10.96,1.765,-7.675,1.97,1.36,0,352,256,160);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,roughness:.71}));
  mesh.name='School / relay and drawings';mesh.receiveShadow=true;
  return mesh;
}
