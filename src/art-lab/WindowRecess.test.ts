import {expect,test} from 'vitest';
import * as THREE from 'three';
import {createFilmPilot} from './FilmPilot';
import {createSunnyQuarterStudy} from './SunnyQuarterStudy';
import {createSunnyEnvironmentLighting} from './SunnyEnvironmentLighting';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';
import {cellarBays,BASEMENT_HEIGHT} from './RaisedGroundFloor';
import {paneFace,cellarFace} from './WindowRecess';
import type {FamilyEdge,FamilyPlan} from './BuildingFamily';
import type {RibbonPlan} from './RibbonBuilding';

test('all addresses have open reveals, including infill, stair landings and balcony pairs',()=>{
  const pilot=createFilmPilot(true,true,true,true,true,true,true,true,true,true,true);
  const root=createSunnyQuarterStudy(false,pilot).group;
  root.updateMatrixWorld(true);
  const rig=createSunnyEnvironmentLighting(root);
  const m=new THREE.Matrix4(),v=new THREE.Vector3();
  const key=(p:THREE.Vector3)=>p.toArray().map(x=>Math.round(x*100)).join('/');
  const lights=new Set<string>();
  for(const mesh of rig.windowMeshes)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);lights.add(key(v.setFromMatrixPosition(m)));
  }
  const ray=new THREE.Raycaster();
  const depth=(mesh:THREE.Mesh,edge:FamilyEdge,x:number,y:number)=>{
    const [nx,nz]=edge.normal,[a,b]=edge.from;
    const origin=new THREE.Vector3(a+(edge.to[0]-a)*x/edge.length+nx,y,b+(edge.to[1]-b)*x/edge.length+nz);
    ray.set(origin.applyMatrix4(mesh.parent!.matrixWorld),new THREE.Vector3(-nx,0,-nz).transformDirection(mesh.parent!.matrixWorld));
    return ray.intersectObject(mesh,false)[0]?.distance;
  };
  const walls=new Map<string,THREE.BufferGeometry>();
  for(const {id} of SUNNY_QUARTER.buildings){
    const group=root.getObjectByName(id)!;
    const plan:FamilyPlan|RibbonPlan=group.userData.plan;
    const body=group.getObjectByName('continuous-body') as THREE.Mesh;
    const plinth=group.getObjectByName('continuous-plinth') as THREE.Mesh;
    const glass=group.getObjectByName('Estate / glass') as THREE.InstancedMesh;
    const trim=group.getObjectByName('Estate / fittings') as THREE.InstancedMesh;
    walls.set(id,body.geometry);
    const args=[] as unknown as Parameters<typeof body.onBeforeShadow>;
    const total=trim.count,start=body.geometry.drawRange.start;
    body.onBeforeShadow(...args);trim.onBeforeShadow(...args);
    expect(body.geometry.drawRange).toEqual({start:0,count:start});
    expect(trim.count).toBeLessThan(total);
    body.onAfterShadow(...args);trim.onAfterShadow(...args);
    expect(body.geometry.drawRange.start).toBe(start);
    expect(trim.count).toBe(total);
    const panes=new Set<string>();
    for(let i=0;i<glass.count;i++){
      glass.getMatrixAt(i,m);panes.add(key(v.setFromMatrixPosition(m)));
    }
    let lit=0;
    const check=(e:FamilyEdge,x:number,y:number)=>{
      const [a,b]=e.from,[nx,nz]=e.normal,d=paneFace-.0175;
      v.set(a+(e.to[0]-a)*x/e.length+nx*d,y,b+(e.to[1]-b)*x/e.length+nz*d);
      const label=[id,e.id,x,y].join('/');
      if(!panes.has(key(v)))throw Error('Missing glass at '+label);
      v.x+=nx*.0215;v.z+=nz*.0215;
      if(lights.has(key(v.applyMatrix4(glass.matrixWorld))))lit++;
      const hit=depth(body,e,x,y+BASEMENT_HEIGHT);
      if(!(hit>1.24&&hit<1.3))throw Error('Blocked or open wall at '+label+' depth '+hit);
    };
    for(const o of plan.openings){
      if(id==='27'&&o.edgeId==='rear-0')continue;
      const e=plan.edges.find(e=>e.id===o.edgeId)!;
      check(e,o.along-(o.kind==='balcony'?.25:0),o.y+(o.kind==='balcony'?.1:o.kind==='loggia'?.08:0));
    }
    for(const p of group.userData.extraGlazing){
      const e=plan.edges.find(e=>e.id===p.edgeId)!;
      check(e,((p.x-e.from[0])*(e.to[0]-e.from[0])+(p.z-e.from[1])*(e.to[1]-e.from[1]))/e.length,p.y);
    }
    expect(lit).toBeGreaterThan(0);
    for(const {edge,along} of cellarBays(plan)){
      expect(depth(plinth,edge,along,.78)).toBeCloseTo(1-cellarFace+.033,4);
    }
  }
  expect(walls.size).toBe(27);
  expect(walls.get('25')).toBe(walls.get('26'));
  expect(walls.get('25')).not.toBe(walls.get('27'));
  rig.dispose();
},20000);
