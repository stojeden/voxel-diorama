import type {RibbonPlan} from './RibbonBuilding';

type Box=(x:number,y:number,width:number,height:number,back:number,front:number,color:number)=>void;

// The concrete shell and window light planes stay at the original depth.
// All profiles reuse the opaque, shadow-casting prefab batch.
export function fitParapet(plan:RibbonPlan,span:number,box:Box){
  const h=plan.height;
  box(span/2,h-.07,span,.14,.08,.48,0x897762);
  box(span/2,h+.03,span,.085,.02,.53,0xe5d5ba);
  box(span/2,.12,span,.12,.08,.46,0x9a8b76);
  for(const [j,entry] of plan.entrances.entries()){
    const x=entry.rearAlong;
    for(const s of [-1,1])box(x+s*.69,h/2,.055,h-.14,.22,.435,0x594e3e);
    for(let i=1;i<plan.floors;i++){
      box(x,3*i+.04,1.32,.08,.22,.33,0x525331);
      box(x,3*i+.095,1.32,.035,.23,.35,0xaba783);
    }
    // A few old TV aerials against the sky, anchored to the roof.
    if(j===1||j===3){
      const top=h+(j===1?1.52:2.1);
      box(x,(h+top)/2,.046,top-h,-1.7,-1.65,0x514b44);
      box(x,h+.31,.28,.32,-1.82,-1.53,0x857867);
      box(x,top-.12,1.34,.04,-1.69,-1.64,0x60594c);
      for(let k=-2;k<=2;k++)box(x+k*.29,top-.09,.029,.035,-2+k*.045,-1.33-k*.045,0x706f65);
    }
  }
}

export function fitWindow(box:Box,x:number,y:number,w:number,h:number,stair:boolean,r:number,stairSill=true){
  const d=stair?.24:.1375;
  const frame=stair?0xc1bd9b:r<.12?0x937059:r>.74?0xf9eed6:0xd9d3bb;
  for(const s of [-1,1]){
    box(x+s*(w/2-.022),y,.085,h+.05,d,d+.075,frame);
    box(x,y+s*(h/2-.02),w-.12,.084,d,d+.075,frame);
  }
  box(x+(stair?0:.105),y,.067,h-.12,d,d+.083,frame);
  if(stair||r<.28)box(x,y+h*.23,w-.12,.048,d,d+.074,frame);
  if(stair){
    if(stairSill)box(x,y-h/2-.06,w+.18,.09,.22,.39,0xd4c4a4);
    return;
  }
  // The rolled front edge of the metal sill casts a narrow second shadow.
  box(x,y-h/2-.106,w+.21,.052,.5,.55,0x766550);
  if(r>.39&&r<.51){
    // A small planter on the outside ledge, silhouetted at night.
    const dx=x+(r>.45?-.31:.34);
    box(dx,y-.637,.146,.156,.254,.406,0x985732);
    box(dx,y-.559,.174,.03,.245,.415,0xc17b4c);
    box(dx,y-.447,.024,.204,.31,.334,0x38503a);
    for(let i=0;i<5;i++){
      const side=i%2?1:-1;
      box(dx+side*.046,y-.52+i*.046,.099,.047,.29,.36,i%2?0x576e35:0x769149);
    }
  }
  if(r>.93){
    // Drying rack, two different tea towels and their folded hems.
    for(const s of [-1,1])box(x+s*.51,y-.16,.034,.049,.22,.54,0x605647);
    box(x,y-.16,1.08,.035,.49,.53,0x665748);
    for(const s of [-1,1]){
      const len=s===1?.53:.61,dx=x+s*.226;
      box(dx,y-.15-len/2,.39,len,.504,.548,s===1?0xd4b593:0xe6dbbf);
      for(const off of [.06,.12])box(dx,y-.15-len+off,.39,.029,.547,.55,s===1?0x974d38:0x586e70);
    }
  }
}

// Local coordinates are interpolated per box, independent of camera or district origin.
export const facadeVertex=`
  #ifdef ESTATE_ROOM
    vec3 widthVector=mat3(modelMatrix)*instanceMatrix[0].xyz;
    roomAxis=normalize(widthVector);
    vec3 size27=vec3(length(widthVector),instanceMatrix[1].y,instanceMatrix[2].z);
  #else
    vec3 size27=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
  #endif
  vWall27=(instanceMatrix*vec4(position,1.)).xyz;
  vCell27=vec4(position.xy,size27.xy);
  #ifdef ESTATE_ROOM
    vHome27=fract(dot((modelMatrix*instanceMatrix[3]).xyz,vec3(.317,.461,.269)));
  #else
    vHome27=fract(sin(dot(instanceMatrix[3].xy,vec2(12.9898,78.233)))*4375.5453);
  #endif
`;
export const facadeFields='varying vec3 vWall27; varying vec4 vCell27; varying float vHome27;\n';

export const renderPlaster=`
  vec2 wall27=vWall27.xy;
  float pixel27=max(.002,fwidth(wall27.y));
  float floor27=mod(wall27.y,3.);
  float seam27=min(floor27,3.-floor27);
  float edge27=1.-smoothstep(.012,.065+pixel27,seam27);
  float grain27=texture2D(cNoise,wall27*.108).r;
  float pores27=texture2D(cNoise,wall27*.033).r;
  float lime27=texture2D(cNoise,wall27*.0037).r;
  float drip27=texture2D(cNoise,wall27*vec2(.042,.0017)).r;
  float wash27=texture2D(cNoise,wall27*vec2(.009,.0012)).r;
  float rain27=smoothstep(.35,.91,.53*drip27+.47*wash27);
  float rust27=exp(-max(.0,.8-floor27)*2.6)*(1.-smoothstep(.78,.87,floor27));
  float age27=rain27*(.095+.34*rust27+.17*exp(-seam27*4.));
  float face27=smoothstep(.31,.41,-vWall27.z-4.5)*smoothstep(.06,.13,vCell27.z);
  float erosion27=.63+.22*grain27+.19*pores27+.32*lime27;
  float scar27=smoothstep(.64,.87,.51*pores27+.49*drip27);
  vec3 plaster27=mix(vec3(.91,.93,.95),vec3(1.13,1.07,.97),wash27);
  plaster27*=erosion27*(1.-age27)*(1.-.245*edge27)*(1.-.21*scar27);
  // Side returns receive less sky. Keep white paint on the joinery.
  float cavity27=(1.-smoothstep(.19,.42,-vWall27.z-4.5))*(1.-abs(cNormal.z));
  outgoingLight*=mix(vec3(1.),plaster27,face27)*(1.-.46*cavity27);
`;

// The scheduled light and the daylight pass look through the same fabrics.
const furnishings=`
  vec2 span27=vec2(1.48+.38*home27,1.34);
  vec2 hit27=(span27-sign(ray27)*pane27)/max(abs(ray27),vec2(.001));
  float travel27=min(min(hit27.x,hit27.y),2.85);
  vec2 room27=pane27+ray27*travel27;
  float ceiling27=smoothstep(1.24,1.33,room27.y);
  vec3 paint27=mix(vec3(.11,.145,.16),vec3(.39,.245,.143),home27);
  vec3 inside27=paint27*(.9-.21*travel27)*(.59+.41*ceiling27);
  float cabinet27=smoothstep(.57,.65,abs(room27.x))*(1.-smoothstep(.06,.12,room27.y));
  // A shaded floor lamp sits between the window and the far wall.
  vec2 lamp27=pane27+ray27*.78-vec2(mix(-.83,1.03,home27),-.09);
  float aa27=max(.009,fwidth(lamp27.x));
  float hasLamp27=step(.59,fract(home27*8.46));
  float stem27=hasLamp27*(1.-smoothstep(.012,.012+aa27,abs(lamp27.x)))*step(lamp27.y,0.);
  float shade27=1.-smoothstep(.0,aa27,max(abs(lamp27.x)-.185+lamp27.y*.32,abs(lamp27.y)-.126));
  inside27*=1.-.65*cabinet27;
  inside27=mix(inside27,vec3(.025,.022,.021),stem27);
  inside27=mix(inside27,vec3(.47,.26,.12),shade27*hasLamp27);
  vec2 cloth27=pane27+ray27*.115;
  float px27=max(.006,fwidth(cloth27.x));
  float fold27=sin(cloth27.x*44.+home27*6.)*(1.-smoothstep(.034,.12,px27));
  float side27=abs(cloth27.x+.22*(home27-.5))+.06*cloth27.y;
  float open27=.11+.49*fract(home27*3.79);
  float lace27=smoothstep(open27-px27,open27+px27,side27)*smoothstep(.1,.23,home27);
  vec3 textile27=mix(vec3(.39,.48,.51),vec3(.89,.71,.47),fract(home27*7.));
  inside27=mix(inside27,textile27*(.75+.24*fold27),lace27*.91);
  float blind27=smoothstep(.64-home27*.89,.68-home27*.89,cloth27.y)*step(.81,home27);
  inside27=mix(inside27,vec3(.57,.45,.28),blind27);
`;

export const litRoomVertex=`
  mat4 paneWorld=modelMatrix*instanceMatrix;
  vec3 ray=cameraPosition-paneWorld[3].xyz;
  vec3 axis=normalize(paneWorld[0].xyz);
  vec3 facing=normalize(paneWorld[2].xyz);
  // Light plane is 4 mm outside a 35 mm pane.
  vHome27=fract(dot(paneWorld[3].xyz-.0215*facing,vec3(.317,.461,.269)));
  vCell27=vec4(position.xy, length(paneWorld[0].xyz),length(paneWorld[1].xyz));
  vWall27=vec3(dot(ray,axis),ray.y,dot(ray,facing));
`;
export const litRoom=`
  vec2 pane27=vCell27.xy*vCell27.zw;
  vec2 ray27=-vWall27.xy/max(.12,vWall27.z);
  float home27=vHome27;
  ${furnishings}
  // Keep the average glow at street distance and filter the folds away.
  float pixels27=max(fwidth(pane27.x),fwidth(pane27.y));
  float detail27=1.-smoothstep(.055,.24,pixels27);
  float warmth27=.68+.34*home27;
  float soft27=.51+.54*smoothstep(-.86,.42,pane27.y);
  float lampGlow27=shade27*1.1*(1.-lace27);
  float shadeLight27=mix(soft27*(1.-.52*cabinet27)+lampGlow27,.48+.21*fold27,lace27);
  shadeLight27=mix(shadeLight27,.30,blind27);
  totalEmissiveRadiance*=warmth27*mix(.86,shadeLight27*(1.-.83*stem27),detail27);
`;

// A ray crosses a shallow curtain layer, then hits the side, ceiling or back
// of a room. Only visible glass fragments pay for this. Night cohorts remain
// separate geometry just outside the original glazing.
export const renderRoom=`
  #ifdef ESTATE_ROOM
    // Express the room in the outward-facing basis of the night plane,
    // also on edges whose construction order runs the other way.
    vec3 paneAxis=vec3(cNormal.z,0.,-cNormal.x);
    vec2 pane27=vec2(dot(paneAxis,roomAxis)*cPane.x,cPane.y)*vCell27.zw;
    vec2 ray27=-vec2(dot(cView,paneAxis),cView.y)/max(.12,dot(cView,cNormal));
  #else
    vec2 pane27=vec2(-cPane.x,cPane.y)*vCell27.zw;
    vec2 ray27=-cView.xy/max(.12,cView.z);
  #endif
  float home27=vHome27;
  float day27=smoothstep(-.06,.22,cSun.y);
${furnishings}
  float sky27=smoothstep(-.19,.28,cReflection.y+.08*(home27-.5));
  vec3 reflection27=mix(vec3(.055,.105,.114),vec3(.21,.41,.69),sky27);
  float cloud27=texture2D(cNoise,cReflection.xy*.049+cWind*.00008).r;
  reflection27+=sky27*vec3(.31,.28,.22)*smoothstep(.45,.83,cloud27);
  float flare27=pow(max(0.,dot(cReflection,cSun.xyz)),18.);
  reflection27+=vec3(3.9,1.86,.42)*flare27*cGap*cSun.w;
  float warmth27=smoothstep(.66,.93,home27)*cSun.w*cGap;
  vec3 roomLight27=inside27*(vec3(.73,.81,.94)+vec3(1.74,.94,.33)*warmth27);
  // Bright edge of the moving cloud reflected in slightly uneven panes.
  float skyBand27=1.-smoothstep(.0,.21,abs(cReflection.y-.13+.075*(home27-.5)));
  float silver27=smoothstep(.42,.85,cloud27+.14*(home27-.5));
  reflection27+=vec3(2.5,1.39,.51)*silver27*skyBand27*cSun.w*cGap;
  float sunCurtain27=smoothstep(.77,.94,home27)*smoothstep(.4,.83,cGap)*cSun.w;
  roomLight27+=vec3(.85,.46,.14)*sunCurtain27*(.64+.36*lace27);
  vec3 paneLight27=mix(roomLight27,reflection27,.27+.57*cSheen+.13*home27);
  outgoingLight=mix(outgoingLight,paneLight27*skyAccess,day27*.88*smoothstep(.72,1.,vCell27.z));
`;
