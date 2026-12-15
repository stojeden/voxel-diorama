import * as THREE from 'three';
import type {DayNightHooks} from '../environment/DayNightCycle';
import {WINDOW_COHORT_COUNT,type ScheduledWindowMaterial} from '../environment/CityRhythm';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {canPlantSunnyComplete,SUNNY_CITYBOUND_STOP} from './SunnyCompletion';
import {facadeFields,litRoomVertex,litRoom} from './ApartmentFacade';
import {insetPane} from './WindowRecess';
import {familyParts,getFamilyPlan} from './BuildingFamily';
import {ribbonParts,getRibbonPlan} from './RibbonBuilding';
import {TRANSIT} from './TransitStudy';
import {RAIL} from './RailStudy';

interface LampSite {id:string;x:number;z:number;nx:number;nz:number;kind:'road'|'footway'}
// nx/nz point away from the walking surface so the short head projects back toward it.
const footwaySites=[
  ['21-f-approach',24,-8.5,1,0],
  ['21-front-east',24,-.3,0,1],
  ['21-front-west',-16,-.3,0,1],
  ['courtyard-entry',-26.1,10,1,0],
  ['courtyard-walk',-26.1,24,1,0],
  ['playground-edge',43.9,58,-1,0],
  ['p0-estate-approach',222.2,247,1,0],
  ['p0-shelter-approach',217.8,259.7,-1,0],
] as const;
/** Metric verge placement, never the road centre or the middle of a crossing. */
export function sunnyStreetLampSites():LampSite[]{
  const sites:LampSite[]=[];
  for(const road of SUNNY_QUARTER.roads)for(let segment=1;segment<road.points.length;segment++){
    const a=road.points[segment-1],b=road.points[segment],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(length<18)continue;
    const nx=-dz/length,nz=dx/length;
    for(let distance=16,index=0;distance<length-8;distance+=38,index++){
      const side=index%2?1:-1,offset=road.width/2+3.1,x=a[0]+dx*distance/length+nx*offset*side,z=a[1]+dz*distance/length+nz*offset*side;
      if(!canPlantSunnyComplete(x,z,.16)||sites.some(p=>Math.hypot(p.x-x,p.z-z)<15))continue;
      sites.push({id:`${road.id}/${segment}/${index}`,x,z,nx:nx*side,nz:nz*side,kind:'road'});
    }
  }
  return sites.concat(footwaySites.map(([id,x,z,nx,nz])=>({id,x,z,nx,nz,kind:'footway'})));
}

const lampShape={
  road:{base:.045,height:6.75,arm:1.3,pole:.14,fixtureWidth:.42,fixtureDepth:.8,poolWidth:8,poolDepth:11,poolReach:1.3,range:30,strength:1},
  footway:{base:0,height:4.05,arm:.72,pole:.12,fixtureWidth:.31,fixtureDepth:.54,poolWidth:6.5,poolDepth:8,poolReach:1.55,range:16,strength:.42},
} as const;

function poolMaterial(alpha:number){return new THREE.ShaderMaterial({
  uniforms:{uNight:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vUv; void main(){vUv=uv; vec4 p=vec4(position,1.0);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*p;}`,
  fragmentShader:`uniform float uNight; varying vec2 vUv; void main(){float r=1.0-smoothstep(.08,.5,distance(vUv,vec2(.5)));float a=r*r*uNight*${alpha.toFixed(3)};if(a<.001)discard;gl_FragColor=vec4(vec3(1.0,.68,.32)*r,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});}

/** Actual mounted hooks for the original DayNightCycle. Shared art materials are
 * untouched: separate window-only planes form deterministic household cohorts.
 * No clock, night schedule or scene-wide glass emissive is implemented here.
 */
export function createSunnyEnvironmentLighting(root:THREE.Group,cinematic=false,neighbourhood=false){
  const group=new THREE.Group();group.name='Sunny / original environment light rig';
  const disposables=new Set<{dispose():void}>();
  const own=<T extends {dispose():void}>(resource:T)=>{disposables.add(resource);return resource;};
  const box=own(new THREE.BoxGeometry(1,1,1)),plane=own(new THREE.PlaneGeometry(1,1));
  const poleMaterial=own(new THREE.MeshStandardMaterial({color:0x59665c,roughness:.8,metalness:.25}));
  const fixtureMaterial=own(new THREE.MeshStandardMaterial({color:0xeee4c4,emissive:0xffd9a0,emissiveIntensity:0,roughness:.5}));
  const dummy=new THREE.Object3D();
  function instances(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,transforms:readonly THREE.Matrix4[]){
    const mesh=new THREE.InstancedMesh(geometry,material,transforms.length);mesh.name=name;
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();group.add(mesh);return mesh;
  }
  function matrix(x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0){dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,0);dummy.scale.set(w,h,d);dummy.updateMatrix();return dummy.matrix.clone();}
  root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
  function space(name:string){const object=root.getObjectByName(name);if(!object)throw new Error(`Sunny lighting: missing ${name}`);return new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld);}
  const roadStopSpaces=[space('Sunny / main-road stop P0'),space(SUNNY_CITYBOUND_STOP)];
  const sites=sunnyStreetLampSites(),poleMatrices:THREE.Matrix4[]=[],fixtureMatrices:THREE.Matrix4[]=[],poolMatrices:THREE.Matrix4[]=[];
  for(const s of sites){
    const shape=lampShape[s.kind],top=shape.base+shape.height;
    const angle=Math.atan2(s.nx,s.nz),fx=s.x-s.nx*shape.arm,fz=s.z-s.nz*shape.arm;
    poleMatrices.push(matrix(s.x,shape.base+shape.height/2,s.z,shape.pole,shape.height,shape.pole),
      matrix(s.x-s.nx*shape.arm/2,top-.075,s.z-s.nz*shape.arm/2,.1,.1,shape.arm+.1,angle));
    if(neighbourhood){
      const size=shape.pole;
      poleMatrices.push(matrix(s.x,shape.base+.39,s.z,size*1.65,.78,size*1.65),
        matrix(s.x,shape.base+.82,s.z,size*1.85,.085,size*1.85),
        matrix(fx,top-.026,fz,shape.fixtureWidth+.07,.105,shape.fixtureDepth+.1,angle));
      const brace=new THREE.Matrix4();
      brace.makeRotationY(angle).multiply(new THREE.Matrix4().makeRotationX(Math.atan2(.58,shape.arm*.64)))
        .scale(new THREE.Vector3(.055,.055,Math.hypot(.58,shape.arm*.64))).setPosition(s.x-s.nx*shape.arm*.32,top-.37,s.z-s.nz*shape.arm*.32);
      poleMatrices.push(brace);
    }
    fixtureMatrices.push(matrix(fx,top-.135,fz,shape.fixtureWidth,.12,shape.fixtureDepth,angle));
    poolMatrices.push(matrix(s.x-s.nx*shape.poolReach,.075,s.z-s.nz*shape.poolReach,shape.poolWidth,shape.poolDepth,1,0,-Math.PI/2));
  }
  // Both boarding platforms keep a warm floor pool at overview distances,
  // even when the physical-light budget is zero.
  for(const stopSpace of roadStopSpaces)poolMatrices.push(stopSpace.clone().multiply(matrix(0,TRANSIT.floor+.025,4.9,8,3.6,1,0,-Math.PI/2)));
  const poles=instances('Sunny / street lamp poles',box,poleMaterial,poleMatrices);poles.castShadow=true;
  instances('Sunny / street luminaires',box,fixtureMaterial,fixtureMatrices);
  const streetGlowMaterial=own(poolMaterial(cinematic?.35:.16)),streetGlowMesh=instances('Sunny / street light pools',plane,streetGlowMaterial,poolMatrices);streetGlowMesh.visible=false;
  const streetLights=Array.from({length:Math.min(4,sites.length)},()=>{const light=new THREE.PointLight(0xffddb0,0,30,2);light.visible=false;group.add(light);return light;});

  function fixture(space:THREE.Matrix4,x:number,y:number,z:number,w:number,d:number,material:THREE.MeshStandardMaterial){
    const mesh=new THREE.Mesh(box,material);mesh.name='Sunny / mounted luminaire';mesh.applyMatrix4(space.clone().multiply(matrix(x,y,z,w,.075,d)));group.add(mesh);
    return new THREE.Vector3(x,y-.09,z).applyMatrix4(space);
  }
  function mountedLight(p:THREE.Vector3){const light=new THREE.PointLight(0xffe4bb,0,18,2);light.position.copy(p);light.visible=false;group.add(light);return light;}
  const busMaterial=own(fixtureMaterial.clone());
  const busRoofY=TRANSIT.roof.underside-.05;
  const busMounts=[...roadStopSpaces.map(s=>({space:s,z:4.9})),{space:space('Hub / terminal stop'),z:1.9}];
  instances('Sunny / shelter luminaires',box,busMaterial,busMounts.map(m=>m.space.clone().multiply(matrix(0,busRoofY,m.z,2.4,.075,.18))));
  const stopMounts=busMounts.map(m=>new THREE.Vector3(0,busRoofY-.09,m.z).applyMatrix4(m.space));
  const busStopLights=[mountedLight(stopMounts[0]),mountedLight(stopMounts[2])];
  const stationMaterial=own(fixtureMaterial.clone()),stationSpace=space('Sunny / municipal rail station');
  const stationLights=[-8,8].map(x=>mountedLight(fixture(stationSpace,x,RAIL.canopy.underside-.06,2.3,2.2,.22,stationMaterial)));
  const stationGlowMaterial=own(poolMaterial(.22));
  const stationGlowMesh=instances('Sunny / station light pools',plane,stationGlowMaterial,[-8,8].map(x=>stationSpace.clone().multiply(matrix(x,RAIL.platform.y+.025,2.3,9,5,1,0,-Math.PI/2))));stationGlowMesh.visible=false;

  const windowGlowMaterials:ScheduledWindowMaterial[]=[],windowMeshes:THREE.InstancedMesh[]=[],windowMatrices=Array.from({length:WINDOW_COHORT_COUNT},()=>[] as THREE.Matrix4[]);
  for(const building of SUNNY_QUARTER.buildings){
    const plan=building.kind==='ribbon'?getRibbonPlan(building.variant):getFamilyPlan(building.variant);
    const parts=building.kind==='ribbon'?ribbonParts(getRibbonPlan(building.variant)):familyParts(getFamilyPlan(building.variant));
    // Append extra bays after the original fittings so existing homes retain their schedules.
    const model=root.getObjectByName(building.id);
    const extra=model?.userData.extraGlazing;
    const originalCount=parts.length;
    if(extra)parts.push(...extra);
    const buildingMatrix=matrix(building.x,model?.userData.residentialLift??0,building.z,1,1,1,building.rotation);
    for(const [index,p]of parts.entries()){
      // Door/stair glazing is deliberately not household glazing.
      if(!['window','balcony','loggia'].includes(p.purpose)||!['glass','glassLight'].includes(p.finish))continue;
      // Occupied homes, not an office wall with every pane lit. Stable selection,
      // separate from the original clock-driven household cohorts below.
      // The window and door opening onto the same balcony light up together.
      const home=index<originalCount?index:extra[index-originalCount].pairedIndex??index;
      const occupiedHash=Math.imul((Number(building.id)*73856093)^Math.imul(home+1,19349663),83492791)>>>0;
      if(occupiedHash%100>=62)continue;
      const edge=plan.edges.find(e=>e.id===p.edgeId)!;
      const along=((p.x-edge.from[0])*(edge.to[0]-edge.from[0])+(p.z-edge.from[1])*(edge.to[1]-edge.from[1]))/edge.length;
      if(building.kind==='family'&&plan.openings.some(o=>o.kind==='stair'&&o.edgeId===p.edgeId&&Math.abs(o.y-p.y)<.05&&Math.abs(o.along-along)<.05))continue;
      const cohort=(Number(building.id)*17+home*7)%WINDOW_COHORT_COUNT;
      // Appended bays already store the final position. Original parts
      // retain their source index so household clocks never change.
      const pane=model?.userData.recessed&&index<originalCount&&
        !(building.id==='27'&&p.edgeId==='rear-0')?insetPane(p,edge):p;
      const lift=pane.d/2+.004;
      windowMatrices[cohort].push(buildingMatrix.clone().multiply(matrix(pane.x+edge.normal[0]*lift,pane.y,pane.z+edge.normal[1]*lift,p.w,p.h,1,Math.atan2(edge.normal[0],edge.normal[1]))));
    }
  }
  const furnished=cinematic&&root.getObjectByName('27')?.userData.recessed;
  for(let cohort=0;cohort<WINDOW_COHORT_COUNT;cohort++){
    const litColor=new THREE.Color([0xf0c78e,0xeacb9c,0xf2d8a7,0xd8d3ae,0xe9ba7d][cohort]),darkColor=new THREE.Color(0x527a7d);
    const material=own(new THREE.MeshStandardMaterial({color:darkColor,emissive:litColor,emissiveIntensity:0,roughness:.55,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
    if(cinematic){material.transparent=true;material.depthWrite=false;}
    if(furnished){
      material.customProgramCacheKey=()=>'lit-apartment';
      material.onBeforeCompile=shader=>{
        shader.vertexShader=facadeFields+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+litRoomVertex);
        shader.fragmentShader=facadeFields+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+litRoom);
      };
    }
    const mesh=instances(`Sunny / residential window cohort ${cohort}`,plane,material,windowMatrices[cohort]);mesh.visible=false;windowMeshes.push(mesh);
    windowGlowMaterials.push({material,cohort,litColor,darkColor,activity:0});
  }
  const hooks:DayNightHooks={streetLights,streetGlowMesh,streetGlowMaterial,busStopLights,busStopGlowMaterials:[busMaterial],stationLights,stationGlowMaterials:[stationMaterial],stationGlowMesh,stationGlowMaterial,windowLights:[],windowGlowMaterials};
  const lastFocus=new THREE.Vector2(Infinity,Infinity),ranked=sites.map((site,index)=>({site,index,distance:0}));
  const rankedStops=stopMounts.map((position,index)=>({position,index,distance:0}));
  // DayNightCycle can reorder its light array. Bind the assigned scale to the
  // light itself, not to that array's index.
  const lightShapes=new Map<THREE.PointLight,(typeof lampShape)[LampSite['kind']]>();
  function update(night:number,focus?:{x:number;z:number}){
    windowMeshes.forEach((mesh,i)=>{
      const {activity,material}=windowGlowMaterials[i];
      if(!cinematic){mesh.visible=night>.01&&activity>.001;return;}
      material.opacity=THREE.MathUtils.smoothstep(night,.045,.58)*activity;
      material.emissiveIntensity*=1.32;
      material.emissive.g*=.76;material.emissive.b*=.47;
      mesh.visible=material.opacity>.001;
    });
    fixtureMaterial.emissiveIntensity=night*1.3;
    const target=focus??{x:190,z:170};
    for(const stop of rankedStops)stop.distance=(stop.position.x-target.x)**2+(stop.position.z-target.z)**2;
    rankedStops.sort((a,b)=>a.distance-b.distance||a.index-b.index);
    // The two existing physical lights follow the nearest shelters. By P0,
    // High illuminates both directions; Low uses the nearest boarding side.
    busStopLights.forEach((light,i)=>light.position.copy(rankedStops[i].position));
    if(!Number.isFinite(lastFocus.x)||Math.hypot(lastFocus.x-target.x,lastFocus.y-target.z)>8){
      lastFocus.set(target.x,target.z);for(const entry of ranked)entry.distance=(entry.site.x-target.x)**2+(entry.site.z-target.z)**2;
      ranked.sort((a,b)=>a.distance-b.distance||a.index-b.index);
      streetLights.forEach((light,i)=>{
        const s=ranked[i].site,shape=lampShape[s.kind];
        light.position.set(s.x-s.nx*shape.arm,shape.base+shape.height-.295,s.z-s.nz*shape.arm);
        lightShapes.set(light,shape);
      });
    }
    // The original clock restores the road intensity and range before each
    // adapter update. Scale only the shorter fixtures, which are closer to the pavement.
    for(const light of streetLights){
      const shape=lightShapes.get(light)!;
      light.intensity=light.visible?night*(cinematic?230:135)*shape.strength:0;
      light.distance=shape.range;
    }
  }
  update(0);
  return {group,hooks,streetSites:sites,windowMeshes,windowCount:windowMatrices.reduce((sum,bucket)=>sum+bucket.length,0),
    update,dispose(){group.removeFromParent();for(const resource of disposables)resource.dispose();group.clear();}};
}
