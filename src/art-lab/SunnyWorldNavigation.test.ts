import * as THREE from 'three';
import {describe,expect,test} from 'vitest';
import {createQuarterPaving,pavingRectangle,type PavingPatch} from './QuarterPaving';
import {createSunnyWorldNavigation} from './SunnyWorldNavigation';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';

function scene(patches:readonly PavingPatch[]){const root=new THREE.Group(),paving=createQuarterPaving(patches);root.add(paving);root.userData.paving=paving.userData.surfaces;return root;}
const walk=(id:string,x:number,z:number,w:number,d:number):PavingPatch=>({id,color:0xd5cbb0,points:pavingRectangle(x,z,w,d)});
function box(w:number,h:number,d:number,x:number,y:number,z:number){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial());mesh.position.set(x,y,z);return mesh;}

describe('rendered Sunny world walking contract',()=>{
  test('rejects absent geometry, invalid coordinates and invalid radii',()=>{
    expect(()=>createSunnyWorldNavigation(new THREE.Group())).toThrow('disjoint paving');
    const nav=createSunnyWorldNavigation(scene([walk('walk',0,0,10,10)]));
    expect(nav.isWalkable(0,0)).toBe(true);
    for(const radius of [-1,NaN,Infinity])expect(nav.isWalkable(0,0,radius)).toBe(false);
    expect(nav.surfaceAt(NaN,0)).toBeNull();expect(nav.isWalkable(0,Infinity)).toBe(false);
  });
  test('uses union clearance across adjoining paving, never bridges a lawn gap',()=>{
    const root=scene([walk('a',-1,0,2,4),walk('b',1,0,2,4),walk('c',5,0,2,4)]),nav=createSunnyWorldNavigation(root);
    expect(nav.isWalkable(0,0)).toBe(true);expect(nav.isWalkable(1.9,0)).toBe(false);
    expect(nav.surfaceAt(3,0)).toBeNull();expect(nav.isWalkable(3,0)).toBe(false);
    expect(nav.isWalkable(5,0,.9)).toBe(true);expect(nav.isWalkable(5,0,1.1)).toBe(false);
  });
  test('does not promote asphalt or parking, but reconstructs full painted crossings',()=>{
    const root=scene([{id:'road',color:0x777e78,points:pavingRectangle(0,0,20,6)},walk('north',0,4,2.4,2),walk('south',0,-4,2.4,2),{id:'parking',color:0x909082,points:pavingRectangle(20,0,5,5)}]);
    const stripes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xeee5cd}),6),dummy=new THREE.Object3D();
    for(let i=0;i<6;i++){dummy.position.set(0,.058,-2.5+i);dummy.scale.set(2.4,.014,.46);dummy.updateMatrix();stripes.setMatrixAt(i,dummy.matrix);}root.add(stripes);
    const nav=createSunnyWorldNavigation(root);
    expect(nav.surfaces.filter(s=>s.kind==='crossing')).toHaveLength(1);
    expect(nav.isWalkable(0,0)).toBe(true);expect(nav.isWalkable(0,2.95)).toBe(true);
    expect(nav.surfaceAt(4,0)).toBeNull();expect(nav.surfaceAt(20,0)).toBeNull();
  });
  test('reads actual transformed ramp and platform vertices, independent of a root pose',()=>{
    const root=scene([walk('approach',0,-2,4,4)]),platform=box(4,.18,4,0,.09,2);platform.name='Hub / raised terminal platform';root.add(platform);
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,.045,-1,1,.045,-1,1,.18,0,-1,.18,0],3));geometry.setIndex([0,1,2,0,2,3]);
    const ramp=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial());ramp.name='P0 / accessible approach';root.add(ramp);
    root.position.set(111,8,-70);root.rotation.y=.7;root.scale.setScalar(2);
    const nav=createSunnyWorldNavigation(root);
    expect(nav.surfaceAt(0,2)?.heightAt(0,2)).toBeCloseTo(.18,6);
    expect(nav.surfaceAt(0,-.5)?.heightAt(0,-.5)).toBeCloseTo(.1125,6);
    expect(nav.isWalkable(0,-.5)).toBe(true);expect(nav.isWalkable(0,2)).toBe(true);
  });
  test('blocks real walls, benches, thin fences and instanced furniture without blocking an overhead roof',()=>{
    const root=scene([walk('plaza',0,0,20,20)]);
    const bench=box(2,.12,.5,0,.48,0);bench.name='bench seat';root.add(bench);
    const fence=box(.03,1.3,4,3,.65,0);fence.name='fence';root.add(fence);
    const roof=box(4,.1,4,-4,3,0);roof.name='overhead roof';root.add(roof);
    const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,1.2,.12),new THREE.MeshBasicMaterial(),1);posts.setMatrixAt(0,new THREE.Matrix4().makeTranslation(-1,.6,4));root.add(posts);
    const nav=createSunnyWorldNavigation(root);
    expect(nav.isWalkable(0,0)).toBe(false);expect(nav.isWalkable(2.9,0)).toBe(false);
    expect(nav.isWalkable(-1,4)).toBe(false);expect(nav.isWalkable(-4,0)).toBe(true);
    expect(nav.obstacles.some(o=>o.source==='bench seat')).toBe(true);
  });
  test('assembled estate supplies elevated P0, PT and rail/ramp heights without phantom asphalt walks',()=>{
    const {group}=createSunnyQuarterStudy(false),nav=createSunnyWorldNavigation(group);
    expect(nav.surfaceAt(208,261)?.heightAt(208,261)).toBeCloseTo(.18,5);
    expect(nav.surfaceAt(485,229)?.heightAt(485,229)).toBeCloseTo(.18,5);
    expect(nav.surfaceAt(173,280)?.heightAt(173,280)).toBeCloseTo(.775,5);
    expect(nav.surfaceAt(173,272)?.heightAt(173,272)).toBeCloseTo(.41,5);
    expect(nav.surfaceAt(190,100)).toBeNull();
    expect(nav.surfaceAt(220,255)?.kind).toBe('crossing');
    expect(nav.surfaces.some(s=>s.source.includes('ĆMA / threshold ramps'))).toBe(true);
    expect(nav.surfaces.some(s=>s.source.includes('Heating / office threshold ramp'))).toBe(true);
    expect(nav.obstacles.length).toBeGreaterThan(100);
    expect(nav.coverage.routeSearch).toBe(false);expect(nav.coverage.movingActors).toBe(false);
  },20000);
});
