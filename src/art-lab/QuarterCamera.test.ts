import {expect,test} from 'vitest';
import {quarterNearPlane} from './QuarterCamera';
test('quarter camera retains close inspection and recovers depth precision for the complete estate',()=>{
  expect(quarterNearPlane(2)).toBe(.5);expect(quarterNearPlane(30)).toBe(.5);
  expect(quarterNearPlane(600)).toBe(3);expect(quarterNearPlane(1600)).toBe(8);expect(quarterNearPlane(3200)).toBe(8);
  // Approximate24-bit depth step at3.2km stays well below the65cm basin depth.
  expect(3200**2/(quarterNearPlane(3200)*(2**24-1))).toBeLessThan(.08);
  expect(()=>quarterNearPlane(NaN)).toThrow();
});
