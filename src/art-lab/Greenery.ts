import * as THREE from 'three';
import { BEDS, canPlant } from './Layout';

interface PlantFootprint { x: number; z: number; radius: number; kind: 'tree-trunk' | 'shrub' | 'grass' | 'flower' }
interface PlantInstance { matrix: THREE.Matrix4; colour?: THREE.Color; footprint: PlantFootprint }
export interface GreeneryOptions {
  trees?:readonly {x:number;z:number;h:number;r:number}[];
  clusters?:readonly (readonly [number,number])[];
  patchCentres?:readonly (readonly [number,number])[];
  hedges?:readonly (readonly [number,number,number,number])[];
  canPlant?:(x:number,z:number,radius:number)=>boolean;
}

/** B3's rounded, layered planting translated into geometry, not a raster backdrop. */
export function createGreenery(options:GreeneryOptions={}): { group: THREE.Group; update: (t: number) => void } {
  const plantingAllowed=options.canPlant??canPlant;
  const group = new THREE.Group();
  group.name = 'B3 / planted courtyard';
  const planting: PlantFootprint[] = [];
  group.userData.planting = planting;
  let seed = 20301;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const transform = new THREE.Object3D();
  const colour = new THREE.Color();
  const leafColours = [0x5f773b, 0x758b42, 0x8e9e4c, 0x48623c, 0xa4ab57, 0x6c8247];
  const leaves = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x77654c, roughness: 1 });
  const branchGeometry = new THREE.CylinderGeometry(1, 1, 1, 7);
  const lobeGeometry = new THREE.IcosahedronGeometry(1, 2);
  const vertices = lobeGeometry.getAttribute('position');
  // A shared, gently imperfect lobe avoids both voxel cubes and perfectly smooth balls.
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const shape = 1 + 0.075 * Math.sin(x * 7 + y * 3) * Math.cos(z * 6 - y * 4);
    vertices.setXYZ(i, x * shape, y * shape, z * shape);
  }
  lobeGeometry.computeVertexNormals();
  let maxLobeRadius = 0;
  for (let i = 0; i < vertices.count; i++) {
    maxLobeRadius = Math.max(maxLobeRadius, Math.hypot(vertices.getX(i), vertices.getY(i), vertices.getZ(i)));
  }
  const branches: Array<{ from: THREE.Vector3; to: THREE.Vector3; radius: number }> = [];
  const crowns: THREE.Group[] = [];
  const trees = options.trees??[
    { x: 4.8, z: -6.45, h: 7.8, r: 1.5 },
    { x: -5.8, z: 3.15, h: 5.4, r: 1.4 },
    { x: -5.4, z: 1.2, h: 4.8, r: 1.2 },
  ];
  for (const tree of trees) {
    if (!plantingAllowed(tree.x, tree.z, 0.2)) continue;
    planting.push({ x: tree.x, z: tree.z, radius: 0.2, kind: 'tree-trunk' });
    const bottom = new THREE.Vector3(tree.x, 0.06, tree.z);
    const fork = new THREE.Vector3(tree.x + 0.12, tree.h * 0.55, tree.z - 0.08);
    branches.push({ from: bottom, to: fork, radius: tree.h * 0.027 });
    for (let i = 0; i < 5; i++) {
      const angle = i / 5 * Math.PI * 2 + 0.4;
      branches.push({
        from: new THREE.Vector3(tree.x + 0.06, tree.h * (0.32 + i * 0.035), tree.z - 0.04),
        to: new THREE.Vector3(tree.x + Math.cos(angle) * tree.r * 0.7, tree.h * 0.74, tree.z + Math.sin(angle) * tree.r * 0.7),
        radius: tree.h * 0.012,
      });
    }
    const crown = new THREE.Group();
    crown.position.set(tree.x, tree.h * 0.48, tree.z);
    const lobes = new THREE.InstancedMesh(lobeGeometry, leaves, 23);
    lobes.name='tree-crown';
    for (let i = 0; i < 23; i++) {
      const angle = i * 2.399963;
      const ring = i === 0 ? 0 : Math.sqrt(i / 23);
      const radial = ring * tree.r * 0.88;
      const lx = Math.cos(angle) * radial;
      const lz = Math.sin(angle) * radial;
      const ly = tree.h * 0.22 + (1 - ring * ring) * tree.h * 0.17 + (random() - 0.5) * 0.5;
      const size = tree.r * (0.36 + random() * 0.21);
      transform.position.set(lx, ly, lz);
      transform.scale.set(size * (0.9 + random() * 0.2), size * (0.85 + random() * 0.35), size);
      transform.rotation.set(random(), random(), random());
      transform.updateMatrix();
      lobes.setMatrixAt(i, transform.matrix);
      colour.setHex(leafColours[i % leafColours.length]);
      // The inside of the crown is darker; the sunlight still provides the main shading.
      colour.multiplyScalar(0.87 + ly / tree.h * 0.28);
      lobes.setColorAt(i, colour);
    }
    lobes.castShadow = true;
    lobes.receiveShadow = true;
    crown.add(lobes);
    group.add(crown);
    crowns.push(crown);
  }
  const branchMesh = new THREE.InstancedMesh(branchGeometry, bark, branches.length);
  branchMesh.name='tree-branches';
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  branches.forEach((branch, i) => {
    direction.subVectors(branch.to, branch.from);
    transform.position.copy(branch.from).add(branch.to).multiplyScalar(0.5);
    transform.quaternion.setFromUnitVectors(up, direction.clone().normalize());
    transform.scale.set(branch.radius, direction.length(), branch.radius);
    transform.updateMatrix();
    branchMesh.setMatrixAt(i, transform.matrix);
  });
  branchMesh.castShadow = true;
  branchMesh.receiveShadow = true;
  group.add(branchMesh);

  const bushes: Array<[number, number, number, number]> = [];
  // Closely planted, varied hedging along the garden boundary.
  if(options.hedges)for(const hedge of options.hedges)bushes.push([...hedge]);
  else for (let i = 0; i < 22; i++) bushes.push([6.95 + (random() - 0.5) * 0.2, -5.1 + i * 0.4, 0.35 + random() * 0.15, 0.3 + random() * 0.12]);
  // The standalone B3 kiosk and its entrance stay clear; planting gathers beside it.
  const clusters = options.clusters??[[5.9, -1.3], [BEDS[0].x, BEDS[0].z], [2.4, -4.8], [-6.7, 3.8], [-3.5, 0.3]];
  for (const [x, z] of clusters) {
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.399963;
      const radius = Math.sqrt(i / 7) * 0.65;
      bushes.push([x + Math.cos(angle) * radius, z + Math.sin(angle) * radius, 0.3 + random() * 0.25, 0.3 + random() * 0.22]);
    }
  }
  const allowedBushes = bushes.filter(([x, z, , r]) => plantingAllowed(x, z, r * 1.18 * maxLobeRadius));
  const hedgeMesh = new THREE.InstancedMesh(lobeGeometry, leaves, allowedBushes.length);
  allowedBushes.forEach(([x, z, h, r], i) => {
    transform.position.set(x, h * 0.7, z);
    transform.rotation.set(0, random() * 6.28, 0);
    transform.scale.set(r * 1.18, h, r);
    transform.updateMatrix();
    hedgeMesh.setMatrixAt(i, transform.matrix);
    colour.setHex(leafColours[(i + 2) % leafColours.length]);
    hedgeMesh.setColorAt(i, colour);
    planting.push({ x, z, radius: r * 1.18 * maxLobeRadius, kind: 'shrub' });
  });
  hedgeMesh.name='courtyard-hedge';
  hedgeMesh.castShadow = true;
  hedgeMesh.receiveShadow = true;
  group.add(hedgeMesh);

  // Only sparse tufts and clustered flowers: the impression is planted masses, not noise.
  const blades = new THREE.ConeGeometry(0.055, 0.23, 3);
  const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x849451, roughness: 1 });
  blades.computeBoundingSphere();
  const grassRadius = blades.boundingSphere!.radius;
  const petalGeometry = new THREE.IcosahedronGeometry(1, 1);
  petalGeometry.computeBoundingSphere();
  const flowerRadius = petalGeometry.boundingSphere!.radius;
  const patchCentres = options.patchCentres??[[BEDS[0].x, BEDS[0].z], [5.3, -1.3], [-6.65, 3.5], [2.3, -4.7]];
  const grassInstances: PlantInstance[] = [];
  const flowerInstances: PlantInstance[] = [];
  for (let i = 0; i < (options.patchCentres?patchCentres.length*30:145); i++) {
    const [cx, cz] = patchCentres[i % patchCentres.length];
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 0.52;
    transform.position.set(cx + Math.cos(angle) * radius, 0.11, cz + Math.sin(angle) * radius);
    transform.scale.setScalar(0.7 + random() * 0.7);
    transform.rotation.set((random() - 0.5) * 0.3, random() * 6.28, (random() - 0.5) * 0.3);
    transform.updateMatrix();
    const footprint: PlantFootprint = { x: transform.position.x, z: transform.position.z, radius: grassRadius * transform.scale.x, kind: 'grass' };
    if (plantingAllowed(footprint.x, footprint.z, footprint.radius)) grassInstances.push({ matrix: transform.matrix.clone(), footprint });
  }
  for (let i = 0; i < (options.patchCentres?patchCentres.length*20:84); i++) {
    const [cx, cz] = patchCentres[i % patchCentres.length];
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 0.5;
    transform.position.set(cx + Math.cos(angle) * radius, 0.19 + random() * 0.12, cz + Math.sin(angle) * radius);
    transform.rotation.set(0, random() * 6.28, 0);
    transform.scale.set(0.045 + random() * 0.025, 0.027, 0.045 + random() * 0.025);
    transform.updateMatrix();
    const footprint: PlantFootprint = { x: transform.position.x, z: transform.position.z, radius: flowerRadius * Math.max(transform.scale.x, transform.scale.z), kind: 'flower' };
    if (plantingAllowed(footprint.x, footprint.z, footprint.radius)) flowerInstances.push({
      matrix: transform.matrix.clone(), footprint,
      colour: new THREE.Color([0xe7cf7c, 0xeee2be, 0xb29bb2, 0xe1ae8e][i % 4]),
    });
  }
  const grass = new THREE.InstancedMesh(blades, grassMaterial, grassInstances.length);
  const petals = new THREE.InstancedMesh(petalGeometry, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), flowerInstances.length);
  for (const [mesh, instances] of [[grass, grassInstances], [petals, flowerInstances]] as const) {
    instances.forEach((instance, i) => {
      mesh.setMatrixAt(i, instance.matrix);
      if (instance.colour) mesh.setColorAt(i, instance.colour);
      planting.push(instance.footprint);
    });
  }
  grass.receiveShadow = true;
  petals.receiveShadow = true;
  group.add(grass, petals);
  // Static instance buffers are uploaded once; only three crown transforms move in wind.
  for (const object of [branchMesh, hedgeMesh, grass, petals]) object.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  return {
    group,
    update(t: number) {
      crowns.forEach((crown, i) => {
        crown.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.009;
        crown.rotation.x = Math.sin(t * 0.62 + i) * 0.006;
      });
    },
  };
}
