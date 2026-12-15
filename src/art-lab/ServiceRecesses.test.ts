import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createSchoolBuilding} from './SchoolStudy';
import {schoolDetail} from './SchoolDetail';
import {addDetail} from './ServiceDetail';
import {createHeatingPlant} from './HeatingStudy';
import {createBroadcastTower} from './TowerStudy';
import {createRailStation} from './RailStudy';
import {recessServiceWindows} from './ServiceRecesses';

function scene(){
  const root=new THREE.Group(),school=new THREE.Group(),plant=createHeatingPlant(),tower=createBroadcastTower();
  school.name='Sunny / school';
  school.add(createSchoolBuilding(false));
  addDetail(school,'Services / Sunny / school',box=>schoolDetail(box,true,true),new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  plant.name='Sunny / heating plant';
  tower.name='Sunny / broadcast tower';
  root.add(school,plant,tower,createRailStation(false));
  return root;
}

test('masonry is cut around glass, including the painted stairs and rotated side walls',()=>{
  const root=scene();
  const objects:number[]=[];
  root.traverse(o=>objects.push(o.id));
  recessServiceWindows(root);
  root.updateMatrixWorld(true);
  const hits=(names:string[],x:number,y:number,z:number,dx:number,dz:number)=>{
    const ray=new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,0,dz),0,1.4);
    return ray.intersectObjects(names.map(n=>root.getObjectByName(n)!),false);
  };
  const school=['School / glassLight','School / cream','Services / Sunny / school'];
  const windows=[
    hits(school,.45,1.7,-7,0,-1),
    hits(school,-6.55,5.25,-7,0,-1),
    hits(school,-29,1.8,5.38,1,0),
    hits(['Heating / glass','Heating / warm'],-16,9.1,-1,0,-1),
    hits(['Heating / glassLight','Heating / cream'],-12,2.45,9,0,-1),
    hits(['Tower / glass','Tower / cream'],7.5,1.9,0,0,-1),
    hits(['Rail / glass','Rail / cream'],3,1.8,10.3,1,0),
  ];
  for(const [index,list] of windows.entries()){
    expect(list[0]?.object.name).toMatch(/glass/);
    expect(list[0].distance).toBeGreaterThan(index===6?1.08:1.16);
  }
  expect(hits(school,1.52,1.9,-7,0,-1)[0].object.name).toBe('School / cream');
  const after:number[]=[];
  root.traverse(o=>after.push(o.id));
  expect(after).toEqual(objects);
});

test('connector, rooftop glazing and doors remain in place, keeping paired panes and shared boxes',()=>{
  const root=scene();
  const mesh=(name:string)=>root.getObjectByName(name) as THREE.InstancedMesh;
  const snapshot=(name:string,n:number)=>mesh(name).instanceMatrix.array.slice(0,n*16);
  const before=[snapshot('School / glassLight',2),snapshot('Heating / glassLight',14),snapshot('School / glass',3)];
  const body=mesh('School / cream'),original=body.geometry;
  const count=mesh('School / glassLight').count;
  recessServiceWindows(root);
  expect([snapshot('School / glassLight',2),snapshot('Heating / glassLight',14),snapshot('School / glass',3)]).toEqual(before);
  expect(mesh('School / glassLight').count).toBe(count);
  expect(body.geometry).toBe(original);
  expect(body.geometry).toBe(mesh('School / glassLight').geometry);
  expect(body.count).toBeGreaterThan(3);
  const trim=mesh('Services / Sunny / school');
  expect(trim.instanceColor!.count).toBe(trim.count);
});

test('stacked window cuts never generate zero-thickness wall or trim instances',()=>{
  const root=scene();
  recessServiceWindows(root);
  const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
  for(const name of ['School / cream','Services / Sunny / school','Heating / warm','Heating / cream','Tower / cream','Rail / cream']){
    const mesh=root.getObjectByName(name) as THREE.InstancedMesh;
    let min=Infinity;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);scale.setFromMatrixScale(matrix);
      min=Math.min(min,scale.x,scale.y,scale.z);
    }
    expect(min,name).toBeGreaterThan(1e-5);
  }
});
