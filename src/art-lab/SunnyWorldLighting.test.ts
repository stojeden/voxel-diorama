import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {collectSunnyWorldLighting} from './SunnyWorldLighting';

describe('Sunny world lighting resource contract',()=>{
  const root=createSunnyQuarterStudy(false).group;

  it('discovers assembled service sites, actual shop light and separate RTV beacon',()=>{
    const resources=collectSunnyWorldLighting(root);
    expect(resources.sites.filter(site=>site.scope==='bus-stop')).toHaveLength(2);
    for(const scope of ['school','pavilion','supermarket','grocery','night-shop','station','train','tower']){
      expect(resources.sites.some(site=>site.scope===scope)).toBe(true);
    }
    expect(resources.nightShopLights).toHaveLength(1);
    expect(resources.nightShopLights[0].name).toBe('ĆMA / interior light');
    expect(resources.emitters.filter(emitter=>emitter.role==='obstruction-beacon')).toHaveLength(1);
    expect(resources.emitters.some(emitter=>emitter.role==='night-shop')).toBe(true);
    expect(resources.glazing.some(handle=>handle.scope==='mixed-architecture')).toBe(true);
    expect(resources.glazing.some(handle=>handle.scope==='bus-stop')).toBe(true);
    expect(resources.glazing.some(handle=>handle.scope==='pavilion')).toBe(true);
    expect(resources.glazing.some(handle=>handle.scope==='supermarket')).toBe(true);
    expect(resources.buildingWindowCandidates.length).toBeGreaterThanOrEqual(24);
  });

  it('does not pretend palette batches are independently controllable windows or an installed rig',()=>{
    const resources=collectSunnyWorldLighting(root);
    expect(resources.buildingWindowCandidates.every(candidate=>candidate.independentCohorts===false)).toBe(true);
    expect(resources.dayNightReadiness.ready).toBe(false);
    expect(resources.dayNightReadiness.missingHooks).toContain('windowGlowMaterials');
    expect(resources.dayNightReadiness.missingHooks).toContain('streetGlowMesh');
    expect(resources.dayNightReadiness.missingHooks).toContain('stationGlowMaterial');
    expect(resources.glazing.filter(handle=>handle.scope==='mixed-architecture').every(handle=>handle.control==='shared-palette')).toBe(true);
  });

  it('only captures existing identities, without changing the scene or its shared materials',()=>{
    const snapshot=()=>{
      const objects:unknown[]=[];
      root.traverse(object=>{
        objects.push([object.uuid,object.name,object.children.map(child=>child.uuid),object.matrix.toArray()]);
        if(object instanceof THREE.Mesh){
          const materials=Array.isArray(object.material)?object.material:[object.material];
          for(const material of materials)objects.push(material.toJSON());
        }
        if(object instanceof THREE.Light)objects.push([object.uuid,object.intensity,object.color.getHex()]);
      });
      return objects;
    };
    const before=snapshot(),first=collectSunnyWorldLighting(root),second=collectSunnyWorldLighting(root);
    expect(snapshot()).toEqual(before);
    expect(first.nightShopLights[0]).toBe(second.nightShopLights[0]);
    first.glazing.forEach((handle,index)=>{
      expect(handle.mesh).toBe(second.glazing[index].mesh);
      expect(handle.material).toBe(second.glazing[index].material);
    });
  });

  it('ignores invalid metadata, null and material-array meshes rather than casting them',()=>{
    const fixture=new THREE.Group();fixture.userData.beaconMaterial=null;
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(),[new THREE.MeshStandardMaterial()]);
    mesh.name='Tower / pod-glass';fixture.add(mesh);
    const wrong=new THREE.Group();wrong.userData.beaconMaterial=new THREE.MeshBasicMaterial();fixture.add(wrong);
    const resources=collectSunnyWorldLighting(fixture);
    expect(resources.glazing).toEqual([]);
    expect(resources.emitters).toEqual([]);
    expect(resources.dayNightReadiness.ready).toBe(false);
  });
});
