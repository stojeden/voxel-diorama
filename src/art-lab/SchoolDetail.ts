import * as THREE from 'three';
import {SCHOOL,schoolParts} from './SchoolStudy';
import type {Box} from './ServiceDetail';

// The original openings own the glass. Add reveals around them, including side walls.
export function schoolDetail(box:Box,renewal=false,gallery=false){
  const bone=0xe6d6ad,teal=0x326462,brick=0xad5838,zinc=0x666456;
  for(const p of schoolParts()){
    if(!p.name.endsWith('-sill'))continue;
    const side=p.w<p.d;
    const sign=side?(p.x<-28?-1:1):(p.z<-20?-1:1);
    const span=(side?p.d:p.w)-.24;
    const height=p.name.startsWith('gym')?1.5:p.name.startsWith('stair')?2.05:1.65;
    const put=(u:number,v:number,t:number,w:number,h:number,d:number,c:number)=>
      box(p.x+(side?sign*t:u),p.y+v,p.z+(side?u:sign*t),side?d:w,h,side?w:d,c);
    for(const s of [-1,1])put(s*(span/2+.065),height/2+.12,.045,.125,height+.2,.21,bone);
    // Seat the transom just proud of the two vertical bars. Flush faces
    // previously shared the same outer plane at each crossing.
    put(0,.12+height*.73,.127,span,.06,.062,teal);
    put(0,.12+height+.083,.046,span+.28,.125,.246,zinc);
    put(0,-.015,.145,span+.33,.075,.088,brick);
    if(p.name.startsWith('gym')||p.name.startsWith('stair'))
      for(const s of [-1,1])put(s*span*.25,.12+height/2,.112,.053,height,.064,teal);
  }
  for(const b of [SCHOOL.main,SCHOOL.wing,SCHOOL.gym]){
    const y=b.h+.32;
    for(const side of [-1,1]){
      if(renewal&&b===SCHOOL.main&&side===1)
        box(-2,y,-7.76,28.63,.115,.16,zinc);
      else if(b!==SCHOOL.wing||side===1)
        box(b.x,y,b.z+side*(b.d/2+.24),b.w+.63,.115,.16,zinc);
      box(b.x+side*(b.w/2+.235),y,b.z,.153,.115,b.d+.31,zinc);
    }
    for(let i=0;i<Math.floor(b.w/9);i++){
      const x=b.x-b.w/2+4.4+i*9;
      box(x,y+.39,b.z,1.31,.78,.88,brick);
      box(x,y+.78,b.z,1.38,.22,.93,0x423e37);
      box(x,y+.94,b.z,1.58,.12,1.08,bone);
    }
  }
  for(const y of [.65,3.54,7.14,10.57]){
    const tint=y<1?brick:y>10?teal:0xd19b63;
    if(y>1)box(-2,y,-7.957,28,.32,.088,tint);
    if(y>1)box(-22,y,8.05,12,.32,.105,tint);
    box(-15.96,y,0,.09,.32,16,tint);
    box(-8,y,-20.05,40,.32,.104,tint);
    box(-28.05,y,-6,.104,.32,28,tint);
  }
  for(const x of [-15.68,-2.16,11.76,17.2,36.8]){
    const gym=x>15,y=gym?3.29:5.45,z=gym?-5.84:-7.77;
    box(x,y,z,.114,2*y,.124,zinc);
    for(let j=1;j<y*2;j+=2.8)box(x,j,z,.16,.08,.157,0x433d32);
  }
  // Blue-green stairwell, projecting porcelain surrounds and a school notice board.
  box(-7,7.38,-7.975,4.27,6.69,.06,teal);
  for(const x of [-9.24,-4.76])box(x,5.42,-7.855,.23,10.74,.34,bone);
  for(const y of [4.23,6.77,7.82,10.38])box(-7,y,-7.828,4.3,.14,.27,bone);
  box(-7,3.12,-5.444,7.28,.25,.13,teal);
  for(const side of [-1,1]){
    box(-7+side*.21,1.22,-7.648,.063,.52,.11,0xdfb865);
    box(-7+side*2.35,2.966,-6.84,1.25,.13,.38,0xffedb5);
  }
  box(-10.96,1.765,-7.89,2.14,1.51,.19,teal);
  box(-10.96,1.765,-7.778,1.97,1.37,.057,0x986842);
  if(!gallery)for(let i=0;i<8;i++){
    const x=-11.66+i%4*.469,y=1.48+Math.floor(i/4)*.59+.043*Math.sin(i*3);
    box(x,y,-7.734,.373,.493,.033,[bone,0xaec9c5,0xf6d893][i%3]);
    for(let j=0;j<3;j++)box(x,y+.105-j*.088,-7.71,j===2?.158:.26,.023,.02,j?zinc:brick);
  }
  // Deep red clinker gymnasium piers and long transoms under the roof.
  for(const x of [17.36,21,25,29,33,36.64])box(x,3.22,-5.882,.405,6.36,.264,brick);
  for(const y of [.56,3.62,5.76,6.38]){
    if(y>1)box(27,y,-5.932,20,.194,.151,teal);
    box(37.074,y,-13,.154,.194,14,teal);
  }
  for(const x of [5.5,32.5]){
    const side=x<19?1:-1;
    for(const s of [-1,1]){
      box(x+side*.054,3.34,13+s*.326,.033,.495,.046,brick);
      box(x+side*.054,3.34+s*.226,13,.033,.045,.693,brick);
      box(x-side*.39,1.11,13+s*1.5,.809,.048,.045,bone);
    }
    box(x+side*.11,3.05,13,.219,.056,.117,brick);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      box(x+side*.31+.194*Math.cos(a),2.88,13+.194*Math.sin(a),.018,.33,.018,bone);
    }
  }
  for(const x of [-12.53,-1.7,2.11,9.3,20,34]){
    const z=x>15?-5.25:-7.22;
    box(x,.302,z,2.16,.5,.75,0xa3957f);
    box(x,.553,z,2.24,.104,.84,bone);
    box(x,.659,z,2.05,.21,.681,0x536331);
    if(gallery){
      // Alternating geraniums and marigolds, bundled with the existing trim.
      box(x,.731,z,2.095,.055,.7,0x443928);
      for(let j=0;j<26;j++){
        const a=j*2.4+x,u=x-.94+j*.075,v=z+.21*Math.sin(a);
        const h=.14+.127*(.5+.5*Math.cos(a*4));
        box(u,.743+h/2,v,.022,h,.021,0x41512a);
        for(let k=0;k<3;k++){
          const b=a+k*2.1;
          box(u+.068*Math.cos(b),.798+.026*k,v+.068*Math.sin(b),.185,.052,.109,[0x485c24,0x6a8134,0x829344][k],-b);
        }
        const color=j%5===0?0xf4d899:x>5?0xda5529:0xe79124;
        for(let k=0;k<3;k++)box(u,.741+h+.016*k,v,.153-.026*k,.039,.083,color,a+k);
      }
      continue;
    }
    for(let j=0;j<14;j++){
      const u=x-.93+j*.142,v=z+.21*Math.sin(j*2);
      box(u,.79,v,.159,.24,.188,0x77873d,j);
      box(u,.895+Math.cos(j)*.08,v,.135,.142,.144,j%3?0xe96027:0xf9b735,j);
    }
  }
}

// A school mosaic of folded paper birds. Render once, with mipmaps for distant views.
export function schoolMosaic(){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=1024;
  const c=canvas.getContext('2d')!;
  c.fillStyle='#336769';c.fillRect(0,0,384,1024);
  const polygon=(color:string,...points:number[])=>{
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  };
  c.fillStyle='#ec9836';c.beginPath();c.arc(215,195,136,0,Math.PI*2);c.fill();
  polygon('#225260',0,233,355,511,0,624);
  polygon('#64a59b',0,702,384,412,384,868);
  polygon('#cd5731',0,1024,0,711,384,932,384,1024);
  polygon('#e6ad47',0,1024,384,786,384,1024);
  for(const [x,y,s] of [[39,305,.96],[335,532,-.77],[45,755,.59]]){
    c.save();c.translate(x,y);c.scale(s,Math.abs(s));
    polygon('#fff1ca',0,0,320,-102,139,52);
    polygon('#bc6836',139,52,320,-102,102,106);
    polygon('#ffdc94',102,106,320,-102,195,83);
    c.restore();
  }
  for(let i=0;i<384;i+=8)for(let j=0;j<1024;j+=8){
    c.fillStyle='rgba(25,36,32,.34)';c.fillRect(i,j,8,1);c.fillRect(i,j,1,8);
    c.fillStyle=Math.sin(i*41+j*13)>.05?'rgba(255,235,176,.085)':'rgba(30,26,47,.09)';
    c.fillRect(i+1,j+1,7,7);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(3.14,8.96),new THREE.MeshStandardMaterial({map,roughness:.65}));
  panel.name='School / paper birds';panel.position.set(-14.21,5.64,-7.896);panel.receiveShadow=true;
  return panel;
}
