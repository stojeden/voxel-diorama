import {RAIL} from './RailStudy';
import type {Box} from './ServiceDetail';

// The platform and the two static carriages share the station's local frame.
export function railDetail(box:Box,stationOnly=false){
  const ink=0x293837,blue=0x235671,cream=0xffe6ac,amber=0xe6a638;
  const red=0xad462d,zinc=0x81877e,green=0x296251;
  const {train,track}=RAIL;
  const half=train.carLength/2,door=train.doorWidth/2;
  if(!stationOnly)for(const center of train.carCenters){
    const nose=Math.sign(center);
    for(const side of [-1,1]){
      const flank=(x:number,y:number,offset:number,w:number,h:number,d:number,tint:number)=>
        box(center+x,y,track.z+side*(train.width/2+offset),w,h,d,tint);
      const [a,b]=train.doorOffsets;
      // Enamel skirts stop at each door. The yellow waist and high vents tie the cars together.
      for(const [left,right] of [[-half,a-door],[a+door,b-door],[b+door,half]]){
        const x=(left+right)/2,w=right-left;
        flank(x,1.108,.008,w,.652,.032,blue);
        flank(x,1.6,.01,w,.318,.029,amber);
        for(const y of [.91,1.017,1.124])flank(x,y,.031,w-.12,.033,.02,0x457087);
        flank(x,1.778,.017,w,.065,.044,ink);
        flank(x,2.573,.017,w,.05,.033,zinc);
        flank(x,2.893,.018,w,.068,.035,ink);
        for(const u of [left+.049,right-.049])flank(u,2.338,.02,.094,1.064,.047,cream);
      }
      flank(0,3.126,.01,train.carLength,.235,.034,amber);
      flank(0,3.286,.012,train.carLength,.092,.043,blue);
      flank(0,.691,-.06,train.carLength-.13,.094,.231,ink);
      for(const x of train.doorOffsets){
        for(const dx of [-.55,.55])flank(x+dx,1.806,.024,.072,2.063,.055,amber);
        for(const dx of [-.094,.094])flank(x+dx,1.42,.037,.036,.246,.033,zinc);
        flank(x,1.13,.027,1.027,.058,.022,cream);
        flank(x,2.978,.036,.967,.135,.04,ink);
      }
      for(const dx of train.axleOffsets){
        // Underframe springs and roof exhaust louvres.
        flank(dx,.452,-.404,1.8,.22,.35,ink);
        for(const u of [-.48,.48])flank(dx+u,.458,-.203,.282,.242,.112,zinc);
        for(let i=0;i<5;i++)flank(dx-.42+i*.21,3.115,.037,.14,.08,.033,ink);
      }
    }
    for(const u of [-4.6,-2.3,2.3,4.6]){
      box(center+u,3.703,track.z,1.04,.177,1.223,zinc);
      for(const s of [-1,1])box(center+u,3.727,track.z+s*.625,.818,.071,.04,ink);
      box(center+u,3.824,track.z,1.14,.079,1.286,0xaba995);
    }
    const cab=(y:number,z:number,offset:number,h:number,w:number,d:number,tint:number)=>
      box(center+nose*(half+offset),y,track.z+z,d,h,w,tint);
    cab(1.047,0,.026,.55,2.674,.071,blue);
    cab(1.635,0,.027,.621,2.666,.074,amber);
    cab(1.442,0,.075,.069,2.626,.039,cream);
    cab(1.93,0,.073,.087,2.291,.106,ink);
    cab(2.42,0,.061,.936,.072,.089,ink);
    cab(2.933,0,.059,.096,2.446,.14,ink);
    cab(3.094,0,.028,.263,2.782,.087,amber);
    cab(3.097,0,.087,.211,.994,.074,ink);
    cab(3.098,0,.135,.076,.674,.03,cream);
    for(const s of [-1,1]){
      cab(2.42,s*1.164,.032,.935,.261,.087,amber);
      cab(1.183,s*.9,.093,.307,.435,.099,ink);
      cab(1.183,s*.9,.161,.192,.288,.061,cream);
      cab(1.594,s*1.085,.102,.136,.154,.086,red);
      cab(.771,s*.766,.204,.186,.33,.406,ink);
      cab(.767,s*.766,.397,.242,.412,.075,zinc);
      cab(2.072,s*.52,.063,.034,.678,.037,ink);
    }
    cab(.696,0,.325,.215,.233,.68,ink);
    cab(1.668,0,.107,.253,.319,.097,blue);
    for(const s of [-1,1])for(let i=0;i<3;i++)cab(1.745-.081*i,s*.403,.093,.042,.525-i*.125,.039,red);
  }

  // Platform shelter, riveted column feet, enamel caps and a folded zinc roof.
  box(0,3.588,4.798,28.76,.315,.112,green);
  for(const z of [-.026,4.861])box(0,3.736,z,28.88,.079,.095,cream);
  for(let i=-11;i<=11;i++)box(i*1.246,3.767,2.4,.039,.037,4.716,zinc);
  for(const x of [-12,-6,0,6,12]){
    box(x,.963,3.95,.258,.425,.246,ink);
    box(x,1.214,3.95,.224,.082,.211,amber);
    box(x,3.344,3.95,.281,.185,.805,green);
    box(x,3.453,2.395,.198,.048,4.465,green);
  }
  for(const x of [-19,19]){
    for(const y of [2.336,2.864])box(x,y,.35,3.79,.059,.125,cream);
    for(const s of [-1,1])box(x+s*1.603,.927,.35,.157,.355,.157,ink);
  }
  for(let i=0;i<6;i++)box(13.5,1.926-i*.118,4.743,i===0?.73:.55,.042,.029,i===0?red:blue);
  // Ticket office. A tiny sunshade protects the counter; the door swings clear.
  box(7,3.231,12.82,6.69,.179,.106,green);
  box(6,2.618,12.804,2.81,.094,.7,green);
  for(let i=0;i<11;i++)box(4.75+i*.25,2.559,13.156,.25,.127,.05,i%2?cream:green);
  for(const x of [4.304,7.752,9.725]){
    box(x,1.362,12.524,.134,2.617,.078,green);
    box(x,.333,12.58,.191,.547,.16,0x826455);
  }
  for(const x of [5.66,6.34])box(x,1.764,12.563,.044,1.018,.057,green);
  box(6,2.032,12.571,2.213,.054,.06,green);
  box(6,.586,12.537,2.456,1.079,.081,green);
  for(let i=0;i<6;i++)box(6,.184+i*.148,12.588,2.323,.052,.033,0x49836f);
  for(const s of [-1,1]){
    box(7+s*3.054,2.888,10.5,.129,.333,4.103,green);
    box(7+s*3.048,.403,10.5,.112,.099,4.11,red);
  }
}
