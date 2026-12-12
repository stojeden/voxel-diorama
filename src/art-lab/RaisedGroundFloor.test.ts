import {expect,test} from 'vitest';
import * as THREE from 'three';
import {familyParts,getFamilyPlan,createFamilyBuilding} from './BuildingFamily';
import {ribbonParts,getRibbonPlan,createRibbonBuilding} from './RibbonBuilding';
import {BASEMENT_HEIGHT as lift,cellarBays} from './RaisedGroundFloor';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {createSunnyWorldLandmarks} from './SunnyWorldLandmarks';

import {createFilmPilot} from './FilmPilot';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';

test('P4 raises every residential address, independent of facade fittings',()=>{
  const pilot=createFilmPilot(true,true,true,true);
  const {group}=createSunnyQuarterStudy(false,pilot);
  expect(SUNNY_QUARTER.buildings).toHaveLength(27);
  for(const {id} of SUNNY_QUARTER.buildings){
    const block=group.getObjectByName(id)!;
    expect(block.userData.residentialLift).toBe(lift);
    expect(block.getObjectByName('Estate / cellar windows')).toBeDefined();
    expect(block.getObjectByName('continuous-body')!.position.y).toBe(lift);
  }
  expect(group.getObjectByName('quarter-grocery')!.userData.residentialLift).toBeUndefined();
  pilot.grove?.dispose();
});

for(const b of SUNNY_QUARTER.buildings){
  test('raised windows and street-level doors at '+b.id,()=>{
    const root=new THREE.Group();
    const plan=b.kind==='family'?getFamilyPlan(b.variant):getRibbonPlan(b.variant);
    const original='spine' in plan?ribbonParts(plan):familyParts(plan);
    const building=b.kind==='family'?createFamilyBuilding(b.variant,check,lift):createRibbonBuilding(b.variant,undefined,check,lift);
    function check(_:THREE.Group,__:unknown,parts:ReadonlyArray<(typeof original)[number]>){
      for(const [i,p] of parts.entries()){
        if(p.purpose==='entry'&&p.h<3)expect(p.y+lift).toBeCloseTo(original[i].y);
      }
    }
    building.name=b.id;root.add(building);
    const windows=plan.openings.filter(o=>o.kind==='window'&&o.y<3);
    expect(Math.min(...windows.map(o=>o.y-o.height/2+lift))).toBeGreaterThan(2);
    expect(building.getObjectByName('Estate / cellar windows')).toBeDefined();
    for(const bay of cellarBays(plan))for(const e of plan.entrances){
      if(e.edgeId===bay.edge.id)expect(Math.abs(e.along-bay.along)).toBeGreaterThanOrEqual(2.05);
    }
    const roof=building.getObjectByName('single-roof-cap')!;
    const deck=new THREE.Box3().setFromObject(roof).max.y;
    expect(roof.position.y).toBeCloseTo(plan.height+.02+lift);
    const patch=createSunnyWorldLandmarks(root).roofs.find(p=>p.buildingId===b.id)!;
    expect(patch.surfaceAt(0,0)).toBeCloseTo(deck);
  });
}
