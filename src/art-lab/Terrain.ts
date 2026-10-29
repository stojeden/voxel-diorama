import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BENCH, BEDS, canPlant, sampledPaths } from './Layout';

/** A deliberately bounded 16 m sample. All dimensions are metres, not voxels. */
export function createTerrain(): THREE.Group {
  const group = new THREE.Group();
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .94 }));
    return materials.get(color)!;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, bevel = .025) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, h / 3)), material(color));
    mesh.position.set(x, y, z); mesh.receiveShadow = true; mesh.castShadow = true; group.add(mesh); return mesh;
  };
  box(0, -.32, 0, 16, .6, 16, 0xb9ae8d, .14);
  // Soft, low-frequency vertex colour variation rather than a checkerboard grass plane.
  const ground = new THREE.PlaneGeometry(16, 16, 48, 48); ground.rotateX(-Math.PI / 2);
  const colors: number[] = [];
  const position = ground.getAttribute('position');
  const base = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const noise = Math.sin(x * 1.1 + Math.sin(z * .65)) * Math.cos(z * .72 + x * .24);
    base.setHex(0x84944f).multiplyScalar(.92 + noise * .13);
    colors.push(base.r, base.g, base.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const grass = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  grass.position.y = .001; grass.receiveShadow = true; group.add(grass);
  box(0, .025, 7.08, 16, .05, 1.84, 0x747b78);
  box(0, .066, 5.24, 16, .13, 1.58, 0xc8c3ac);
  box(0, .12, 6.07, 16, .24, .15, 0xe3dbc6);
  // A path from the entrance branches into the planted courtyard.
  const path = (points: THREE.Vector2[], width: number, color: number) => {
    const left: THREE.Vector2[] = [], right: THREE.Vector2[] = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i],tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      const n = new THREE.Vector2(-tangent.y, tangent.x).multiplyScalar(width / 2);
      left.push(p.clone().add(n)); right.push(p.clone().sub(n));
    }
    const shape = new THREE.Shape([...left, ...right.reverse()]);
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, material(color)); mesh.position.y = .035; mesh.receiveShadow = true;
    // ShapeGeometry winding is flipped by +90; double-sided keeps both topologies explicit.
    (mesh.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; group.add(mesh);
  };
  for(const route of sampledPaths)path(route.samples,route.width,0xd5cbb0);
  box(BENCH.x,.03,3.5,2.2,.06,1.7,0xd5cbb0);
  // Paving reads at mid-distance through larger slabs, not individual noisy pixels.
  const joint = material(0xaea994);
  const jointGeo = new THREE.BoxGeometry(.012,.004,1.48);
  const joints = new THREE.InstancedMesh(jointGeo,joint,20);
  const dummy = new THREE.Object3D();
  for(let i=0;i<20;i++){dummy.position.set(-7.6+i*.8,.134,5.24);dummy.updateMatrix();joints.setMatrixAt(i,dummy.matrix);}
  group.add(joints);
  // Raised beds are low, curved and readable in silhouette.
  const bed = (x:number,z:number,rx:number,rz:number) => {
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(1,1,.08,40),material(0x7a7454));
    soil.scale.set(rx,1,rz);soil.position.set(x,.045,z);soil.receiveShadow=true;group.add(soil);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(1,.035,5,48), material(0xbdb08c));
    edge.rotation.x=-Math.PI/2;edge.scale.set(rx,rz,1);edge.position.set(x,.09,z);group.add(edge);
  };
  for(const b of BEDS)bed(b.x,b.z,b.rx,b.rz);
  // Familiar estate furniture, tucked into the planting rather than scattered evenly.
  const bench = new THREE.Group();
  for (let i=0;i<4;i++) {
    const seat=box(0, .49, 0, 1.65,.065,.105,0x987650); seat.position.z=-.2+i*.12; bench.add(seat);
    const back=box(0,.88,.22,1.65,.095,.06,0x987650);back.position.y=.75+i*.105;bench.add(back);
  }
  for(const x of [-.61,.61]) {
    const leg=box(x,.28,0,.065,.5,.45,0x45594d);bench.add(leg);
  }
  bench.position.set(BENCH.x,0,BENCH.z);group.add(bench);
  // A few tufts at borders; shared geometry and one draw call for the whole strip.
  const placements:THREE.Matrix4[]=[];
  let seed=625;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<220;i++){
    const side=i<140;
    dummy.position.set(side?6.5+random()*.9:-7.8+random()*1.1,.1,side?-7+random()*11:2.1+random()*2.1);
    dummy.rotation.set(0,random()*Math.PI,random()*.25);dummy.scale.setScalar(.7+random()*.7);dummy.updateMatrix();
    if(canPlant(dummy.position.x,dummy.position.z,.18))placements.push(dummy.matrix.clone());
  }
  const tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.035,.23,3),material(0x737e3e),placements.length);
  tufts.name='border-grass';
  placements.forEach((matrix,i)=>tufts.setMatrixAt(i,matrix));
  group.add(tufts);
  return group;
}
