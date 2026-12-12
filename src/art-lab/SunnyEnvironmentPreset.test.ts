import {expect,test} from 'vitest';
import {parseSunnyEnvironmentPreset,SUNNY_MOMENT_PHASES} from './SunnyEnvironmentPreset';
test('default world opens before the morning trip; review can still open at dawn',()=>{
  expect(parseSunnyEnvironmentPreset(new URLSearchParams())).toEqual({moment:'morning',clockSeconds:null,weather:'auto',season:'summer',frozen:false,eclipseProgress:null});
  expect(parseSunnyEnvironmentPreset(new URLSearchParams('review=1')).moment).toBe('dawn');
});
test('explicit preset is validated and enables repeatable lab captures',()=>{
  expect(parseSunnyEnvironmentPreset(new URLSearchParams('moment=night&weather=snow&season=winter&freeze=1&eclipse=.5'))).toEqual({moment:'night',clockSeconds:null,weather:'snow',season:'winter',frozen:true,eclipseProgress:.5});
  expect(parseSunnyEnvironmentPreset(new URLSearchParams('moment=__proto__&weather=banana&eclipse=NaN&freeze=yes&clock=28:00'))).toMatchObject({moment:'morning',clockSeconds:null,weather:'auto',frozen:false,eclipseProgress:null});
  expect(parseSunnyEnvironmentPreset(new URLSearchParams('clock=07:59:50')).clockSeconds).toBe(28790);
  expect(SUNNY_MOMENT_PHASES.dawn).toBeGreaterThan(.25);expect(SUNNY_MOMENT_PHASES.night).toBeGreaterThan(.75);
});
