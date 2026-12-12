import {beforeAll,describe,expect,test} from 'vitest';
import * as THREE from 'three';
import {groveSites,gardenBeds} from './EstateGrove';
import {createFilmPilot} from './FilmPilot';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {canPlantSunnyComplete,canPlaceSunnyCompleteTree} from './SunnyCompletion';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {bindSunnyEnvironmentSurfaces} from './SunnyEnvironmentSurfaces';
import {pointSegmentDistance} from './CourtyardLayout';
import type {Radians} from '../units';

describe('P3 / Słoneczne',()=>{
  const pilot=createFilmPilot(true,true);
  const breeze={x:1,z:0,strength:.8,bearing:0 as Radians};
  const morning=new THREE.Vector4(.84,.5,.13,1);
  let root:THREE.Group;
  const grass:THREE.InstancedMesh[]=[],drops:THREE.InstancedMesh[]=[];
  beforeAll(()=>{
    root=createSunnyQuarterStudy(false,pilot).group;
    root.traverse(o=>{
      if(!(o instanceof THREE.InstancedMesh))return;
      if(o.name.startsWith('Grove / grass/'))grass.push(o);
      if(o.name.startsWith('Grove / dew/'))drops.push(o);
    });
  });
  test('retains the earlier stage and leaves existing planting untouched',()=>{
    expect(createFilmPilot(true).grove).toBeUndefined();
    expect(root.getObjectsByProperty('name','27 / prefab')).toHaveLength(1);
    expect(root.getObjectsByProperty('name','Estate / fittings')).toHaveLength(3);
    for(const [x,z] of gardenBeds){
      expect(canPlantSunnyComplete(x,z,2.1)).toBe(true);
      expect(root.userData.planting).toContainEqual({kind:'shrub',x,z,radius:2.1});
    }
  });
  test('new trunks, crowns and beds clear paths, benches, parking and the shortcut',()=>{
    for(const [x,z] of groveSites){
      expect(canPlaceSunnyCompleteTree(x,z,.3,2.3)).toBe(true);
      expect(root.userData.planting).toContainEqual({kind:'tree-trunk',x,z,radius:.2});
    }
    const start=root.userData.planting.findIndex((p:{x:number;z:number})=>p.x===groveSites[0][0]&&p.z===groveSites[0][1]);
    expect(start).toBeGreaterThan(0);
    for(const p of root.userData.planting.slice(start)){
      expect(canPlantSunnyComplete(p.x,p.z,p.radius)).toBe(true);
      expect(pointSegmentDistance(p.x,p.z,[46.9,75],[59.1,62])).toBeGreaterThan(p.radius+.85);
    }
  });
  test('preserves the path to the pond even in dense grass',()=>{
    const walk=SUNNY_QUARTER.paths.find(p=>p.id==='meadow-walk')!;
    const matrix=new THREE.Matrix4();
    let clearance=Infinity;
    for(const mesh of grass)for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const x=matrix.elements[12],z=matrix.elements[14];
      if(z>0)continue;
      for(let j=1;j<walk.points.length;j++)clearance=Math.min(clearance,pointSegmentDistance(x,z,walk.points[j-1],walk.points[j]));
    }
    expect(clearance).toBeGreaterThan(walk.width/2+.3);
  });
  test('only nearby tiles render, with dew restricted to unsnowed mornings',()=>{
    const near=new THREE.Vector3(81,1,-42);
    const update=(snow:number,sun=morning,pos=near)=>pilot.grove!.update(10,breeze,snow,pos,sun);
    update(0);
    expect(visibleCount(grass)).toBeGreaterThan(0);
    expect(visibleCount(grass)).toBeLessThan(grass.length);
    expect(visibleCount(drops)).toBeGreaterThan(0);
    update(1);expect(visibleCount(drops)).toBe(0);
    update(0,new THREE.Vector4(0,1,0,1));expect(visibleCount(drops)).toBe(0);
    update(0,morning,new THREE.Vector3(80,130,-42));
    expect(visibleCount(grass)+visibleCount(drops)).toBe(0);
  });
  test('crowns and attached berries share one wind pivot',()=>{
    const g=root.getObjectByName('Słoneczne / ogrody i zadrzewienia')!;
    const crowns=g.getObjectsByProperty('name','tree-crown');
    expect(crowns).toHaveLength(groveSites.length);
    const surfaces=bindSunnyEnvironmentSurfaces(root);
    surfaces.update(0,3,breeze);
    expect(crowns.every(c=>c.parent!.rotation.z<0)).toBe(true);
    for(const berry of g.getObjectsByProperty('name','Jarzębina / owoce'))expect(berry.parent!.name).toBe('tree-crown');
    surfaces.dispose();
  });
});
function visibleCount(meshes:THREE.InstancedMesh[]){return meshes.filter(m=>m.visible).length;}
