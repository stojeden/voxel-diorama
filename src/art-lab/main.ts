import {recessServiceWindows} from './ServiceRecesses';
import {recessShopWindows} from './ShopRecesses';
import {bindFacadeSky} from './FacadeSky';
import {createGardenWalk,walks} from './GardenWalk';
import {createYardLife} from './SunnyYardLife';
import {createUmbrellas} from './SunnyUmbrellas';
import {finishServiceGround} from './ServiceGround';
import {upgradeTrain} from './Train74';
import {detailInfrastructure} from './InfrastructureDetail';
import {detailServices} from './ServiceDetail';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createTerrain } from './Terrain';
import { createArchitecture } from './Architecture';
import { createGreenery } from './Greenery';
import { createFamilyStudy, type FamilySelection } from './FamilyStudy';
import { createScalePeople } from './ScalePeople';
import { createCourtyardStudy } from './CourtyardStudy';
import { createScaleStudy } from './ScaleStudy';
import { FrameSamples } from './FrameSamples';
import { createServicePlace } from './ServicePlace';
import { createSupermarketStudy } from './Supermarket';
import { createTransitStudy } from './TransitStudy';
import { createRailStudy } from './RailStudy';
import { createSchoolStudy } from './SchoolStudy';
import { createTowerStudy } from './TowerStudy';
import { createHeatingStudy } from './HeatingStudy';
import { createNightShopStudy } from './NightShopStudy';
import { createPavilionStudy } from './PavilionStudy';
import { createMeadowStudy } from './MeadowStudy';
import { createRibbonStudy } from './RibbonStudy';
import { createQuarterStudy } from './QuarterStudy';
import {weatherViews} from './EstateWeather';
import {createFilmPilot} from './FilmPilot';
import { createSunnyQuarterStudy } from './SunnyQuarterStudy';
import {createSunnyJourney} from './SunnyJourney';
import { SUNNY_QUARTER } from './SunnyQuarterLayout';
import { fitQuarterShadow,tuneQuarterShadowBias } from './QuarterShadow';
import {canPlantSunnyComplete} from './SunnyCompletion';
import {liftQuarterOrbit,quarterNearPlane} from './QuarterCamera';
import {createActorsStudy} from './ActorsStudy';
import type {PersonRole} from './MiniaturePeople';
import {createGroundBounce} from './GroundBounce';
import {createSunnyEnvironment,type SunnyMoment} from './SunnyEnvironment';
import type {WeatherSetting} from '../environment/Weather';

const params=new URLSearchParams(location.search);
const study=params.get('study');
const isBlock21=study==='block21';
const isSunnyQuarter=study==='sunny-quarter';
const isSunnyReview=isSunnyQuarter&&params.get('review')==='1';
const isActors=study==='actors';
const isQuarter=study==='quarter'||isSunnyQuarter;
const isFamily=study==='family',isCourtyard=study==='courtyard',isScale=study==='scale',isServices=study==='services',isSupermarket=study==='supermarket',isTransit=study==='transit',isRail=study==='rail',isSchool=study==='school',isTower=study==='tower',isHeating=study==='heating',isNightShop=study==='night-shop',isPavilion=study==='pavilion',isMeadow=study==='meadow',isRibbon=study==='ribbons'||isBlock21,isExpanded=isActors||isFamily||isCourtyard||isScale||isServices||isSupermarket||isTransit||isRail||isSchool||isTower||isHeating||isNightShop||isPavilion||isMeadow||isRibbon;
if(isQuarter){
  document.body.dataset.artQuarter='';
  document.title='Miasto · Pierwszy kwartał B3';
  document.getElementById('study-description')!.textContent='B3 · pierwszy kwartał · osiedle otwarte na łąkę';
  document.getElementById('view-garden')!.textContent='Kwartał';
  document.getElementById('view-street')!.textContent='Podwórko';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Sklepik';
  const playgroundButton=document.createElement('button');
  playgroundButton.id='view-playground';playgroundButton.type='button';
  playgroundButton.textContent='Plac zabaw';playgroundButton.setAttribute('aria-pressed','false');
  document.getElementById('view-garden')!.parentElement!.appendChild(playgroundButton);
  document.getElementById('view-rear')!.textContent='Na łąkę';
  document.getElementById('places-link')!.textContent='Łamańce →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=ribbons';
  const qualityTools=document.getElementById('scale-tools')!;
  qualityTools.hidden=false;qualityTools.setAttribute('aria-label','Jakość podglądu');
  document.getElementById('scale-one')!.parentElement!.hidden=true;
  document.getElementById('scale-stats')!.style.display='none';
}
if(isSunnyQuarter){
  document.body.setAttribute('data-art-sunny-quarter','');
  document.body.toggleAttribute('data-art-sunny-clean',!isSunnyReview);
  document.title='Miasto · Słoneczne · pełna makieta U4';
  const count=SUNNY_QUARTER.buildings.length;
  const category=new Intl.PluralRules('pl').select(count);
  const noun=category==='one'?'blok':category==='few'?'bloki':'bloków';
  document.getElementById('study-description')!.textContent=`U4 · ${count} ${noun} · pełna kompozycja osiedla`;
  document.getElementById('view-street')!.textContent='Klatka F';
  document.getElementById('view-medium')!.textContent='Sklepik';
  for(const [id,label] of [['school','Szkoła'],['pavilion','Pawilony'],['market','Market'],['terminal','Pętla'],['heating','Ciepłownia'],['tower','RTV'],['night','Ćma'],['rail','Kolejka'],['parking','Parking'],['lake','Jezioro']] as const){
    const button=document.createElement('button');button.id=`view-${id}`;button.type='button';
    button.textContent=label;button.setAttribute('aria-pressed','false');
    document.getElementById('view-garden')!.parentElement!.appendChild(button);
  }
  document.getElementById('places-link')!.textContent='Sam blok 21 →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=block21';
}
if(isActors){
  document.body.dataset.artActors='';document.title='Miasto · mieszkańcy i ptaki · próba modeli';
  document.getElementById('study-description')!.textContent='Nowi mieszkańcy · 175 cm · próba ruchu';
  for(const [id,label]of [['garden','Chód'],['street','Czekanie'],['medium','Siedzenie'],['rear','Stopień'],['plan','Ptaki']]){const button=document.getElementById(`view-${id}`)!;button.hidden=false;button.textContent=label;}
  const roleTools=document.createElement('label');roleTools.id='actor-tools';roleTools.textContent='Postać: ';
  const select=document.createElement('select');select.setAttribute('aria-label','Model mieszkańca');
  for(const [value,label]of [['all','Wszyscy'],['hero','Bohater — próba'],['student','Studentka — próba'],['postman','Listonosz'],['farmer','Rolnik'],['fisherman','Wędkarz'],['resident','Mieszkaniec']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.appendChild(option);}select.value='hero';roleTools.appendChild(select);document.body.appendChild(roleTools);
  select.addEventListener('change',()=>{actors?.selectRole(select.value==='all'?null:select.value as PersonRole);frameFamily();});
  document.getElementById('places-link')!.textContent='Całe osiedle →';(document.getElementById('places-link') as HTMLAnchorElement).href='?study=sunny-quarter';
}
if(isRibbon){
  document.title='Miasto · Łamańce B3';
  document.getElementById('study-description')!.textContent='B3 · wieloklatkowe łamańce · inspiracja Ratajami';
  document.getElementById('view-garden')!.textContent='Całość';
  document.getElementById('view-street')!.textContent='Elewacja';
  document.getElementById('view-rear')!.textContent='Tyły';
  document.getElementById('family-variants')!.hidden=false;
  document.getElementById('family-variants')!.setAttribute('aria-label','Wariant łamańca');
  document.getElementById('family-all')!.textContent='Oba';
  document.getElementById('family-short')!.textContent='Niski';
  document.getElementById('family-long')!.textContent='Wysoki';
  document.getElementById('family-corner')!.hidden=true;
  for(const id of ['all','short','long'])document.getElementById(`family-${id}`)!.setAttribute('aria-pressed',String(id==='long'));
  document.getElementById('places-link')!.textContent='Łąka i rosa →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=meadow';
}
if(isBlock21){
  document.body.dataset.artQuarter='';
  document.title='Miasto · Osiedle Słoneczne 21';
  document.getElementById('study-description')!.textContent='Blok 21 · 8 klatek A–H · 5 kondygnacji · zatwierdzony obrys U4';
  document.getElementById('family-variants')!.hidden=true;
  document.getElementById('view-street')!.textContent='Klatka F';
  document.getElementById('places-link')!.textContent='Poprzedni kwartał →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=quarter';
}
if(isMeadow){
  document.body.dataset.artMeadow='';
  document.title='Miasto · Łąka i krople rosy B3';
  document.getElementById('study-description')!.textContent='B3 · południowa łąka · krople rosy i daleki horyzont';
  document.getElementById('view-garden')!.textContent='Łąka';
  document.getElementById('view-street')!.textContent='Rosa';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Bajorko';
  document.getElementById('view-rear')!.textContent='Z okna';
  document.getElementById('places-link')!.textContent='Pawilony i POZ →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=pavilion';
}
if(isPavilion){
  document.title='Miasto · Pawilony osiedlowe B3';
  document.getElementById('study-description')!.textContent='B3 · przychodnia, sklepy i klub · pawilony osiedlowe';
  document.getElementById('view-garden')!.textContent='Pawilony';
  document.getElementById('view-street')!.textContent='Sklepy';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='POZ';
  document.getElementById('view-rear')!.textContent='Klub';
  document.getElementById('places-link')!.textContent='Łąka i rosa →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=meadow';
}
if(isNightShop){
  document.title='Miasto · Ćma B3';
  document.getElementById('study-description')!.textContent='B3 · Ćma · osiedlowy sklep z nocnym charakterem';
  document.getElementById('view-garden')!.textContent='Ćma';
  document.getElementById('view-street')!.textContent='Witryna';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Lada';
  document.getElementById('view-rear')!.textContent='Dostawy';
  document.getElementById('transit-variants')!.hidden=false;
  document.getElementById('transit-variants')!.setAttribute('aria-label','Oświetlenie podglądu');
  document.getElementById('transit-stop')!.textContent='Dzień';
  document.getElementById('transit-loop')!.textContent='Noc';
  document.getElementById('places-link')!.textContent='Pawilony i POZ →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=pavilion';
}
if(isHeating){
  document.title='Miasto · Ciepłownia B3';
  document.getElementById('study-description')!.textContent='B3 · ciepłownia i teren zakładu · biblioteka miejsc';
  document.getElementById('view-garden')!.textContent='Zakład';
  document.getElementById('view-street')!.textContent='Wejście';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Instalacje';
  document.getElementById('view-rear')!.textContent='Parking';
  document.getElementById('places-link')!.textContent='Ćma →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=night-shop';
}
if(isTower){
  document.title='Miasto · Wieża RTV B3';
  document.getElementById('study-description')!.textContent='B3 · wieża RTV · symbol Miasta';
  document.getElementById('view-garden')!.textContent='Wieża';
  document.getElementById('view-street')!.textContent='Wejście';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Głowica';
  document.getElementById('view-rear')!.textContent='Zaplecze';
  document.getElementById('places-link')!.textContent='Ciepłownia →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=heating';
}
if(isSchool){
  document.title='Miasto · Szkoła B3';
  document.getElementById('study-description')!.textContent='B3 · szkoła, sala gimnastyczna i boisko · biblioteka miejsc';
  document.getElementById('view-garden')!.textContent='Szkoła';
  document.getElementById('view-street')!.textContent='Wejście';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Boisko';
  document.getElementById('view-rear')!.textContent='Łącznik';
  document.getElementById('places-link')!.textContent='Wieża RTV →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=tower';
}
if(isRail){
  document.title='Miasto · Kolejka miejska B3';
  document.getElementById('study-description')!.textContent='B3 · kolejka miejska, peron i kasa · biblioteka miejsc';
  document.getElementById('view-garden')!.textContent='Stacja';
  document.getElementById('view-street')!.textContent='Peron';
  document.getElementById('view-medium')!.hidden=false;
  document.getElementById('view-medium')!.textContent='Kasa';
  document.getElementById('view-rear')!.textContent='Tory';
  document.getElementById('places-link')!.textContent='Szkoła i boisko →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=school';
}
if(isTransit){
  document.title='Miasto · Wiata i pętla B3';
  document.getElementById('study-description')!.textContent='B3 · wiata, pasażerowie i pętla · biblioteka miejsc';
  document.getElementById('view-garden')!.textContent='Całość';
  document.getElementById('view-street')!.textContent='Z chodnika';
  document.getElementById('transit-variants')!.hidden=false;
  document.getElementById('places-link')!.textContent='Kolejka miejska →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=rail';
}
if(isServices){
  document.title='Miasto · Pawilony usługowe B3';
  document.getElementById('study-description')!.textContent='B3 · pawilony i mały plac · biblioteka miejsc';
  document.getElementById('view-garden')!.textContent='Plac';
  document.getElementById('view-rear')!.textContent='Dostawy';
  document.getElementById('places-link')!.textContent='Supermarket →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=supermarket';
}
if(isSupermarket){
  document.title='Miasto · Supermarket B3';
  document.getElementById('study-description')!.textContent='B3 · supermarket i parking · biblioteka miejsc';
  document.getElementById('view-garden')!.textContent='Parking';
  document.getElementById('view-rear')!.textContent='Dostawy';
  document.getElementById('places-link')!.textContent='Wiata i pętla →';
  (document.getElementById('places-link') as HTMLAnchorElement).href='?study=transit';
}
if(isScale){
  document.title='Miasto · Próba skali B3';
  document.getElementById('study-description')!.textContent='B3 · próba skali · nie plan osiedla';
  document.getElementById('scale-tools')!.hidden=false;
  document.getElementById('view-medium')!.hidden=false;
}
if(isCourtyard){
  const link=document.getElementById('study-switch') as HTMLAnchorElement;
  link.textContent='Próba większej skali →';link.href='?study=scale';
}
if(isFamily){
  document.title='Miasto · Rodzina bloków B3';
  document.getElementById('study-description')!.textContent='B3 · rodzina bloków · etap 1';
  const link=document.getElementById('study-switch') as HTMLAnchorElement;
  link.textContent='← Wzorcowy wycinek';link.href='art-lab.html';
  document.getElementById('family-variants')!.hidden=false;
}
if(isCourtyard){
  document.title='Miasto · Podwórko B3';
  document.getElementById('study-description')!.textContent='B3 · jedno podwórko · etap 2';
  const link=document.getElementById('courtyard-link') as HTMLAnchorElement;
  link.textContent='Wzorcowy wycinek';link.href='art-lab.html';
}

// This entry is deliberately not imported by the city: no production renderer changes.
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xe9e4d7);
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,isMeadow?.12:.5,isSunnyQuarter?4000:isMeadow?2400:isScale?1400:isQuarter||isRibbon?1200:isExpanded?500:140);
const start=new THREE.Vector3(23,19,28), target=new THREE.Vector3(0,3.4,0);
let family:ReturnType<typeof createFamilyStudy>|null=null;
let courtyard:ReturnType<typeof createCourtyardStudy>|null=null;
let scaleStudy:ReturnType<typeof createScaleStudy>|null=null;
let services:ReturnType<typeof createServicePlace>|null=null;
let supermarket:ReturnType<typeof createSupermarketStudy>|null=null;
let transit:ReturnType<typeof createTransitStudy>|null=null;
let rail:ReturnType<typeof createRailStudy>|null=null;
let school:ReturnType<typeof createSchoolStudy>|null=null;
let tower:ReturnType<typeof createTowerStudy>|null=null;
let heating:ReturnType<typeof createHeatingStudy>|null=null;
let nightShop:ReturnType<typeof createNightShopStudy>|null=null;
let pavilion:ReturnType<typeof createPavilionStudy>|null=null;
let meadow:ReturnType<typeof createMeadowStudy>|null=null;
let ribbon:ReturnType<typeof createRibbonStudy>|null=null;
let quarter:ReturnType<typeof createQuarterStudy>|ReturnType<typeof createSunnyQuarterStudy>|null=null;
let actors:ReturnType<typeof createActorsStudy>|null=null;
let cachedBounds:THREE.Box3|null=null;
const samples=new FrameSamples();
let quality='high';
let currentView='garden';
const fitPosition=(p:THREE.Vector3,t:THREE.Vector3)=>{
  if(isSunnyQuarter&&!isSunnyReview&&currentView==='garden')return p.clone().sub(t).multiplyScalar(THREE.MathUtils.clamp(.75/camera.aspect,1,1.45)).add(t);
  if(isActors)return p.clone().sub(t).multiplyScalar(Math.max(1,.75/camera.aspect)).add(t);
  // Keep the complete small storefront readable in the portrait close-up,
  // without fitting the bounds of the entire expanded neighbourhood.
  if(isSunnyQuarter&&currentView==='medium'&&camera.aspect<1)return p.clone().sub(t).multiplyScalar(1/camera.aspect).add(t);
  if(isSunnyQuarter&&currentView==='playground'&&camera.aspect<1)return p.clone().sub(t).multiplyScalar(1.2/camera.aspect).add(t);
  if(isSunnyQuarter&&['school','pavilion','market','terminal','heating','tower','night','rail','parking','lake'].includes(currentView)&&camera.aspect<1)return p.clone().sub(t).multiplyScalar(1.65/camera.aspect).add(t);
  // Meadow framing is intentional: its distant continuation must not shrink the near scene.
  if((isMeadow&&currentView!=='plan')||(isRibbon&&(currentView==='rear'||(isBlock21&&currentView==='street')))||(isQuarter&&currentView!=='garden'&&currentView!=='plan'))return p.clone();
  if((isExpanded&&!isFamily&&currentView==='street')||((isScale||isRail||isSchool||isTower||isHeating||isNightShop||isPavilion)&&currentView==='medium')||((isSchool||isTower||isHeating||isPavilion)&&currentView==='rear'))return p.clone();
  const bounded=actors??quarter??family??courtyard??scaleStudy??services??supermarket??transit??rail??school??tower??heating??nightShop??pavilion??meadow??ribbon;
  if(!bounded)return p.clone().sub(t).multiplyScalar(Math.max(1,.95/camera.aspect)).add(t);
  // Fit all eight real bounds corners; long and L-shaped blocks need more than width-only zoom.
  const bounds=cachedBounds??=bounded.getBounds(),direction=p.clone().sub(t).normalize();
  const right=new THREE.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right);
  const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  let distance=7;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const point=new THREE.Vector3(x,y,z).sub(t);
    distance=Math.max(distance,point.dot(direction)+Math.max(Math.abs(point.dot(right))/(tangent*camera.aspect*.9),Math.abs(point.dot(up))/(tangent*.82)));
  }
  return direction.multiplyScalar(distance).add(t);
};
camera.position.copy(fitPosition(start,target));
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.info.autoReset=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.domElement.setAttribute('aria-label','Obracana makieta fragmentu Osiedla Słonecznego');
document.body.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.copy(target);controls.enableDamping=true;controls.dampingFactor=.08;
controls.minDistance=7;controls.maxDistance=isScale?1100:isExpanded?330:110;controls.maxPolarAngle=isSunnyQuarter?Math.PI/2:Math.PI*.48;
if(isMeadow){controls.minDistance=.7;controls.maxDistance=700;}
if(isRibbon)controls.maxDistance=700;
if(isQuarter){controls.minDistance=2;controls.maxDistance=isSunnyQuarter?3200:950;}
if(isActors){controls.minDistance=1.2;controls.maxDistance=100;}
controls.enablePan=true;controls.update();
const ambient=new THREE.HemisphereLight(0xe9f2fa,0xb6b28f,2.0);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xffedc9,3.1);
sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-15,right:15,top:20,bottom:-15,near:1,far:65});
sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;sun.shadow.radius=3;scene.add(sun);
if(isExpanded){
  sun.position.set(-32,55,28);
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:isCourtyard?48:35,bottom:isCourtyard?-48:-35,far:180});
  sun.shadow.camera.updateProjectionMatrix();
}
if(isScale){
  sun.position.set(-45,130,80);sun.target.position.set(35,0,35);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-125,right:125,top:125,bottom:-125,far:400});sun.shadow.camera.updateProjectionMatrix();
}
if(isServices){
  sun.position.set(-18,30,18);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,far:100});sun.shadow.camera.updateProjectionMatrix();
}
if(isSupermarket){
  sun.position.set(-28,45,28);
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,far:150});sun.shadow.camera.updateProjectionMatrix();
}
if(isTransit){
  sun.position.set(-20,35,20);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,far:150});sun.shadow.camera.updateProjectionMatrix();
}
if(isRail){
  sun.position.set(-24,42,28);
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:26,bottom:-26,far:170});sun.shadow.camera.updateProjectionMatrix();
}
if(isSchool){
  sun.position.set(-32,58,36);
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:42,bottom:-42,far:210});sun.shadow.camera.updateProjectionMatrix();
}
if(isTower){
  sun.position.set(-35,100,40);sun.target.position.set(0,25,0);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-45,right:45,top:55,bottom:-45,far:240});sun.shadow.camera.updateProjectionMatrix();
}
if(isHeating){
  sun.position.set(-45,95,45);sun.target.position.set(0,12,0);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-55,right:55,top:60,bottom:-48,far:260});sun.shadow.camera.updateProjectionMatrix();
}
if(isNightShop){
  sun.position.set(-12,24,15);
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:80});sun.shadow.camera.updateProjectionMatrix();
}
if(isPavilion){
  sun.position.set(-36,58,42);sun.target.position.set(-2,2,0);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-42,right:42,top:34,bottom:-34,far:190});sun.shadow.camera.updateProjectionMatrix();
}
if(isRibbon){
  sun.position.set(-70,135,90);sun.target.position.set(40,10,0);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-130,right:130,top:115,bottom:-115,far:420});sun.shadow.camera.updateProjectionMatrix();
}
if(isQuarter){
  sun.position.set(-85,140,95);sun.target.position.set(0,0,-15);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-120,right:120,top:110,bottom:-110,far:420});sun.shadow.camera.updateProjectionMatrix();
}
if(isMeadow){
  const mist=new THREE.Color(0xdfe5d9);
  scene.background=mist;scene.fog=new THREE.Fog(mist,160,760);
  // A quiet morning gradient gives the open horizon depth without importing the product sky.
  const skyGeometry=new THREE.SphereGeometry(1800,24,12),skyPositions=skyGeometry.getAttribute('position'),skyColours:number[]=[];
  const skyTop=new THREE.Color(0xb3cdd5);
  for(let i=0;i<skyPositions.count;i++){
    const blend=THREE.MathUtils.smoothstep(skyPositions.getY(i)/1800,0,.65),colour=mist.clone().lerp(skyTop,blend);
    skyColours.push(colour.r,colour.g,colour.b);
  }
  skyGeometry.setAttribute('color',new THREE.Float32BufferAttribute(skyColours,3));
  const sky=new THREE.Mesh(skyGeometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));
  sky.name='Meadow / morning backdrop';sky.renderOrder=-100;scene.add(sky);
  ambient.intensity=1.65;sun.intensity=2.5;sun.color.setHex(0xffe2ac);
  sun.position.set(-70,45,140);sun.target.position.set(-10,0,0);scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-70,right:70,top:65,bottom:-65,far:330});sun.shadow.camera.updateProjectionMatrix();
}
const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(isScale?500:200,isScale?500:200),new THREE.ShadowMaterial({color:0x53604b,opacity:.15}));
backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-.64;backdrop.receiveShadow=true;scene.add(backdrop);
const world=new THREE.Group();scene.add(world);
family=isFamily?createFamilyStudy():null;
courtyard=isCourtyard?createCourtyardStudy():null;
scaleStudy=isScale?createScaleStudy():null;
services=isServices?createServicePlace():null;
supermarket=isSupermarket?createSupermarketStudy():null;
transit=isTransit?createTransitStudy():null;
rail=isRail?createRailStudy():null;
school=isSchool?createSchoolStudy():null;
tower=isTower?createTowerStudy():null;
heating=isHeating?createHeatingStudy():null;
nightShop=isNightShop?createNightShopStudy():null;
pavilion=isPavilion?createPavilionStudy():null;
meadow=isMeadow?createMeadowStudy():null;
ribbon=isRibbon?createRibbonStudy(isBlock21):null;
const stage=params.get('pilot');
const canopyBounce=isSunnyQuarter&&stage==='8.3';
const windowStudy=stage==='8.2w'||canopyBounce;
const fineShadows=stage==='8.2e'||windowStudy;
const treeStudy=stage==='8.2d'||fineShadows;
const stableSun=isSunnyQuarter&&((stage==='8.2c'||treeStudy)?'district':stage==='8.2b');
const bounceStudy=!!stableSun||isSunnyQuarter&&stage==='8.2';
const skyStudy=bounceStudy||isSunnyQuarter&&stage==='8.1';
const gallery=skyStudy||isSunnyQuarter&&stage==='6.11a';
const estatePeople=gallery||isSunnyQuarter&&stage==='6.10d';
const painted=estatePeople||isSunnyQuarter&&stage==='6.10c';
const schoolDay=painted||isSunnyQuarter&&stage==='6.10b';
const portraits=estatePeople?'estate':schoolDay||isSunnyQuarter&&stage==='6.10';
const natural=!!portraits||isSunnyQuarter&&stage==='6.9';
const lush=natural||isSunnyQuarter&&stage==='6.8';
const daily=lush||isSunnyQuarter&&stage==='6.7';
const yardLife=daily||isSunnyQuarter&&stage==='6.6';
const queue=isSunnyQuarter&&(yardLife||stage==='6.5')&&!(isSunnyReview&&params.get('fastClock')==='1');
const livingStop=yardLife||queue||isSunnyQuarter&&(stage==='6.4'||stage==='6.5');
const morningRide=livingStop||isSunnyQuarter&&stage==='6.3';
const publicSpace=morningRide||stage==='6.2';
const estate=publicSpace||stage==='6';
const phenomena=estate||stage==='5';
const planted=stage==='3'||stage==='4'||phenomena;
const renewal=estate||phenomena&&params.get('challenge')==='7.6';
const residents=renewal||phenomena&&params.get('challenge')==='7.5';
const district=residents||phenomena&&params.get('challenge')==='7.4';
const industry=district||phenomena&&params.get('challenge')==='7.3';
const civic=industry||phenomena&&params.get('challenge')==='7.2';
const housing=civic||phenomena&&params.get('challenge')==='7.1';
const neighbourhood=housing||(phenomena&&params.get('challenge')==='7');
const streets=neighbourhood||(phenomena&&params.get('challenge')==='6');
const apartments=streets||(phenomena&&params.get('challenge')==='5');
const pilot=isSunnyQuarter&&(stage==='1'||stage==='2'||planted)
  ?createFilmPilot(stage!=='1',planted,planted&&params.get('basement')!=='0',stage==='4'||phenomena,apartments,streets,neighbourhood,housing,estate,fineShadows,windowStudy):undefined;
if(natural)pilot?.grove?.grass.paint(SUNNY_QUARTER.paths);
quarter=isSunnyQuarter?createSunnyQuarterStudy(true,pilot,industry,district,publicSpace):isQuarter?createQuarterStudy():null;
if(civic&&pilot&&quarter)detailServices(quarter.group,pilot,true,renewal,gallery);
if(industry&&pilot&&quarter)detailInfrastructure(quarter.group,pilot,true,district);
if(windowStudy&&isSunnyQuarter&&quarter){
  recessServiceWindows(quarter.group);
  recessShopWindows(quarter.group);
}
if(district&&quarter)upgradeTrain(quarter.group.getObjectByName('Sunny / municipal rail station')!,true,residents);
actors=isActors?createActorsStudy():null;
if(actors)fitQuarterShadow(sun,new THREE.Box3(new THREE.Vector3(-12,-.2,-5),new THREE.Vector3(13,4,7)));
if(isSunnyQuarter&&quarter)fitQuarterShadow(sun,quarter.getBounds());
const greenery=isExpanded||isQuarter?null:createGreenery();
if(actors)world.add(actors.group);
else if(quarter)world.add(quarter.group);
else if(family)world.add(family.group);
else if(courtyard)world.add(courtyard.group);
else if(scaleStudy)world.add(scaleStudy.group);
else if(services)world.add(services.group);
else if(supermarket)world.add(supermarket.group);
else if(transit)world.add(transit.group);
else if(rail)world.add(rail.group);
else if(school)world.add(school.group);
else if(tower)world.add(tower.group);
else if(heating)world.add(heating.group);
else if(nightShop)world.add(nightShop.group);
else if(pavilion)world.add(pavilion.group);
else if(meadow)world.add(meadow.group);
else if(ribbon)world.add(ribbon.group);
else {world.add(createTerrain(),createArchitecture(),createScalePeople());world.add(greenery!.group);}

const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
const sunnyQuarter=isSunnyQuarter?quarter as ReturnType<typeof createSunnyQuarterStudy>:null;
// Capture navigation before replacing the old anonymous collision geometry.
const groundNavigation=residents?sunnyQuarter?.getWorldContract().navigation:undefined;
function constrainOrbit(){
  const eye=camera.position;
  const ground=groundNavigation?.surfaceAt(eye.x,eye.z)?.heightAt(eye.x,eye.z);
  if(liftQuarterOrbit(eye,controls.target,ground))camera.updateMatrixWorld();
  const near=quarterNearPlane(eye.distanceTo(controls.target),eye.y-Math.max(0,ground??0));
  if(Math.abs(near-camera.near)>.005){camera.near=near;camera.updateProjectionMatrix();}
}
if(publicSpace&&sunnyQuarter)sunnyQuarter.group.userData.serviceGround=finishServiceGround(sunnyQuarter.group);
const rainGear=yardLife&&sunnyQuarter?createUmbrellas(sunnyQuarter.group,sunnyQuarter.getWorldContract(),daily):undefined;
const groundBounce=bounceStudy&&sunnyQuarter?createGroundBounce(sunnyQuarter.group,canopyBounce?pilot?.grove?.canopy.crownShade:undefined):undefined;
const sunnyEnvironment=isSunnyQuarter&&quarter?createSunnyEnvironment(scene,renderer,camera,quarter.group,quarter.getBounds(),pilot,phenomena,livingStop,queue,rainGear,lush?canPlantSunnyComplete:undefined,portraits,schoolDay,groundBounce,stableSun):null;
const facadeSky=skyStudy&&sunnyQuarter?bindFacadeSky(
  sunnyQuarter.group.getObjectByName('27') as THREE.Group,
  renderer.getContext().getParameter(WebGL2RenderingContext.MAX_3D_TEXTURE_SIZE),groundBounce,stableSun
):null;
const journey=sunnyQuarter&&!(isSunnyReview&&params.get('fastClock')==='1')
  ?createSunnyJourney(sunnyQuarter.group,sunnyQuarter.getWorldContract(),industry,morningRide,livingStop,queue,rainGear,portraits):null;
const neighbours=yardLife&&sunnyQuarter?createYardLife(sunnyQuarter.group,sunnyQuarter.getWorldContract(),daily,portraits,schoolDay,painted):null;
neighbours?.actors.forEach((actor,i)=>rainGear?.moving(actor,i?2:1));
const gardenWalk=daily&&sunnyQuarter?createGardenWalk(sunnyQuarter.group,sunnyQuarter.getWorldContract(),portraits):null;
const readers=daily?sunnyQuarter?.group.getObjectByName('Garden / reading hours'):null;
if(gardenWalk)rainGear?.moving(gardenWalk.actor,4);
const umbrellas=rainGear?.finish();
if(sunnyEnvironment){scene.remove(ambient,sun,sun.target);backdrop.visible=false;}
const renderTarget=sunnyEnvironment?null:new THREE.WebGLRenderTarget(size.x,size.y,{samples:4});
const composer=renderTarget?new EffectComposer(renderer,renderTarget):null;
const ao=composer?new SSAOPass(scene,camera,innerWidth,innerHeight):null;
if(composer&&ao){composer.addPass(new RenderPass(scene,camera));ao.kernelRadius=.65;ao.minDistance=.0008;ao.maxDistance=.055;composer.addPass(ao);composer.addPass(new OutputPass());}
const debug={ready:true,frames:0,view:'garden',getMetrics:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,camera:camera.position.toArray(),target:controls.target.toArray(),canvases:document.querySelectorAll('canvas').length,quality,quarters:scaleStudy?.count??1,pixelRatio:renderer.getPixelRatio(),viewport:[innerWidth,innerHeight],visibility:document.visibilityState,...samples.summary()})};
Object.assign(window,{__ART_LAB__:debug});
let following=false,autoFrame=false;
controls.addEventListener('start',()=>{autoFrame=false;});
const platformTarget=new THREE.Vector3(208.8,1.18,250.6);
function frameRide(clock:number,position:THREE.Vector3){
  // Stay between the shelter and the bus, then pull back above the roof on departure.
  const approach=THREE.MathUtils.smoothstep(clock,28780,28791);
  const departure=queue?THREE.MathUtils.smoothstep(clock,28806.5,28812):THREE.MathUtils.smoothstep(clock,28802,28809);
  if(queue){
    const focus=THREE.MathUtils.smoothstep(clock,28800.85,28802)*(1-departure);
    controls.target.copy(position);controls.target.y+=1;controls.target.lerp(platformTarget,focus);
    if(clock>=28804){
      // Stay outside the shelter eave until we clear its western end.
      const west=THREE.MathUtils.smoothstep(clock,28804,28808);
      camera.position.set(
        position.x-3.45-7*west,
        position.y+2.35+6*west,
        THREE.MathUtils.lerp(250.96,position.z-13,departure),
      );
      camera.lookAt(controls.target);
      return;
    }
  }
  camera.position.set(
    position.x-3.4-(queue?.05:.85)*approach-7*departure,
    position.y+2.8-.45*approach+6*departure,
    THREE.MathUtils.lerp(position.z+5,250.96,approach)*(1-departure)+(position.z-13)*departure,
  );
  camera.lookAt(controls.target);
}
const lastRider=new THREE.Vector3(),rideDelta=new THREE.Vector3();
let seekRide:((seconds:number)=>void)|undefined;
let toggleSky:((compareCanopy:boolean)=>void)|undefined;
if(sunnyEnvironment){
  Object.assign(debug,{environment:sunnyEnvironment,...(morningRide?{journey}:{}),...(umbrellas?{umbrellas,neighbours,gardenWalk,readers}:{})});
  const tools=document.createElement('section');tools.id='environment-tools';tools.setAttribute('aria-label','Pora dnia i pogoda');
  const addSelect=(label:string,options:readonly (readonly [string,string])[],initial:string,onChange:(value:string)=>void)=>{
    const row=document.createElement('label');row.textContent=label;const select=document.createElement('select');select.setAttribute('aria-label',label);
    for(const [value,text]of options){const option=document.createElement('option');option.value=value;option.textContent=text;select.appendChild(option);}select.value=initial;select.addEventListener('change',()=>onChange(select.value));row.appendChild(select);tools.appendChild(row);return select;
  };
  const initialEnvironment=sunnyEnvironment.getState();
  const pause=document.createElement('button');
  const momentSelect=addSelect('Pora dnia',[['dawn','Świt'],['morning','Poranek'],['day','Dzień'],['golden','Złota godzina'],['night','Noc'],
    ...(pilot?.cinematic?[['cycle','Pełna doba'] as const]:[])],initialEnvironment.moment,v=>{
      following=false;
      const cycle=v==='cycle';
      sunnyEnvironment.setCycle(cycle);
      sunnyEnvironment.setMoment(cycle?'dawn':v as SunnyMoment);
      if(cycle){
        sunnyEnvironment.setPaused(false);
        pause.textContent='Zatrzymaj czas';pause.setAttribute('aria-pressed','false');
      }
    });
  addSelect('Pogoda',[['auto','Automatyczna'],['clear','Pogodnie'],['cloudy','Pochmurno'],['rain','Deszcz'],['snow','Śnieg'],['fog','Mgła']],initialEnvironment.weatherSetting,v=>sunnyEnvironment.setWeather(v as WeatherSetting));
  if(facadeSky){
    const modes:[string,string][]=[['0','A · bazowe'],['1','B · wnęki']];
    if(bounceStudy)modes.push(['2','C · odbicie']);
    if(canopyBounce)modes.push(['3','D · cień koron']);
    const select=addSelect('Światło · 27',modes,canopyBounce?'3':bounceStudy?'2':'1',value=>{
      if(canopyBounce)groundBounce?.setCanopyEnabled(value==='3');
      facadeSky.setEnabled(value!=='0',value==='2'||value==='3');
      samples.reset();
      select.blur();
    });
    tools.style.flexWrap='wrap';
    select.title=(bounceStudy?'Shift+M parter. ':'')+'Przełącz światło klawiszem \\. Shift+V loggie, Shift+N wejście, 0 okna.';
    if(canopyBounce)select.title+=' Shift+5 wejście 27E, Shift+6 od podwórka. Shift+\\ porównuje C i D.';
    toggleSky=compareCanopy=>{
      if(canopyBounce&&compareCanopy)select.value=select.value==='3'?'2':'3';
      else select.selectedIndex=(select.selectedIndex+1)%modes.length;
      select.dispatchEvent(new Event('change'));
    };
  }
  if(phenomena&&!isSunnyReview){
    const button=document.createElement('button');
    button.id='solar-event';button.textContent='Zaćmienie';
    button.addEventListener('click',()=>{
      following=false;
      const event=sunnyEnvironment.getState().eclipse;
      if(event.running||(event.progress>0&&event.progress<1)){
        sunnyEnvironment.setMoment(sunnyEnvironment.getState().moment);
        button.setAttribute('aria-pressed','false');
      }else{
        sunnyEnvironment.setPaused(false);
        sunnyEnvironment.startEclipse();
        button.setAttribute('aria-pressed','true');
      }
      button.blur();
    });
    tools.appendChild(button);
  }
  if(isSunnyReview){
  addSelect('Pora roku',[['summer','Lato'],['winter','Zima']],initialEnvironment.season,v=>sunnyEnvironment.setSeason(v as 'summer'|'winter'));
  const eclipseButton=document.createElement('button');eclipseButton.textContent='Zaćmienie';eclipseButton.addEventListener('click',()=>sunnyEnvironment.startEclipse());tools.appendChild(eclipseButton);
  pause.textContent=initialEnvironment.paused?'Wznów czas':'Zatrzymaj czas';pause.setAttribute('aria-pressed',String(initialEnvironment.paused));pause.addEventListener('click',()=>{const stopped=!sunnyEnvironment.getState().paused;sunnyEnvironment.setPaused(stopped);pause.textContent=stopped?'Wznów czas':'Zatrzymaj czas';pause.setAttribute('aria-pressed',String(stopped));});tools.appendChild(pause);
  }
  if(morningRide&&journey)seekRide=seconds=>{
    sunnyEnvironment.setCycle(false);
    sunnyEnvironment.seekMorning(seconds);
    sunnyEnvironment.setPaused(false);
    momentSelect.value='morning';
    pause.textContent='Zatrzymaj czas';pause.setAttribute('aria-pressed','false');
    journey.update(seconds);
  };
  const status=document.createElement('output');status.id='environment-status';tools.appendChild(status);document.body.appendChild(tools);
}
document.getElementById('loading')!.remove();
const poses={garden:{p:start,t:target},street:{p:new THREE.Vector3(15,7.8,19),t:new THREE.Vector3(-.5,4,-1.5)},medium:{p:new THREE.Vector3(-45,28,50),t:new THREE.Vector3(-3,4,0)},rear:{p:new THREE.Vector3(-23,20,-28),t:new THREE.Vector3(-2,4,-3)},plan:{p:new THREE.Vector3(.1,45,20),t:new THREE.Vector3(0,3.4,0)},playground:{p:new THREE.Vector3(),t:new THREE.Vector3()},school:{p:new THREE.Vector3(),t:new THREE.Vector3()},pavilion:{p:new THREE.Vector3(),t:new THREE.Vector3()},market:{p:new THREE.Vector3(),t:new THREE.Vector3()},terminal:{p:new THREE.Vector3(),t:new THREE.Vector3()},heating:{p:new THREE.Vector3(),t:new THREE.Vector3()},tower:{p:new THREE.Vector3(),t:new THREE.Vector3()},night:{p:new THREE.Vector3(),t:new THREE.Vector3()},rail:{p:new THREE.Vector3(),t:new THREE.Vector3()},parking:{p:new THREE.Vector3(),t:new THREE.Vector3()},lake:{p:new THREE.Vector3(),t:new THREE.Vector3()}};
let destination:typeof poses.garden|null=null;
const ids=isSunnyQuarter?['garden','street','medium','rear','plan','playground','school','pavilion','market','terminal','heating','tower','night','rail','parking','lake'] as const:['garden','street','medium','rear','plan'] as const;
for(const id of ids)document.getElementById(`view-${id}`)!.addEventListener('click',()=>{
  following=false;
  actors?.selectView(id);
  destination=poses[id];debug.view=id;currentView=id;
  samples.reset();
  controls.maxPolarAngle=isSunnyQuarter?Math.PI/2:isMeadow||isQuarter||(isExpanded&&!isFamily&&id==='street')||((isRail||isSchool||isTower||isHeating||isNightShop||isPavilion)&&id==='medium')||((isSchool||isTower||isHeating||isPavilion)&&id==='rear')?Math.PI*.499:Math.PI*.48;
  for(const key of ids)document.getElementById(`view-${key}`)!.setAttribute('aria-pressed',String(key===id));
});
controls.addEventListener('start',()=>{destination=null;samples.reset();});
controls.addEventListener('end',()=>samples.reset());
function frameFamily(){
  const bounded=actors??quarter??family??courtyard??scaleStudy??services??supermarket??transit??rail??school??tower??heating??nightShop??pavilion??meadow??ribbon;
  if(!bounded)return;
  cachedBounds=bounded.getBounds();
  const bounds=cachedBounds,center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  if(!tower&&!ribbon)center.y=heating?10:services||supermarket||transit||rail||nightShop?1.7:pavilion?2.5:4;
  const span=Math.max(size.x,size.z,15);
  poses.garden={p:center.clone().add(new THREE.Vector3(span*.85,span*.62,span*1.13)),t:center.clone()};
  if(courtyard||scaleStudy)poses.garden={p:center.clone().add(new THREE.Vector3(-span*.9,span*.9,span*1.05)),t:center.clone()};
  poses.street={p:center.clone().add(new THREE.Vector3(span*.6,span*.23,span*.92)),t:center.clone()};
  if(courtyard||scaleStudy)poses.street={p:new THREE.Vector3(-15,1.8,6),t:new THREE.Vector3(-8.4,1.6,.41)};
  if(services)poses.street={p:new THREE.Vector3(0,1.8,9),t:new THREE.Vector3(0,1.7,-1)};
  if(supermarket)poses.street={p:new THREE.Vector3(0,1.8,4.8),t:new THREE.Vector3(0,1.7,-4)};
  if(rail){
    const view=rail.getStreetView();
    poses.street={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};
    poses.medium={p:new THREE.Vector3(11,1.85,18),t:new THREE.Vector3(6.5,1.7,12.5)};
    poses.garden={p:center.clone().add(new THREE.Vector3(span*.65,span*.63,span*.9)),t:center.clone()};
  }
  if(school){
    const view=school.getStreetView();
    poses.street={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};
    poses.medium={p:new THREE.Vector3(41,11,22),t:new THREE.Vector3(19,1.2,13)};
    poses.garden={p:center.clone().add(new THREE.Vector3(span*.82,span*.68,span*1.05)),t:center.clone()};
  }
  if(tower){
    const view=tower.getStreetView(),crown=tower.getCrownView();
    poses.street={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};
    poses.medium={p:new THREE.Vector3(...crown.p),t:new THREE.Vector3(...crown.t)};
    poses.garden={p:center.clone().add(new THREE.Vector3(span*.9,span*.35,span*1.25)),t:center.clone()};
  }
  if(heating){
    const view=heating.getStreetView(),plant=heating.getPlantView();
    poses.street={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};
    poses.medium={p:new THREE.Vector3(...plant.p),t:new THREE.Vector3(...plant.t)};
    poses.garden={p:center.clone().add(new THREE.Vector3(span*.85,span*.7,span*1.1)),t:center.clone()};
  }
  if(nightShop){
    const street=nightShop.getStreetView(),counter=nightShop.getCounterView();
    poses.street={p:new THREE.Vector3(...street.p),t:new THREE.Vector3(...street.t)};
    poses.medium={p:new THREE.Vector3(...counter.p),t:new THREE.Vector3(...counter.t)};
  }
  if(pavilion){
    const street=pavilion.getStreetView(),clinic=pavilion.getClinicView();
    poses.street={p:new THREE.Vector3(...street.p),t:new THREE.Vector3(...street.t)};
    poses.medium={p:new THREE.Vector3(...clinic.p),t:new THREE.Vector3(...clinic.t)};
    poses.garden={p:center.clone().add(new THREE.Vector3(span*.45,span*.66,span*1.15)),t:center.clone()};
  }
  if(meadow){
    const overview=meadow.getMeadowView(),dew=meadow.getDewView(),puddle=meadow.getPuddleView();
    poses.garden={p:new THREE.Vector3(...overview.p),t:new THREE.Vector3(...overview.t)};
    poses.street={p:new THREE.Vector3(...dew.p),t:new THREE.Vector3(...dew.t)};
    poses.medium={p:new THREE.Vector3(...puddle.p),t:new THREE.Vector3(...puddle.t)};
  }
  if(ribbon){const view=ribbon.getStreetView();poses.street={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};}
  if(transit){
    const view=transit.getStreetView();
    poses.street={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};
    const approach=new THREE.Vector3(view.p[0]-view.t[0],6,view.p[2]-view.t[2]).normalize().multiplyScalar(span*1.5);
    poses.garden={p:center.clone().add(approach),t:center.clone()};
  }
  poses.rear={p:center.clone().add(new THREE.Vector3(-span*.85,span*.62,-span*1.13)),t:center.clone()};
  if(school)poses.rear={p:new THREE.Vector3(14.5,2.05,1),t:new THREE.Vector3(14.5,1.9,-11)};
  if(tower)poses.rear={p:new THREE.Vector3(7,2.1,10),t:new THREE.Vector3(10,1.8,-3)};
  if(heating)poses.rear={p:new THREE.Vector3(-8,9,31),t:new THREE.Vector3(-17,1,20)};
  if(pavilion){const club=pavilion.getClubView();poses.rear={p:new THREE.Vector3(...club.p),t:new THREE.Vector3(...club.t)};}
  if(meadow){const windowView=meadow.getWindowView();poses.rear={p:new THREE.Vector3(...windowView.p),t:new THREE.Vector3(...windowView.t)};}
  if(ribbon){const view=ribbon.getRearView();poses.rear={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};}
  if(transit){
    const approach=poses.garden.p.clone().sub(center);
    poses.rear={p:center.clone().add(new THREE.Vector3(-approach.x,approach.y,-approach.z)),t:center.clone()};
  }
  poses.plan={p:center.clone().add(new THREE.Vector3(.1,span*1.65,span*.45)),t:center.clone()};
  if(quarter){
    const views=quarter.getViews();
    for(const id of ['garden','street','medium','rear'] as const)poses[id]={p:new THREE.Vector3(...views[id].p),t:new THREE.Vector3(...views[id].t)};
    const play=quarter.getPlaygroundView();
    if(play)poses.playground={p:new THREE.Vector3(...play.p),t:new THREE.Vector3(...play.t)};
    if(play&&isSunnyQuarter&&!isSunnyReview){
      const focus=poses.playground.t.clone().add(new THREE.Vector3(42,10,0));
      const position=poses.playground.p.clone();position.y=18;
      poses.garden={p:position,t:focus};
    }
    if('getSchoolView' in quarter && 'getPavilionView' in quarter){
      const schoolView=quarter.getSchoolView(),pavilionView=quarter.getPavilionView();
      poses.school={p:new THREE.Vector3(...schoolView.p),t:new THREE.Vector3(...schoolView.t)};
      poses.pavilion={p:new THREE.Vector3(...pavilionView.p),t:new THREE.Vector3(...pavilionView.t)};
    }
    if('getMarketView' in quarter && 'getTerminalView' in quarter){
      const marketView=quarter.getMarketView(),terminalView=quarter.getTerminalView();
      poses.market={p:new THREE.Vector3(...marketView.p),t:new THREE.Vector3(...marketView.t)};
      poses.terminal={p:new THREE.Vector3(...terminalView.p),t:new THREE.Vector3(...terminalView.t)};
    }
    if('getHeatingView' in quarter && 'getTowerView' in quarter){
      const heatingView=quarter.getHeatingView(),towerView=quarter.getTowerView();
      poses.heating={p:new THREE.Vector3(...heatingView.p),t:new THREE.Vector3(...heatingView.t)};
      poses.tower={p:new THREE.Vector3(...towerView.p),t:new THREE.Vector3(...towerView.t)};
    }
    if('getNightShopView' in quarter){
      for(const [id,view] of [['night',quarter.getNightShopView()],['rail',quarter.getRailView()],['parking',quarter.getParkingView()],['lake',quarter.getLakeView()]] as const)poses[id]={p:new THREE.Vector3(...view.p),t:new THREE.Vector3(...view.t)};
    }
  }
  if(actors){const views=actors.getViews();for(const id of ['garden','street','medium','rear','plan'] as const)poses[id]={p:new THREE.Vector3(...views[id].p),t:new THREE.Vector3(...views[id].t)};}
  destination=poses[debug.view as keyof typeof poses];
}
for(const mode of ['stop','loop'] as const)document.getElementById(`transit-${mode}`)!.addEventListener('click',()=>{
  if(!transit)return;
  transit.select(mode);currentView=debug.view='garden';controls.maxPolarAngle=Math.PI*.48;
  for(const id of ids)document.getElementById(`view-${id}`)!.setAttribute('aria-pressed',String(id==='garden'));
  for(const id of ['stop','loop'])document.getElementById(`transit-${id}`)!.setAttribute('aria-pressed',String(id===mode));
  frameFamily();camera.position.copy(fitPosition(poses.garden.p,poses.garden.t));controls.target.copy(poses.garden.t);controls.update();destination=null;samples.reset();
  const extent=mode==='stop'?24:44;
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});sun.shadow.camera.updateProjectionMatrix();
});
function setShopNight(night:boolean){
  if(!nightShop)return;
  nightShop.setNight(night);
  ambient.intensity=night?.65:2;sun.intensity=night?.45:3.1;
  sun.color.setHex(night?0xb4c6ed:0xffedc9);
  scene.background=new THREE.Color(night?0x293440:0xe9e4d7);
  document.body.toggleAttribute('data-art-night',night);
  document.getElementById('transit-stop')!.setAttribute('aria-pressed',String(!night));
  document.getElementById('transit-loop')!.setAttribute('aria-pressed',String(night));
  samples.reset();
}
if(nightShop){
  document.getElementById('transit-stop')!.addEventListener('click',()=>setShopNight(false));
  document.getElementById('transit-loop')!.addEventListener('click',()=>setShopNight(true));
  setShopNight(true);
}
for(const [id,count] of [['one',1],['three',3]] as const){
  document.getElementById(`scale-${id}`)!.addEventListener('click',()=>{
    scaleStudy?.setCount(count);samples.reset();frameFamily();
    for(const key of ['one','three'])document.getElementById(`scale-${key}`)!.setAttribute('aria-pressed',String(key===id));
  });
}
for(const value of ['high','low'])document.getElementById(`quality-${value}`)!.addEventListener('click',()=>{
  quality=value;if(ao)ao.enabled=value==='high';renderer.setPixelRatio(value==='high'?Math.min(devicePixelRatio,1.75):1);
  renderer.setSize(innerWidth,innerHeight);composer?.setPixelRatio(renderer.getPixelRatio());composer?.setSize(innerWidth,innerHeight);sunnyEnvironment?.setQuality(value as 'high'|'low');sunnyEnvironment?.resize();
  sun.shadow.mapSize.setScalar(value==='high'?2048:1024);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true;
  if(isSunnyQuarter&&quarter)tuneQuarterShadowBias(sun);
  samples.reset();
  for(const key of ['high','low'])document.getElementById(`quality-${key}`)!.setAttribute('aria-pressed',String(key===value));
});
for(const value of ['all','short','long','corner'] as FamilySelection[]){
  document.getElementById(`family-${value}`)!.addEventListener('click',()=>{
    if(!family)return;
    family?.select(value);frameFamily();
    for(const id of ['all','short','long','corner'])document.getElementById(`family-${id}`)!.setAttribute('aria-pressed',String(id===value));
  });
}
if(ribbon)for(const [id,selection] of [['all','all'],['short','low'],['long','high']] as const){
  document.getElementById(`family-${id}`)!.addEventListener('click',()=>{
    ribbon!.select(selection);currentView=debug.view='garden';controls.maxPolarAngle=Math.PI*.48;
    for(const view of ids)document.getElementById(`view-${view}`)!.setAttribute('aria-pressed',String(view==='garden'));
    for(const key of ['all','short','long'])document.getElementById(`family-${key}`)!.setAttribute('aria-pressed',String(key===id));
    frameFamily();camera.position.copy(fitPosition(poses.garden.p,poses.garden.t));controls.target.copy(poses.garden.t);controls.update();destination=null;samples.reset();
  });
}
if(isExpanded||isQuarter){frameFamily();camera.position.copy(fitPosition(poses.garden.p,poses.garden.t));controls.target.copy(poses.garden.t);controls.update();}
if(isSunnyQuarter&&params.get('view')==='stops'){
  controls.target.set(208,1.3,255);camera.position.set(232,9.5,248);controls.update();destination=null;
}
// Opt-in review shortcuts. An ordinary visit keeps the initial U4 camera.
if(isSunnyQuarter&&(phenomena||params.has('streetview')||params.has('facade')||params.has('grove'))){
  const grove=params.has('grove');
  const street=params.has('streetview');
  const weatherTour=phenomena&&!grove&&!street&&!params.has('facade');
  const views=weatherTour?weatherViews():street?[
    [[157,2.1,209],[146,2.45,198]], [[149,2.8,177],[139,2.5,189]],
    [[46,2.4,41],[63,2.25,32]], [[14,2.8,-4],[20,2.35,-14]],
    [[85,2.1,127],[94,2.5,113]], [[163,15,225],[145,7.5,198.5]],
    [[25,2.7,10],[13,2.4,22.5]], [[-38,2.7,12],[-45,2.3,27.5]],
    [[337,2.7,129],[354,2.4,116.5]],
  ]:grove?[
    [[3,18,103],[67,11,68]], [[45,2.1,78],[57,1.8,66]],
    [[46,3.8,42],[65,2.1,34]], [[59,6,-23],[100,4,-56]],
    [[81,.74,-42],[84,.45,-46]], [[-30,68,124],[86,0,32]],
  ]:[
    [[37,19,40],[29,17,-14]], [[17,32,-132],[2,17,-19]],
    [[53,55,149],[91,17,114]], [[144,32,58],[91,17,113]],
    [[163,15,225],[145,7.5,198.5]], [[156,14,163],[145,7.5,193.5]],
  ];
  if(streets&&weatherTour)views.push([[251,16,54],[222.5,14,26]],[[58,2.1,44],[54,1.1,50.5]]);
  const housingTour=neighbourhood&&weatherTour;
  if(housingTour)views.push(
    [[234.7,2.1,26.4],[227.5,1.92,23.45]],
    [[251,45,51],[224,37,25]],
    [[79,10.4,6],[67,8.5,22.5]],
  );
  if(housing&&weatherTour)views.push(
    [[-46,4.3,203],[-42,4,177]],
    [[2,20,225],[-16,2,195]],
    [[242,3.55,246],[247,2.1,227]],
    [[216,3.15,243],[224,2.6,227]],
    [[378,3.8,247],[368,2.1,229]],
    [[325,2.1,112],[315.5,1.8,119]],
    [[-12,31,226],[-30,3,186]],
    [[306,2.3,241],[300,1.7,230]],
  );
  if(civic&&weatherTour)views.push(
    [[594,66,143],[510,33,60]],
    [[532,52,79],[510,45,60]],
    [[584,13,249],[545,7,207]],
    [[600,33,296],[545,19,205]],
    [[465,4.1,212],[482,1.8,229]],
    [[168,3.8,277],[183,2.1,284]],
    [[217,4,296],[199,2.2,285]],
    [[194,8.4,238],[212,1.65,252]],
    [[522,4,82],[511,3.2,61]],
    [[199,12.5,270],[212,1.35,252]],
  );
  if(district&&weatherTour)views.push(
    [[202.25,2.32,284.75],[199,1.91,280.6]],
    [[200,1.68,292],[198.1,1.36,286.4]],
    [[-38,1.62,193],[-41,1.2,188]],
  );
  if(residents&&weatherTour)views.push(
    [[-42,8.85,187],[-45.3,7.63,177]],
    [[-3,3.8,193],[-9,3.3,178]],
  );
  if(renewal&&weatherTour)views.push(
    [[247,6.8,61],[233,1.3,47]],
    [[339,7,143],[357,1.2,151]],
    [[-54,5.6,149],[-39,1.4,137]],
    [[519,4.2,116],[505,1.2,105]],
    [[403,8,239],[388,1.1,224]],
    [[460,6.8,84],[450,1.2,70]],
    [[538,5.6,245],[531,1.8,228]],
    [[248,3.8,249],[238,1.7,231]],
  );
  if(yardLife&&housingTour)views.push([[33.4,2.45,4.1],[35.2,1.12,-2]],[[32.7,2.32,-6.8],[29.05,1.2,-11.65]],[[28.2,1.74,15.2],[31,.95,19]]);
  if(daily&&housingTour)views.push([[28.6,1.44,12.95],[29.8,.99,17.85]]);
  if(natural&&housingTour)views.push([[30.14,1.16,17.05],[31,1.15,18.86]],[[35.3,1.64,.52],[35.2,1.25,-2]]);
  if(portraits&&housingTour)views.push([[-16,9,231],[-16,1.3,198]],[[-13,2.1,206.7],[-16,1.15,201.5]]);
  if(portraits&&housingTour)views.push([[36.38,1.58,-.59],[34.39,1.4,-2]],[[34.06,1.69,-.61],[36.01,1.47,-2]]);
  if(facadeSky&&housingTour)views.push([[77,13.7,14.6],[71.65,11.85,22.1]],[[74.6,2.1,14.4],[70,2.2,22.1]]);
  if(bounceStudy&&housingTour)views.push([[78,4.7,10.4],[70.7,3.8,22.2]]);
  if(treeStudy&&housingTour)views.push([[53,10,85],[61,1,71]]);
  if(windowStudy&&housingTour)views.push(
    [[204,16,56],[222,18,24]],[[213,14,34],[222.45,14.9,27]],
    [[232,12,48],[226,13,22]],[[310,20,131],[300,18,158]],
  );
  if(canopyBounce&&housingTour)views.push(
    [[61,2.1,10],[52.3,2.55,22.5]],[[60,3,44],[53,3.8,31.5]],
    [[278,96,173],[103,22,159]], // 66: distant school through rain above blocks 5 and 7
  );
  const orbitLimit=controls.maxPolarAngle;
  const inspect=(index:number)=>{
    // Compare C4 and C5 up close and retain all nine existing weather and travel shortcuts.
    const pose=weatherTour&&(apartments||params.get('challenge')==='4')&&index===0?[[55,8.4,44],[62,6.6,31.7]]:views[index-1];
    if(!pose)return;
    following=false;
    if(weatherTour){
      controls.maxPolarAngle=index===5?Math.PI*.499:orbitLimit;
      sunnyEnvironment?.setWaterView(index);
    }
    destination=null;
    // Flush residual orbit deltas before changing the target, even mid-drag.
    const damping=controls.enableDamping;
    controls.enableDamping=false;controls.update();controls.enableDamping=damping;
    camera.position.fromArray(pose[0]);controls.target.fromArray(pose[1]);controls.update();samples.reset();
  };
  if(weatherTour)inspect(Number(params.get('scene')||1));
  else inspect(Number(params.get(street?'streetview':grove?'grove':'facade')));
  const followTrip=(part:string)=>{
    if(!seekRide||!journey)return;
    const home=part==='home';
    seekRide(home?journey.startClock+.1:part==='stop'?28792:28800);
    inspect(32);
    lastRider.copy(journey.position);
    controls.target.copy(lastRider);controls.target.y+=1;
    autoFrame=true;
    frameRide(sunnyEnvironment!.getClockSeconds(),lastRider);
    controls.update();
    following=true;
  };
  const trip=params.get('trip');
  if(trip==='home'||trip==='stop'||trip==='board')followTrip(trip);
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape')following=false;
    if(event.target!==document.body||event.altKey||event.ctrlKey||event.metaKey)return;
    if(facadeSky&&weatherTour&&housingTour){
      if(event.code==='Backslash'&&!event.repeat)return toggleSky?.(event.shiftKey);
      if(event.shiftKey&&event.code==='KeyV')return inspect(56);
      if(event.shiftKey&&event.code==='KeyN')return inspect(57);
      if(bounceStudy&&event.shiftKey&&event.code==='KeyM')return inspect(58);
      if(canopyBounce&&event.shiftKey&&/^Digit[56]$/.test(event.code))return inspect(59+Number(event.code.slice(-1)));
      if(windowStudy&&event.shiftKey&&/^Digit[1-4]$/.test(event.code))return inspect(59+Number(event.code.slice(-1)));
      if(treeStudy&&event.shiftKey&&event.code==='Digit9')return inspect(59);
    }
    if(/^[0-9]$/.test(event.key))inspect(Number(event.key));
    if(streets&&weatherTour){
      if(event.key.toLowerCase()==='b'&&!(yardLife&&event.shiftKey))inspect(10);
      if(event.key.toLowerCase()==='p'&&!(daily&&event.shiftKey))inspect(11);
      if(housingTour){
        if(portraits&&event.shiftKey&&(event.code==='KeyA'||event.code==='KeyS')){
          seekRide?.(28800);return inspect(event.code==='KeyA'?54:55);
        }
        if(portraits&&event.shiftKey&&event.code==='KeyW'){
          seekRide?.(9*3600+15*60);return inspect(52);
        }
        if(portraits&&event.shiftKey&&event.code==='KeyG')return inspect(53);
        if(natural&&event.shiftKey&&(event.code==='KeyD'||event.code==='KeyF')){
          seekRide?.(28800);return inspect(event.code==='KeyD'?50:51);
        }
        if(daily&&event.shiftKey&&event.code==='KeyP'){
          seekRide?.(walks[0]-7);return inspect(49);
        }
        if(yardLife&&event.shiftKey&&event.code==='KeyB'){
          if(daily&&(!readers?.visible||gardenWalk?.actor.visible))seekRide?.(28800);
          return inspect(48);
        }
        if(yardLife&&event.shiftKey&&event.code==='KeyH'){
          seekRide?.(28775);return inspect(47);
        }
        if(yardLife&&event.shiftKey&&event.code==='KeyY'){
          seekRide?.(28789);return inspect(46);
        }
        if(morningRide&&event.shiftKey){
          if(event.code==='KeyF')return followTrip('home');
          if(event.code==='KeyJ')return followTrip('stop');
          if(event.code==='KeyD')return followTrip('board');
        }
        if(renewal&&event.shiftKey&&/^Digit[1-8]$/.test(event.code))return inspect(37+Number(event.code.slice(5)));
        if(residents&&event.shiftKey&&event.key.toLowerCase()==='l')return inspect(36);
        if(residents&&event.shiftKey&&event.key.toLowerCase()==='g')return inspect(37);
        const index=['k','d','l'].indexOf(event.key.toLowerCase());
        if(index>=0)inspect(12+index);
        const place=['s','f','w','a','m','n','u','g'].indexOf(event.key.toLowerCase());
        if(housing&&place>=0)inspect(15+place);
        const infrastructure=['t','r','h','j','v','c','o','i','y','q'].indexOf(event.key.toLowerCase());
        if(civic&&infrastructure>=0)inspect(23+infrastructure);
        const portrait=['z','x','e'].indexOf(event.key.toLowerCase());
        if(district&&portrait>=0)inspect(33+portrait);
      }
    }
  });
}
const dialog=document.getElementById('reference') as HTMLDialogElement;
document.getElementById('reference-open')!.addEventListener('click',()=>dialog.showModal());
document.getElementById('reference-close')!.addEventListener('click',()=>dialog.close());
const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer?.setSize(innerWidth,innerHeight);sunnyEnvironment?.resize();if(!isSunnyQuarter)destination=poses[debug.view as keyof typeof poses];samples.reset();};
addEventListener('resize',resize);
let previous=performance.now();let elapsed=0;let frame=0;
const render=()=>{
  frame=requestAnimationFrame(render);
  const now=performance.now(),interval=now-previous,dt=Math.min(interval/1000,.05);previous=now;elapsed+=dt;
  if(destination){const a=1-Math.exp(-dt*7),p=fitPosition(destination.p,destination.t);camera.position.lerp(p,a);controls.target.lerp(destination.t,a);if(camera.position.distanceTo(p)<.02)destination=null;}
  const worldTime=sunnyEnvironment?.getElapsed()??elapsed;
  controls.update();greenery?.update(elapsed);quarter?.update(worldTime);courtyard?.update(elapsed);scaleStudy?.update(elapsed);services?.update(elapsed);supermarket?.update(elapsed);transit?.update(elapsed);rail?.update(elapsed);school?.update(elapsed);tower?.update(elapsed);heating?.update(elapsed);nightShop?.update(elapsed);pavilion?.update(elapsed);meadow?.update(elapsed);
  if(phenomena&&isSunnyQuarter){
    const b=SUNNY_QUARTER.bounds,t=controls.target;
    const dx=THREE.MathUtils.clamp(t.x,b.minX,b.maxX)-t.x;
    const dz=THREE.MathUtils.clamp(t.z,b.minZ,b.maxZ)-t.z;
    t.x+=dx;t.z+=dz;camera.position.x+=dx;camera.position.z+=dz;
  }
  if(isSunnyQuarter)constrainOrbit();
  actors?.update(elapsed);
  sunnyEnvironment?.update(dt,controls.target);
  if(journey&&sunnyEnvironment){
    journey.update(sunnyEnvironment.getClockSeconds());
    if(following){
      if(journey.getPhase()==='inactive'||journey.position.x<SUNNY_QUARTER.bounds.minX)following=false;
      else{
        rideDelta.subVectors(journey.position,lastRider);
        camera.position.add(rideDelta);controls.target.add(rideDelta);
        lastRider.copy(journey.position);
        if(autoFrame)frameRide(sunnyEnvironment.getClockSeconds(),lastRider);
        constrainOrbit();
        camera.updateMatrixWorld();
      }
    }
  }
  if(neighbours&&sunnyEnvironment&&umbrellas){
    const clock=sunnyEnvironment.getClockSeconds();
    neighbours.update(clock);
    gardenWalk?.update(clock,sunnyEnvironment.getRainIntensity());
    if(readers)readers.visible=clock>=7*3600+900&&clock<9*3600||clock>=16*3600&&clock<19*3600+2700;
    umbrellas.update(sunnyEnvironment.getRainIntensity(),clock,dt,camera);
  }
  renderer.info.reset();if(sunnyEnvironment)sunnyEnvironment.render(dt);else composer!.render();debug.frames++;
  if(sunnyEnvironment&&(debug.frames===1||debug.frames%30===0)){const state=sunnyEnvironment.getState(),minutes=Math.floor(state.hour*60),clock=`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;document.getElementById('environment-status')!.textContent=clock;
    const eventButton=document.getElementById('solar-event');
    if(eventButton){
      const active=state.eclipse.running||(state.eclipse.progress>0&&state.eclipse.progress<1);
      eventButton.setAttribute('aria-pressed',String(active));eventButton.textContent=active?'Zakończ':'Zaćmienie';
    }
    document.body.toggleAttribute('data-art-night',state.night>.6);}
  if(!destination&&document.visibilityState==='visible')samples.add(interval,performance.now()-now);
  else samples.reset();
  if(isScale&&debug.frames%20===0){
    const m=debug.getMetrics(),fmt=(n:number|null)=>n===null?'…':n.toFixed(1);
    const output=document.getElementById('scale-stats')!;
    output.dataset.metrics=JSON.stringify({...m,view:debug.view});
    output.textContent=`${m.calls} wywołań · ${Math.round(m.triangles/1000)} tys. trójkątów · ${m.geometries} geometrii\nKlatka p95 ${fmt(m.frameP95)} ms · CPU p95 ${fmt(m.cpuP95)} ms · n=${m.samples}. Vsync; nie pomiar GPU.`;
  }
};
render();
if(import.meta.hot)import.meta.hot.dispose(()=>{
  cancelAnimationFrame(frame);removeEventListener('resize',resize);controls.dispose();
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  scene.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v);}}});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
  facadeSky?.dispose();groundBounce?.dispose();sunnyEnvironment?.dispose();composer?.dispose();ao?.dispose();renderer.dispose();renderer.domElement.remove();document.getElementById('environment-tools')?.remove();
});
