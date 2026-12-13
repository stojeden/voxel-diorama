import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createFilmPilot} from './FilmPilot';
import {createRibbonBuilding,getRibbonPlan} from './RibbonBuilding';
import {BLOCK_27} from './SunnyQuarterLayout';
import {bindCourtyardSun} from './CourtyardSun';
import {BASEMENT_HEIGHT} from './RaisedGroundFloor';

test('C5 retains the original panes and light alignment in the same two batches',()=>{
  const plan=getRibbonPlan(BLOCK_27),before=JSON.stringify(plan);
  const pilots=[false,true].map(flag=>createFilmPilot(true,true,true,true,flag));
  const [base,next]=pilots.map(p=>createRibbonBuilding(BLOCK_27,p.facade,undefined,BASEMENT_HEIGHT));
  const mesh=(b:THREE.Group,name:string)=>b.getObjectByName('27 / '+name) as THREE.InstancedMesh;
  const glass=mesh(next,'glass'),wall=mesh(next,'prefab');
  expect(glass.instanceMatrix.array).toEqual(mesh(base,'glass').instanceMatrix.array);
  expect(glass.position.y).toBe(BASEMENT_HEIGHT);
  expect(wall.position.y).toBe(BASEMENT_HEIGHT);
  expect(next.children.length).toBe(base.children.length);
  expect(wall.count).toBeGreaterThan(mesh(base,'prefab').count);
  const m=new THREE.Matrix4();
  let panels=0;
  for(let i=0;i<wall.count;i++){
    wall.getMatrixAt(i,m);
    const depth=-m.elements[14]+m.elements[10]/2-plan.thickness/2;
    if(depth>.55001)throw Error('profile exceeds original planter clearance');
    if(Math.abs(depth-.42)<.00001)panels++;
  }
  expect(panels).toBeGreaterThan(240);
  expect(JSON.stringify(plan)).toBe(before);
  pilots.forEach(p=>p.grove?.dispose());
});

test('apartment shader only runs for C5, with a distinct cache key',()=>{
  const pane=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(new THREE.BoxGeometry(),pane);
  mesh.name='27 / glass';
  const keys=new Set<string>();
  for(const homes of [false,true]){
    const study=bindCourtyardSun(mesh,new THREE.Texture(),new THREE.DataTexture(),new THREE.Vector3(),true,homes);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <lights_fragment_end>\n#include <opaque_fragment>'} as Parameters<typeof pane.onBeforeCompile>[0];
    pane.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
    keys.add(pane.customProgramCacheKey());
    expect(shader.vertexShader.includes('vHome27')).toBe(homes);
    expect(shader.fragmentShader.includes('paneLight27')).toBe(homes);
    expect(shader.fragmentShader.includes('#define APARTMENT_REVEAL')).toBe(homes);
    study.dispose();
  }
  expect(keys.size).toBe(2);
});
