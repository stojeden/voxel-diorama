import type {Box} from './ServiceDetail';

// The market faces +Z. Keep the 3 m vestibule, its ramps and the loading door clear.
export function marketDetail(box:Box){
  const pine=0x23584a,butter=0xffdda0,brick=0xb53f25,steel=0x475553;
  box(0,3.346,-3.714,24.3,.085,.11,butter);
  box(0,3.248,-3.809,24.1,.105,.17,pine);
  box(0,3.135,-2.36,9.12,.08,.115,brick);
  box(0,2.77,-3.799,3,.064,.06,steel);
  for(const s of [-1,1]){
    box(s*.19,1.32,-3.752,.058,.65,.089,butter);
    for(const y of [1.32,1.41])box(s*.783,y,-3.89,1.38,.043,.027,brick);
    box(s*4.3,.38,-2.54,.21,.65,.21,steel);
    box(s*4.3,2.855,-2.54,.28,.14,.24,butter);
    // Folded metal blinds shade the outer vitrines; the transom stays open below them.
    box(s*8.15,3.02,-3.615,7.72,.091,.76,pine);
    for(let i=0;i<17;i++)box(s*(4.56+i*.45),2.906,-3.235,.45,.19,.052,i%2?pine:butter);
    box(s*6.75,2.35,-3.864,10.18,.065,.09,steel);
    for(const x of [6,9.9])box(s*x,1.75,-3.88,.05,2.43,.078,pine);
    // Three shallow wooden greengrocer's bins on a continuous stand.
    box(s*8.15,.33,-3.52,4.52,.55,.72,pine);
    box(s*8.15,.64,-3.52,4.7,.09,.83,0x885a36);
    for(let b=0;b<3;b++){
      const cx=s*(6.61+1.54*b),fruit=[[0xd34327,0xac3e21],[0xe58a28,0xffac2a],[0x96a635,0xc1bd42]][s>0?b:2-b];
      for(const side of [-1,1]){
        box(cx+.7*side,.796,-3.52,.061,.23,.78,0xc29763);
        box(cx,.76,-3.52+.374*side,1.35,.15,.046,0xb98551);
      }
      for(let j=0;j<3;j++)for(let i=0;i<6;i++){
        const h=.239+.044*Math.sin(i*3+j+b);
        box(cx-.539+i*.215,.685+h*.5,-3.724+.207*j,.192,h,.186,fruit[(i+j)%2],.14*Math.sin(i+j));
      }
      box(cx+.36,.79,-3.116,.32,.151,.02,butter);
      box(cx+.36,.79,-3.101,.19,.041,.013,brick);
    }
    // Return the painted bands around the two otherwise blank service elevations.
    for(const [y,h,c] of [[.33,.48,pine],[3.62,.49,pine],[3.325,.078,butter]])
      box(s*12.029,y,-11,.064,h,14,c);
    for(const z of [-4.25,-17.75])box(s*12.099,2.026,z,.109,3.91,.132,steel);
    for(let i=0;i<7;i++)box(s*12.043,2.465,-10.65+i*.23,.094,.92,.16,i===3?brick:pine);
  }
}

// Deep plum paint, folded copper and a public phone on the short wall beside the shop.
export function nightDetail(box:Box){
  const plum=0x463546,copper=0xc58a53,cream=0xf9dda4,ink=0x292731;
  for(const s of [-1,1]){
    box(s*4.065,3.17,0,.137,.776,6.12,plum);
    for(const y of [2.835,3.506])box(s*4.147,y,0,.035,.042,6.11,copper);
    box(s*4.032,.322,0,.074,.46,6,plum);
    for(const z of [-2.856,2.88])box(s*4.092,1.438,z,.094,2.631,.115,copper);
    box(s*3.788,1.377,3.08,.099,2.497,.146,plum);
  }
  for(const [x,w] of [[-.45,2.2],[2.3,2.6]]){
    box(x,.31,3.032,w+.21,.368,.081,plum);
    box(x,.24,3.083,w+.18,.03,.044,copper);
    box(x,2.118,3.081,w,.055,.062,copper);
    for(const s of [-1,1])box(x+s*(w/2-.224),2.32,3.085,.033,.397,.05,copper);
  }
  for(let i=0;i<11;i++)box(-3.74+i*.748,3.873,0,.031,.053,6.27,0x987052);
  box(0,2.606,4.182,8.29,.047,.09,plum);
  for(let i=0;i<15;i++)box(-3.99+i*.57,2.681,4.242,.077,.102,.03,cream);
  box(4.083,.753,.5,.255,.075,2.83,copper);
  box(4.06,2.118,.5,.088,.055,2.59,copper);
  box(4.062,1.634,.5,.09,1.74,.067,plum);
  // Receiver and push keys face +X, away from the door and the delivery route.
  const blue=0x196181;
  box(4.133,1.506,2.333,.274,.852,.643,blue);
  box(4.279,1.527,2.333,.04,.68,.533,0x9aa9a7);
  box(4.321,1.495,2.507,.075,.405,.06,ink);
  for(const y of [1.308,1.69])box(4.332,y,2.507,.12,.099,.12,ink);
  box(4.308,1.735,2.249,.03,.068,.216,ink);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(4.307,1.374+j*.069,2.184+i*.065,.028,.045,.045,ink);
  box(4.28,1.981,2.333,.567,.106,.735,blue);
  box(4.556,1.981,2.333,.035,.065,.615,cream);
}
