import * as THREE from 'three';
import type {DayNightHooks} from '../environment/DayNightCycle';

export type SunnyLightingScope = 'school'|'pavilion'|'supermarket'|'grocery'|'night-shop'|'bus-stop'|'station'|'train'|'tower';
export interface SunnyLightingSite {
  readonly scope: SunnyLightingScope;
  readonly object: THREE.Object3D;
}
export interface SunnyGlazingHandle {
  readonly scope: SunnyLightingScope|'mixed-architecture';
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshStandardMaterial;
  /** A material handle is not an independent window or an occupancy cohort. */
  readonly control: 'shared-palette'|'dedicated-glazing';
}
export interface SunnyEmitterHandle {
  readonly role: 'night-shop'|'obstruction-beacon';
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
}

const SITE_NAMES: Readonly<Record<string, SunnyLightingScope>> = {
  'Sunny / school':'school', 'Sunny / service pavilion':'pavilion',
  'Sunny / supermarket':'supermarket', 'Sunny / grocery 06–23':'grocery',
  'B3 / ĆMA do osadzenia':'night-shop',
  'Sunny / main-road stop P0':'bus-stop', 'Hub / terminal stop':'bus-stop',
  'B3 / przystanek kolejki do osadzenia':'station',
  'Rail / kolejka miejska — wzorzec statyczny':'train',
  'Sunny / broadcast tower':'tower',
};
const REQUIRED_HOOKS = [
  'streetLights','streetGlowMesh','streetGlowMaterial','busStopLights',
  'busStopGlowMaterials','stationLights','stationGlowMaterials','stationGlowMesh',
  'stationGlowMaterial','windowLights','windowGlowMaterials',
] as const satisfies readonly (keyof DayNightHooks)[];

function scopeOf(object: THREE.Object3D): SunnyLightingScope|undefined {
  for(let current:THREE.Object3D|null=object;current;current=current.parent){
    const scope=SITE_NAMES[current.name];
    if(scope)return scope;
  }
  return undefined;
}
function standardMaterial(object: THREE.Object3D): THREE.MeshStandardMaterial|undefined {
  return object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial
    ? object.material : undefined;
}
function namedGlazing(name:string):boolean {
  return /^(School|Rail) \/ glass(Light)?$/.test(name)
    || name==='Transit / glazing' || name==='shop / clearGlass'
    || name==='Market / glazing' || name==='Tower / pod-glass'
    || /^Pawilon \/ (clear|privacy)\//.test(name)
    || /^ĆMA \/ clear\//.test(name);
}

/**
 * Capture existing resources once when assembling the world. No palette lookup,
 * clones, new lights, scene writes, or per-frame discovery. The result deliberately
 * does not install DayNightHooks: static art batches are not the production light rig.
 */
export function collectSunnyWorldLighting(root:THREE.Object3D){
  const sites:SunnyLightingSite[]=[],glazing:SunnyGlazingHandle[]=[],emitters:SunnyEmitterHandle[]=[];
  const nightShopLights:THREE.PointLight[]=[];
  const buildingWindowCandidates:{readonly building:THREE.Object3D;readonly independentCohorts:false}[]=[];
  const paletteGlass=new Set<THREE.MeshStandardMaterial>();
  const beaconMaterials=new Set<THREE.MeshStandardMaterial>();
  const shopMaterials=new Set<THREE.MeshStandardMaterial>();
  root.traverse(object=>{
    const scope=SITE_NAMES[object.name];
    if(scope)sites.push({scope,object});
    if(object.userData.plan && object.parent?.name==='Quarter / static architecture'){
      buildingWindowCandidates.push({building:object,independentCohorts:false});
    }
    const material=standardMaterial(object);
    if(material && /^(School|Rail) \/ glass(Light)?$/.test(object.name))paletteGlass.add(material);
    const beacon:unknown=object.userData.beaconMaterial;
    if(beacon instanceof THREE.MeshStandardMaterial && !beaconMaterials.has(beacon)){
      beaconMaterials.add(beacon);emitters.push({role:'obstruction-beacon',object,material:beacon});
    }
    if(scopeOf(object)==='night-shop'){
      if(object instanceof THREE.PointLight)nightShopLights.push(object);
      if(material && material.emissiveIntensity>0 && material.emissive.getHex()!==0 && !shopMaterials.has(material)){
        shopMaterials.add(material);emitters.push({role:'night-shop',object,material});
      }
    }
  });
  root.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const material=standardMaterial(object);
    if(!material)return;
    const scope=scopeOf(object);
    if(scope && namedGlazing(object.name)){
      glazing.push({scope,mesh:object,material,control:paletteGlass.has(material)?'shared-palette':'dedicated-glazing'});
    }else if(object.name.startsWith('quarter / static boxes /') && paletteGlass.has(material)){
      glazing.push({scope:'mixed-architecture',mesh:object,material,control:'shared-palette'});
    }
  });
  return {
    sites,glazing,emitters,nightShopLights,buildingWindowCandidates,
    dayNightReadiness:{
      ready:false as const,
      missingHooks:REQUIRED_HOOKS,
      reasons:[
        'Street, stop and station light rigs have not been mounted.',
        'Residential glazing is merged by shared material, not independent scheduled window cohorts.',
        'The night-shop light and RTV obstruction beacon are separate story/landmark resources, not street lamps.',
      ] as const,
    },
  };
}
export type SunnyWorldLighting = ReturnType<typeof collectSunnyWorldLighting>;
