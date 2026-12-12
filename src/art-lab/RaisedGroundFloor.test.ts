import {expect,test} from 'vitest';
import * as THREE from 'three';
import {familyParts,getFamilyPlan,createFamilyBuilding} from './BuildingFamily';
import {ribbonParts,getRibbonPlan,createRibbonBuilding} from './RibbonBuilding';
import {BASEMENT_HEIGHT as lift,cellarBays} from './RaisedGroundFloor';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {createSunnyWorldLandmarks} from './SunnyWorldLandmarks';

for(const b of SUNNY_QUARTER.buildings.filter(b=>['6','11','21','27'].includes(b.id))){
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
