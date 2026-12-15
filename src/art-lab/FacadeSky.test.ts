import {expect,test} from 'vitest';
import * as THREE from 'three';
import {bakeFacadeSky,bindFacadeSky} from './FacadeSky';
import {createFilmPilot} from './FilmPilot';
import {BLOCK_27} from './SunnyQuarterLayout';
import {createRibbonBuilding} from './RibbonBuilding';
import {BASEMENT_HEIGHT} from './RaisedGroundFloor';

function buildings(){
  const pilot=createFilmPilot(true,true,true,true,true,true,true,true,true);
  return ['27','25'].map(id=>createRibbonBuilding(BLOCK_27,undefined,pilot.fittings!(id),BASEMENT_HEIGHT));
}

test('the canopy shields the entrance at street level and the balcony clears toward its lip',()=>{
  const [block]=buildings();
  const {map,extent}=bakeFacadeSky(block);
  const {data,width,height,depth}=map.image;
  const sample=(x:number,y:number,d:number)=>data![Math.floor(x*width/extent.x)+
    width*(Math.floor(y*height/extent.y)+height*Math.floor(d*depth/extent.z))];
  expect(sample(4.5,2.38,.36)).toBeGreaterThan(sample(4.5,3.04,.36));
  expect(sample(2.85,6.74,.23)).toBeGreaterThan(sample(2.85,6.74,.85));
  expect(sample(2.85,6.74,1.44)).toBe(0);
  expect(data!.byteLength).toBeLessThan(4.2*1024*1024);
  const small=bakeFacadeSky(block,256).map.image;
  expect(Math.max(small.width,small.height,small.depth)).toBeLessThanOrEqual(256);
});

test('A restores exact materials, leaving glazing and shared fittings at other addresses untouched',()=>{
  const [block,other]=buildings();
  const fittings=block.getObjectByName('Estate / fittings') as THREE.Mesh;
  const glass=block.getObjectByName('27 / glass') as THREE.Mesh;
  const near=other.getObjectByName('Estate / fittings') as THREE.Mesh;
  const paint=fittings.material,pane=glass.material;
  expect(paint).toBe(near.material);
  const study=bindFacadeSky(block,2048);
  const shaded=fittings.material;
  expect(shaded).not.toBe(paint);
  expect(near.material).toBe(paint);
  expect(glass.material).toBe(pane);
  study.setEnabled(false);
  expect(fittings.material).toBe(paint);
  study.setEnabled(true);
  expect(fittings.material).toBe(shaded);
  study.dispose();
  expect(fittings.material).toBe(paint);
});
