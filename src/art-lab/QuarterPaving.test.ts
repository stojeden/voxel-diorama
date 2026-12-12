import {describe,expect,test} from 'vitest';
import {partitionPaving,pavingNetwork,pavingStrip,subtractPaving,type PavingPatch,type PavingPoint} from './QuarterPaving';

const area=(points:readonly PavingPoint[])=>Math.abs(points.reduce((s,p,i)=>{const q=points[(i+1)%points.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2);
function covers(patches:readonly PavingPatch[],x:number,z:number){
  return patches.some(p=>{
    const signs=p.points.map((a,i)=>{const b=p.points[(i+1)%p.points.length];return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);});
    return signs.every(v=>v>=-1e-7)||signs.every(v=>v<=1e-7);
  });
}
function disjoint(patches:readonly PavingPatch[]){
  const surfaces=partitionPaving(patches);
  for(let i=0;i<surfaces.length;i++)for(let j=i+1;j<surfaces.length;j++){
    const before=area(surfaces[i].points),after=subtractPaving(surfaces[i].points,surfaces[j].points).reduce((sum,p)=>sum+area(p),0);
    expect(after).toBeCloseTo(before,7);
  }
  return surfaces;
}

describe('continuous quarter paving joins',()=>{
  test('one right-angle route has a square mitred outside corner without a round notch',()=>{
    const patches=pavingStrip('walk',[[-10,0],[0,0],[0,10]],2,1);
    expect(covers(patches,.99,-.99)).toBe(true);
    expect(covers(patches,1.01,-1.01)).toBe(false);
    expect(disjoint(patches).reduce((sum,p)=>sum+area(p.points),0)).toBeCloseTo(40,7);
    // Butt ends do not extend beyond the actual route into another parcel.
    expect(covers(patches,-10.01,0)).toBe(false);
    expect(covers(patches,0,10.01)).toBe(false);
  });
  test('separate road endpoints form the actual U4 5.5m/6m corner',()=>{
    const patches=pavingNetwork([
      {id:'collector',points:[[-60,145],[-60,85]],width:5.5,color:1},
      {id:'middle',points:[[-60,145],[190,145]],width:6,color:1},
    ]);
    expect(covers(patches,-62.74,147.99)).toBe(true);
    expect(covers(patches,-62.76,148.01)).toBe(false);
    disjoint(patches);
  });
  test('a T junction has no extra flared square or cap',()=>{
    const patches=pavingNetwork([
      {id:'through',points:[[-10,0],[10,0]],width:6,color:1},
      {id:'branch',points:[[0,0],[0,10]],width:4,color:1},
    ]);
    expect(covers(patches,2.01,3.01)).toBe(false);
    expect(covers(patches,1.99,3.01)).toBe(true);
    expect(disjoint(patches).reduce((sum,p)=>sum+area(p.points),0)).toBeCloseTo(148,7);
  });
  test('different materials retain their boundary instead of inventing a shared corner',()=>{
    const patches=pavingNetwork([
      {id:'road',points:[[-10,0],[0,0]],width:6,color:1},
      {id:'field',points:[[0,0],[0,10]],width:2,color:2},
    ]);
    expect(covers(patches,.99,-2.99)).toBe(false);
    disjoint(patches);
  });
  test('angled meadow bends and acute hairpins stay finite and bounded',()=>{
    const patches=pavingStrip('meadow',[[55,-2],[65,-23],[71,-45],[84,-62]],1.6,2);
    for(const patch of patches)for(const point of patch.points)expect(point.every(Number.isFinite)).toBe(true);
    disjoint(patches);
    const hairpin=pavingStrip('hairpin',[[10,0],[0,0],[10,.1]],2,2);
    for(const patch of hairpin)for(const [x,z]of patch.points){expect(x).toBeGreaterThanOrEqual(-4);expect(Math.abs(z)).toBeLessThan(5);}
    disjoint(hairpin);
  });
});
