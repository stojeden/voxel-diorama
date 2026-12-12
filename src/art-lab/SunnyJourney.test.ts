import {expect,test} from 'vitest';
import {createSunnyJourney} from './SunnyJourney';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';

test('at 08:00 the same hero boards on the estate side and leaves west with the bus',()=>{
  const study=createSunnyQuarterStudy(false),contract=study.getWorldContract();
  const journey=createSunnyJourney(study.group,contract);
  const rider=study.group.getObjectByName('Miniature / hero')!;
  const vehicle=study.group.getObjectByName('Sunny journey / citybound bus')!;
  const seat=vehicle.getObjectByName('Sunny journey / seated rider anchor')!;
  const terminal=study.group.getObjectByName('Hub / terminal stop')!;
  expect(terminal.children.some(child=>child.name.startsWith('Transit / autobus')&&child.visible)).toBe(true);
  const home=contract.entrances.find(e=>e.id===contract.heroEntrance.id)!.approach;
  expect(rider.visible).toBe(false);
  journey.update(journey.startClock);
  expect(rider.position).toMatchObject({x:home.x,z:home.z});
  const seen=new Set<string>(),last=rider.position.clone();
  for(let t=journey.startClock;t<journey.endClock;t+=.04){
    journey.update(t);
    const phase=journey.getPhase();seen.add(phase);
    if(rider.position.distanceTo(last)>.5)throw new Error(`Discontinuity at ${t.toFixed(2)}s (${phase})`);
    if(phase==='ride')expect(vehicle.worldToLocal(rider.position.clone()).distanceTo(seat.position)).toBeLessThan(1e-5);
    last.copy(rider.position);
  }
  expect([...seen]).toEqual(['walk','wait','open','board','sit','close','ride']);
  expect(vehicle.position.x).toBeLessThan(-84);
  journey.update(journey.endClock);
  expect([rider.visible,vehicle.visible,journey.getPhase()]).toEqual([false,false,'inactive']);
  journey.update(8*3600+.01);
  expect(journey.getPhase()).toBe('open');
  expect(rider.position.z).toBeCloseTo(250.6,4);
});
