import {expect,test} from 'vitest';
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {airWeight,estateAir} from './EstateAir';
import {createFilmDay} from './FilmDay';

test('clear atmosphere yields to storms, eclipse and darkness',()=>{
  expect(airWeight(.57,.12,0)).toBe(1);
  for(const [y,c,e] of [[-.15,.12,0],[.57,.92,0],[.57,.85,0],[.57,.12,1]])
    expect(airWeight(y,c,e)).toBe(0);
  expect(airWeight(.02,.12,0)).toBeGreaterThan(0);
  expect(airWeight(.02,.12,0)).toBeLessThan(1);
});

test('clouds precede eclipse and storm compositing, anchored to simulation time',()=>{
  const sky=new Sky(),scene=new THREE.Scene(),state=new THREE.Vector3();
  scene.add(sky,new THREE.HemisphereLight(),new THREE.AmbientLight());
  sky.material.fragmentShader+='\ntexColor = mix(texColor, estateHazeColor';
  createFilmDay(scene,sky,new THREE.FogExp2(0),new THREE.Vector2(),true);
  const air=estateAir(sky,state),source=sky.material.fragmentShader;
  const layer=source.indexOf('estateClouds(direction');
  expect(layer).toBeGreaterThan(0);
  expect(layer).toBeLessThan(source.indexOf('airLight*eclipseSkyFlux'));
  expect(layer).toBeLessThan(source.indexOf('texColor,bank,filmStorm.x'));
  air.update(1,10,false);
  const phase=state.y,samples=state.z;
  air.update(0,10,true);
  expect(state.y).toBe(phase);
  expect(state.z).toBeLessThan(samples);
  air.dispose();sky.material.dispose();sky.geometry.dispose();
});
