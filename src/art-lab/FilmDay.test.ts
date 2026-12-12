import {expect,test} from 'vitest';
import {daylightWeights} from './FilmDay';
import {declinationForDayOfYear,sunDirectionAt} from '../environment/sky';
import type {Clock01} from '../units';

test('clear light follows the sun rather than the preset name',()=>{
  const dawn=daylightWeights(.9,.12,.12,0),dusk=daylightWeights(-.9,.12,.12,0);
  expect(dawn.dawn).toBe(1);
  expect(dawn.evening).toBe(0);
  expect(dusk.evening).toBe(1);
  expect(dusk.dawn).toBe(0);
  for(const [cover,eclipse] of [[.92,0],[.12,1]]){
    const w=daylightWeights(-.9,.12,cover,eclipse);
    expect(w.evening+w.dawn+w.clear).toBe(0);
  }
});

test.each([172,355])('smooth clear light across midnight and both horizons on day %i',day=>{
  const d=declinationForDayOfYear(day);
  function weights(minute:number){
    const {x,y}=sunDirectionAt((minute/1440) as Clock01,d);
    return Object.values(daylightWeights(x,y,.12,0));
  }
  let previous=weights(1439),jump=0;
  for(let m=0;m<1440;m++){
    const current=weights(m);
    current.forEach((v,i)=>{jump=Math.max(jump,Math.abs(v-previous[i]));});
    previous=current;
  }
  expect(jump).toBeLessThan(.04);
});
