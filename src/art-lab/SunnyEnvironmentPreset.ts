import type {WeatherSetting} from '../environment/Weather';
import {OPENING_SOLAR_PHASE} from '../experience/AuthoredMoments';
export type SunnyMoment='dawn'|'morning'|'day'|'golden'|'night';
export const SUNNY_MOMENT_PHASES:Record<Exclude<SunnyMoment,'morning'>,number>={dawn:OPENING_SOLAR_PHASE,day:.5,golden:.715,night:.86};
export const SUNNY_MORNING_SECONDS=7*3600+50*60;
export const SUNNY_DAY_SECONDS=24*3600;
/** Explicit lab-only checkpoint parameters. Invalid inputs do not activate a mode. */
export function parseSunnyEnvironmentPreset(params:URLSearchParams){
  const moment=params.get('moment'),weather=params.get('weather');
  const clock=/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(params.get('clock')??'');
  const eclipse=params.get('eclipse'),progress=eclipse===null?NaN:Number(eclipse);
  return {
    moment:(moment==='morning'||moment&&Object.prototype.hasOwnProperty.call(SUNNY_MOMENT_PHASES,moment)?moment:params.get('review')==='1'?'dawn':'morning') as SunnyMoment,
    clockSeconds:clock?Number(clock[1])*3600+Number(clock[2])*60+Number(clock[3]??0):null,
    weather:(['clear','cloudy','rain','snow','fog'].includes(weather??'')?weather:'auto') as WeatherSetting,
    season:params.get('season')==='winter'?'winter' as const:'summer' as const,
    frozen:params.get('freeze')==='1',
    eclipseProgress:Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):null,
  };
}
