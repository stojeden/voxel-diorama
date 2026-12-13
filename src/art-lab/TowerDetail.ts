import * as THREE from 'three';
import {TOWER,towerProfiles} from './TowerStudy';
import type {Box} from './ServiceDetail';

export function towerDetail(box:Box){
  const iron=0x33474b,brass=0xc68842,oxide=0x447275,linen=0xe6daba;
  const n=TOWER.pod.segments;
  function belt(y:number,r:number,h:number,d:number,tint:number){
    for(let i=0;i<n;i++){
      const a=(i+.5)*2*Math.PI/n;
      box(r*Math.sin(a),y,r*Math.cos(a),2*r*Math.tan(Math.PI/n),h,d,tint,a);
    }
  }
  belt(45.29,6.52,.185,.88,iron);
  belt(45.19,6.88,.085,.16,brass);
  belt(46.26,6.899,.058,.068,brass);
  belt(45.84,6.899,.034,.045,iron);
  belt(47.55,6.29,.059,.089,iron);
  belt(48.16,6.41,.173,.4,oxide);
  belt(48.29,6.498,.061,.17,brass);
  belt(51.98,1.08,.246,.45,iron);
  belt(41.8,1.421,.39,.2,oxide);
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n;
    box(6.93*Math.sin(a),45.812,6.93*Math.cos(a),.048,.954,.049,iron,a);
    if(i%4===0)box(6.37*Math.sin(a),46.74,6.37*Math.cos(a),.128,2.77,.145,brass,a);
  }
  for(const s of [-1,1]){
    box(s*1.95,1.42,4.4,.225,2.8,.24,oxide);
    box(s*1.95,.36,4.4,.355,.72,.375,iron);
    box(s*.77,1.366,2.405,.093,2.63,.148,oxide);
    box(s*1.67,1.5,1.51,.19,2.95,.22,iron);
    box(10+s*3.93,1.625,-.976,.247,3.2,.19,oxide);
    box(10+s*2.5,1.174,-.85,1.75,.132,.304,iron);
  }
  box(0,3.037,4.701,4.565,.268,.108,oxide);
  box(0,2.917,4.747,4.58,.055,.05,brass);
  box(0,1.81,2.446,.061,1,.05,linen);
  box(10,3.28,-.812,8.52,.236,.153,oxide);
  box(10,2.685,-.41,2.21,.17,1.26,iron);
  for(let i=0;i<7;i++)box(9.2+i*.27,3.89,-4,.137,.72,.927,i===2?brass:oxide);
  // A narrow line of recessed-looking maintenance windows up the concrete stem.
  for(let j=0;j<9;j++){
    const y=5.75+j*3.15,r=2.25-(y-.04)/43.96;
    box(0,y,r,.56,1.52,.097,0x514c41);
    box(0,y,r+.057,.43,1.39,.063,0x1d343b);
    box(0,y-.205,r+.098,.49,.05,.058,brass);
    box(0,y-.781,r+.058,.69,.083,.234,linen);
  }
}

// Reuse the exact transforms of the old six-sided rods, including the lattice.
// Keep hairline ribs and glazing bars out of the shadow map.
export function towerMetal(tower:THREE.Object3D){
  const matrices:THREE.Matrix4[]=[],colors:number[]=[];
  for(const parent of [tower,tower.getObjectByName('Tower / aerial lattice')!]){
    for(const child of [...parent.children]){
      if(!(child instanceof THREE.Mesh)||!(child.geometry instanceof THREE.CylinderGeometry))continue;
      const {height,radiusTop,radialSegments}=child.geometry.parameters;
      if(radialSegments!==6||radiusTop>.08)continue;
      child.updateMatrix();
      matrices.push(child.matrix.clone().scale(new THREE.Vector3(radiusTop,height,radiusTop)));
      colors.push(child.name==='Tower / crown mullion'?0xe6dabe:child.material.color.getHex());
      child.removeFromParent();child.geometry.dispose();
    }
  }
  const up=new THREE.Vector3(0,1,0);
  function rib(a:THREE.Vector3,b:THREE.Vector3,r:number,tint:number){
    const v=b.clone().sub(a);
    matrices.push(new THREE.Matrix4().compose(a.clone().lerp(b,.5),new THREE.Quaternion().setFromUnitVectors(up,v.clone().normalize()),new THREE.Vector3(r,v.length(),r)));
    colors.push(tint);
  }
  const profiles=towerProfiles();
  for(let i=0;i<TOWER.pod.segments;i++){
    const angle=i*2*Math.PI/TOWER.pod.segments;
    const radial=(r:number,y:number)=>new THREE.Vector3(Math.sin(angle)*r,y,Math.cos(angle)*r);
    const roof=profiles[2].points;
    for(let j=1;j<roof.length;j++){
      const [r,y]=roof[j-1],[r2,y2]=roof[j];
      rib(radial(r,y+.02),radial(r2,y2+.02),.044,0x365457);
    }
    if(i%2===0){
      rib(radial(5.33,44.08),radial(6.88,45.21),.074,0x55554a);
      rib(radial(1.48,32.8),radial(3.08,33.94),.082,0x4a4b41);
    }
  }
  const mesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),new THREE.MeshStandardMaterial({roughness:.65,metalness:.18}),matrices.length);
  const c=new THREE.Color();
  matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(colors[i]));});
  mesh.name='Tower / metalwork';mesh.receiveShadow=true;tower.add(mesh);
}
