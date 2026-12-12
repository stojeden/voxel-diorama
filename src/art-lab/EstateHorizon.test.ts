import * as THREE from 'three';
import {expect,test} from 'vitest';
import {estateHorizon} from './EstateHorizon';
import {SUNNY_QUARTER} from './SunnyQuarterLayout';

test('distant woods and field leave the playable rectangle open and fade at the outer edge',()=>{
  const lawn=new THREE.MeshStandardMaterial({vertexColors:true});
  const h=estateHorizon(lawn),g=h.mesh.geometry;
  const {minX,maxX,minZ,maxZ}=SUNNY_QUARTER.bounds;
  const p=g.getAttribute('position'),veil=g.getAttribute('airDepth');
  let overlaps=0,seams=0,outer=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),d=Math.max(minX-x,x-maxX,minZ-z,z-maxZ);
    if(d<0)overlaps++;
    if(d===0&&(p.getY(i)!==0||veil.getX(i)!==0))seams++;
    if(d>=620&&veil.getX(i)===1)outer++;
  }
  expect(overlaps).toBe(0);
  expect(seams).toBe(0);
  expect(outer).toBeGreaterThan(0);
  expect(g.groups).toHaveLength(2);
  expect(g.index!.count/3).toBeLessThan(80000);
  h.dispose();lawn.dispose();
});
