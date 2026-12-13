import {HEATING} from './HeatingStudy';
import type {Box} from './ServiceDetail';

/** Local to the original heating plant. The stack mouth and smoke stay unobstructed. */
export function heatingDetail(box:Box){
  const iron=0x42494a,rust=0xa84b2a,zinc=0x918777,cream=0xe5cc99,ochre=0xe8a433,blue=0x376567;
  // Tangential plates on the outside of an existing cylinder.
  function band(x:number,y:number,z:number,r:number,h:number,d:number,tint:number,count=16){
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count;
      box(x+r*Math.sin(a),y,z+r*Math.cos(a),2*r*Math.tan(Math.PI/count),h,d,tint,a);
    }
  }

  const c=HEATING.chimney;
  function radius(y:number){return c.bottomRadius+(c.topRadius-c.bottomRadius)*(y-HEATING.groundY)/(c.height-HEATING.groundY);}
  for(const y of [17,32]){
    const r=radius(y)+.83;
    band(c.x,y,c.z,r-.43,.176,.96,iron);
    band(c.x,y+.97,c.z,r,.087,.078,ochre);
    band(c.x,y+.49,c.z,r,.045,.045,iron);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      box(c.x+r*Math.sin(a),y+.51,c.z+r*Math.cos(a),.068,1,.068,iron,a);
    }
  }
  // Slim access ladder on the south face; brackets grow with the taper.
  const rail=c.z+c.bottomRadius+.19;
  for(const s of [-1,1])box(c.x+s*.31,18,rail,.078,33,.089,iron);
  for(let i=0;i<80;i++)box(c.x,1.66+i*.409,rail,.616,.047,.049,zinc);
  for(let y=2;y<35;y+=4){
    const wall=c.z+radius(y)-.08;
    box(c.x,y,(rail+wall)/2,.72,.093,rail-wall,iron);
  }
  band(c.x,45.55,c.z,radius(45.55),.26,.089,iron);
  // Pressed steel transoms, overhanging drip caps and brick pilasters.
  for(const side of [-1,1]){
    for(const x of [-22,-16,-10,-4,3]){
      for(const y of [8.44,9.81])box(x,y,-12+side*10.198,4.14,.085,.081,iron);
      box(x,6.901,-12+side*10.141,4.55,.155,.38,zinc);
      box(x,11.31,-12+side*10.12,4.55,.148,.352,cream);
    }
    for(const z of [-18,-12,-6]){
      for(const y of [8.44,9.81])box(-8+side*17.198,y,z,.081,.085,4.14,iron);
      box(-8+side*17.141,6.901,z,.38,.155,4.55,zinc);
      box(-8+side*17.12,11.31,z,.352,.148,4.55,cream);
    }
    for(const z of [-21.62,-9,-3]){
      box(-8+side*17.1,6.51,z,.226,12.925,.41,rust);
    }
    // The west end has a flue at z=-15.
    if(side>0)box(9.1,6.51,-15,.226,12.925,.41,rust);
    for(const [y,h,colour] of [[6.33,.35,rust],[12.52,.38,blue],[13.31,.13,cream]]){
      box(-8,y,-12+side*10.205,34.49,h,.147,colour);
      box(-8+side*17.2,y,-12,.144,h,20.23,colour);
    }
    box(-8,14.93,-12+side*3.186,28.5,.111,.16,iron);
    for(const x of [-20,-16,-12,-8,-4,0,4])box(x,14,-12+side*3.104,.065,.982,.106,iron);
  }
  for(const x of [-24.7,-19,-13,-7,-.5,7.5]){
    const foot=x<-5?4.7:.04;
    box(x,(13+foot)/2,-1.728,.18,13-foot,.098,rust);
    box(x,6.35,-1.67,.37,.45,.08,cream);
  }
  // Slotted roof exhaust housings, with a second skin on each cap.
  for(const x of [-18,-8,2]){
    box(x,15.43,-12,2.1,1.04,1.76,blue);
    box(x,16.18,-12,1.94,.46,1.64,iron);
    for(const y of [16.05,16.23])box(x,y,-12,2.18,.055,1.91,zinc);
    box(x,16.5,-12,2.43,.18,2,rust);
  }
  for(const s of [-1,1]){
    box(3+s*2.47,2.75,-1.847,.31,5.42,.303,iron);
    box(3+s*.21,1.64,-1.741,.074,.53,.106,cream);
    for(let i=0;i<5;i++)box(3+s*2.47,.36+i*.51,-1.681,.317,.255,.063,ochre);
  }
  box(3,5.674,1.139,6.03,.244,.114,ochre);
  box(3,2.64,-1.78,.094,5.16,.071,iron);
  for(const x of [-22,-12,-8]){
    box(x,2.45,8.209,.067,1.52,.074,blue);
    box(x,2.811,8.219,2.15,.067,.081,blue);
    box(x,1.563,8.164,2.57,.14,.369,rust);
  }
  box(-15,4.365,8.113,20.2,.197,.26,blue);
  box(-17,3.126,9.827,4.15,.235,.127,rust);
  for(const x of [-24.65,-19.35,-14.5,-5.43])box(x,2.17,8.093,.218,4.25,.211,blue);
  // Two painted tanks, roof inspection covers and bands anchored to the shells.
  for(const x of [18,25]){
    for(const y of [2.28,5.1])band(x,y,-14,1.809,.166,.057,ochre,12);
    box(x,6.02,-14,1.02,.22,.85,iron);
    box(x,6.145,-14,1.15,.083,.941,rust);
    for(const s of [-1,1])box(x+s*.39,3.53,-12.207,.53,.92,.17,blue);
  }
  for(const x of [18,22,26]){
    box(x,1.61,-7.8,1.75,.15,1.55,rust);
    for(let i=0;i<5;i++)box(x-.51+i*.255,.979,-7.013,.115,.674,.109,iron);
  }
  for(const x of [10.1,13.3,15.14])box(x,3,-14,.152,.696,.696,ochre);
  for(const x of [15.45,19.18,23.5])box(x,3,-19,.152,.696,.696,ochre);
  for(const z of [-16.21,-17.4])box(14,3,z,.696,.696,.152,rust);
}
