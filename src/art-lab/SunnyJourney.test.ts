import {expect,test,vi,onTestFinished} from 'vitest';
import {createSunnyJourney} from './SunnyJourney';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';

test.each([false,true])('08:00 boarding and departure (articulated with smooth turns: %s)',modern=>{
  const study=createSunnyQuarterStudy(false),contract=study.getWorldContract();
  if(modern){
    // Only the destination sign needs a canvas. Keep the full vehicle and its pivots.
    vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})});
    onTestFinished(()=>{vi.unstubAllGlobals();});
  }
  const journey=createSunnyJourney(study.group,contract,modern,modern,modern,modern);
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
  let previousYaw=rider.rotation.y,maxTurn=0;
  for(let t=journey.startClock;t<journey.endClock;t+=.04){
    journey.update(t);
    const phase=journey.getPhase();seen.add(phase);
    if(rider.position.distanceTo(last)>.5)throw new Error(`Discontinuity at ${t.toFixed(2)}s (${phase})`);
    if(phase==='ride')expect(vehicle.worldToLocal(rider.position.clone()).distanceTo(seat.position)).toBeLessThan(1e-5);
    const delta=rider.rotation.y-previousYaw;
    maxTurn=Math.max(maxTurn,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))));
    previousYaw=rider.rotation.y;
    last.copy(rider.position);
  }
  if(modern){
    const people=[0,1,2].map(i=>study.group.getObjectByName('P0 / passenger '+i)!);
    let minimum=Infinity;
    const prev=people.map(o=>o.position.clone());
    for(let i=0;i<800;i++){
      const t=28796+i*.025;
      journey.update(t);
      const positions=[...people,rider].map(o=>o.position);
      for(const [j,p] of positions.entries()){
        for(const other of positions.slice(j+1)){
          const d=p.distanceTo(other);
          if(d<.58)throw new Error('Queue overlap at '+t+' passenger '+j+' distance '+d);
          minimum=Math.min(d,minimum);
        }
        if(j<3){
          if(i&&prev[j].distanceTo(p)>.25)throw new Error('Queue jump at '+t);
          prev[j].copy(p);
        }
      }
    }
    expect(minimum).toBeGreaterThan(.58);
    expect(journey.getPhase()).toBe('ride');
    for(const [i,x] of [1.52,.28].entries()){
      const seat=vehicle.worldToLocal(people[i].position.clone());
      expect(seat.x).toBeCloseTo(x,4);
      expect(seat.z).toBeCloseTo(-1.89,4);
    }
    expect(people[2].position.x).toBeGreaterThan(215);
    journey.update(28792);
    expect(people[0].position.x).toBeCloseTo(208.7);
    expect(people[1].position.x).toBeCloseTo(207.35);
    journey.update(journey.endClock-.04);
  }
  if(modern)expect(maxTurn).toBeLessThan(.34);
  expect([...seen]).toEqual(['walk','wait','open','board','sit','close','ride']);
  expect(vehicle.position.x).toBeLessThan(-84);
  journey.update(journey.endClock);
  expect([rider.visible,vehicle.visible,journey.getPhase()]).toEqual([false,false,'inactive']);
  journey.update(8*3600+.01);
  expect(journey.getPhase()).toBe('open');
  if(modern){
    const contact=rider.getObjectByName("Passenger / contact")!;
    expect(contact.visible).toBe(true);
    journey.update(28809);expect(contact.visible).toBe(false);
    journey.update(28798);expect(contact.visible).toBe(true);
  }
  expect(rider.position.z).toBeCloseTo(250.6,4);
});
