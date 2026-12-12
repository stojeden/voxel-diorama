import * as THREE from 'three';
import {describe,expect,it} from 'vitest';
import {RainbowAtmosphere,type RainbowSpatialDomain,type RainbowFrameInput} from './RainbowAtmosphere';
import {radians} from '../units.testing';

const domain:RainbowSpatialDomain={minX:-80,maxX:610,zones:[
  {id:'sunny-lake',x:357,z:-93,baseY:-.08,jitterX:22.8,jitterZ:18.6},
  {id:'sunny-meadow-pond',x:95,z:-80,baseY:-.08,jitterX:5.4,jitterZ:3.24},
]};
function frame(rainIntensity:number):RainbowFrameInput {
  const camera=new THREE.PerspectiveCamera(45,1,.1,1500);camera.position.set(250,20,100);camera.lookAt(357,20,-93);camera.updateMatrixWorld();
  return {camera,sunDirection:new THREE.Vector3(-.8,.42,-.4).normalize(),sunElevation:radians(.42),sunColor:new THREE.Color(1,.9,.75),directSun:1,cloudCover:.12,rainIntensity,airborneMoisture:1,wind:.16,realDelta:0,elapsed:4};
}

describe('Rainbow supplied spatial domain',()=>{
  it('selects supplied water IDs and exact locked centres instead of old WorldLayout zones',()=>{
    const rainbow=new RainbowAtmosphere(()=>.5,domain),target=new THREE.Vector3();
    expect(rainbow.getSourceId()).toBe('sunny-lake');
    expect(rainbow.getSourceCenter(target)).toBe(target);
    expect(target.x).toBe(357);expect(target.z).toBe(-93);
    rainbow.debugSetSource(1);expect(rainbow.getSourceId()).toBe('sunny-meadow-pond');
    const state=rainbow.getDebugState();expect(state.sourceCenter[0]).toBe(95);expect(state.sourceCenter[2]).toBe(-80);
    expect(state.sourceCenter[1]-state.sourceRadii[1]).toBeCloseTo(-.08,10);
    rainbow.effect.dispose();
  });
  it('wraps requested indices using actual two-zone length, including negative/nonfinite input',()=>{
    const rainbow=new RainbowAtmosphere(()=>.5,domain);
    for(const [index,wanted] of [[2,0],[3,1],[-1,1],[-2,0],[-3,1],[100,0],[NaN,0],[Infinity,0]]){
      rainbow.debugSetSource(index);expect(rainbow.getDebugState().sourceIndex).toBe(wanted);
      expect(rainbow.getSourceId()).toBe(domain.zones[wanted].id);
    }
    rainbow.effect.dispose();
  });
  it('draws only from the supplied domain once per rain event with deterministic local jitter',()=>{
    // .75 picks the second of TWO zones, .5 puts jitter exactly at its centre.
    const draws=[.75,.5,.5,.5,.5,.5];let cursor=0;
    const rainbow=new RainbowAtmosphere(()=>draws[cursor++]??.5,domain);
    rainbow.update(frame(1));
    expect(rainbow.getDebugState()).toMatchObject({source:'sunny-meadow-pond',sourceIndex:1});
    expect(rainbow.getSourceCenter(new THREE.Vector3()).x).toBe(95);
    expect(rainbow.getSourceCenter(new THREE.Vector3()).z).toBe(-80);
    const used=cursor;rainbow.update(frame(1));expect(cursor).toBe(used);
    rainbow.update(frame(0));rainbow.update(frame(1));expect(cursor).toBeGreaterThan(used);
    rainbow.effect.dispose();
  });
  it('rejects empty, nonfinite and inverted domains before creating an effect',()=>{
    const invalid:RainbowSpatialDomain[]=[
      {...domain,zones:[]},{...domain,minX:NaN},{...domain,maxX:Infinity},{...domain,maxX:-80},
      {...domain,zones:[{...domain.zones[0],x:NaN}]},
      {...domain,zones:[{...domain.zones[0],baseY:Infinity}]},
      {...domain,zones:[{...domain.zones[0],jitterZ:NaN}]},
    ];
    for(const candidate of invalid)expect(()=>new RainbowAtmosphere(()=>.5,candidate)).toThrow('Invalid rainbow spatial domain');
  });
});
