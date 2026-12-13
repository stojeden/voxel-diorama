import {TRANSIT,transitBusDoors} from './TransitStudy';
import type {Box} from './ServiceDetail';

const red=0xb33923,ivory=0xffe8b5,black=0x232e32,steel=0x889390;
export function busDetail(box:Box){
  const z=TRANSIT.bus.z;
  const [rear,front]=transitBusDoors();
  const face=(y:number,u:number,t:number,w:number,h:number,d:number,c:number)=>box(4+t,y,z+u,d,h,w,c);
  face(.399,0,.068,2.34,.192,.155,black);
  face(.477,0,.155,2.29,.041,.018,steel);
  face(.954,0,.019,2.284,.874,.053,red);
  face(1.426,0,.027,2.315,.068,.071,ivory);
  face(2.684,0,.024,1.74,.34,.058,black);
  face(1.99,0,.056,.053,.971,.037,black);
  for(const k of [-1,1]){
    face(.933,k*.851,.075,.416,.316,.088,black);
    face(.943,k*.8,.133,.216,.209,.057,ivory);
    face(.943,k*1.011,.133,.123,.209,.055,0xff9834);
    face(2.7,k*.991,.047,.171,.089,.056,0xee8f2f);
    box(3.825,2.357,z+k*1.264,.122,.057,.379,black);
    box(3.825,2.221,z+k*1.419,.121,.319,.117,black);
  }
  for(let j=0;j<5;j++)face(.72+j*.114,0,.069,1.15,.06,.044,black);
  face(.412,0,.157,.531,.133,.025,ivory);
  for(const s of [-1,1]){
    const spans=s<0?[[-4,4]]:[[-4,rear.x-rear.width/2],[rear.x+rear.width/2,front.x-front.width/2],[front.x+front.width/2,4]];
    for(const [a,b] of spans){
      const x=(a+b)/2,w=b-a;
      box(x,.934,z+s*1.158,w,.895,.028,red);
      box(x,1.421,z+s*1.176,w,.057,.029,ivory);
      box(x,.514,z+s*1.178,w,.051,.035,black);
      box(x,2.216,z+s*1.188,w,.039,.037,black);
      const n=Math.max(1,Math.round(w/1.26));
      for(let j=1;j<n;j++)box(a+j*w/n,1.935,z+s*1.189,.071,.98,.04,black);
    }
    box(0,.29,z+s*1.155,7.995,.27,.034,ivory);
    for(let i=0;i<5;i++)box(-3.59,.77+i*.108,z+s*1.18,.51,.039,.037,black);
    box(0,2.79,z+s*1.156,8,.068,.052,red);
    box(s*1.77,3.031,z,1.23,.131,1.32,steel);
    for(let i=-3;i<=3;i++)box(s*1.77+i*.148,3.107,z,.063,.029,1.14,black);
  }
}
export function shelterDetail(box:Box){
  for(const s of [-1,1]){
    box(s*3.379,2.834,4.918,.084,.257,3.215,red);
    box(s*1.52,1.434,6.169,.065,2.364,.086,black);
    for(const z of [3.55,6.15])box(s*3.15,.416,z,.197,.475,.196,black);
  }
  box(0,2.85,6.52,6.83,.264,.098,0x34604d);
  box(0,2.738,6.577,6.85,.042,.043,ivory);
  for(let i=-7;i<=7;i++)box(i*.432,2.986,4.9,.05,.064,3.15,steel);
  for(const y of [1.32,1.41])box(0,y,6.185,6.3,.048,.042,ivory);
  for(let j=0;j<5;j++)box(-1.875+j*.375,1.682,6.198,.214,.37,.025,j===1?red:ivory);
}
