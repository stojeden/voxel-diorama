import {expect,test} from 'vitest';
import {lawnDetail} from './LawnDetail';

test('foot wear fades away from the mapped path and does not change the repeating blade layer',()=>{
  const turf=lawnDetail([]),walk=lawnDetail([{id:'walk',width:1.8,points:[[-28,18],[35,18]]}]);
  const {width,data}=walk.image;
  const plain=turf.image.data;
  if(!data||!plain)throw Error("Missing lawn data");
  const wear=(x:number,z:number)=>data[2*(Math.floor((z+40)*4)*width+Math.floor((x+32)*4))+1];
  expect(wear(29,18.9)).toBeGreaterThan(wear(29,19.3));
  expect(wear(29,19.3)).toBeGreaterThan(0);
  expect(wear(29,20)).toBe(0);
  expect(wear(38,18)).toBe(0);
  expect(data.every((v,i)=>i%2===1||v===plain[i])).toBe(true);
  expect(walk.generateMipmaps).toBe(true);
  walk.dispose();turf.dispose();
});
