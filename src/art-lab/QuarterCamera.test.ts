import {expect,test} from 'vitest';
import {quarterNearPlane,liftQuarterOrbit} from './QuarterCamera';
test('quarter camera retains close inspection and recovers depth precision for the complete estate',()=>{
  expect(quarterNearPlane(2)).toBe(.5);expect(quarterNearPlane(30)).toBe(.5);
  expect(quarterNearPlane(600)).toBe(3);expect(quarterNearPlane(1600)).toBe(8);expect(quarterNearPlane(3200)).toBe(8);
  // Approximate24-bit depth step at3.2km stays well below the65cm basin depth.
  expect(3200**2/(quarterNearPlane(3200)*(2**24-1))).toBeLessThan(.08);
  expect(()=>quarterNearPlane(NaN)).toThrow();
});

test.each([[-8,-10,0],[-1,-1,-.65],[.04,0,.24],[5,-2,0],[4,2,0]])(
  'orbit stays above ground for eye %f, target %f, terrain %f',(y,t,ground)=>{
    const eye={y},target={y:t};
    liftQuarterOrbit(eye,target,ground);
    expect(eye.y).toBeGreaterThanOrEqual(Math.max(0,ground)+.065-1e-10);
    expect(target.y).toBeGreaterThanOrEqual(0);
    expect(eye.y-target.y).toBeCloseTo(y-t);
    expect(liftQuarterOrbit(eye,target,ground)).toBeCloseTo(0);
  });

test('near clipping plane stays inside ground clearance even on a long orbit',()=>{
  expect(quarterNearPlane(1600,.065)).toBeCloseTo(.052);
  expect(quarterNearPlane(1600,12)).toBe(8);
});
