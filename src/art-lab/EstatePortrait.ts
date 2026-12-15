// Palette order matches the six resident roles. Values stay in sRGB until baked.
export const estateWardrobe=[
  [0x99594a,0x444854,0x49332b,0xe1ad8a],
  [0x506969,0x393a40,0x453731,0xc69274],
  [0xb08040,0x414f5b,0x75472e,0xe6b796],
  [0x465269,0x55483f,0x897c6d,0xc99879],
  [0x535e60,0x504b44,0x5c5145,0xc5977a],
  [0x754653,0x454451,0x653c32,0xd7a482],
] as const;

type P=[number,number,number];
type Pen={
  vertex:(x:number,y:number,z:number,c:number,brightness:number)=>void;
  count:()=>number;
  triangles:number[];
  shape:(x:number,y:number,z:number,w:number,h:number,d:number,c:number,box?:boolean)=>void;
  limb:(a:P,b:P,w:number,d:number,c:number)=>void;
  profile:(c:number,rows:number[][],n?:number)=>void;
};

// Keep every ring and brush stroke in exactly the same order in every pose.
function surface(p:Pen,rows:number,n:number,sample:(row:number,a:number)=>void){
  const first=p.count();
  for(let k=0;k<rows;k++)for(let j=0;j<n;j++){
    sample(k,(j<=n/2?j:j-n)*2*Math.PI/n);
    const i=first+k*n+j,b=j===n-1?i+1-n:i+1;
    if(k)p.triangles.push(i-n,b-n,b,b,i,i-n);
  }
  for(let j=1;j<n-1;j++){
    const top=first+(rows-1)*n;
    p.triangles.push(first,first+j+1,first+j,top,top+j,top+j+1);
  }
}

export function paintFace(p:Pen,woman:boolean,skin:number,hair:number,blink:boolean,speak:boolean,style=-1,child=false){
  const {limb,shape,vertex}=p;
  const classic=style===-1;
  const senior=style===3||style===4;
  const short=!woman||child;
  const brow=style===3?0x72594b:hair;
  // Chin to crown. The last two columns sculpt the midline and orbital hollow.
  const face=[
    [-114,18,30,39,0,0],[-106,33,45,32,1,0],[-92,51,59,19,3,0],
    [-78,59,69,11,0,0],[-67,64,74,9,2,0],[-59,67,78,6,2,0],
    [-48,70,83,1,4,0],[-40,73,87,-1,15,0],[-33,75,89,-2,25,0],
    [-19,76,92,-4,19,0],[-8,77,93,-6,14,-4],[4,77,93,-7,11,-7],
    [13,77,94,-6,7,-4],[22,78,96,-5,4,1],[37,79,97,-6,0,0],
    [63,76,94,-7,0,0],[88,62,81,-10,0,0],[110,32,42,-10,0,0],[114,6,9,-10,0,0],
  ];
  surface(p,face.length,classic?40:22,(i,t)=>{
    // Put more of the available samples around the nose and eyes.
    const a=classic?t:t-.45*Math.sin(t);
    const [y,w,d,z,nose,socket]=face[i],x=Math.sin(a)*w;
    const cheek=Math.exp(-((Math.abs(x)-39)**2+(y+22)**2)/430)*Math.max(0,Math.cos(a));
    const orbit=Math.exp(-(((Math.abs(a)-.42)/.26)**2));
    const bridge=Math.exp(-((a/.16)**2))*nose*(child?.58:woman?.82:style===1?.92:1);
    const depth=z+Math.cos(a)*d+bridge+socket*orbit+5*cheek;
    const side=Math.abs(a)>1.16;
    const tone=!classic&&(child||style===2||style===6)?skin:cheek>.35?(woman?0xd99c80:0xbc886b):!woman&&i<6?0xb78d74:skin;
    const light=(side?.82:1)*(i<3?.69:i===7?.95:i>13?.86:1)*(1-.28*orbit*(i>=10&&i<=12?1:0));
    const jaw=child?.95:style===1?1.09:style===5?.89:1;
    vertex(x*.001*(woman?1:1.04)*(i<5?jaw:1),y*.001,depth*.001,tone,light);
  });
  for(const s of [-1,1]){
    shape(s*.076,-.012,-.009,.013,.028,.016,skin);
    shape(s*.087,-.011,-.005,.004,.015,.009,0xb3765c);
    const eye=blink?.0004:classic?.0043:child?.007:senior?.0054:style===1?.0059:.0065;
    const inner:P=[s*.017,.001,.086],outer:P=[s*.046,classic?.003:senior?-.002:.0005,.071];
    const peak:P=[s*.031,.001+eye,.081];
    limb(inner,peak,.0013,.0021,0x563832);
    limb(peak,outer,.0021,.0013,0x452e29);
    if(!classic){
      shape(s*.031,.001,.079,.011,eye*.84,.002,0xb5967e);
      limb([s*.018,-eye*.44,.085],[s*.043,-eye*.55,.073],.0009,.0012,0x926657);
    }
    shape(s*.029,.001,.081,classic?.0046:.0053,eye,.0022,style===2?0x374645:0x3a3028);
    if(!classic&&!child&&style===3){
      const glass=(a:number):P=>[s*(.035+.029*Math.cos(a)),.021*Math.sin(a)-.003,.097-.009*Math.cos(a)];
      for(let j=0;j<12;j++)limb(glass(j*Math.PI/6),glass((j+1)*Math.PI/6),.0018,.0018,0x53463c);
      limb([s*.062,.003,.088],[s*.085,.011,-.005],.002,.002,0x53463c);
      limb([0,.001,.106],[s*.007,.001,.106],.002,.002,0x53463c);
    }
    limb([s*.016,.021,.092],[s*.036,child?.022:.024,.083],.0026,.0032,brow);
    limb([s*.036,.024,.083],[s*.056,.019,.063],.0032,.0014,brow);
    limb([s*.004,-.043,.098],[s*.011,-.042,.092],.0018,.001,0x815240);
    limb([0,-.066,.087],[s*.021,-.064,.081],speak?.004:.0019,.001,0x7d483d);
    if(!woman&&!child&&(style===4||classic)){
      limb([0,-.054,.089],[s*.014,-.056,.087],.003,.005,0x675346);
      limb([s*.014,-.056,.087],[s*.025,-.065,.08],.005,.002,0x615044);
      limb([s*.048,-.002,.067],[s*.058,-.006,.057],.0014,.0008,0x925f51);
    }
  }
  // The hairline runs from the parting, past the temples and down the nape.
  const layers=classic?10:7;
  surface(p,layers,classic?32:18,(i,a)=>{
    const f=i/(layers-1),front=Math.max(0,Math.cos(a)),part=Math.sin(a+.38);
    const sweep=Math.min(1,Math.max(0,(front-.32)/.61));
    const edge=!short?-.122+.189*sweep*sweep*(3-2*sweep)-.009*part:
      -.043+.116*front**2+.047*Math.sin(a)**2;
    const y=edge+((short&&!classic&&!senior?.132:woman?.134:.113)-edge)*f;
    const bulge=1+.031*Math.sin(10*a+3*f)+.018*Math.cos(21*a-2*f);
    const dome=woman||(!classic&&!senior)?.12:.108;
    const r=Math.sqrt(Math.max(.004,1-(Math.max(0,y-.016)/dome)**2))*bulge;
    const taper=woman?1:1-.23*Math.max(0,-y/.045);
    const x=(woman?.094:classic?.088:.095)*r*Math.sin(a)*taper;
    const z=(woman?.117:classic?.108:.118)*r*Math.cos(a)-.009-(woman?.033:.004)*(1-front)*(1-f);
    vertex(x,y,z,!woman&&i<3&&(senior||classic)?0x756658:hair,.83+.27*f+.12*Math.sin(a*12+4*f));
  });
  if(!classic&&(child||!senior&&!woman||style===5)){
    const fringe=style===2?-.01:.004;
    for(let j=0;j<5;j++){
      const x=(j-2)*.027;
      limb([x*.68+.018,.096,.062],[x-.011,.056+fringe+.011*Math.sin(j),.085-.012*Math.abs(j-2)],.021,.009,hair);
    }
    if(woman){
      shape(.008,.002,-.116,.056,.055,.048,hair);
      if(child)limb([0,.006,-.124],[-.014,-.094,-.132],.036,.022,hair);
    }
  }else if(woman){
    for(let k=0;k<6;k++){
      const side=k<3?-1:1,j=k%3;
      const tint=[0x563c31,0x392b27,0x694736][j];
      const line:P[]=[[-.023,.11,.053],[side*.062,.076,.064-j*.01],[side*(.077+j*.004),.015,.035-j*.019],
        [side*(.081+j*.003),-.048,.014-j*.024],[side*.068,-.093-j*.007,-.047-j*.016]];
      for(let n=1;n<line.length;n++)limb(line[n-1],line[n],.012,n===4?.004:.012,tint);
    }
  }else{
    for(const s of [-1,1]){
      limb([s*.081,.042,.022],[s*.078,-.01,.026],.011,.005,0x6a5a4f);
      limb([s*.077,.026,-.036],[s*.066,-.028,-.05],.013,.009,0x7f7268);
    }
    // A soft flat cap with a narrow peak and a wool band.
    p.profile(0x524c41,[[.034,.093,.113,-.006],[.046,.094,.116,-.005],[.055,.099,.125,.004],
      [.069,.103,.134,.008],[.088,.096,.117,-.005],[.116,.071,.089,-.026],[.128,.029,.035,-.035]],18);
    shape(0,.049,.097,.083,.007,.063,0x494134);
  }
}

export function paintCoat(p:Pen,woman:boolean,coat:number,stride:number,style=-1,seated=false){
  const {vertex,shape,limb,profile}=p;
  const hem=seated?.921:style===2?.884:woman?.655:.804,trim=woman?0x673f38:0x36393a;
  const start=seated||style===2?.773:hem;
  const rows=[[start,.217,.167],[start+.021,.219,.172],[.896,.201,.154],[.952,.19,.144],
    [1.01,.176,.13],[1.066,.156,.121],[1.13,.164,.125],[1.224,.184,.146],[1.282,.195,.143],
    [1.334,.208,.113],[1.383,.168,.088],[1.421,.086,.07]];
  surface(p,rows.length,22,(i,a)=>{
    const [base,w,d]=rows[i],y=seated||style===2?hem+(base-rows[0][0])*(1.421-hem)/(1.421-rows[0][0]):base,s=Math.sin(a),c=Math.cos(a);
    const fold=.005*Math.cos(6*a+1.6*y)+.003*Math.sin(11*a+i*.77);
    const belly=woman?0:.029*Math.exp(-(((y-1.08)/.21)**2));
    const sway=woman&&!seated&&i<2?.089*stride*s:0;
    vertex((w+fold+belly)*s,y+.007*Math.sin(a+.9*y),c*(d+fold+belly)+sway+.015*(y-1),
      i===0?trim:coat,.89+fold*19+.14*Math.cos(a-.68)-(i>8?.12:0));
  });
  for(const s of [-1,1]){
    const points=[[.065,1.42,.075],[.144,1.374,.081],[.102,1.342,.119],[.131,1.33,.115],[.012,1.16,.155],[.054,1.321,.14]];
    const start=p.count();
    for(const [x,y,z] of points)vertex(s*x,y,z,coat,1.29-.22*s);
    for(const [a,b,c] of [[0,5,1],[5,2,1],[5,4,3],[5,3,2]])p.triangles.push(start+a,start+(s>0?b:c),start+(s>0?c:b));
    limb([s*.148,1.012,.094],[s*.093,.947,.13],.009,.006,trim);
  }
  if(woman){
    profile(trim,[[1.026,.174,.133],[1.032,.176,.135],[1.064,.167,.13]],18);
    shape(.019,1.042,.137,.025,.017,.005,0xb08a58,true);
    // Two loosely wound folds, with a bias-cut end dropping from the knot.
    surface(p,8,18,(i,a)=>{
      const r=[.078,.112,.128,.116,.104,.115,.106,.078][i];
      const y=1.336+.016*i-.027*Math.cos(a)+.023*Math.sin(a+i*.26);
      vertex(r*Math.sin(a),y,.017+r*Math.cos(a),[0x925439,0xb47c4d,0xc29255,0x996340,
        0x86513b,0xb58257,0xc69762,0x96643e][i],.91+.14*Math.sin(5*a+i*.5));
    });
    shape(-.059,1.364,.124,.038,.033,.026,0xa47042);
    surface(p,8,8,(i,a)=>{
      const f=i/7;
      vertex(-.079+.023*f+.03*Math.sin(a),1.186+.172*f+.013*Math.sin(a),
        .159-.022*f+.008*Math.cos(a)+.009*Math.sin(f*4),i===1||i===3?0x89543e:0xb98551,.86+.18*Math.cos(2*a));
    });
  }else{
    profile(0x3f4544,[[1.361,.137,.101,-.016],[1.386,.122,.103,-.012],[1.431,.094,.084,-.014],[1.434,.091,.081,-.014]],14);
    profile(style===3?0xb7ad94:style===2?0xc1aa87:0x877363,[[1.216,.052,.045,.112],[1.33,.068,.07,.073],[1.41,.084,.085,.014],[1.451,.073,.077,.018]]);
    if(style>=0)profile(style===3?0x958875:0x65594f,[
      [1.393,.089,.092,.012],[1.405,.093,.094,.014],[1.418,.085,.087,.015],
      [1.425,.089,.091,.016],[1.441,.079,.084,.017],[1.447,.074,.078,.017]
    ],14);
    else for(let i=0;i<3;i++)profile(0x65594f,[[1.414+i*.012,.086,.088,.016],[1.42+i*.012,.084,.088,.016]]);
  }
  for(let j=0;j<4;j++)shape(.014,1.181-j*.085,[.152,.152,.162,.148][j],.008,.008,.005,0x473b30);
}

export function paintBag(p:Pen,woman:boolean,stride=0,sit=false){
  const {limb,shape,vertex}=p;
  const leather=woman?0x724a35:0x674331;
  if(woman){
    limb([.145,1.39,.068],[.073,1.267,.149],.015,.015,leather);
    limb([.073,1.267,.149],[-.098,1.037,.122],.015,.014,leather);
    limb([-.098,1.037,.122],[-.208,.869,.014],.014,.014,leather);
    limb([.145,1.39,.068],[.142,1.39,-.08],.016,.016,leather);
    limb([.142,1.39,-.08],[-.065,1.097,-.137],.015,.014,leather);
    limb([-.065,1.097,-.137],[-.205,.901,-.124],.014,.014,leather);
  }else{
    for(const z of [-.025,.206])limb(sit?[-.135,.805,.1]:[-.222,.806,.1+.13*stride],[-.251,.675,z],.011,.012,leather);
  }
  const x=woman?-.228:-.257,y=woman?.792:.552,z=woman?-.082:.087;
  surface(p,6,16,(i,a)=>{
    const h=[-.126,-.118,-.091,.066,.108,.122][i];
    const r=[.82,.98,1,.97,.94,.76][i];
    const curve=(q:number)=>Math.sign(q)*Math.abs(q)**.33;
    vertex(x+.064*r*curve(Math.sin(a)),y+h+.012*Math.sin(a*2),z+(woman?.129:.179)*r*curve(Math.cos(a)),
      i>=4?0x86593c:leather,.8+.07*i+.12*Math.sin(a*3));
  });
  for(const s of [-1,1]){
    const end=z+s*(woman?.102:.142);
    limb([x-.064,y+.048,z],[x-.063,y+.05,end],.005,.004,0x4d3023);
    limb([x-.063,y+.05,end],[x-.061,y+.091,end],.004,.003,0x4d3023);
  }
  shape(x-.064,y+.03,z,.008,.041,.016,0x523122,true);
  shape(x-.072,y+.026,z,.005,.012,.013,0xb0925d,true);
}

// Same number of joints for every grip, including weather transitions.
export function paintHand(p:Pen,[x,y,z]:P,side:number,skin:number,grip:'pole'|'paper'|'handle'|'free'|'gesture'|'lap'){
  const pole=grip==='pole',paper=grip==='paper',lap=grip==='lap'||grip==='gesture';
  const curl=grip==='handle'?.032:lap?.004:.014;
  p.shape(x,y,z,.031,.039,.025,skin);
  for(let i=0;i<4;i++){
    const u=(i-1.5)*.014,l=[.045,.051,.046,.036][i];
    const a:P=pole?[x+side*.019,y+u,z+.012]:[x+side*u,y-.019,z];
    const b:P=pole?[x+side*.004,y+u,z+.031]:[x+side*u,y-(lap?.021:.039),z+(paper?.035:lap?.032:curl)];
    const c:P=pole?[x-side*.024,y+u,z+.014]:[x+side*u*.93,y-(paper?-.006:lap?.021:.016+l-curl*.5),z+(paper?.043:lap?.032+l*.68:curl*.57)];
    p.limb(a,b,.009,.008,skin);
    p.limb(b,c,.008,.006,skin);
  }
  const knuckle:P=[x-side*.032,y+.004,z+.008];
  p.limb([x-side*.012,y+.017,z-.008],knuckle,.014,.012,skin);
  p.limb(knuckle,[x-side*.026,y-.018,z+(paper?-.01:.029)],.012,.009,skin);
}
