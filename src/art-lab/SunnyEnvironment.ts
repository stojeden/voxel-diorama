import {createSchoolLesson} from './SchoolLesson';
import {setSchoolTime} from './SchoolRenewal';
import type {createUmbrellas} from './SunnyUmbrellas';
import {dressResidents} from './Residents';
import {courtyardGarden} from './CourtyardGarden';
import {airWeight,estateAir} from './EstateAir';
import {courtyardContact} from './CourtyardContact';
import {courtyardEdges} from './CourtyardEdges';
import {bindCourtyardSun} from './CourtyardSun';
import {estateHorizon} from './EstateHorizon';
import {createFilmDay} from './FilmDay';
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {EffectComposer,RenderPass,EffectPass,NormalPass,SSAOEffect,SelectiveBloomEffect,ToneMappingEffect,ToneMappingMode,SMAAEffect,SMAAPreset,LambdaPass} from 'postprocessing';
import {DayNightCycle} from '../environment/DayNightCycle';
import {Weather,type WeatherSetting} from '../environment/Weather';
import {clockFromSolarPhase,declinationForDayOfYear,sceneExposure,sceneBloomStrength,sunDirectionAt,sunColorAt,highSunFactor} from '../environment/sky';
import {adaptingLuminance,viewerAdaptation} from '../environment/ViewerAdaptation';
import {ExperienceDirector} from '../experience/ExperienceDirector';
import {createFrameContext} from '../experience/FrameContext';
import {EclipseTimeline} from '../experience/EclipseTimeline';
import {EclipseSchedule} from '../experience/EclipseSchedule';
import {eclipseClockAt,eclipseClockApproach} from '../experience/EclipseView';
import {createWorldRandom,normalizeSeed} from '../core/Random';
import {QUALITY_PROFILES,type QualityLevel} from '../performance/QualityManager';
import {Birds,eclipseDirectionFor} from '../world/Birds';
import {Balloon} from '../effects/Balloon';
import {createChimneySmoke} from '../world/hybrid/ChimneySmoke';
import {CinematicGradeEffect} from '../effects/CinematicGrade';
import {createSunnyWorldLandmarks} from './SunnyWorldLandmarks';
import {createSunnyEnvironmentLighting} from './SunnyEnvironmentLighting';
import {bindSunnyEnvironmentSurfaces} from './SunnyEnvironmentSurfaces';
import {createMiniatureBird} from './MiniatureBird';
import {type ShadowStudy,fitQuarterShadow,createShadowGrid,filterFacadeCasters} from './QuarterShadow';
import type {Clock01,Degrees,Radians,SolarPhase01} from '../units';
import type {RainbowAtmosphere} from '../environment/RainbowAtmosphere';
import {parseSunnyEnvironmentPreset,SUNNY_DAY_SECONDS,SUNNY_MORNING_SECONDS,SUNNY_MOMENT_PHASES as PHASES,type SunnyMoment} from './SunnyEnvironmentPreset';
import {DAY_SECONDS} from '../world/WorldLayout';

export type {SunnyMoment} from './SunnyEnvironmentPreset';

/** Adapter, not a second simulation. All controllers are the original product controllers. */
export function createSunnyEnvironment(scene:THREE.Scene,renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,root:THREE.Group,bounds:THREE.Box3,pilot?:import('./FilmPilot').FilmPilot,phenomena=false,livingStop=false,queue=false,umbrellas?:ReturnType<typeof createUmbrellas>,gardenSpace?:import('./DistrictGreenery').PlantCheck,portraits:import('./Residents').PortraitMode=false,schoolDay=false,groundBounce?:ReturnType<typeof import('./GroundBounce').createGroundBounce>,stableSun:ShadowStudy=false){
  const landmarks=createSunnyWorldLandmarks(root),b=landmarks.bounds;
  const params=new URLSearchParams(location.search);
  const seed=normalizeSeed(params.get('seed'));
  const random=createWorldRandom(seed),windUniforms={uTime:{value:0},uWind:{value:0},uWindDir:{value:new THREE.Vector2(1,0)}};
  const fog=new THREE.FogExp2(0xb7cad6,.003);
  const overcastFog=new THREE.Color(0xb5bdc4);
  scene.background=null;scene.fog=fog;
  renderer.toneMapping=THREE.NoToneMapping;
  const lights=createSunnyEnvironmentLighting(root,pilot?.cinematic,pilot?.neighbourhood);root.add(lights.group);
  const estate=!!pilot?.grove?.canopy.estate;
  const challenge=estate?'7.6':phenomena?params.get('challenge'):null;
  const apartments=challenge==='5'||challenge==='6'||challenge==='7'||challenge==='7.1'||challenge==='7.2'||challenge==='7.3'||challenge==='7.4'||challenge==='7.5'||challenge==='7.6';
  const dial=root.getObjectByName('School / clock')?.userData.dial?.value as THREE.Vector2|undefined;
  const residents=phenomena&&(challenge==='7.5'||challenge==='7.6')?dressResidents(root,livingStop,queue,umbrellas,portraits):null;
  const lesson=schoolDay?createSchoolLesson(root,portraits):null;
  const fineShadows=pilot?.fineShadows??false;
  const garden=(challenge==='4'||apartments)&&pilot?.grove?courtyardGarden(root,seed,gardenSpace,pilot.grove.grass.painted,fineShadows):null;
  const surfaces=bindSunnyEnvironmentSurfaces(root,phenomena?pilot?.grove?.grass.turf.value:undefined);
  const atmosphere=challenge==='3'||!!garden;
  const airState=atmosphere?new THREE.Vector3():undefined;
  const contact=(challenge==='2'||atmosphere)&&pilot?.grove
    ?courtyardContact({cars:root.userData.cars,planting:root.userData.planting},estate,root.userData.serviceGround,fineShadows):undefined;
  const planar=stableSun==='district';
  const grid=stableSun?createShadowGrid(planar):undefined;
  const restoreCasters=grid?filterFacadeCasters(root,fineShadows):undefined;
  const study=pilot?.grove&&(challenge==='1'||challenge==='2'||atmosphere)
    ?bindCourtyardSun(root,pilot.grove.grass.turf.value,contact,airState,!!garden,apartments,stableSun,fineShadows?'garden':params.get('pilot')==='8.2d'):null;
  const nightShop=root.getObjectByName('B3 / ĆMA do osadzenia');
  const shopLight=nightShop?.userData.nightLight as THREE.PointLight|undefined;
  const shopLamp=nightShop?.userData.lampMaterial as THREE.MeshStandardMaterial|undefined;
  const shopSign=nightShop?.getObjectByName('ĆMA / wordmark') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>|undefined;
  const weather=new Weather(scene,windUniforms,random.stream('weather'),random.stream('storm'),{
    centerX:(b.minX+b.maxX)/2,centerZ:(b.minZ+b.maxZ)/2,halfX:(b.maxX-b.minX)/2,halfZ:(b.maxZ-b.minZ)/2,
    precipitationHalfWidth:phenomena?40:undefined,precipitationTop:phenomena?49:82,cloudMinY:86,cloudMaxY:108,
  });
  const lawn=root.getObjectByName('Quarter / continuous ground');
  const road=root.getObjectByName('Quarter / disjoint paving')?.children.find(o=>o instanceof THREE.Mesh&&o.material.color.getHex()===0x777e78);
  const horizon=phenomena&&lawn instanceof THREE.Mesh?estateHorizon(lawn.material,road instanceof THREE.Mesh?road.material:undefined):null;
  if(horizon){
    scene.add(horizon.mesh);
    weather.setCloudMeshVisible(false);
  }
  let weatherFogDensity=fog.density;
  const advanceWeather=(delta:number)=>{weather.update(delta,delta);weatherFogDensity=fog.density;};
  const dayNight=new DayNightCycle(scene,renderer,lights.hooks,random.stream('day-night-stars'),random.stream('shooting-stars'));
  // In thick fog distant surfaces and the horizon must converge to the same
  // radiance. Leave the original clear-sky, twilight and eclipse shader intact.
  const haze={value:0};
  const sky=scene.children.find(object=>object instanceof Sky);
  const skyOutput='gl_FragColor = vec4( texColor, 1.0 );';
  if(sky?.material.fragmentShader.includes(skyOutput)){
    sky.material.uniforms.estateHaze=haze;
    sky.material.uniforms.estateHazeColor={value:fog.color};
    sky.material.fragmentShader='uniform float estateHaze;\nuniform vec3 estateHazeColor;\n'+sky.material.fragmentShader.replace(skyOutput,
      'texColor = mix(texColor, estateHazeColor, estateHaze * (1.0 - smoothstep(0.07, 0.48, direction.y)));\n'+skyOutput);
  }
  const film=pilot?.cinematic&&sky?createFilmDay(scene,sky,fog,pilot.drift.value,phenomena):null;
  const air=airState&&sky&&film?estateAir(sky,airState):null;
  const distantBlue=new THREE.Color(0xb7d8f6);
  if(phenomena)dayNight.setDiffuseCorona();
  let keyLight:THREE.DirectionalLight;
  dayNight.camera=camera;
  const shadowFocus=new THREE.Vector3();
  dayNight.setShadowAdapter(light=>{
    keyLight=light;
    const penumbra=light.shadow.radius;
    fitQuarterShadow(light,bounds,3,grid,shadowFocus);
    light.shadow.radius=penumbra;
  },2048);
  const schedule=new EclipseSchedule(i=>random.sample('eclipse-schedule',i));
  const fastReview=params.get('review')==='1'&&params.get('fastClock')==='1';
  const experience=new ExperienceDirector({daySeconds:fastReview?DAY_SECONDS:SUNNY_DAY_SECONDS,initialDayPhase:PHASES.dawn as SolarPhase01,random:random.stream('experience'),onNewDay:()=>schedule.beginNextDay()});
  let declination=declinationForDayOfYear(172),previousTime=0 as Clock01;
  experience.setPhaseToClock(phase=>clockFromSolarPhase(phase,declination));
  const eclipse=new EclipseTimeline({durationSeconds:96});let eclipseState=eclipse.getState();
  const birds=new Birds(scene,random.stream('birds'),{
    domain:{bounds:b,lake:{...landmarks.waters[0],radiusX:landmarks.waters[0].rx,radiusZ:landmarks.waters[0].rz,shoreY:0}},
    createModel:()=>{
      const mini=createMiniatureBird(),group=new THREE.Group();mini.group.rotation.y=Math.PI;group.add(mini.group);
      return {group,leftWing:mini.leftWing,rightWing:mini.rightWing,seat:.162,
        applyPose(p){
          mini.update(p.elapsed+p.phase/8.5,p.wingMode);
          const fold=THREE.MathUtils.clamp(p.foldedness,0,1);
          mini.leftWing.rotation.y=1.27*fold;mini.leftWing.rotation.z=THREE.MathUtils.lerp(mini.leftWing.rotation.z,-.2,fold);
          mini.rightWing.rotation.y=-mini.leftWing.rotation.y;mini.rightWing.rotation.z=-mini.leftWing.rotation.z;
          mini.feet.rotation.x=1.1*(1-fold);mini.feet.position.y=.055*(1-fold);
        }};
    },
  });
  birds.setRoofs(landmarks.roofs,landmarks.masts);
  const balloon=new Balloon(scene,random.stream('balloon'),{bounds:b,entryY:80,cruiseY:103});
  const smoke=createChimneySmoke(),chimney=landmarks.masts.find(m=>m.id==='chimney')!;
  smoke.setOutlet(chimney.x,chimney.top,chimney.z);scene.add(smoke.object);
  const oldSmoke=root.getObjectByName('Heating / subtle smoke');if(oldSmoke)oldSmoke.visible=false;

  // Match the MSAA renderbuffers and the composer's moving depth texture
  // (DEPTH24_STENCIL8). Otherwise Chrome rejects a 32F -> 24 depth blit.
  const composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType,multisampling:4,stencilBuffer:true});
  composer.addPass(new RenderPass(scene,camera));
  const excluded=[...weather.getOcclusionExclusions(),...dayNight.getOcclusionExclusions(),...(horizon?[horizon.mesh]:[]),smoke.object];
  const visibility:boolean[]=[];
  const hide=new LambdaPass(()=>{excluded.forEach((o,i)=>{visibility[i]=o.visible;o.visible=false;});});
  const normal=new NormalPass(scene,camera,{resolutionScale:.5});
  const occlusion=new SSAOEffect(camera,normal.texture,{samples:8,rings:5,radius:.085,intensity:.82,bias:.035,fade:.025,luminanceInfluence:.78,worldDistanceThreshold:pilot?.cinematic?110:32,worldDistanceFalloff:pilot?.cinematic?55:18,worldProximityThreshold:1.1,worldProximityFalloff:.75,resolutionScale:.5});
  const ao=new EffectPass(camera,occlusion);
  const restore=new LambdaPass(()=>{excluded.forEach((o,i)=>o.visible=visibility[i]);});
  composer.addPass(hide);composer.addPass(normal);composer.addPass(restore);composer.addPass(ao);
  const rainbowSlot=composer.passes.length;
  const bloom=new SelectiveBloomEffect(scene,camera,{intensity:.22,luminanceThreshold:0,luminanceSmoothing:.05,mipmapBlur:true,radius:.72,levels:5});
  bloom.ignoreBackground=true;bloom.luminancePass.enabled=false;
  bloom.selection.set([...dayNight.getBloomObjects(),lights.hooks.streetGlowMesh,lights.hooks.stationGlowMesh,...lights.windowMeshes]);
  const bloomPass=new EffectPass(camera,bloom);composer.addPass(bloomPass);
  const grade=new CinematicGradeEffect();
  const final=new EffectPass(camera,new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC}),grade,planar?courtyardEdges():new SMAAEffect({preset:SMAAPreset.HIGH}));final.dithering=true;composer.addPass(final);
  let rainbow:RainbowAtmosphere|null=null,rainbowPass:EffectPass|null=null,rainbowLoading:Promise<void>|null=null,rainbowError:string|null=null,disposed=false,warmFrames=0;
  let waterView:number|null=null;
  const ensureRainbow=()=>rainbowLoading??=import('../environment/RainbowAtmosphere').then(({RainbowAtmosphere})=>{
    if(disposed)return;
    rainbow=new RainbowAtmosphere(random.stream('rainbow-source'),{minX:b.minX,maxX:b.maxX,zones:landmarks.waters.map(w=>({id:w.id,x:w.x,z:w.z,baseY:w.surfaceY,jitterX:w.rx*.6,jitterZ:w.rz*.6}))});
    // Estate fog handles background attenuation across the whole meadow.
    rainbow.setLocalAttenuation(false);
    if(waterView!==null)rainbow.debugSetSource(waterView);
    rainbow.setQuality(level);rainbowPass=new EffectPass(camera,rainbow.effect);rainbowPass.enabled=false;composer.addPass(rainbowPass,rainbowSlot);warmFrames=2;
  }).catch(error=>{rainbowError=String(error);console.error('Sunny rainbow loading failed',error);});
  const frame=createFrameContext(),sunDirection=new THREE.Vector3(),sunColor=new THREE.Color();
  const rainbowFrame={camera,sunDirection,sunElevation:0 as Radians,sunColor,directSun:0,cloudCover:0,rainIntensity:0,airborneMoisture:0,wind:0,realDelta:0,elapsed:0};
  let level:QualityLevel='high',paused=false,lastNight=0,actorTime=0,actorAccumulator=0,eclipseOverride=false;
  let eclipseTrip:{from:Clock01;elapsed:number}|null=null,checkpointEclipse=false;
  let moment:SunnyMoment='day',season:'summer'|'winter'='summer';
  const setQuality=(next:QualityLevel)=>{
    level=next;const profile=QUALITY_PROFILES[next];dayNight.setQuality({...profile,shadowMapSize:next==='low'?1024:2048});weather.setQuality(profile);birds.setDensity(profile.actorDensity);smoke.setLow(next==='low');rainbow?.setQuality(next);bloomPass.enabled=profile.bloom;
  };
  setQuality('high');
  // Match the product warm-up: the one cached reflection probe is neutral noon,
  // never whichever golden/night checkpoint happened to be opened first.
  const endWarmup=dayNight.beginRendererWarmup();
  try{dayNight.update(clockFromSolarPhase(.5 as SolarPhase01,declination),0,.12,declination,0,.12);}finally{endWarmup();}
  function startEclipse(manual=true){
    checkpointEclipse=false;
    eclipseTrip=manual?null:{from:experience.getState().t01,elapsed:0};
    if(manual)experience.setTime(eclipseClockAt(declination,0));experience.setClockLocked(true);weather.setExternal('clear',0);eclipseOverride=true;eclipseState=eclipse.start();schedule.recordOccurrence();
  }
  const releaseWeather=()=>{weather.setExternal(null,0);const setting=weather.getSetting();if(setting!=='auto'){weather.cycle();for(let i=0;i<5&&weather.getSetting()!==setting;i++)weather.cycle();}};
  const setMoment=(next:SunnyMoment)=>{moment=next;checkpointEclipse=false;eclipseState=eclipse.seek(0,false);eclipseTrip=null;experience.setClockLocked(false);releaseWeather();eclipseOverride=false;experience.setTime(next==='morning'?SUNNY_MORNING_SECONDS/SUNNY_DAY_SECONDS as Clock01:clockFromSolarPhase(PHASES[next] as SolarPhase01,declination));dayNight.snapLightingOnNextUpdate();previousTime=experience.getState().t01;};
  const preset=parseSunnyEnvironmentPreset(params);
  season=preset.season;declination=declinationForDayOfYear(season==='winter'?355:172);setMoment(preset.moment);
  if(preset.clockSeconds!==null){experience.setTime(preset.clockSeconds/SUNNY_DAY_SECONDS as Clock01);previousTime=experience.getState().t01;}
  if(preset.weather!=='auto'){
    for(let i=0;i<6&&weather.getSetting()!==preset.weather;i++)weather.cycle();
    weather.debugSetImmediate(preset.weather);weather.setExternal(null,0);
  }
  if(preset.eclipseProgress!==null){checkpointEclipse=true;eclipseState=eclipse.seek(preset.eclipseProgress,false);experience.setTime(eclipseClockAt(declination,preset.eclipseProgress));experience.setClockLocked(true);}
  paused=preset.frozen;experience.setPaused(paused);weather.pinClock(0);advanceWeather(0);
  const snapshot=()=>({seed,moment,season,paused,elapsed:frame.elapsedSimulation,clock:experience.getState().t01,hour:experience.getState().t01*24,weather:weather.getKind(),weatherSetting:weather.getSetting(),night:lastNight,rain:weather.getRainIntensity(),wetness:weather.getWetness(),snowCover:weather.getSnowCover(),wind:{...weather.getWindVector()},eclipse:{running:eclipseState.running,phase:eclipseState.phase,progress:eclipseState.progress,coverage:eclipseState.coverage},schedule:schedule.getState(),rainbow:rainbow?.getDebugState()??null,rainbowError,lightCounts:{street:lights.hooks.streetLights.length,bus:lights.hooks.busStopLights.length,station:lights.hooks.stationLights.length,window:lights.hooks.windowLights.length},windows:lights.windowCount});
  return {
    setMoment,setQuality,startEclipse,getState:snapshot,
    setWaterView(index:number){
      waterView=index===3?0:index===4?1:null;
      if(waterView===null)rainbow?.releaseDebugSource();
      else rainbow?.debugSetSource(waterView);
    },
    setCycle(enabled:boolean){
      experience.setTimeScale(enabled?(fastReview?DAY_SECONDS:SUNNY_DAY_SECONDS)/90:1);
    },
    getElapsed(){return frame.elapsedSimulation;},
    seekMorning(seconds:number){
      setMoment('morning');
      experience.setTime(seconds/SUNNY_DAY_SECONDS as Clock01);
      previousTime=experience.getState().t01;
    },
    getRainIntensity:()=>weather.getRainIntensity(),
    getClockSeconds(){return experience.getState().t01*SUNNY_DAY_SECONDS;},
    setWeather(setting:WeatherSetting){weather.setExternal(null,0);for(let i=0;i<6&&weather.getSetting()!==setting;i++)weather.cycle();if(paused&&setting!=='auto'){weather.debugSetImmediate(setting);weather.setExternal(null,0);weather.pinClock(frame.elapsedSimulation);advanceWeather(0);}},
    setSeason(next:'summer'|'winter'){season=next;declination=declinationForDayOfYear(next==='winter'?355:172);setMoment(moment);},
    setPaused(value:boolean){paused=value;experience.setPaused(value);if(!value&&checkpointEclipse){checkpointEclipse=false;eclipseState=eclipse.seek(eclipseState.progress,true);schedule.recordOccurrence();}},
    resize(){composer.setSize(innerWidth,innerHeight);},
    update(dt:number,focus:THREE.Vector3){
      const delta=paused?0:dt;frame.frameIndex++;frame.realDelta=delta;frame.simulationDelta=delta;frame.elapsedSimulation+=delta;frame.timestampMs=performance.now();
      let state=experience.update(frame,null);
      if(schedule.consumeIfDue(previousTime,state.t01,!eclipseState.running&&!paused))startEclipse(false);previousTime=state.t01;
      if(eclipseTrip){eclipseTrip.elapsed+=delta;const trip=eclipseClockApproach(eclipseTrip.from,eclipseClockAt(declination,0),eclipseTrip.elapsed);experience.setTime(trip.t01);if(trip.done)eclipseTrip=null;state=experience.getState();}
      eclipseState=eclipse.update(eclipseTrip?0:delta);
      if(eclipseState.running&&!eclipseTrip){experience.setTime(eclipseClockAt(declination,eclipseState.progress));state=experience.getState();}
      if(eclipseState.phase==='complete'&&!eclipseState.running&&!checkpointEclipse){experience.setClockLocked(false);if(eclipseOverride){releaseWeather();eclipseOverride=false;}}
      dayNight.setEclipseState({active:eclipseState.running||eclipseState.progress>0&&eclipseState.phase!=='complete',...eclipseState});
      const distance=camera.position.distanceTo(focus);
      if(!paused)advanceWeather(delta);
      if(phenomena){
        sky?.position.copy(camera.position);
        const ahead=Math.min(1,20/Math.max(1,distance));
        weather.setOrbitPrecipitation(camera.position.x+(focus.x-camera.position.x)*ahead,camera.position.y,camera.position.z+(focus.z-camera.position.z)*ahead,distance);
      }else weather.setFocus(focus.x,focus.z);
      // Preserve local haze, but keep equivalent optical depth when pulling
      // back across the much larger estate. Never rescale last frame's fog.
      fog.density=Math.min(weatherFogDensity,.011)*Math.min(1,110/Math.max(1,distance));
      haze.value=THREE.MathUtils.smoothstep(weatherFogDensity,.004,.018);
      dayNight.setMoonPhase(state.moonPhase,state.moonIllumination);dayNight.setAuroraStrength(state.auroraEnabled&&weather.isClearNight()?.85:0);dayNight.setStormFlash(weather.getStormFlash());
      shadowFocus.copy(focus);
      dayNight.setShadowFocus(focus,95);dayNight.setCameraFocusDistance(distance);
      const light=dayNight.update(state.t01,delta,weather.getCloudCover(),declination,0,weather.getCloudCover());lastNight=light.night;
      // Meet the daylight controller's .05 shadow cutoff at zero contrast.
      if(grid)keyLight.shadow.intensity=THREE.MathUtils.smoothstep(light.directSun,.05,.14);
      fog.color.lerp(overcastFog,.55*haze.value*(1-light.night));
      lights.update(light.night,focus);surfaces.update(weather.getSnowCover(),frame.elapsedSimulation,weather.getWindVector(),weather.getWetness(),weather.getRainIntensity(),(1-light.night)*(1-light.eclipse));
      if(shopLight)shopLight.intensity=3+light.night*11;
      if(shopLamp)shopLamp.emissiveIntensity=.75+light.night*1.05;
      if(shopSign)shopSign.material.emissiveIntensity=.2+light.night*.7;
      const wind=weather.getWindVector();smoke.update(frame.elapsedSimulation,wind.strength,wind.x,wind.z,light.night);
      actorAccumulator+=delta;
      if(actorAccumulator>=1/QUALITY_PROFILES[level].optionalActorHz){
        actorTime+=actorAccumulator;birds.setEclipseState(eclipseState.coverage,eclipseDirectionFor(eclipseState.running,eclipseState.progress));birds.update(actorAccumulator,actorTime,weather.getWind(),light.night);
        balloon.update(actorAccumulator,actorTime,light.night,weather.getCloudCover(),wind.strength,wind.x,wind.z);actorAccumulator=0;
      }
      const highSun=highSunFactor(light.sunElevation);
      const adaptation=viewerAdaptation(adaptingLuminance(THREE.MathUtils.radToDeg(light.sunElevation) as Degrees,light.night,weather.getSnowCover()));
      // The original eye gain is tuned to darker voxel materials. Applying
      // its full twilight gain to pale plaster and a neutral noon probe
      // clips the facades before sunrise and makes the lawn look daylit at night.
      const artAdaptation=THREE.MathUtils.lerp(1,adaptation,.18+.32*light.night);
      renderer.toneMappingExposure=sceneExposure(light.night,light.golden,.74-.35*light.night,light.eclipse,highSun,artAdaptation);
      scene.environmentIntensity*=(.42+.58*highSun)*(1-.7*light.night);
      // Keep the grain on the film plane. Re-seeding it every frame
      // produces visible scintillation in the darkest grass and petals.
      grade.parameters.time.value=fineShadows?0:frame.elapsedSimulation;
      grade.parameters.golden.value=light.golden;grade.parameters.night.value=light.eclipse>.001?Math.min(light.night,.25):light.night;
      sunDirectionAt(state.t01,declination,sunDirection);pilot?.update(sunDirection,light.directSun);
      study?.update(sunDirection,weather.getCloudCover(),light.eclipse,frame.elapsedSimulation);
      if(film){
        renderer.toneMappingExposure*=film(keyLight,sunDirection,weather.getCloudCover(),light.eclipse,light.night,frame.elapsedSimulation,distance);
        grade.parameters.golden.value*=.48;
      }
      groundBounce?.update(state.t01,declination,keyLight);
      if(air){
        const weight=airWeight(sunDirection.y,weather.getCloudCover(),light.eclipse);
        air.update(weight,frame.elapsedSimulation,level==='low');
        fog.color.lerp(distantBlue,.78*weight);
        fog.density*=1-.28*weight;
      }
      horizon?.time.set(frame.elapsedSimulation,light.night,light.golden*(1-weather.getCloudCover()));
      if(dial)setSchoolTime(dial,state.t01*SUNNY_DAY_SECONDS);
      if(residents){residents.value=frame.elapsedSimulation;residents.arrival.value=state.t01*SUNNY_DAY_SECONDS-28800;}
      lesson?.update(state.t01*SUNNY_DAY_SECONDS,weather.getKind(),weather.getRainIntensity(),weather.getWetness(),weather.getSnowCover());
      garden?.update(frame.elapsedSimulation,wind,camera.position);
      pilot?.grove?.update(frame.elapsedSimulation,wind,weather.getSnowCover(),camera.position,pilot.sun.value);
      sunColorAt(state.t01,declination,sunColor);camera.updateWorldMatrix(true,false);
      Object.assign(rainbowFrame,{sunElevation:light.sunElevation,directSun:light.directSun,cloudCover:weather.getCloudCover(),rainIntensity:weather.getRainIntensity(),airborneMoisture:weather.getAirborneMoisture(),wind:wind.strength,realDelta:delta,elapsed:frame.elapsedSimulation});
      if(!rainbowLoading&&rainbowFrame.airborneMoisture>0)void ensureRainbow();rainbow?.update(rainbowFrame);
      if(rainbowPass){rainbowPass.enabled=rainbow!.isEffectActive()||warmFrames>0;if(warmFrames>0)warmFrames--;}
      const profile=QUALITY_PROFILES[level];
      // Fade to the identity before skipping passes. Keep distant lamps
      // glowing longer than the small-scale contact shadows.
      occlusion.intensity=.82*(1-THREE.MathUtils.smoothstep(distance,80,128));
      bloom.intensity=sceneBloomStrength(light.night,light.golden)*(1-THREE.MathUtils.smoothstep(distance,96,156));
      hide.enabled=normal.enabled=restore.enabled=ao.enabled=profile.ambientOcclusion&&occlusion.intensity>0;
      bloomPass.enabled=profile.bloom&&bloom.intensity>0;
    },
    render(dt:number){composer.render(dt);},
    dispose(){disposed=true;restoreCasters?.();horizon?.dispose();weather.dispose();dayNight.dispose();birds.dispose();balloon.dispose();smoke.dispose();lights.dispose();study?.dispose();contact?.dispose();air?.dispose();surfaces.dispose();garden?.dispose();pilot?.grove?.dispose();composer.dispose();if(oldSmoke)oldSmoke.visible=true;},
  };
}
