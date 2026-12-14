import type { SunnyAnchor } from './SunnyWorldContract';

export function sunnyJourneyPath(points: readonly SunnyAnchor[], speed: number, smoothTurns = false) {
  if (points.length < 2 || !Number.isFinite(speed) || speed <= 0) throw new Error('Invalid journey path');
  let duration = 0;
  const segments = points.slice(1).flatMap((to, i) => {
    const from = points[i], dx = to.x - from.x, dz = to.z - from.z;
    const seconds = Math.hypot(dx, to.y - from.y, dz) / speed;
    if(seconds<=1e-6)return [];
    const start=duration;duration+=seconds;
    return [{ from, to, seconds, start, yaw: Math.atan2(dx, dz) }];
  });
  if (!segments.length) throw new Error('Empty journey path');
  function locate(seconds: number) {
    const time=Math.max(0,Math.min(duration,seconds));
    let lo=0,hi=segments.length-1;
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(time<segments[mid].start+segments[mid].seconds)hi=mid;else lo=mid+1;
    }
    const {from,to,yaw,start,seconds:span}=segments[lo],u=(time-start)/span;
    return {x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u,z:from.z+(to.z-from.z)*u,yaw};
  }
  return {
    duration,
    sample(seconds: number) {
      const p=locate(seconds);
      // Look along the path through the bend, keeping both feet on the surveyed route.
      if(smoothTurns && seconds>0 && seconds<duration){
        const a=locate(seconds-.26),b=locate(seconds+.26);
        p.yaw=Math.atan2(b.x-a.x,b.z-a.z);
      }
      return p;
    },
  };
}

export function sunnyJourneyTimeline(walk: number, board: number, approach:number, ride: number, hold = 0) {
  const phases = [
    ['walk',walk], ['wait',4], ['open',.85], ['board',board],
    ['sit',.65+hold], ['close',.85], ['ride',ride],
  ] as const;
  let cursor = 0;
  const windows = phases.map(([phase,duration]) => {
    const start=cursor; cursor+=duration;
    return {phase,start,end:cursor,duration};
  });
  const boardingClock=8*3600;
  const startClock=boardingClock-windows[2].start;
  return {duration:cursor,startClock,approach,sample(seconds:number) {
    const time = Math.max(0,Math.min(cursor,seconds));
    const window=windows.find(w=>time<w.end);
    return window
      ? {phase:window.phase,seconds:time-window.start,progress:(time-window.start)/window.duration}
      : {phase:'done' as const,seconds:0,progress:1};
  }};
}
