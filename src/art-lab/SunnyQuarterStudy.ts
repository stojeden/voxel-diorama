import {streetFurniture} from './StreetFurniture';
import type {FilmPilot} from './FilmPilot';
import {createQuarterStudy} from './QuarterStudy';
import {SUNNY_QUARTER,getSunnyQuarterEntrances} from './SunnyQuarterLayout';
import {createSunnyQuarterServices,sunnyServicePaving,SUNNY_SERVICE_CROSSINGS} from './SunnyQuarterServices';
import {createSunnyMarketHub,sunnyHubPaving} from './SunnyMarketHub';
import {createSunnyIndustrial,sunnyIndustrialPaving,SUNNY_INDUSTRIAL_CROSSINGS} from './SunnyIndustrial';
import {createSunnyCompletion,sunnyCompletionPaving,canPlantSunnyComplete,canPlaceSunnyCompleteTree} from './SunnyCompletion';
import {createSunnyLandscape,sunnyLandscapeHeight} from './SunnyLandscape';
import {createSunnyWorldContract,type SunnyWorldContract} from './SunnyWorldContract';

/** First assembled slice of U4, not the old architectural composition enlarged. */
export function createSunnyQuarterStudy(withSigns=true,pilot?:FilmPilot,longBus=false,district=false,publicSpace=false){
  const entrances=getSunnyQuarterEntrances(),f=entrances.find(e=>e.id==='21/entry-5')!;
  const b=SUNNY_QUARTER.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
  const services=createSunnyQuarterServices(withSigns);
  const hub=createSunnyMarketHub(withSigns);
  const industrial=createSunnyIndustrial();
  const completion=createSunnyCompletion(withSigns),landscape=createSunnyLandscape();
  const quarter=createQuarterStudy({
    raisedGroundFloor:pilot?.raisedGroundFloor,neighbourhood:pilot?.neighbourhood,
    fittings:pilot?.fittings,
    rearFacade:pilot?{id:'27',build:pilot.facade}:undefined,
    name:'Osiedle Słoneczne / kompletna kompozycja U4',layout:{...SUNNY_QUARTER,crossings:[...SUNNY_QUARTER.crossings,...SUNNY_SERVICE_CROSSINGS,...SUNNY_INDUSTRIAL_CROSSINGS,{x:220,z:255,width:2.4,length:8,rotation:0},{x:454,z:136.1,width:2,length:5.5,rotation:Math.PI/2}]},
    entrances:getSunnyQuarterEntrances,canPlant:canPlantSunnyComplete,canPlaceTree:canPlaceSunnyCompleteTree,withSigns,groundHeight:sunnyLandscapeHeight,extraPavingPatches:[...sunnyServicePaving(),...sunnyHubPaving(longBus),...sunnyIndustrialPaving(),...sunnyCompletionPaving()],
    views:{
      garden:{p:[cx-205,210,cz+250],t:[cx,1,cz]},
      street:{p:[f.x+f.normal[0]*24+3,5.2,f.z+f.normal[1]*24],t:[f.x,3.5,f.z]},
      medium:{p:[115,2.8,77],t:[115,1.8,65]},
      rear:{p:[58,2.4,-17],t:[74,.8,-58]},
    },
  });
  if(pilot?.neighbourhood)quarter.group.add(streetFurniture(withSigns,pilot.raisedGroundFloor));
  pilot?.dressYard(quarter.group,canPlantSunnyComplete);
  quarter.group.add(services.group,hub.group,industrial.group,completion.group,landscape.group);
  pilot?.grove?.grass.mount(quarter.group,SUNNY_QUARTER.paths.find(p=>p.id==='meadow-walk')!.points,district?canPlantSunnyComplete:undefined,publicSpace);
  // Extended crowns are final only after all service sites and the C7.4 planting pass.
  if(pilot?.grove?.canopy.estate)pilot.grove.canopy.capture(quarter.group);
  let worldContract:SunnyWorldContract|undefined;
  return {...quarter,getWorldContract(){return worldContract??=createSunnyWorldContract(quarter.group,longBus);},update(t:number){quarter.update(t);services.update(t);hub.update(t);industrial.update(t);completion.update(t);landscape.update(t);},getSchoolView:services.getSchoolView,getPavilionView:services.getPavilionView,getMarketView:hub.getMarketView,getTerminalView:hub.getTerminalView,getHeatingView:industrial.getHeatingView,getTowerView:industrial.getTowerView,getNightShopView:completion.getNightShopView,getRailView:completion.getRailView,getParkingView:completion.getParkingView,getLakeView:landscape.getLakeView};
}
