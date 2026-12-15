import {estateWardrobe,paintHand,paintBag,paintCoat,paintFace} from './EstatePortrait';
import {tailor} from './Tailoring';
import type {createUmbrellas} from './SunnyUmbrellas';
import * as THREE from 'three';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {SUNNY_CITYBOUND_STOP} from './SunnyCompletion';

export type PortraitMode=boolean|'estate';
type Activity='riderHead'|'usual'|'lesson'|'conversation'|'painted';
type Expression='blink'|'nod'|'speak'|'gesture';
type Pose={matrix:THREE.Matrix4;seated:boolean;styleIndex?:number;grip?:boolean;entranceId?:string;lookDown?:boolean;activity?:Activity;expression?:Expression};
type Point=[number,number,number];
const outfits=[
  [0xb34b32,0x324654,0x422c26,0xe6b28b],
  [0x2d6872,0x383541,0x382f29,0xcf9469],
  [0xd39b39,0x45596b,0x8e552c,0xedc19e],
  [0x465581,0x594638,0xaca295,0xd9a07c],
  [0x698454,0x37484e,0x453222,0xc58b66],
  [0x943e52,0x394550,0x653f2d,0xe7b794],
];

// Build in figure space (+Z forward), then bake the complete crowd of each location
// into a single indexed mesh. Only one shared clock changes during playback.
function figures(poses:Pose[],offset:number,material:THREE.Material,watch=false,step=0,sit=false,rain?:ReturnType<typeof createUmbrellas>,portraits:PortraitMode=false){
  if(portraits)tailor(material);
  const textile:number[]=[];
  const arms:{offset:number;dry:number[];wet:number[]}[]=[];
  const necks:number[]=[];
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],breath:number[]=[];
  const shade:number[]=[],opacity:number[]=[];
  const point=new THREE.Vector3(),tint=new THREE.Color();
  for(const [i,{matrix,seated}] of poses.entries()){
    const {activity,expression}=poses[i];
    const full=portraits==='estate',pair=activity==='painted';
    const painted=full||pair,sport=activity==='lesson',chat=pair||activity==='conversation';
    const style=seated?3:(poses[i].styleIndex??i+offset)%outfits.length;
    const pupil=sport&&style!==4;
    const woman=style===0||full&&style===5;
    const [coat,pants,hair,skin]=full?estateWardrobe[style]:painted
      ?woman?[0x99594a,0x444854,0x49332b,0xe1ad8a]:[0x535e60,0x504b44,0x5c5145,0xc5977a]
      :outfits[style],dark=0x342e2b,linen=0xefe1bb;
    const height=seated?1:[.96,1.04,.93,.97,1.01,.95][style];
    const pose=matrix.clone();
    if(seated)pose.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    const build=pair?(woman?.97:1.04):portraits?[.9,1.06,.94,1.02,1.09,.92][style]:style===1?1.06:1;
    pose.scale(new THREE.Vector3(build,height,1));
    const passing=Math.abs(step)===2;
    const stride=passing?0:step;
    const dy=seated||sit?-.39:-.03*Math.abs(stride),phase=poses[i].styleIndex??i*2.35+offset;
    const angle=sport?0:chat?(expression==='nod'?.21:.11):poses[i].lookDown?-.36:seated?.03:style===1?.14:(style%2?-.32:.36)+.18*Math.sin(phase);
    const readingPitch=portraits?.55:.86;
    const head=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(expression==='nod'?.28:poses[i].lookDown?.82:seated?readingPitch:style===1?.39:portraits?.095:.045,angle,.055*Math.cos(phase),'YXZ')).setPosition(0,(portraits?1.585:1.606)+dy,seated?(portraits?.108:.092):.03);
    if(full&&!pair){
      head.setPosition(.012*Math.sin(phase),1.569+dy,seated?.096:sport?.048:.036);
    }else if(painted){
      head.makeRotationFromEuler(new THREE.Euler((woman?-.041:.091)+(expression==='nod'?.17:0),woman?.155:-.075,woman?.05:-.04,'YXZ')).setPosition(woman?.012:-.009,1.569+dy,woman?.038:.052);
    }
    if(pupil)head.scale(new THREE.Vector3(1.17,1.15,1.16));
    const lean=full?(seated?.053:sport?.046:sit?.029:woman?.014:.026):woman?.009:.027;
    let frame=new THREE.Matrix4();
    function vertex(x:number,y:number,z:number,c:number,brightness:number){
      point.set(x,y,z).applyMatrix4(frame);
      breath.push(THREE.MathUtils.smoothstep(point.y,.83+dy,1.46+dy),phase);

      tint.setHex(c).multiplyScalar(brightness);
      if(portraits){
        const fabric=c===coat||c===pants;
        textile.push(painted?(fabric?.45:.11):fabric?1:c===skin?.09:c===hair?.32:.52);
        if(fabric){
          // Soft occlusion under the arms, collar and hem.
          const h=point.y-dy;
          const tucked=c===coat?Math.max(0,1-Math.abs(h-1.37)*11):Math.max(0,1-Math.abs(h-.89)*7);
          tint.multiplyScalar((1-.32*tucked)*(.96+.09*Math.sin(x*31+y*13+z*24)));
        }
      }
      if(painted){
        const upper=THREE.MathUtils.smoothstep(point.y,.93+dy,1.42+dy);
        point.y+=upper*point.x*(woman?-.044:.09);
        point.z+=upper*lean;
        if(full){
          point.x+=upper*(sit||seated?0:.017*Math.sin(phase+stride));
          point.z-=upper*point.x*stride*.14;
        }
      }
      point.applyMatrix4(pose);vertices.push(point.x,point.y,point.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    // Rings describe height, width, depth and forward offset.
    function profile(c:number,rings:number[][],n=10,shift=0){
      const start=vertices.length/3;
      rings.forEach(([y,w,d,z=0],k)=>{
        for(let j=0;j<n;j++){
          const a=j*2*Math.PI/n+shift;
          const cloth=portraits&&(c===coat||c===pants);
          const fold=cloth?.035*Math.cos(4*a+1.4*k)+.027*Math.sin(3*a-k):0;
          const dent=cloth&&k>0&&k<rings.length-1?.008*Math.sin(2*a+k*1.8):0;
          vertex(w*(1+fold)*Math.sin(a),y+dent,z+d*(1+fold)*Math.cos(a),c,(.72+.35*k/(rings.length-1))*(1+1.9*fold));
          const a0=start+k*n+j,b=start+k*n+(j+1)%n;
          if(k)indices.push(a0-n,b-n,b,b,a0,a0-n);
        }
      });
      const top=start+n*(rings.length-1);
      for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,top,top+j,top+j+1);
    }
    function limb(a:Point,b:Point,r:number,s:number,c:number){
      const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),l=axis.length(),prev=frame;
      axis.normalize();
      const orientation=new THREE.Matrix4();
      if(painted&&r>.04){
        // Keep the outside seam on the same side even as an arm crosses
        // vertical. Shortest-arc alignment flips near antiparallel vectors.
        const binormal=new THREE.Vector3(1,0,0).cross(axis).normalize();
        orientation.makeBasis(axis.clone().cross(binormal),axis,binormal);
      }else orientation.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis));
      frame=prev.clone().multiply(orientation.setPosition(...a));
      // Narrow piping and spectacles need no intermediate rings.
      if(portraits&&r<=.032)profile(c,[[-.2*r,r,r],[l+.2*s,s,s]],4,Math.PI/4);
      else if(portraits&&(c===coat||c===pants)&&r>=.067){
        const b=c===coat?.77:.81;
        profile(c,[[-.38*r,.58*r,.58*r],[.1*r,r,r],[l*.34,r*.96,r*.98],
          [l*b-.044,s*1.12,s*1.15],[l*b-.018,s*.96,s*.99],
          [l*b+.007,s*1.12,s*1.16],[l-.006,s,s],[l+.24*s,.76*s,.72*s]],8);
      }
      else profile(c,[[-.27*r,.75*r,.75*r],[.18*r,r,r],[l-.2*s,s,s],[l+.22*s,.8*s,.8*s]],7);
      frame=prev;
    }
    function shape(x:number,y:number,z:number,w:number,h:number,d:number,c:number,box=false){
      const prev=frame;frame=prev.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z));
      if(box)profile(c,[[-h,w*1.41,d*1.41],[h,w*1.41,d*1.41]],4,Math.PI/4);
      else if(portraits&&w<.012&&h>.02)profile(c,[[-h,w*.56,d*.56],[-h*.59,w,d],[h,w,d]],6);
      else if(portraits&&Math.max(w,h,d)<.052)profile(c,[[-h,w*.35,d*.35],[0,w,d],[h,w*.35,d*.35]],5);
      else profile(c,[[-h,w*.32,d*.32],[-.47*h,w*.89,d*.89],[.24*h,w,d],[.8*h,w*.66,d*.66],[h,w*.18,d*.18]],8);
      frame=prev;
    }
    // Soft contact on the actual support plane, independent of sun direction.
    function contact(x:number,z:number,w:number,d:number,a:number){
      function corner(px:number,pz:number,alpha:number){
        point.set(px,.004,pz).applyMatrix4(pose);
        shade.push(point.x,point.y,point.z);opacity.push(.024,.017,.021,alpha);
      }
      for(let j=0;j<12;j++){
        const step=Math.PI/6;
        corner(x,z,a);
        for(const t of [j*step,(j+1)*step])corner(x+w*Math.sin(t),z+d*Math.cos(t),0);
      }
    }
    const pen={vertex,count:()=>vertices.length/3,triangles:indices,shape,limb,profile};
    if(activity==='riderHead'){
      pose.identity();
      paintFace(pen,false,skin,hair,false,false,6);
      continue;
    }
    contact(0,seated?.31:0,.51,.51,.41);
    const hip=.91+dy;
    for(const side of [-1,1]){
      const footZ=seated||sit?.45:step?side*stride*.235:.115*side*(style%2?-1:1);
      contact(side*.127,footZ+.054,.145,.225,.84);
      const lift=passing&&side*step>0?(pupil?.138:.09):0;
      const knee:Point=[side*.104,seated||sit?.52:.497+lift*.5,seated||sit?.41:.035+footZ*.58+lift*1.35];
      limb([side*.083,hip,0],knee,.096,.073,pants);
      const ankle:Point=[side*.127,.095+lift,footZ];
      limb(knee,ankle,.075,.057,pants);
      if(pupil){
        const stripe=side*.068;
        const top:Point=[side*.164,hip,.024];
        const bend:Point=[knee[0]+stripe,knee[1],knee[2]+.025];
        limb(top,bend,.011,.009,linen);
        limb(bend,[ankle[0]+side*.055,ankle[1]+.034,ankle[2]+.018],.009,.008,linen);
      }
      if(portraits){
        const x=side*.127;
        shape(x,.061+lift,footZ+.052,.067,.046,.138,style===2?linen:dark);
        shape(x,.096+lift,footZ+.012,.063,.052,.082,style===2?linen:dark);
        shape(x,.018+lift,footZ+.051,.069,.018,.139,style===2?0xa4764b:0x261f20);
        for(const z of [.058,.078])shape(x,.124+lift-(z-.058)*.69,footZ+z,.039,.004,.005,style===2?0x9d7c58:0x675240,true);
        continue;
      }
      shape(side*.127,.071+lift,footZ+.054,.073,.064,.136,style===2?linen:dark);
      shape(side*.127,.018+lift,footZ+.054,.073,.018,.133,0x392e2b);
    }
    if(!painted||sport)shape(0,hip,.01,.181,.113,.126,pants);
    frame.makeTranslation(0,dy,0);
    if(style===5)profile(0x443545,[[.54,.237,.194],[.91,.191,.14],[1.04,.16,.13]]);
    if(painted&&!sport){
      paintCoat(pen,woman,coat,stride,full?style:-1,full&&(seated||sit));
    }else if(sport){
      profile(coat,[[.903,.179,.126],[.943,.191,.135],[1.102,.162,.117],[1.29,.204,.132],[1.355,.195,.112],[1.398,.09,.078]],10);
      profile(linen,[[1.376,.124,.089],[1.405,.084,.085]]);
      for(const side of [-1,1])limb([side*.09,1.39,0],[side*.21,1.339,.006],.017,.014,linen);
    }else if(portraits){
      const hem=style===1||style===5?.77:.89;
      profile(coat,[[hem,.19,.132],[hem+.024,.201,.148],[hem+.058,.191,.14],
        [1.035,.188,.144],[1.069,.177,.134],[1.098,.185,.139],[1.235,.202,.148,.014],
        [1.31,.221,.133,.008],[1.367,.199,.113],[1.405,.128,.088],[1.417,.075,.069]],14);
      const trim=[0x8e392a,0x1e4751,0x995d24,0x313d61,0x3e593c,0x63253c][style];
      for(const side of [-1,1]){
        // Two overlapping planes form a turned lapel, with a notched edge.
        const first=vertices.length/3;
        for(const [x,y,z,light] of [[.067,1.417,.092,1.24],[.14,1.371,.094,1.12],
          [.103,1.351,.128,.8],[.13,1.337,.121,.94],[.009,1.221,.17,.81],[.044,1.349,.146,1.35]]){
          vertex(side*x,y,z,coat,light);
        }
        for(const [a,b,c] of [[0,5,1],[5,2,1],[5,4,3],[5,3,2]]){
          indices.push(first+a,first+(side>0?b:c),first+(side>0?c:b));
        }
        limb([side*.155,1.053,.086],[side*.084,1.009,.131],.011,.009,trim);
      }
      limb([0,1.25,.155],[0,1.08,.135],.005,.005,trim);
      limb([0,1.08,.135],[0,hem+.034,.148],.005,.005,trim);
      if(style===2||style===0){
        const scarf=style===2?0xf0dfbb:0xe9a33a;
        profile(scarf,[[1.346,.108,.107,.026],[1.37,.139,.118,.023],[1.384,.127,.113,.028],[1.405,.144,.116,.019],[1.441,.118,.11,.015]],12);
        shape(-.048,1.373,.131,.047,.042,.044,scarf);
        limb([-.066,1.398,.115],[-.043,1.205,.162],.031,.026,scarf);
      }
    }else profile(coat,[[.875,.198,.148],[.925,.194,.146],[1.08,.165,.126],[1.255,.198,.144,.012],[1.35,.221,.12],[1.405,.162,.09],[1.42,.075,.075]]);
    if(portraits){
      if(painted)limb([0,1.381,.008],[0,1.536,seated?.086:woman?.026:.048],.054,.049,skin);
      else limb([0,1.38,0],[0,1.52,seated?.058:.02],.065,.054,skin);
      if(!painted&&!sport&&style!==0&&style!==2){
        profile(linen,[[1.274,.019,.012,.143],[1.35,.065,.028,.108],[1.403,.092,.093,.017],[1.436,.078,.082,.016]],10);
        profile(0x937557,[[1.414,.088,.091,.017],[1.424,.086,.091,.016]],10);
      }
    }else limb([0,1.38,0],[0,1.53,.022],.066,.062,skin);
    if(!portraits)profile(style===0?0xe1aa41:linen,[[1.355,.105,.106,.017],[1.42,.093,.092],[1.45,.083,.086]]);
    if(!painted&&!sport)for(let k=0;k<4;k++)shape(.014,1.29-.105*k,.151-.012*Math.sin(k),.012,.012,.008,linen);
    const reading=seated;
    for(const side of [-1,1]){
      const drawArm=(holding:boolean)=>{
        const checking=style===1&&side===1;
        const speakingHand=expression==='gesture'&&side===-1;
        const elbow:Point=sport?[side*.216,1.11,.02-side*stride*.14]:speakingHand?[-.238,1.092,.075]:[side*(portraits?.227:.249),1.075,reading?.118:checking||holding?.089:portraits?.017-side*stride*.06:-.014];
        const hand:Point=sport?[side*.171,1.06-side*stride*.114,.215-side*stride*.139]:speakingHand?[-.27,1.225,.285]:holding?[portraits?.17/build:.17,1.19/height,.205]:sit?[side*.135,1.015,.285]:checking?[.092,1.17,.301]:reading?[side*.159,1.185,.363]:side===1&&style===2?[.14,1.23,.177]:[side*.222,.814,.099-side*stride*.13];
        if(painted&&(!full||holding||!sport&&!reading&&!sit&&!checking)){
          if(holding){
            const f=full?THREE.MathUtils.smoothstep(hand[1],.93,1.42):1;
            hand[2]-=lean*f;
            if(full)hand[0]-=f*.017*Math.sin(phase);
          }
          if(!holding&&!speakingHand){
            elbow[0]=side*.233;
            elbow[2]=(woman?-.034:.003)-side*stride*.08;
            if(woman){
              hand[0]=side*.197;
              hand[1]=.848;
              hand[2]=.152-side*stride*.128;
            }
          }
        }
        limb([side*.187,portraits?1.32:1.337,0],elbow,painted?.076:.084,.066,coat);
        if(portraits)shape(side*.172,1.305,0,painted?.085:.089,.073,.097,coat);
        shape(...elbow,.066,.066,.066,coat);
        const wrist:Point=full?[hand[0]*.89+elbow[0]*.11,hand[1]*.89+elbow[1]*.11,hand[2]*.89+elbow[2]*.11]:hand;
        limb(elbow,wrist,.067,.048,coat);
        if(sport){
          const edge:Point=[elbow[0]+side*.067,elbow[1],elbow[2]];
          limb([side*.262,1.325,.005],edge,.012,.01,linen);
          limb(edge,[hand[0]+side*.046,hand[1],hand[2]],.01,.008,linen);
        }
        if(portraits){
          const [x,y,z]=hand;
          const wrap=reading||holding||checking;
          const inward=reading&&!holding;
          const cuff:Point=[x*.78+elbow[0]*.22,y*.78+elbow[1]*.22,z*.78+elbow[2]*.22];
          limb(cuff,[x*.88+elbow[0]*.12,y*.88+elbow[1]*.12,z*.88+elbow[2]*.12],.052,.049,style===3?0x293853:0x59483c);
          if(full){
            paintHand(pen,hand,side,skin,holding?'pole':reading||checking?'paper':speakingHand?'gesture':sit?'lap':side<0&&!woman&&!sport?'handle':'free');
          }else{
            shape(x,y,z,.037,.048,.038,skin);
            shape(x-side*.03,y+.006,z+(inward?.004:.025),.015,.029,.017,skin);
            for(let j=0;j<3;j++){
              const fingerX=x+side*(j-1)*.016;
              shape(fingerX,y-(wrap?.017:.04),z+(inward?.034:wrap?.025:.009),.011,.023+.002*(j%2),.016,skin);
            }
          }
        }else shape(...hand,.047,.067,.052,skin);
        if(checking)shape(holding?(portraits?.17/build:.17):.051,holding?1.19/height:1.195,holding?.205:.31,.053,.028,.004,0xf5c882,true);
      };
      const offset=vertices.length,n=indices.length;
      const holding=!!poses[i].grip&&side===1&&!sit;
      if(holding&&rain){
        // Keep only the small forearm patch; no extra mesh or full crowd morph texture.
        drawArm(true);
        const wet=vertices.splice(offset);
        if(portraits)textile.length=offset/3;
        colors.length=offset;breath.length=offset/3*2;indices.length=n;
        drawArm(false);
        arms.push({offset,wet,dry:vertices.slice(offset)});
      }else drawArm(holding);
    }
    if(painted&&!reading&&!sport&&style!==2){
      if(full&&sit&&!woman)frame.makeTranslation(0,dy+.21,.185);
      paintBag(pen,woman,full&&!sit?stride:0,full&&sit);
    }else if(sport){
      if(pupil){
        for(const side of [-1,1])limb([side*.152,1.29,.095],[0,1.193,.136],.022,.023,linen);
      }else{
        for(const side of [-1,1])limb([side*.076,1.394,.071],[0,1.149,.141],.005,.004,0x263346);
        shape(0,1.128,.14,.015,.025,.016,0xe6b342);
      }
    }else if(reading){
      // Local +Z points away from the torso. Tilt the top edge away and
      // print the open spread on the face pointing up toward the reader.
      const prev=frame;
      frame=prev.clone().multiply(new THREE.Matrix4().makeRotationX(.86).setPosition(0,1.225,.41));
      shape(0,0,0,.165,.122,.005,linen,true);
      shape(.077,.058,-.006,.067,.036,.0015,0x476772,true);
      for(let k=0;k<8;k++)shape(-.073,.092-k*.024,-.006,.064,.005,.0015,0x807567,true);
      for(let k=0;k<4;k++)shape(.077,-.012-k*.025,-.006,.066,.005,.0015,0x807567,true);
      // The reverse has its own masthead and columns.
      shape(0,.081,.006,.136,.017,.0015,0x934637,true);
      for(const side of [-1,1])for(let k=0;k<6;k++)
        shape(side*.073,.038-k*.024,.006,.061,.004,.0015,0x81796b,true);
      frame=prev;
    }else if(style===2||style===0){
      if(portraits){
        profile(0x315662,[[.942,.106,.064,-.18],[.976,.148,.093,-.183],[1.193,.153,.106,-.179],[1.286,.145,.096,-.18],[1.345,.087,.063,-.174]],12);
        profile(0x487172,[[1.199,.158,.107,-.18],[1.22,.16,.108,-.18],[1.298,.146,.094,-.18]],12);
        for(const side of [-1,1])shape(side*.083,1.19,-.275,.017,.067,.012,0x895032,true);
      }else shape(0,1.153,-.18,.15,.197,.093,0x315662,true);
      shape(0,1.087,-.277,.112,.075,.028,0xbd7538,true);
      for(const s of [-1,1]){
        limb([s*.127,1.39,-.122],[s*.125,1.387,.103],.025,.024,0x33474a);
        limb([s*.125,1.387,.103],[s*.13,1.009,.12],.024,.019,0x33474a);
      }
    }else{
      if(sit)frame.makeTranslation(0,dy+.27,.19);
      for(const z of [-.018,.205])limb([-.222,.806,.1],[-.255,.66,z],.013,.014,0x845132);
      shape(-.258,.53,.092,.084,.149,.17,0xab6535,true);
      shape(-.258,.622,.092,.089,.056,.177,0xc48749,true);
      if(portraits){
        shape(-.349,.56,.092,.006,.04,.021,0x71412b,true);
        shape(-.356,.568,.092,.005,.012,.017,0xdda454,true);
        for(const z of [-.046,.23])shape(-.344,.52,z,.005,.123,.009,0x814725,true);
      }
    }
    const headStart=vertices.length/3;
    frame=head;
    if(painted){
      paintFace(pen,woman,skin,hair,expression==='blink',expression==='speak',full?style:-1,pupil);
    }else if(portraits){
      const older=style===3||style===4,soft=style===0||style===5;
      const jaw=soft?.071:older?.094:.083;
      // Local +Z is the gaze direction. Taper the chin and leave the
      // cheekbones wider than the jaw so the profile reads in silhouette.
      const cheek=colors.length;
      profile(skin,[[-.128,.036,.044,.048],[-.105,jaw*.79,.072,.034],[-.067,jaw,.092,.019],
        [-.022,.107,.104,.012],[.023,.106,.106,.006],[.081,.109,.106],[.122,.075,.078]],12);
      // Blend warm cheeks, recessed temples and a shadow under the fringe.
      for(let k=0;k<7;k++)for(let j=0;j<12;j++){
        const idx=cheek+(k*12+j)*3;
        const warmth=k===3&&(j===1||j===11);
        const shade=[.66,.86,.96,1,.92,.72,.69][k];
        colors[idx]*=shade*(warmth?1.13:1);
        colors[idx+1]*=shade*(warmth?.78:1);
        colors[idx+2]*=shade*(warmth?.77:1);
      }
      const umber=0x61362b,blush=older?0xc27c5a:0xdf9574;
      shape(0,-.013,.113,.015,.037,.016,skin);
      shape(0,-.033,.123,.016,.012,.014,skin);
      shape(0,-.069,.111,.023,expression==='speak'?.011:.004,.004,0x904d40);
      for(const s of [-1,1]){
        shape(s*.106,-.014,.003,.018,.033,.021,skin);
        shape(s*.12,-.014,.01,.006,.02,.012,blush);

        const eyeStart=vertices.length;
        shape(s*.041,.005,.106,.016,.009,.005,0x50342b);
        shape(s*.041,seated?-.001:.004,.109,.009,.01,.004,0x261d1e);
        shape(s*.041-.003,seated?.003:.009,.113,.003,.003,.002,0xffedc9,true);
        if(expression==='blink'){
          // Flatten the eye around its local horizontal axis before baking the pose.
          const inverse=pose.clone().multiply(head).invert(),world=pose.clone().multiply(head);
          for(let k=eyeStart;k<vertices.length;k+=3){
            point.fromArray(vertices,k).applyMatrix4(inverse);
            point.y*=.09;point.applyMatrix4(world).toArray(vertices,k);
          }
        }
        limb([s*.023,.029,.112],[s*.063,.032,.094],.005,.004,older?umber:hair);
        limb([s*.048,.033,.103],[s*.072,.024,.085],.005,.003,older?umber:hair);
        shape(s*.1,.034,.002,.014,.042,.054,hair);
        if(style===3||style===1){
          // Open wire frames preserve the eyes and avoid transparent lenses.
          const metal=style===3?0x493a30:0x502e29;
          for(let j=0;j<10;j++){
            const lens=(a:number):Point=>[s*(.047+.036*Math.cos(a)),.001+.027*Math.sin(a),.128-.011*Math.cos(a)];
            limb(lens(j*Math.PI/5),lens((j+1)*Math.PI/5),.0032,.0032,metal);
          }
          limb([s*.084,.009,.114],[s*.114,.012,.003],.004,.003,metal);
        }
        if(style===4)limb([0,-.049,.119],[s*.037,-.063,.107],.009,.006,0x59372a);
      }
      if(style===3||style===1)limb([-.013,.006,.138],[.013,.006,.138],.003,.003,0x594538);
      shape(0,.086,-.013,.12,.077,.131,hair);
      shape(0,.015,-.07,.113,.11,.069,hair);
      if(older){
        const cap=style===4?0x344442:0x83624a;
        profile(cap,[[.064,.122,.128],[.078,.124,.13],[.104,.137,.144,.012],[.148,.105,.106,-.018],[.17,.039,.043,-.021]],12);
        shape(0,.079,.116,.105,.011,.054,cap);
        shape(0,.168,-.022,.014,.009,.014,0x544336);
        for(const s of [-1,1]){
          limb([s*.038,.166,-.021],[s*.101,.147,.041],.002,.002,cap);
          limb([s*.101,.147,.041],[s*.128,.103,.055],.002,.002,cap);
          limb([s*.101,.061,.041],[s*.104,.012,.033],.014,.008,hair);
        }
      }else{
        const shine=[0x674238,0x594539,0xb36a36,0,0,0x91503e][style];
        shape(-.042,.089,.073,.075,.048,.052,hair);
        for(let j=0;j<4;j++){
          limb([.043,.125-j*.009,.07+j*.009],[-.077-j*.006,.072-j*.012,.082-j*.008],.016,.005,j%2?hair:shine);
        }
        limb([.03,.12,.073],[-.082,.054,.084],.035,.015,shine);
        limb([.04,.113,.075],[.092,.047,.058],.027,.016,hair);
        if(style===0){
          shape(0,.018,-.133,.054,.051,.041,0xc58237);
          limb([0,.021,-.141],[-.023,-.146,-.163],.049,.035,hair);
          shape(-.026,-.143,-.162,.034,.039,.037,hair);
        }else if(style===5){
          shape(0,.045,-.13,.083,.073,.072,hair);
          for(const s of [-1,1])shape(s*.101,-.032,-.023,.028,.082,.086,hair);
        }else if(style===2){
          for(let j=0;j<4;j++)shape(-.07+j*.044,.114+.014*Math.sin(j),.057,.042,.049,.048,j%2?hair:shine);
        }
      }
    }else{
      profile(skin,[[-.138,.048,.061,.035],[-.095,.087,.09,.019],[-.021,.106,.106,.01],[.065,.111,.112],[.119,.081,.083]]);
      shape(0,-.021,.119,.018,.026,.023,skin);
      shape(0,-.072,.111,.024,.004,.006,0x8a483b);
      for(const s of [-1,1]){
        shape(s*.102,-.017,0,.019,.032,.019,skin);
        shape(s*.042,.007,.11,.009,.012,.008,dark);
        shape(s*.043,.029,.109,.022,.005,.006,hair);
      }
      shape(0,.086,-.013,.122,.081,.132,hair);
      shape(0,.015,-.075,.115,.115,.067,hair);
      shape(-.052,.059,.079,.063,.029,.048,hair);
      if(style===0||style===5)shape(0,-.05,-.147,.068,.107,.063,hair);
      if(style===4||style===3){
        shape(0,.115,0,.131,.069,.139,style===4?0x344442:0x75624b);
        shape(0,.089,.11,.116,.016,.1,style===4?0x344442:0x75624b);
      }
    }
    if(watch){
      const neck=new THREE.Vector3(0,1.505+dy,seated?.055:.018).applyMatrix4(pose);
      while(necks.length/4<headStart)necks.push(0,0,0,0);
      while(necks.length/4<vertices.length/3)necks.push(neck.x,neck.y,neck.z,seated?(portraits?-readingPitch:-.84):style===1?.39:.045);
    }
  }
  const geo=new THREE.BufferGeometry();
  if(portraits)geo.setAttribute('textile',new THREE.Float32BufferAttribute(textile,1));
  if(watch)geo.setAttribute('neck',new THREE.Float32BufferAttribute(necks,4));
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('breath',new THREE.Float32BufferAttribute(breath,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  if(arms.length&&rain){
    const position=geo.getAttribute('position') as THREE.BufferAttribute;
    rain.bindGrip(v=>{
      for(const {offset,dry,wet} of arms){
        for(let i=0;i<dry.length;i++)position.array[offset+i]=dry[i]+(wet[i]-dry[i])*v;
        position.addUpdateRange(offset,dry.length);
      }
      position.needsUpdate=true;
    });
  }
  const mesh=new THREE.Mesh(geo,material);mesh.name='Sunny / people';mesh.castShadow=mesh.receiveShadow=true;
  if(poses[0]?.activity==='riderHead')return mesh;
  const ground=new THREE.BufferGeometry();
  ground.setAttribute('position',new THREE.Float32BufferAttribute(shade,3));
  ground.setAttribute('color',new THREE.Float32BufferAttribute(opacity,4));
  const contact=new THREE.Mesh(ground,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  contact.name='Residents / contact';mesh.add(contact);
  return mesh;
}

export function createPassengerHead(){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96});
  const mesh=figures([{matrix:new THREE.Matrix4(),seated:false,activity:'riderHead'}],1,material,false,0,false,undefined,'estate');
  mesh.name='Passenger / portrait';
  return mesh;
}

// All targets share the same ring topology. Only weights and transforms change at runtime.
export function createQueueFigure(styleIndex:number,material:THREE.Material,grip=false,walker=false,portraits:PortraitMode=false,activity:Activity='usual'){
  const pose=[{matrix:new THREE.Matrix4(),seated:false,activity}];
  const mesh=figures(pose,styleIndex,material,false,0,false,undefined,portraits);
  const geo=mesh.geometry;
  const targets=[-1,1,0,-2,2].map(step=>figures(pose,styleIndex,material,false,step,!step,undefined,portraits).geometry);
  if(grip){
    const raised=figures([{...pose[0],grip:true}],styleIndex,material,false,0,false,undefined,portraits).geometry;
    raised.getAttribute('position').name='umbrella';
    targets.push(raised);
  }
  if(walker){
    const glance=figures([{...pose[0],lookDown:true}],styleIndex,material,false,0,false,undefined,portraits).geometry;
    glance.getAttribute('position').name='glance';
    targets.push(glance);
  }
  if(activity==='conversation'||activity==='painted'){
    for(const expression of ['blink','nod','speak','gesture'] as const){
      const target=figures([{...pose[0],expression}],styleIndex,material,false,0,false,undefined,portraits).geometry;
      target.getAttribute('position').name=expression;
      targets.push(target);
    }
  }
  for(const key of ['position','normal'] as const)geo.morphAttributes[key]=targets.map(t=>t.getAttribute(key) as THREE.BufferAttribute);
  mesh.updateMorphTargets();
  return {mesh,pose(distance:number,motion:number,sitting:number,onGround:boolean,target=mesh){
    const weights=target.morphTargetInfluences!;
    const cycle=distance/.47;
    // Keep alternating footfalls but ease the knee at each passing pose.
    const blend=(v:number)=>portraits?v*v*(3-2*v):v;
    const phase=1-2*Math.abs(cycle%2-1);
    const stride=Math.sign(phase)*blend(Math.abs(phase))*motion*(1-sitting);
    const lift=blend(1-Math.abs(phase))*motion*(1-sitting);
    weights[3]=cycle%2>=1?lift:0;weights[4]=cycle%2<1?lift:0;
    weights[0]=Math.max(0,-stride);weights[1]=Math.max(0,stride);weights[2]=sitting;
    target.children[0].visible=onGround;
  }};
}

export function dressResidents(root:THREE.Object3D,livingStop=false,queue=false,rain?:ReturnType<typeof createUmbrellas>,portraits:PortraitMode=false){
  const arrival={value:0};
  const time={value:0},material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  material.onBeforeCompile=shader=>{
    shader.uniforms.residentTime=time;
    shader.vertexShader='uniform float residentTime; attribute vec2 breath;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y+=.007*breath.x*sin(residentTime*1.73+breath.y);
      transformed.x+=.011*breath.x*sin(residentTime*.66+breath.y);
    `);
  };
  // The citybound platform faces local -Z. Look up from the paper or wrist,
  // then track the incoming bus (local -X). No extra scene nodes per joint.
  // Lighting later wraps each material independently. Capture the bare breathing pass.
  const breathe=material.onBeforeCompile;
  const platform=livingStop?material.clone():null;
  if(platform)platform.onBeforeCompile=(shader,renderer)=>{
    breathe(shader,renderer);
    shader.uniforms.secondsFromArrival=arrival;
    shader.vertexShader=`
      uniform float secondsFromArrival;
      attribute vec4 neck;
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat3 glance=mat3(1.);
      if(neck.w!=0.){
        float delay=1.2*sin(breath.y)+(neck.w<0.?1.6:0.);
        float t=secondsFromArrival-delay;
        float attention=smoothstep(-7.,-4.9,t)*(1.-smoothstep(3.,6.,t));
        float yaw=.12*sin(residentTime*.79+breath.y)+attention*mix(.86,.06,smoothstep(-4.,.5,t));
        float pitch=attention*abs(neck.w);
        float a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch);
        glance=mat3(a,0.,-b, 0.,1.,0., b,0.,a)*mat3(1.,0.,0., 0.,c,d, 0.,-d,c);
        objectNormal=glance*objectNormal;
      }
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=neck.xyz+glance*(transformed-neck.xyz);
    `);
  };
  const sets:THREE.Group[]=[];
  root.traverse(o=>{
    if(o instanceof THREE.Group&&(o.userData.residentPoses||o.children.some(p=>p.name.startsWith('adult-'))))sets.push(o);
  });
  let offset=0;
  for(const group of sets){
    const poses:Pose[]=group.userData.residentPoses??group.children.map(o=>{
      o.updateMatrix();return {matrix:o.matrix,entranceId:o.userData.entranceId,seated:o.name==='Transit / pasażer siedzący'};
    });
    const start=group.name==='Rail / oczekujący'?0:group.name==='Sunny services / people'?1:offset;
    // Keep distant entrances out of the near field's draw list.
    const cells=new Map<string,Pose[]>();
    poses.forEach(p=>{
      const e=p.matrix.elements;
      const key=poses.length>10?[Math.floor(e[12]/90),Math.floor(e[14]/90)].join('/'):'local';
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key)!.push(p);
    });
    group.clear();
    let index=start;
    for(const cell of cells.values()){
      const watch=!!platform&&group.parent?.name===SUNNY_CITYBOUND_STOP;
      const remaining=watch&&queue?cell.map((p,i)=>({...p,styleIndex:index+i})).filter((_,i)=>i!==1&&i!==2):cell;
      // Moving neighbours take over their own entrances. Preserve other outfits.
      const dressed=rain?remaining.flatMap((p,i)=>{
        if(p.entranceId==='21/entry-6'||p.entranceId==='21/entry-7')return [];
        const styleIndex=p.styleIndex??index+i;
        return [{...p,styleIndex,grip:rain.stationary(group,p.matrix,styleIndex,p.seated)}];
      }):remaining;
      if(!dressed.length){index+=cell.length;continue;}
      group.add(figures(dressed,index,watch?platform:material,watch,0,false,rain,portraits));
      index+=cell.length;
    }
    offset+=poses.length;
  }
  if(rain&&root instanceof THREE.Group){
    const readers:Pose[]=[];
    const readingRoom=new THREE.Group();
    for(const seat of SUNNY_QUARTER.benches){
      if(seat.id!=='east-garden-seat'&&seat.id!=='middle-west-seat')continue;
      const matrix=new THREE.Matrix4().makeRotationY(seat.rotation).setPosition(seat.x,.045,seat.z);
      readers.push({matrix,seated:true,grip:rain.stationary(root,matrix,3,true,()=>readingRoom.visible)});
    }
    const batch=figures(readers,3,material,false,0,false,rain,portraits);
    batch.name='Courtyard / readers';
    readingRoom.add(batch);root.add(readingRoom);
    if(rain.daily)readingRoom.name='Garden / reading hours';
  }
  return Object.assign(time,{arrival});
}
