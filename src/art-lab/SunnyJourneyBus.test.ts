import * as THREE from 'three';
import {expect,test} from 'vitest';
import {createSunnyCityboundBus,createSunnyJourneyBus,sunnyCityboundBusPose,sunnyJourneyBusPose,SUNNY_CITYBOUND_P0,SUNNY_JOURNEY_BUS_LENGTH,SUNNY_JOURNEY_P0,SUNNY_JOURNEY_PT} from './SunnyJourneyBus';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {quarterPavingPatches} from './QuarterStudy';
import {sunnyHubPaving,SUNNY_TERMINAL} from './SunnyMarketHub';
import {distanceToPolygon} from './CourtyardLayout';
import {TRANSIT,transitBusDoors} from './TransitStudy';

test('bus travels forward from the exact pickup to the exact terminal dock, with all corners on the carriageway',()=>{
  const pavement=[...quarterPavingPatches(SUNNY_QUARTER),...sunnyHubPaving()].filter(p=>p.color===0x747b78||p.color===0x777e78);
  expect(sunnyJourneyBusPose(0)).toEqual(SUNNY_JOURNEY_P0);
  expect(sunnyJourneyBusPose(1)).toEqual(SUNNY_JOURNEY_PT);
  const center=(p:ReturnType<typeof sunnyJourneyBusPose>)=>new THREE.Vector2(p.x+Math.sin(p.rotation)*TRANSIT.bus.z,p.z+Math.cos(p.rotation)*TRANSIT.bus.z);
  let prior=center(SUNNY_JOURNEY_P0);
  const yawLimit=.10;
  let lastRotation=SUNNY_JOURNEY_P0.rotation as number;
  const missed=[];
  for(let i=0;i<=900;i++){
    const p=sunnyJourneyBusPose(i/900),c=center(p),cos=Math.cos(p.rotation),sin=Math.sin(p.rotation);
    if(Math.abs(p.rotation-lastRotation)>yawLimit)missed.push({i,yaw:Math.abs(p.rotation-lastRotation)});
    lastRotation=p.rotation;
    if(i)expect(Math.abs(c.clone().sub(prior).dot(new THREE.Vector2(cos,-sin))-SUNNY_JOURNEY_BUS_LENGTH/900)).toBeLessThan(.02);
    prior=c;
    for(const dx of [-4,4])for(const dz of [-1.15,1.15]){
      const corner=[c.x+cos*dx+sin*dz,c.y-sin*dx+cos*dz] as const;
      const off=Math.min(...pavement.map(surface=>distanceToPolygon(...corner,surface.points)));
      if(off>1e-5)missed.push({i,corner,off});
      if(Math.abs(corner[1]-SUNNY_TERMINAL.z)<SUNNY_TERMINAL.platformHalfLength&&corner[0]>=SUNNY_TERMINAL.x+SUNNY_TERMINAL.platformNear)missed.push({i,corner,platform:true});
    }
  }
  expect(missed).toEqual([]);
});

test('the curb-to-door gaps permit one boarding step at both stops',()=>{
  const threshold=transitBusDoors()[0];
  expect(259-(SUNNY_JOURNEY_P0.z+threshold.z)).toBeCloseTo(.3225,5);
  expect(SUNNY_TERMINAL.x+SUNNY_TERMINAL.platformNear-(SUNNY_JOURNEY_PT.x+threshold.z)).toBeCloseTo(.5725,5);
});

test('both doors replace their fixed leaves, open inwards, and carry the rider anchor to the dock',()=>{
  const {group,seat,update}=createSunnyJourneyBus();
  const glass=group.getObjectByName('Transit / glass') as THREE.InstancedMesh;
  const matrix=new THREE.Matrix4();
  for(let i=0;i<glass.count;i++){
    glass.getMatrixAt(i,matrix);
    expect(matrix.elements[13]).not.toBeCloseTo(1.48,5);
  }
  update(1,1);
  for(const [i,door] of transitBusDoors().entries())for(const side of [-1,1]){
    const hinge=group.getObjectByName(`Sunny journey / door ${i+1} hinge ${side}`)!;
    const leaf=hinge.children[0];
    const position=group.worldToLocal(leaf.getWorldPosition(new THREE.Vector3()));
    expect(position.z).toBeLessThan(door.z-.2);
    expect(Math.abs(position.x-door.x)).toBeGreaterThan(.4);
  }
  expect(seat.parent).toBe(group);
  const rider=seat.getWorldPosition(new THREE.Vector3());
  expect(rider.y).toBeCloseTo(SUNNY_JOURNEY_PT.y+TRANSIT.bus.boardingY);
  expect(rider.x).toBeCloseTo(SUNNY_JOURNEY_PT.x+seat.position.z);
});

test('both side windows expose the seated rider instead of painting glass on opaque walls',()=>{
  const {group,seat}=createSunnyJourneyBus();
  const glass=group.getObjectByName('Transit / glass') as THREE.InstancedMesh;
  expect((glass.material as THREE.Material).transparent).toBe(true);
  group.updateMatrixWorld(true);
  for(const side of [-1,1]){
    const origin=group.localToWorld(new THREE.Vector3(seat.position.x,1.7,seat.position.z+side*3));
    const ray=new THREE.Raycaster(origin,new THREE.Vector3(0,0,-side),0,3);
    const hits=ray.intersectObject(group,true);
    expect(hits.map(hit=>hit.object.name)).toEqual(['Transit / glass']);
  }
});

test('the citybound bus docks on the north curb and drives west over the map edge',()=>{
  const pavement=quarterPavingPatches(SUNNY_QUARTER).filter(p=>p.color===0x747b78||p.color===0x777e78);
  const edge=SUNNY_QUARTER.bounds.minX;
  const entryEdge=SUNNY_QUARTER.bounds.maxX;
  const door=transitBusDoors()[0];
  const dock=sunnyCityboundBusPose(1);
  expect(dock).toEqual(SUNNY_CITYBOUND_P0);
  expect(dock.x-door.x).toBeCloseTo(208.8,5);
  expect(dock.z-door.z-251).toBeCloseTo(.3225,5);
  let prior=Infinity;
  for(const departing of [false,true]){
    for(let i=0;i<=180;i++){
      const p=departing?sunnyCityboundBusPose(1,i/180):sunnyCityboundBusPose(i/180);
      const sin=Math.sin(p.rotation),cos=Math.cos(p.rotation);
      expect(p.x).toBeLessThanOrEqual(prior+1e-6);
      expect(Math.abs(p.rotation-Math.PI)).toBeLessThan(.05);
      prior=p.x;
      for(const dx of [-4,4])for(const dz of [-1.15,1.15]){
        const x=p.x+cos*dx+sin*(TRANSIT.bus.z+dz),z=p.z-sin*dx+cos*(TRANSIT.bus.z+dz);
        if(x>=edge&&x<=entryEdge)expect(pavement.some(surface=>distanceToPolygon(x,z,surface.points)<1e-5),`(${x}, ${z})`).toBe(true);
        if(!departing&&i===0)expect(x).toBeGreaterThan(entryEdge);
        if(departing&&i===180)expect(x).toBeLessThan(edge);
      }
    }
  }
});

test('the citybound bus cannot travel with open doors',()=>{
  const {group,update}=createSunnyCityboundBus();
  const hinge=group.getObjectByName('Sunny journey / door 1 hinge 1')!;
  update(.99,1);expect(hinge.rotation.y).toBeCloseTo(0);
  update(1,1);expect(hinge.rotation.y).toBeLessThan(-1);
  update(1,1,.01);expect(hinge.rotation.y).toBeCloseTo(0);
});
