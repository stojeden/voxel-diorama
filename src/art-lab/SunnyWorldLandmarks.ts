import type {GullMast,GullRoof} from '../world/Birds';
import {familyParts,getFamilyPlan} from './BuildingFamily';
import {getRibbonPlan,ribbonParts} from './RibbonBuilding';
import {SUNNY_QUARTER,SUNNY_QUARTER_ORIGIN,getSunnyQuarterEntrances} from './SunnyQuarterLayout';
import {quarterRect,transformQuarterPoint,type QuarterPoint,type QuarterPose} from './QuarterLayout';
import {SUNNY_SERVICE_POSES} from './SunnyQuarterServices';
import {SUNNY_INDUSTRIAL_POSES} from './SunnyIndustrial';
import {SUNNY_MARKET_BUILDING_POSE} from './SunnyMarketHub';
import {SUNNY_NIGHT_POSE,SUNNY_RAIL_POSE} from './SunnyCompletion';
import {SUNNY_WATERS} from './SunnyLandscape';
import {schoolParts} from './SchoolStudy';
import {pavilionParts} from './PavilionStudy';
import {HEATING,heatingParts} from './HeatingStudy';
import {TOWER,towerParts} from './TowerStudy';
import {nightShopParts} from './NightShopStudy';
import {railStationParts} from './RailStudy';
import {MARKET} from './Supermarket';
import {SHOP} from './ShopLayout';

export interface SunnyRoof extends GullRoof {
  id:string;
  buildingId:string;
  /** Original rendered contour; individual GullRoof rectangles stay inside it. */
  sourceFootprint:readonly QuarterPoint[];
}
type Box={x:number;y:number;z:number;w:number;h:number;d:number;rotation?:number};
const identity:QuarterPose={x:0,z:0,rotation:0};
const industrialY=.005,stationY=.025;
const boundsOf=(points:readonly QuarterPoint[])=>({minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))});
const boxBounds=(box:Box,pose:QuarterPose)=>boundsOf(quarterRect(box.x,box.z,box.w,box.d,box.rotation??0).map(p=>transformQuarterPoint(p,pose)));

/** GullRoof accepts rectangles, not concave polygons. Cut at every vertex, then
 * intersect both ends of each linear-sided strip: no landings in L-shaped holes
 * or beside a diagonal ribbon. The small inset also excludes bevel edges. */
function roofPatches(points:readonly QuarterPoint[]){
  const xs=[...new Set(points.map(p=>Math.round(p[0]*1e8)/1e8))].sort((a,b)=>a-b),cuts:number[]=[];
  for(let i=0;i<xs.length-1;i++){
    const steps=Math.ceil((xs[i+1]-xs[i])/6);
    for(let j=0;j<steps;j++)cuts.push(xs[i]+(xs[i+1]-xs[i])*j/steps);
  }
  cuts.push(xs[xs.length-1]);
  const spans=(x:number)=>{
    const zs:number[]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if((a[0]<=x&&b[0]>x)||(b[0]<=x&&a[0]>x))zs.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));
    }
    zs.sort((a,b)=>a-b);return zs.flatMap((z,i)=>i%2?[]:[[z,zs[i+1]]]);
  };
  const out:ReturnType<typeof boundsOf>[]=[];
  for(let i=0;i<cuts.length-1;i++){
    const minX=cuts[i]+.08,maxX=cuts[i+1]-.08;if(maxX-minX<.3)continue;
    for(const left of spans(minX))for(const right of spans(maxX)){
      const minZ=Math.max(left[0],right[0])+.08,maxZ=Math.min(left[1],right[1])-.08;
      if(maxZ-minZ>.3)out.push({minX,maxX,minZ,maxZ});
    }
  }
  return out;
}

/** Spatial contract only: does not build meshes, activate actors or change time.
 * Every position is in the same LOCAL coordinates as sunny-quarter. Origin is
 * published separately so a production adapter can apply it exactly once. */
export function createSunnyWorldLandmarks(root?:import('three').Group){
  const roofs:SunnyRoof[]=[];
  for(const building of SUNNY_QUARTER.buildings){
    const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
    const parts=building.kind==='ribbon'?ribbonParts(getRibbonPlan(building.variant)):familyParts(getFamilyPlan(building.variant));
    // ExtrudeGeometry depth + bevelThickness, plus the cap mesh's .02 lift.
    const lift=root?.getObjectByName(building.id)?.userData.residentialLift??0;
    const deck=lift+plan.height+.02+.18+(building.kind==='ribbon'?.025:.055);
    const raised=parts.filter(p=>lift+p.y+p.h/2>deck+.001);
    const obstacles=raised.map(p=>boxBounds(p,building));
    const peak=Math.max(deck,...raised.map(p=>lift+p.y+p.h/2));
    const sourceFootprint=plan.outline.map(p=>transformQuarterPoint(p,building));
    roofPatches(sourceFootprint).forEach((patch,i)=>roofs.push({id:`residential/${building.id}/roof-${i}`,buildingId:building.id,...patch,sourceFootprint,surfaceAt:()=>deck,peak,obstacles}));
  }

  function flatRoofs(id:string,parts:readonly (Box&{name:string})[],names:readonly string[],pose:QuarterPose,y=0){
    for(const p of parts.filter(p=>names.includes(p.name))){
      const sourceFootprint=quarterRect(p.x,p.z,p.w,p.d,p.rotation??0).map(q=>transformQuarterPoint(q,pose));
      const deck=p.y+p.h/2+y;
      const raised=parts.filter(q=>q!==p&&q.y+q.h/2+y>deck+.001);
      const bounds=boundsOf(sourceFootprint);
      const obstacles=raised.map(q=>boxBounds(q,pose)).filter(q=>q.minX<bounds.maxX&&q.maxX>bounds.minX&&q.minZ<bounds.maxZ&&q.maxZ>bounds.minZ);
      roofs.push({id:`${id}/${p.name}`,buildingId:id,...bounds,sourceFootprint,surfaceAt:()=>deck,peak:Math.max(deck,...raised.filter(q=>{const b=boxBounds(q,pose);return b.minX<bounds.maxX&&b.maxX>bounds.minX&&b.minZ<bounds.maxZ&&b.maxZ>bounds.minZ;}).map(q=>q.y+q.h/2+y)),obstacles});
    }
  }
  flatRoofs('school',schoolParts(),['main-roof','wing-roof','gym-roof','connector-roof'],SUNNY_SERVICE_POSES.school);
  flatRoofs('pavilion',pavilionParts(),['club-roof-coping','retail-roof'],SUNNY_SERVICE_POSES.pavilion);
  flatRoofs('heating',heatingParts(),['hall-roof','clerestory-roof','annex-roof'],{...SUNNY_INDUSTRIAL_POSES.heating,rotation:0},industrialY);
  flatRoofs('tower-service',towerParts(),['service-roof'],{...SUNNY_INDUSTRIAL_POSES.tower,rotation:0},industrialY);
  flatRoofs('night',nightShopParts(),['roof'],SUNNY_NIGHT_POSE);
  flatRoofs('rail',railStationParts(),['canopy','office-roof'],SUNNY_RAIL_POSE,stationY);

  // Both pyramidal roofs use four actual triangles meeting at the centre.
  function hipRoof(id:string,pose:QuarterPose,cx:number,cz:number,halfW:number,halfD:number,eave:number,peak:number){
    const sourceFootprint=quarterRect(cx,cz,halfW*2,halfD*2).map(q=>transformQuarterPoint(q,pose));
    const surfaceAt=(x:number,z:number)=>{
      const q=transformQuarterPoint([x-pose.x,z-pose.z],{...identity,rotation:-pose.rotation});
      return eave+(peak-eave)*Math.max(0,1-Math.max(Math.abs(q[0]-cx)/halfW,Math.abs(q[1]-cz)/halfD));
    };
    roofs.push({id:`${id}/roof`,buildingId:id,...boundsOf(sourceFootprint),sourceFootprint,surfaceAt,peak,obstacles:[]});
  }
  hipRoof('market',SUNNY_MARKET_BUILDING_POSE,0,-11,12.3,7.3,4.1,MARKET.roofPeak);
  for(const [id,pose] of [['grocery',SUNNY_QUARTER.shop],['grocery-main',{x:300-SHOP.center.x,z:228-SHOP.center.z,rotation:0}]] as const)
    hipRoof(id,pose,SHOP.center.x,SHOP.center.z,SHOP.width/2+.18,SHOP.depth/2+.18,SHOP.wallHeight+.1,SHOP.wallHeight+SHOP.roofHeight);

  const masts:(GullMast&{id:string})[]=[
    // Crown beacons project beyond the pod: centre radius6.36 + sphere radius.085.
    {id:'rtv',...SUNNY_INDUSTRIAL_POSES.tower,radius:Math.max(TOWER.pod.radius,6.36+.085),top:TOWER.height+industrialY},
    // The six-segment torus rim extends above the nominal stack height.
    {id:'chimney',x:SUNNY_INDUSTRIAL_POSES.heating.x+HEATING.chimney.x,z:SUNNY_INDUSTRIAL_POSES.heating.z+HEATING.chimney.z,radius:HEATING.chimney.bottomRadius,top:HEATING.chimney.height+.09*Math.sin(Math.PI/3)+industrialY},
  ];
  return {
    origin:{...SUNNY_QUARTER_ORIGIN},bounds:{...SUNNY_QUARTER.bounds},
    // Same explicit seed used by the current estate landscape placements.
    seed:203071,
    heroEntrance:{...getSunnyQuarterEntrances().find(e=>e.id==='21/entry-5')!,address:'Osiedle Słoneczne 21',staircase:'F'},
    waters:SUNNY_WATERS.map((water,i)=>({id:i===0?'lake':'meadow-pond',...water,surfaceY:-.08})),
    roofs,masts,
  };
}
