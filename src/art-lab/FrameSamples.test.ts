import {expect,test} from 'vitest';
import {FrameSamples} from './FrameSamples';
test('diagnostics warm up, reject invalid samples, bound history and reset',()=>{
  const samples=new FrameSamples();
  for(let i=0;i<45;i++)samples.add(100,100);
  expect(samples.summary().samples).toBe(0);
  samples.add(NaN,1);samples.add(1,Infinity);samples.add(-1,1);
  for(let i=1;i<=200;i++)samples.add(i,i/2);
  expect(samples.summary()).toEqual({samples:180,frameP50:110,frameP95:191,cpuP95:95.5});
  samples.reset();expect(samples.summary().frameP95).toBeNull();
});
