import {PAVILION} from './PavilionStudy';
import type {Box} from './ServiceDetail';

export function pavilionDetail(box:Box){
  const cream=0xf5dfab,teal=0x346d73,rust=0xb6472a,green=0x337352,iron=0x444c4a,ochre=0xe6a43b;
  const paper=[0xd99043,0xc35338,0x547e90,0xe5cc8b,0x9ba55e];
  const shopPaint={pharmacy:green,produce:rust,kiosk:teal,german:0x7d8059,milkbar:0x38698b,toys:rust};

  // Porcelain-enamel trims, terrazzo sills and individual displays under the shared arcade.
  for(const u of PAVILION.units){
    const c=shopPaint[u.id],x=u.x+.75;
    box(u.x,2.77,5.827,5.38,.16,.069,c);
    box(u.x,3.519,4.117,5.23,.054,.21,cream);
    box(u.x,2.683,4.85,1.42,.066,.19,0xf2ebc7);
    box(u.x-1.8,.31,4.046,1.17,.23,.038,iron);
    box(x,.445,4.028,3.36,.53,.065,c);
    box(x,.712,4.141,3.49,.082,.304,0xd3c5a8);
    box(x,2.234,4.074,3.28,.046,.069,c);
    if(u.id==='produce'||u.id==='milkbar'){
      // Canvas fringe below the sign, set in from both door approaches.
      for(let j=-7;j<=7;j++){
        const h=j%2===0?.34:.29;
        box(x+j*.24,2.71-h/2,5.846,.24,h,.048,j%2===0?c:cream);
      }
    }
    if(u.id==='kiosk'||u.id==='german'||u.id==='pharmacy'){
      // Stock faces outward behind the glass. The newsstand has a second row.
      const press=u.id==='kiosk';
      const height=press?1.23:.72;
      for(const side of [-1,1])box(x+side*1.52,.12+height/2,3.717,.075,height,.31,0x765540);
      for(let row=0;row<(press?2:1);row++){
        const y=.84+.51*row;
        box(x,y,3.767,3.27,.063,.366,0x78593e);
        for(let i=0;i<8;i++){
          const a=x-1.39+i*.397,h=press?.409:.245+(i%3)*.07;
          box(a,y+.031+h/2,3.815,.336,h,.159,press?paper[(i+2*row)%5]:i%2?cream:c);
          box(a,y+h-.045,3.90,.285,.063,.021,i%2?rust:0xe9d9a8);
          if(u.id==='german')box(a,y+h+.073,3.815,.114,.084,.085,0x396887);
        }
      }
    }
    if(u.id==='produce'){
      for(let j=0;j<3;j++){
        const a=u.x+.3+j*.65;
        for(let i=0;i<3;i++)box(a,.23+i*.18,5.166,.561,.091,.044,0xb7804c);
        box(a,.786,5.102,.252,.165,.035,0x383c32);
        for(let i=0;i<4;i++)box(a-.205+i*.137,.738,4.865,.123,.123,.152,[rust,ochre,0x7a993e][j],i*.31);
      }
    }
    if(u.id==='toys'){
      // Wooden locomotive with two cars, just inside the display window.
      box(x,.451,3.748,3.05,.662,.392,0x825c40);
      box(x,.823,3.748,3.13,.089,.455,0xcfa45c);
      for(let j=0;j<3;j++){
        const a=x-.92+j*.92;
        box(a,1.074,3.745,.856,.201,.306,[rust,teal,ochre][j]);
        for(const s of [-1,1])box(a+s*.26,.965,3.931,.188,.19,.069,iron);
      }
      box(x-.696,1.376,3.745,.34,.41,.305,ochre);
      box(x-.696,1.602,3.745,.45,.067,.41,green);
      box(x-1.19,1.288,3.745,.111,.24,.188,iron);
    }
    if(u.id==='milkbar'){
      // Black menu board and lines of chalk against one pane.
      box(x+.955,1.546,4.132,.769,1.035,.051,0x875c36);
      box(x+.955,1.546,4.166,.687,.944,.029,0x293d32);
      for(let i=0;i<7;i++){
        const w=i===0?.49:.32+.064*(i%3);
        box(x+.70+w/2,1.898-i*.115,4.185,w,i===0?.047:.022,.011,cream);
      }
    }
  }

  // Pharmacy marker on a short roof bracket, legible above the common parapet.
  const pharmacy=PAVILION.units[0].x;
  box(pharmacy,3.904,3.48,.86,.177,.63,iron);
  box(pharmacy,4.17,3.48,.111,.391,.122,iron);
  box(pharmacy,4.966,3.48,.5,1.327,.195,green);
  for(const s of [-1,1])box(pharmacy+s*.455,4.966,3.48,.41,.501,.195,green);
  box(pharmacy,4.966,3.589,.272,1.096,.036,cream);
  box(pharmacy,4.966,3.596,1.096,.272,.034,cream);

  // The clinic keeps its frosted glazing. The rail carries a geometric enamel frieze.
  for(let i=0;i<17;i++){
    const x=-23.625+i*.85;
    box(x,4.17,6.127,.799,.607,.041,i%2?teal:0x73999b);
    box(x+.204,4.176,6.157,.19,.498,.027,i%3?cream:ochre);
  }
  box(-16.825,3.88,6.137,14.48,.059,.069,iron);
  box(-14.026,.456,4.036,9.483,.527,.095,teal);
  box(-14.026,.716,4.118,9.587,.087,.266,0xcac1a7);
  box(-22,1.79,4.082,1.331,1.21,.154,0x38616d);
  for(let i=0;i<3;i++)box(-22.409+i*.403,1.809,4.164,.341,.712,.023,i===1?0xe5cea3:0xf9eed5);
  for(const x of [-21.2,-16.1,-11]){
    box(x,4.263,6.327,1.61,.269,.347,0x935039);
    box(x,4.399,6.327,1.682,.065,.406,0xcb7754);
    for(let i=0;i<8;i++){
      const a=x-.682+i*.195,b=4.478+.075*Math.sin(i*3.9);
      box(a,b,6.351,.249,.225,.369,i%2?0x536931:0x788d3c,i*.39);
      box(a,b+.065,6.495,.129,.143,.165,i%3?0xbc372a:0xf2b833,i*.64);
    }
  }
  // Old ventilation cowls above the flat roofs and rainwater pipes on the service side.
  for(const x of [-19,-12,-6,5,16]){
    const y=x< -9?7.47:3.82;
    box(x,y+.21,-2.61,.92,.43,.733,0xbba485);
    box(x,y+.53,-2.61,.814,.226,.669,iron);
    box(x,y+.669,-2.61,1.085,.087,.91,0x776f64);
  }
  for(const x of [-22.55,-9.44,-4,6.8,17.6,23.1]){
    const clinic=x< -9,z=clinic?-7.072:-4.074,h=clinic?7.36:3.76;
    box(x,h/2+.03,z,.128,h-.06,.129,0x6a716c);
    for(const y of [.72,h-.504])box(x,y,z,.17,.076,.17,iron);
  }
}
