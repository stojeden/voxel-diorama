import * as THREE from 'three';
import { IS_SLONECZNE } from '../core/WorldVariant';
import {
  WINDOW_COHORT_COUNT,
  type ScheduledWindowMaterial,
} from '../environment/CityRhythm';
import { LakeSurface } from '../environment/LakeSurface';
import { buildPlayground } from './Playground';
import type { QualityProfile } from '../performance/QualityManager';
import { partitionSpatially } from '../performance/SpatialCells';
import {
  BLOCK_CONFIGS,
  BENCH_DIMENSIONS,
  BUS_SHELTER_POST_SIZE,
  BUS_SHELTER_ROOF_Y,
  BUS_SHELTER_SIGN_SIZE,
  BENCH_SPECS,
  BUILDING_ENTRANCES,
  ALL_BUS_STOPS as BUS_STOPS,
  COLORS,
  FENCE_SPECS,
  GROUND_SURFACE_Y,
  LAKE,
  LAMP_SPECS,
  KIOSK_SPECS,
  STATION_STOPS,
  TRACK_HALF_GAUGE,
  TUNNEL_HEIGHT,
  TUNNEL_LENGTH,
  TUNNEL_WIDTH,
  TRAIN_ROUTE_CURVE,
  TREE_POSITIONS,
  WORLD_HALF_SIZE,
  busShelterCenter,
  isOnRoad,
  isOnSidewalk,
  stationPlatformCells,
  threeColorFromHex,
  type BlockConfig,
  type BusStop,
  type ColorHex,
  type StationStop,
} from './WorldLayout';

const VOXEL_SIZE = 1;

export interface WindUniforms {
  uTime: THREE.IUniform<number>;
  uWind: THREE.IUniform<number>;
  /**
   * The world's ONE wind direction, shared with every shader that leans on it.
   *
   * `(x, y)` are the WORLD `(x, z)` components of a unit vector pointing the way the wind
   * BLOWS TOWARD -- downwind. Written by `Weather`, read by the foliage here and by the
   * chimney plume; `Weather.getWindVector()` hands the same two floats to TypeScript
   * callers. The convention is stated once, in `src/environment/wind.ts`.
   */
  uWindDir: THREE.IUniform<THREE.Vector2>;
}

export interface VoxelData {
  position: THREE.Vector3;
  color: ColorHex;
  castShadow?: boolean;
  scale?: THREE.Vector3;
  windowCohort?: number;
  geometry?: 'box' | 'surface';
}

// ─────────────────────────────────────────────────────────────────────────
// Buildings — outer shell only (interior voxels are never visible).
// ─────────────────────────────────────────────────────────────────────────

function generateBlockBuilding(block: BlockConfig): VoxelData[] {
  const voxels: VoxelData[] = [];
  const entrance = BUILDING_ENTRANCES.find((candidate) => candidate.block === block);

  for (let y = 0; y < block.h; y++) {
    for (let bx = 0; bx < block.w; bx++) {
      for (let bz = 0; bz < block.d; bz++) {
        const isOuterFace = bx === 0 || bx === block.w - 1 || bz === 0 || bz === block.d - 1;
        const isShell = isOuterFace || y === 0 || y === block.h - 1;
        if (!isShell) continue;

        const isWindowRow = y > 1 && y < block.h - 1 && y % 2 === 0;
        const isWindowColumn = (bx % 3 === 1 || bz % 3 === 1) && isOuterFace;
        const isBalcony = bz === 0 && bx % 3 === 2 && y > 1 && y < block.h - 2;
        const isDoor =
          entrance !== undefined &&
          block.x + bx === entrance.doorX &&
          block.z + bz === entrance.doorZ &&
          y <= 1;

        let color: ColorHex = COLORS.concrete;
        let windowCohort: number | undefined;
        if (y === 0) color = COLORS.concreteDark;
        if (y === block.h - 1) color = COLORS.roof;
        if (y % 5 === 0 && y > 0 && y < block.h - 1) color = block.accent;
        if (isBalcony) color = COLORS.balcony;
        if (isDoor) color = COLORS.door;
        if (!isDoor && isWindowRow && isWindowColumn) {
          const hash = Math.sin((block.x + bx) * 31.7 + (block.z + bz) * 17.3 + y * 11.1) * 43758.5453;
          const litChance = hash - Math.floor(hash);
          color = litChance > 0.38 ? COLORS.windowLit : COLORS.window;
          if (color === COLORS.windowLit) {
            const cohortHash = Math.sin(hash * 0.0137 + bx * 19.1 + bz * 7.9) * 43758.5453;
            windowCohort = Math.min(
              WINDOW_COHORT_COUNT - 1,
              Math.floor((cohortHash - Math.floor(cohortHash)) * WINDOW_COHORT_COUNT)
            );
          }
        }

        voxels.push({
          position: new THREE.Vector3(block.x + bx, y, block.z + bz),
          color,
          windowCohort,
        });
      }
    }
  }

  return voxels;
}

// ─────────────────────────────────────────────────────────────────────────
// Ground with the road network painted in (flat — markings are recolored
// ground voxels, not bumps).
// ─────────────────────────────────────────────────────────────────────────

function isRoadMarking(x: number, z: number): boolean {
  if (IS_SLONECZNE) {
    return z === 103 && ((x % 8) + 8) % 8 < 4
      || x === 0 && z < 95 && z > -70 && ((z % 8) + 8) % 8 < 4;
  }
  // Dashed centre lines on the avenues + south road.
  const dash = ((x % 6) + 6) % 6 < 3;
  if ((z === 24 || z === 48 || z === -48) && dash) return true;
  const dashZ = ((z % 6) + 6) % 6 < 3;
  if ((x === -34 || x === 34 || x === -56 || x === 56) && dashZ && z > -46 && z < 50) return true;
  return false;
}

function generateGround(size: number, exclude?: (x: number, z: number) => boolean): VoxelData[] {
  const voxels: VoxelData[] = [];

  for (let x = -size; x <= size; x++) {
    for (let z = -size; z <= size; z++) {
      if (exclude?.(x, z)) continue;
      let color: ColorHex;
      if (isOnRoad(x, z)) {
        color = isRoadMarking(x, z) ? COLORS.roadMarking : COLORS.road;
      } else if (isOnSidewalk(x, z)) {
        color = COLORS.sidewalk;
      } else {
        color = IS_SLONECZNE
          ? (Math.sin(x * 0.13) * Math.cos(z * 0.11) > 0.75 ? COLORS.grassDark : COLORS.grass)
          : ((x + z) % 5 === 0 ? COLORS.grassDark : COLORS.grass);
      }
      voxels.push({
        position: new THREE.Vector3(x, GROUND_SURFACE_Y, z),
        color,
        castShadow: false,
        geometry: 'surface',
      });
    }
  }

  return voxels;
}

// ─────────────────────────────────────────────────────────────────────────
// Railway, viaduct, tunnels
// ─────────────────────────────────────────────────────────────────────────

/**
 * Realistic trackwork: two CONTINUOUS steel rails (tube geometry following
 * the route), wooden sleepers and a gravel ballast bed — instead of the old
 * dotted voxel rails. The rail head sits exactly at route height so the
 * wheels roll on it.
 */
function buildTrackwork(group: THREE.Group, disposables: Array<{ dispose: () => void }>): void {
  const samples = 700;
  const leftPts: THREE.Vector3[] = [];
  const rightPts: THREE.Vector3[] = [];
  const normal = new THREE.Vector3();

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = TRAIN_ROUTE_CURVE.getPointAt(t);
    const tangent = TRAIN_ROUTE_CURVE.getTangentAt(t).normalize();
    normal.set(-tangent.z, 0, tangent.x).normalize();
    leftPts.push(new THREE.Vector3(p.x + normal.x * TRACK_HALF_GAUGE, p.y - 0.07, p.z + normal.z * TRACK_HALF_GAUGE));
    rightPts.push(new THREE.Vector3(p.x - normal.x * TRACK_HALF_GAUGE, p.y - 0.07, p.z - normal.z * TRACK_HALF_GAUGE));
  }

  const railMaterial = new THREE.MeshStandardMaterial({
    color: 0xb8bec4,
    metalness: 0.95,
    roughness: 0.28,
  });
  railMaterial.envMapIntensity = 1.3;
  disposables.push(railMaterial);

  for (const pts of [leftPts, rightPts]) {
    const railCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0);
    const railGeo = new THREE.TubeGeometry(railCurve, 900, 0.07, 6, false);
    const rail = new THREE.Mesh(railGeo, railMaterial);
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
    disposables.push(railGeo);
  }

  // Sleepers (wood) + ballast bed (gravel), both instanced and oriented
  // along the local tangent.
  const routeLength = TRAIN_ROUTE_CURVE.getLength();
  const dummy = new THREE.Object3D();
  const ahead = new THREE.Vector3();

  const sleeperGeo = new THREE.BoxGeometry(2.2, 0.1, 0.55);
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4a3625, roughness: 0.92 });
  const sleeperCount = Math.floor(routeLength / 0.95);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  disposables.push(sleeperGeo, sleeperMat);

  const ballastGeo = new THREE.BoxGeometry(3.3, 0.42, 1.18);
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x55504b, roughness: 1 });
  const ballastCount = Math.floor(routeLength / 1.0);
  const ballast = new THREE.InstancedMesh(ballastGeo, ballastMat, ballastCount);
  disposables.push(ballastGeo, ballastMat);

  const placeAlong = (mesh: THREE.InstancedMesh, count: number, yOffset: number) => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const p = TRAIN_ROUTE_CURVE.getPointAt(t);
      const tangent = TRAIN_ROUTE_CURVE.getTangentAt(t).normalize();
      dummy.position.set(p.x, p.y + yOffset, p.z);
      ahead.copy(dummy.position).add(tangent);
      dummy.lookAt(ahead);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  placeAlong(sleepers, sleeperCount, -0.17);
  placeAlong(ballast, ballastCount, -0.4);

}

/** Contact wire and sparse masts make the pantograph physically legible. */
function buildCatenary(group: THREE.Group, disposables: Array<{ dispose: () => void }>): void {
  const wirePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 420; i++) {
    const point = TRAIN_ROUTE_CURVE.getPointAt(i / 420);
    wirePoints.push(new THREE.Vector3(point.x, point.y + 5.18, point.z));
  }

  const wireCurve = new THREE.CatmullRomCurve3(wirePoints, false, 'centripetal', 0.5);
  const wireGeometry = new THREE.TubeGeometry(wireCurve, 560, 0.035, 5, false);
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0x69737a,
    metalness: 0.88,
    roughness: 0.34,
  });
  const wire = new THREE.Mesh(wireGeometry, metalMaterial);
  wire.castShadow = false;
  group.add(wire);
  disposables.push(wireGeometry, metalMaterial);

  const routeLength = TRAIN_ROUTE_CURVE.getLength();
  const candidateCount = Math.floor(routeLength / 16);
  const mastTransforms: Array<{ point: THREE.Vector3; tangent: THREE.Vector3; normal: THREE.Vector3 }> = [];
  for (let i = 1; i < candidateCount; i++) {
    const t = i / candidateCount;
    const point = TRAIN_ROUTE_CURVE.getPointAt(t);
    if (Math.abs(point.x) > WORLD_HALF_SIZE - TUNNEL_LENGTH - 2) continue;
    const tangent = TRAIN_ROUTE_CURVE.getTangentAt(t).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const firstX = point.x + normal.x * 2.35;
    const firstZ = point.z + normal.z * 2.35;
    if (isOnRoad(Math.round(firstX), Math.round(firstZ))) normal.multiplyScalar(-1);
    const mastX = point.x + normal.x * 2.35;
    const mastZ = point.z + normal.z * 2.35;
    if (isOnRoad(Math.round(mastX), Math.round(mastZ))) continue;
    mastTransforms.push({ point, tangent, normal });
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const supports = new THREE.InstancedMesh(unitBox, metalMaterial, mastTransforms.length * 2);
  const dummy = new THREE.Object3D();
  const ahead = new THREE.Vector3();
  for (let i = 0; i < mastTransforms.length; i++) {
    const { point, tangent, normal } = mastTransforms[i];
    dummy.position.set(
      point.x + normal.x * 2.35,
      point.y + 2.35,
      point.z + normal.z * 2.35
    );
    dummy.scale.set(0.14, 5.1, 0.14);
    ahead.copy(dummy.position).add(tangent);
    dummy.lookAt(ahead);
    dummy.updateMatrix();
    supports.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(point.x, point.y + 5.08, point.z);
    dummy.scale.set(4.9, 0.12, 0.12);
    ahead.copy(dummy.position).add(tangent);
    dummy.lookAt(ahead);
    dummy.updateMatrix();
    supports.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  supports.castShadow = false;
  supports.receiveShadow = true;
  group.add(supports);
  disposables.push(unitBox);
}

/**
 * The earth bank that carries the track where it is up off the ground but not yet on the
 * viaduct.
 *
 * `generateViaduct` only starts building once the route is 1.2 m up, and the ballast bed
 * hangs 0.61 m below the rail head -- so on every approach there is a stretch where the
 * ballast is above the ground plane with nothing under it. It used to be the strip over
 * the west cross street, which is why it was worth fixing; putting the rails down on the
 * road moved that gap east onto the grass rather than closing it.
 *
 * This fills it, and only it: from the ground plane up to the underside of the ballast,
 * tapered to either side so it reads as a bank of earth rather than a wall. Nothing is
 * emitted where the route is already carried -- on the viaduct, on a road, or buried.
 */
export function generateTrackBank(): VoxelData[] {
  /** Distance from the rail head down to the underside of the ballast bed. */
  const BALLAST_UNDERSIDE = 0.61;
  /**
   * Cross-section of the bank, as a fraction of full height at each metre out from the
   * centre-line. Seven metres wide and gently stepped, because three metres of steep
   * steps read as a black retaining wall rather than as ground rising under the track.
   */
  const PROFILE = [0.22, 0.5, 0.8, 1, 0.8, 0.5, 0.22];
  /**
   * Tallest requirement per ground cell, not the first one written.
   *
   * The track runs diagonally, so one cell is reached by several samples and by several
   * offsets -- the outer skirt of one sample lands on the centre-line of the next. Taking
   * whichever arrived first left a cell shin-high under a track that needed it knee-high,
   * and that is a gap under the ballast however small it is.
   */
  const needed = new Map<string, { x: number; z: number; height: number }>();
  const samples = 600;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const point = TRAIN_ROUTE_CURVE.getPointAt(t);
    // Above this the viaduct's own deck and piers carry the track.
    if (point.y >= 1.2) continue;
    const underside = point.y - BALLAST_UNDERSIDE;
    if (underside <= GROUND_SURFACE_Y + 0.02) continue;
    const tangent = TRAIN_ROUTE_CURVE.getTangentAt(t).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    for (let offset = -3; offset <= 3; offset++) {
      const x = Math.round(point.x + normal.x * offset);
      const z = Math.round(point.z + normal.z * offset);
      // The crossing carries itself: there the ballast passes under the asphalt.
      if (isOnRoad(x, z)) continue;
      const height = (underside - GROUND_SURFACE_Y) * PROFILE[offset + 3];
      if (height <= 0.02) continue;
      const key = `${x},${z}`;
      const previous = needed.get(key);
      if (!previous || previous.height < height) needed.set(key, { x, z, height });
    }
  }

  const voxels: VoxelData[] = [];
  for (const { x, z, height } of needed.values()) {
    voxels.push({
      position: new THREE.Vector3(x, GROUND_SURFACE_Y + height / 2, z),
      // Grass, not masonry: the ballast bed above it is the only hard edge wanted.
      color: (x + z) % 3 === 0 ? COLORS.grassDark : COLORS.grass,
      scale: new THREE.Vector3(1, height, 1),
    });
  }
  return voxels;
}

function generateViaduct(): VoxelData[] {
  const voxels: VoxelData[] = [];
  const seen = new Set<string>();

  function push(position: THREE.Vector3, color: ColorHex) {
    const key = `${Math.round(position.x)},${Math.round(position.y)},${Math.round(position.z)},${color}`;
    if (seen.has(key)) return;
    seen.add(key);
    voxels.push({
      position: new THREE.Vector3(Math.round(position.x), Math.round(position.y), Math.round(position.z)),
      color,
    });
  }

  const samples = 200;
  for (let i = 0; i <= samples; i++) {
    const point = TRAIN_ROUTE_CURVE.getPointAt(i / samples);
    if (point.y < 1.2) continue;

    const tangent = TRAIN_ROUTE_CURVE.getTangentAt(i / samples).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const deckY = Math.max(0, point.y - 1);

    for (let offset = -2; offset <= 2; offset++) {
      push(point.clone().add(normal.clone().multiplyScalar(offset)).setY(deckY), COLORS.concreteDark);
    }
    push(point.clone().add(normal.clone().multiplyScalar(-2.6)).setY(deckY + 1), COLORS.steel);
    push(point.clone().add(normal.clone().multiplyScalar(2.6)).setY(deckY + 1), COLORS.steel);

    // Support pillars — but never in the middle of a road (the deck spans it).
    if (i % 12 === 0 && deckY >= 2) {
      for (const side of [-1.6, 1.6]) {
        const base = point.clone().add(normal.clone().multiplyScalar(side));
        if (isOnRoad(Math.round(base.x), Math.round(base.z))) continue;
        for (let y = 0; y < deckY; y++) {
          push(base.clone().setY(y), COLORS.concreteDark);
        }
      }
    } else if (deckY < 2.2) {
      // Low approach sections sit on a compact embankment instead of floating.
      for (let offset = -1; offset <= 1; offset++) {
        const base = point.clone().add(normal.clone().multiplyScalar(offset));
        if (isOnRoad(Math.round(base.x), Math.round(base.z))) continue;
        for (let y = 0; y < Math.max(1, Math.ceil(deckY)); y++) {
          push(base.clone().setY(y), COLORS.concreteDark);
        }
      }
    }
  }

  return voxels;
}

/**
 * Portal tunnel at one end of the world. The arched opening faces the city;
 * the hidden outer boundary stays open so the portal wrap cannot intersect a
 * wall. A grassy embankment makes the track read as diving into a hill.
 */
function generateTunnel(side: -1 | 1): VoxelData[] {
  const voxels: VoxelData[] = [];
  const outerX = side * WORLD_HALF_SIZE;

  for (let step = 0; step < TUNNEL_LENGTH; step++) {
    const x = outerX - side * step;
    const isInnerFace = step === TUNNEL_LENGTH - 1;

    for (let y = 0; y < TUNNEL_HEIGHT; y++) {
      for (let z = -TUNNEL_WIDTH; z <= TUNNEL_WIDTH; z++) {
        const isSideWall = Math.abs(z) === TUNNEL_WIDTH;
        const isCeiling = y === TUNNEL_HEIGHT - 1;
        // Tall, wide arch — pantograph (~4.8 m) and the slightly off-centre
        // track at the east mouth must both clear it.
        const isOpening = Math.abs(z) <= 3 && y <= 5;

        if (
          (isSideWall || isCeiling || (isInnerFace && !isOpening)) &&
          !(isInnerFace && isOpening)
        ) {
          voxels.push({
            position: new THREE.Vector3(x, y, z),
            color: isCeiling || isInnerFace ? COLORS.concreteDark : COLORS.concrete,
          });
        }
      }
    }

    // Interior cab lights along the ceiling
    if (step % 2 === 1) {
      voxels.push({
        position: new THREE.Vector3(x, TUNNEL_HEIGHT - 2, 0),
        color: COLORS.windowLit,
      });
    }

    // Grass embankment over the top
    for (let y = TUNNEL_HEIGHT; y <= TUNNEL_HEIGHT + 2; y++) {
      const half = TUNNEL_WIDTH + 1 - (y - TUNNEL_HEIGHT) * 2;
      if (half < 0) continue;
      for (let z = -half; z <= half; z++) {
        voxels.push({
          position: new THREE.Vector3(x, y, z),
          color: (x + z + y) % 4 === 0 ? COLORS.grassDark : COLORS.grass,
        });
      }
    }

    // Sloped grass skirts hugging the side walls
    for (let y = 0; y < TUNNEL_HEIGHT; y++) {
      const extra = TUNNEL_HEIGHT - 1 - y;
      for (let e = 1; e <= extra; e++) {
        for (const zSign of [-1, 1]) {
          voxels.push({
            position: new THREE.Vector3(x, y, zSign * (TUNNEL_WIDTH + e)),
            color: (x + y + e) % 4 === 0 ? COLORS.grassDark : COLORS.grass,
          });
        }
      }
    }
  }

  if (IS_SLONECZNE) {
    const railZ = TRAIN_ROUTE_CURVE.getPointAt(side < 0 ? 0 : 1).z;
    for (const voxel of voxels) voxel.position.z += railZ;
  }
  return voxels;
}

// ─────────────────────────────────────────────────────────────────────────
// Street furniture
// ─────────────────────────────────────────────────────────────────────────

function generateStreetLamp(x: number, z: number, dz: number, height = 4): VoxelData[] {
  const poleCenterY = GROUND_SURFACE_Y + height / 2;
  const topY = GROUND_SURFACE_Y + height;
  return [
    {
      position: new THREE.Vector3(x, poleCenterY, z),
      color: COLORS.concreteDark,
      scale: new THREE.Vector3(0.18, height, 0.18),
    },
    {
      position: new THREE.Vector3(x, topY - 0.12, z + dz * 0.65),
      color: COLORS.concreteDark,
      scale: new THREE.Vector3(0.18, 0.18, 1.3),
    },
    {
      position: new THREE.Vector3(x, topY - 0.22, z + dz * 1.3),
      color: COLORS.windowLit,
      scale: new THREE.Vector3(0.58, 0.22, 0.62),
      castShadow: false,
    },
  ];
}

export function generateBench(x: number, z: number, rotate = false, backSign: 1 | -1 = -1): VoxelData[] {
  const { length, depth, seatHeight, seatThickness, backHeight } = BENCH_DIMENSIONS;
  const alongScale = rotate
    ? new THREE.Vector3(depth, seatThickness, length)
    : new THREE.Vector3(length, seatThickness, depth);
  const backScale = rotate
    ? new THREE.Vector3(0.14, backHeight, length)
    : new THREE.Vector3(length, backHeight, 0.14);
  const seatY = GROUND_SURFACE_Y + seatHeight - seatThickness / 2;
  const backY = GROUND_SURFACE_Y + seatHeight + backHeight / 2 - 0.03;
  const backOffset = backSign * depth * 0.42;
  const voxels: VoxelData[] = [
    {
      position: new THREE.Vector3(x, seatY, z),
      color: COLORS.sleeper,
      scale: alongScale,
    },
    {
      position: new THREE.Vector3(
        x + (rotate ? backOffset : 0),
        backY,
        z + (rotate ? 0 : backOffset)
      ),
      color: COLORS.sleeper,
      scale: backScale,
    },
  ];

  const legHeight = seatHeight - seatThickness;
  for (const along of [-length * 0.36, length * 0.36]) {
    voxels.push({
      position: new THREE.Vector3(
        x + (rotate ? 0 : along),
        GROUND_SURFACE_Y + legHeight / 2,
        z + (rotate ? along : 0)
      ),
      color: COLORS.steel,
      scale: rotate
        ? new THREE.Vector3(depth * 0.72, legHeight, 0.14)
        : new THREE.Vector3(0.14, legHeight, depth * 0.72),
    });
  }
  return voxels;
}

function generateKiosk(x: number, z: number): VoxelData[] {
  const voxels: VoxelData[] = [];
  for (let bx = 0; bx < 4; bx++) {
    for (let bz = 0; bz < 3; bz++) {
      for (let y = 0; y < 3; y++) {
        const isShell = y === 0 || bx === 0 || bx === 3 || bz === 0 || bz === 2;
        if (!isShell) continue;
        const isFront = bz === 0;
        const isWindow = isFront && y === 1 && bx < 3;
        const isDoor = isFront && bx === 3 && y <= 1;
        const isGreenBand = y === 2 && (isFront || bx === 0 || bx === 3);
        voxels.push({
          position: new THREE.Vector3(x + bx, y, z + bz),
          color: isDoor
            ? COLORS.door
            : isWindow
              ? COLORS.windowLit
              : isGreenBand
                ? COLORS.shopLime
                : COLORS.kiosk,
        });
      }
    }
  }
  voxels.push({
    position: new THREE.Vector3(x + 1.5, 3, z + 1),
    color: COLORS.roof,
    scale: new THREE.Vector3(4.5, 0.28, 3.4),
  });
  voxels.push({
    position: new THREE.Vector3(x + 1.5, 1.72, z - 0.48),
    color: COLORS.shopCream,
    scale: new THREE.Vector3(4.35, 0.16, 1.05),
    castShadow: false,
  });
  return voxels;
}

/**
 * Where the shop's name board hangs, and how big it is.
 *
 * Exported because two things have to agree about it: this generator, which builds it, and
 * the pavilion, which builds the fascia it is mounted on and the hood above it. They did
 * not agree, and the hood ran through the board between the two lines of text.
 */
export const KIOSK_SIGN = {
  /** Offsets from a kiosk's anchor. */
  dx: 1.5,
  dz: -0.66,
  y: GROUND_SURFACE_Y + 2.24,
  width: 3,
  height: 0.68,
} as const;

function buildKioskSigns(group: THREE.Group): Array<{ dispose: () => void }> {
  if (typeof document === 'undefined') return [];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.fillStyle = '#176332';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#7fc64d';
  ctx.fillRect(0, 0, 34, canvas.height);
  ctx.fillStyle = '#f7f4df';
  ctx.font = '700 52px system-ui, sans-serif';
  ctx.fillText('SKLEP', 62, 61);
  ctx.font = '600 25px system-ui, sans-serif';
  ctx.fillText('SPOŻYWCZY', 64, 101);
  ctx.fillStyle = '#f0d45c';
  ctx.beginPath();
  ctx.arc(448, 64, 22, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  // Sized and placed to sit ON the fascia, inside the band between the trim below it and
  // the concrete hood above. It used to be 3.5 x 0.78 hung 0.72 m out from the anchor,
  // which put it 0.22 m in front of the wall -- inside the hood's own depth -- so the hood
  // ran straight through the board between the two lines of text, and the board's top
  // stood above the roof parapet with nothing behind it.
  const geometry = new THREE.PlaneGeometry(KIOSK_SIGN.width, KIOSK_SIGN.height);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.58,
    roughness: 0.7,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < KIOSK_SPECS.length; i++) {
    const kiosk = KIOSK_SPECS[i];
    const sign = new THREE.Mesh(geometry, material);
    sign.name = `neighborhood-grocery-sign-${i}`;
    // Clear of the wall in both worlds -- the voxel shell's front face is at z-0.5, the
    // hybrid pavilion's fascia stands 0.12 m proud of it -- and centred on the fascia band
    // rather than straddling the roof line.
    sign.position.set(kiosk.x + KIOSK_SIGN.dx, KIOSK_SIGN.y, kiosk.z + KIOSK_SIGN.dz);
    sign.rotation.y = Math.PI;
    sign.castShadow = false;
    group.add(sign);
  }
  return [texture, geometry, material];
}

const BUS_POSTERS = [
  { background: '#175f54', accent: '#f3d85a', title: 'ZIELONY', subtitle: 'WEEKEND' },
  { background: '#244f88', accent: '#f0a868', title: 'KINO', subtitle: 'POD CHMURA' },
  { background: '#9b3f4a', accent: '#f2dfb5', title: 'MUZYKA', subtitle: 'NAD JEZIOREM' },
  { background: '#56458c', accent: '#8fd3c7', title: 'CZYTAJ', subtitle: 'CODZIENNIE' },
  { background: '#327a3d', accent: '#f1c65b', title: 'BLIZEJ', subtitle: 'MIASTA' },
] as const;

const BUS_SHELTER_POST = BUS_SHELTER_POST_SIZE;
const BUS_SHELTER_END_WALL_ALONG = -2;
const BUS_SHELTER_END_WALL_HALF_DEPTH = 0.5;
const BUS_POSTER_SURFACE_GAP = 0.015;

function shelterPoint(stop: BusStop, along: number, outward: number, y: number): THREE.Vector3 {
  const center = busShelterCenter(stop);
  return stop.axis === 'x'
    ? new THREE.Vector3(center.x + along, y, center.z + outward * stop.benchSign)
    : new THREE.Vector3(center.x + outward * stop.benchSign, y, center.z + along);
}

function createBusPosterTexture(index: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const style = BUS_POSTERS[(index * 3 + 1) % BUS_POSTERS.length];
  ctx.fillStyle = style.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = style.accent;
  ctx.fillRect(0, 0, 34, canvas.height);
  ctx.fillRect(42, 42, 300, 12);
  ctx.beginPath();
  ctx.arc(278, 172, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(66, 92, 124, 188);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText(style.title, 62, 354);
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillText(style.subtitle, 64, 398);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('TWOJE MIASTO  •  TEN TYDZIEN', 64, 462);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildBusShelterDetails(group: THREE.Group): {
  lights: THREE.PointLight[];
  glowMaterials: THREE.MeshStandardMaterial[];
  disposables: Array<{ dispose: () => void }>;
} {
  const lights: THREE.PointLight[] = [];
  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const posterGeometry = new THREE.PlaneGeometry(0.9, 1.25);
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0xa8c7cf,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const fixtureMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4ead4,
    emissive: 0xffe8b8,
    emissiveIntensity: 0.08,
    roughness: 0.48,
  });
  glowMaterials.push(fixtureMaterial);
  disposables.push(boxGeometry, posterGeometry, glassMaterial, fixtureMaterial);

  for (let index = 0; index < BUS_STOPS.length; index++) {
    const stop = BUS_STOPS[index];
    const glass = new THREE.Mesh(boxGeometry, glassMaterial);
    glass.name = `bus-stop-glass-${index}`;
    glass.position.copy(shelterPoint(stop, BUS_SHELTER_END_WALL_ALONG, 0.5, 0.7));
    glass.scale.set(
      stop.axis === 'x' ? 0.08 : 1.35,
      1.9,
      stop.axis === 'x' ? 1.35 : 0.08
    );
    glass.castShadow = false;
    glass.receiveShadow = true;
    group.add(glass);

    const posterTexture = createBusPosterTexture(index);
    if (posterTexture) {
      const posterMaterial = new THREE.MeshStandardMaterial({
        map: posterTexture,
        emissive: 0xffffff,
        emissiveMap: posterTexture,
        emissiveIntensity: 0.1,
        roughness: 0.52,
        metalness: 0.02,
        side: THREE.FrontSide,
      });
      glowMaterials.push(posterMaterial);
      disposables.push(posterTexture, posterMaterial);

      const interior = new THREE.Mesh(posterGeometry, posterMaterial);
      interior.name = `bus-stop-poster-${index}-interior`;
      interior.position.copy(shelterPoint(
        stop,
        BUS_SHELTER_END_WALL_ALONG + BUS_SHELTER_END_WALL_HALF_DEPTH + BUS_POSTER_SURFACE_GAP,
        0.5,
        0.72
      ));
      interior.rotation.y = stop.axis === 'x' ? Math.PI / 2 : 0;
      interior.castShadow = false;
      group.add(interior);

      const exterior = new THREE.Mesh(posterGeometry, posterMaterial);
      exterior.name = `bus-stop-poster-${index}-exterior`;
      exterior.position.copy(shelterPoint(
        stop,
        BUS_SHELTER_END_WALL_ALONG - BUS_SHELTER_END_WALL_HALF_DEPTH - BUS_POSTER_SURFACE_GAP,
        0.5,
        0.72
      ));
      exterior.rotation.y = stop.axis === 'x' ? -Math.PI / 2 : Math.PI;
      exterior.castShadow = false;
      group.add(exterior);
    }

    const fixture = new THREE.Mesh(boxGeometry, fixtureMaterial);
    fixture.name = `bus-stop-ceiling-light-${index}`;
    // Flush with the roof's underside, which is the top of the posts.
    fixture.position.copy(shelterPoint(stop, 0, 0.45, GROUND_SURFACE_Y + BUS_SHELTER_ROOF_Y - 0.05));
    fixture.scale.set(stop.axis === 'x' ? 1.6 : 0.28, 0.1, stop.axis === 'x' ? 0.28 : 1.6);
    fixture.castShadow = false;
    group.add(fixture);

    const light = new THREE.PointLight(0xffe5b8, 0, 8, 2);
    light.name = `bus-stop-safety-light-${index}`;
    // Under the roof, just below the fixture. It sat at an absolute 2.24 m, which was under
    // the roof until 686a6a7 lowered the roof to 1.78-1.96 m and left the light 0.28 m above
    // it: a clipped hot disc on every shelter roof at night and a dark ceiling underneath.
    // DayNightCycle scales the intensity so the pavement under the shelter keeps the light it
    // had from 2.74 m above it.
    light.position.copy(shelterPoint(stop, 0, 0.45, GROUND_SURFACE_Y + BUS_SHELTER_ROOF_Y - 0.2));
    light.castShadow = false;
    light.visible = false;
    group.add(light);
    lights.push(light);
  }

  return { lights, glowMaterials, disposables };
}

function buildStationLighting(group: THREE.Group): {
  lights: THREE.PointLight[];
  glowMaterials: THREE.MeshStandardMaterial[];
  glowMesh: THREE.InstancedMesh;
  glowMaterial: THREE.ShaderMaterial;
  disposables: Array<{ dispose: () => void }>;
} {
  const lights: THREE.PointLight[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const fixtureGeometry = new THREE.BoxGeometry(1, 1, 1);
  const fixtureMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff3d2,
    emissive: 0xffdca0,
    emissiveIntensity: 0.1,
    roughness: 0.38,
  });
  const poleMaterial = new THREE.MeshStandardMaterial({
    color: 0x48515a,
    metalness: 0.52,
    roughness: 0.48,
  });
  const glowGeometry = new THREE.PlaneGeometry(1, 1);
  const glowMaterial = new THREE.ShaderMaterial({
    uniforms: { uNight: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 localPosition = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          localPosition = instanceMatrix * localPosition;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * localPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        vec2 centered = (vUv - 0.5) * vec2(1.0, 1.65);
        float radial = 1.0 - smoothstep(0.08, 0.52, length(centered));
        float alpha = radial * radial * uNight * 0.28;
        if (alpha < 0.001) discard;
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * radial, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const glowMesh = new THREE.InstancedMesh(glowGeometry, glowMaterial, STATION_STOPS.length);
  const dummy = new THREE.Object3D();

  for (let index = 0; index < STATION_STOPS.length; index++) {
    const station = STATION_STOPS[index];
    const center = TRAIN_ROUTE_CURVE.getPointAt(station.centerT);
    const tangent = TRAIN_ROUTE_CURVE.getTangentAt(station.centerT).setY(0).normalize();
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
    const platformY = Math.round(center.y);
    const shelterCenter = center.clone().addScaledVector(normal, 6);
    const fixtureRotation = Math.atan2(-tangent.z, tangent.x);

    for (const [fixtureIndex, along] of [-1.45, 1.45].entries()) {
      const fixture = new THREE.Mesh(fixtureGeometry, fixtureMaterial);
      fixture.name = `station-platform-fixture-${index}-${fixtureIndex}`;
      fixture.position.copy(shelterCenter).addScaledVector(tangent, along);
      fixture.position.y = platformY + 2.43;
      fixture.rotation.y = fixtureRotation;
      fixture.scale.set(1.9, 0.1, 0.3);
      fixture.castShadow = false;
      group.add(fixture);
    }

    // Emissive platform masts keep both ends readable without adding more
    // dynamic lights to the GPU budget.
    for (const [mastIndex, along] of [-6.5, 6.5].entries()) {
      const mastCenter = center.clone().addScaledVector(normal, 4.7).addScaledVector(tangent, along);
      const pole = new THREE.Mesh(fixtureGeometry, poleMaterial);
      pole.name = `station-platform-pole-${index}-${mastIndex}`;
      pole.position.copy(mastCenter);
      pole.position.y = platformY + 2.15;
      pole.scale.set(0.14, 3.3, 0.14);
      pole.castShadow = false;
      group.add(pole);

      const fixture = new THREE.Mesh(fixtureGeometry, fixtureMaterial);
      fixture.name = `station-platform-fixture-${index}-mast-${mastIndex}`;
      fixture.position.copy(mastCenter);
      fixture.position.y = platformY + 3.82;
      fixture.rotation.y = fixtureRotation;
      fixture.scale.set(1.2, 0.18, 0.38);
      fixture.castShadow = false;
      group.add(fixture);
    }

    const light = new THREE.PointLight(0xffdfaa, 0, 28, 1.75);
    light.name = `station-platform-light-${index}`;
    light.position.copy(shelterCenter);
    light.position.y = platformY + 2.18;
    light.castShadow = false;
    light.visible = false;
    group.add(light);
    lights.push(light);

    dummy.position.copy(center).addScaledVector(normal, 4.6);
    dummy.position.y = platformY + 0.515;
    dummy.rotation.set(-Math.PI / 2, 0, fixtureRotation);
    dummy.scale.set(17, 10, 1);
    dummy.updateMatrix();
    glowMesh.setMatrixAt(index, dummy.matrix);
  }

  glowMesh.name = 'station-platform-light-pools';
  glowMesh.visible = false;
  glowMesh.castShadow = false;
  glowMesh.receiveShadow = false;
  group.add(glowMesh);
  disposables.push(fixtureGeometry, fixtureMaterial, poleMaterial, glowGeometry, glowMaterial);
  return { lights, glowMaterials: [fixtureMaterial], glowMesh, glowMaterial, disposables };
}

/**
 * Bus shelter: 5-long roof on two steel posts + a bench, built along either
 * street axis. `benchSign` offsets the bench/roof extension toward the road.
 */
/**
 * Exported for tests: a shelter's dimensions have to be read off the voxels it
 * actually emits. Deriving them from `BUS_SHELTER_ROOF_Y` in a test only restates
 * the constant and cannot catch a roof slab or a bench that does not follow it.
 */
export function generateBusShelter(x: number, z: number, axis: 'x' | 'z', benchSign: 1 | -1): VoxelData[] {
  const voxels: VoxelData[] = [];
  const at = (along: number, perp: number) =>
    axis === 'x'
      ? new THREE.Vector3(x + along, 0, z + perp)
      : new THREE.Vector3(x + perp, 0, z + along);
  const lift = (v: THREE.Vector3, y: number) => new THREE.Vector3(v.x, y, v.z);

  // Scaled voxels, not integer stacks: a 1 m grid cannot express a 2.3 m shelter,
  // and rounding it up to 3 m of post and a roof at 4 m is what made the shelter
  // the tallest thing at the stop.
  const put = (v: THREE.Vector3, y: number, along: number, height: number, deep: number, color: ColorHex) => {
    voxels.push({
      position: new THREE.Vector3(v.x, GROUND_SURFACE_Y + y, v.z),
      color,
      scale: axis === 'x'
        ? new THREE.Vector3(along, height, deep)
        : new THREE.Vector3(deep, height, along),
    });
  };
  for (const a of [0, 4]) {
    put(at(a, 0), BUS_SHELTER_ROOF_Y / 2, BUS_SHELTER_POST, BUS_SHELTER_ROOF_Y, BUS_SHELTER_POST, COLORS.steel);
  }
  // 5 m along the street by 2.0 m across, offset a quarter of a metre toward the
  // carriageway: that depth is what covers the bench and two rows of waiting figures.
  // At 1.7 m the back row stood in the rain.
  put(at(2, benchSign * 0.25), BUS_SHELTER_ROOF_Y + 0.09, 5, 0.18, 2, COLORS.kiosk);
  // Lit stop sign on its own post, clear of the roof.
  put(at(-1, benchSign * 0.9), 1, BUS_SHELTER_SIGN_SIZE, 2, BUS_SHELTER_SIGN_SIZE, COLORS.steel);
  put(at(-1, benchSign * 0.9), 2, 0.5, 0.24, 0.12, COLORS.signalGreen);
  const benchPos = at(2, benchSign);
  voxels.push(...generateBench(benchPos.x, benchPos.z, axis === 'z', -benchSign as 1 | -1));
  return voxels;
}

// ─────────────────────────────────────────────────────────────────────────
// Station platforms — follow the rail curve; elevated platforms get support
// columns and a railing.
// ─────────────────────────────────────────────────────────────────────────

function generateStationPlatform(station: StationStop): VoxelData[] {
  const voxels: VoxelData[] = [];
  const center = TRAIN_ROUTE_CURVE.getPointAt(station.centerT);
  const tangent = TRAIN_ROUTE_CURVE.getTangentAt(station.centerT).normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

  const platformY = Math.round(center.y);
  const gauge = 2.5;
  const depth = 3;
  const half = station.platformLength / 2;

  const seen = new Set<string>();
  function pushOnce(x: number, y: number, z: number, color: ColorHex) {
    const key = `${x},${y},${z}`;
    if (seen.has(key)) return;
    seen.add(key);
    voxels.push({ position: new THREE.Vector3(x, y, z), color });
  }

  for (const cell of stationPlatformCells(station)) {
    pushOnce(
      cell.x,
      platformY,
      cell.z,
      cell.depth === 0 ? COLORS.roadMarking : COLORS.sidewalk
    );

    if (platformY > 0) {
      if (cell.depth === depth - 1 && Math.round(cell.along) % 2 === 0) {
        pushOnce(cell.x, platformY + 1, cell.z, COLORS.steel);
      }
      if (cell.depth === 1 && Math.round(cell.along) % 6 === 0) {
        for (let y = platformY - 1; y >= 0; y--) {
          pushOnce(cell.x, y, cell.z, COLORS.concreteDark);
        }
      }
    }
  }

  // Shelter mid-platform
  const shelterPx = center.x + normal.x * (gauge + depth + 0.5);
  const shelterPz = center.z + normal.z * (gauge + depth + 0.5);
  for (let s = -2; s <= 2; s++) {
    for (let y = 0; y < 3; y++) {
      const px = Math.round(shelterPx + tangent.x * s);
      const pz = Math.round(shelterPz + tangent.z * s);
      if ((s === -2 || s === 2) && y < 2) pushOnce(px, platformY + 1 + y, pz, COLORS.steel);
      if (y === 2) pushOnce(px, platformY + 1 + y, pz, COLORS.roof);
    }
  }

  // Sign post with a lit plate
  const signX = Math.round(center.x + tangent.x * (-half + 1) + normal.x * (gauge + depth));
  const signZ = Math.round(center.z + tangent.z * (-half + 1) + normal.z * (gauge + depth));
  for (let y = 0; y < 4; y++) pushOnce(signX, platformY + y, signZ, COLORS.steel);
  pushOnce(signX, platformY + 4, signZ, COLORS.windowLit);

  return voxels;
}

function generateFenceLine(x: number, z: number, length: number, alongX = true): VoxelData[] {
  const voxels: VoxelData[] = [];
  for (let i = 0; i < length; i++) {
    const px = x + (alongX ? i : 0);
    const pz = z + (alongX ? 0 : i);
    if (i % 2 === 0) {
      voxels.push({ position: new THREE.Vector3(px, 0, pz), color: COLORS.steel });
      voxels.push({ position: new THREE.Vector3(px, 1, pz), color: COLORS.steel });
    } else {
      voxels.push({ position: new THREE.Vector3(px, 1, pz), color: COLORS.steel });
    }
  }
  return voxels;
}

function generateLake(): VoxelData[] {
  const voxels: VoxelData[] = [];
  const { x: centerX, z: centerZ, radiusX, radiusZ } = LAKE;

  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const px = Math.round(centerX + Math.cos(angle) * (radiusX + 2));
    const pz = Math.round(centerZ + Math.sin(angle) * (radiusZ + 2));
    voxels.push({ position: new THREE.Vector3(px, -0.6, pz), color: COLORS.sidewalk });
  }

  return voxels;
}

function generateCityProps(excludeKiosks?: boolean): VoxelData[] {
  const voxels: VoxelData[] = [];

  for (const station of STATION_STOPS) {
    voxels.push(...generateStationPlatform(station));
  }

  for (const stop of BUS_STOPS) {
    voxels.push(...generateBusShelter(stop.shelterX, stop.shelterZ, stop.axis, stop.benchSign));
  }

  if (!excludeKiosks) for (const kiosk of KIOSK_SPECS) voxels.push(...generateKiosk(kiosk.x, kiosk.z));
  for (const fence of FENCE_SPECS) {
    voxels.push(...generateFenceLine(fence.x, fence.z, fence.length, fence.alongX));
  }
  for (const bench of BENCH_SPECS) {
    voxels.push(...generateBench(bench.x, bench.z, bench.rotate));
  }

  return voxels;
}

// ─────────────────────────────────────────────────────────────────────────
// Trees — trunks are static voxels, foliage is its own instanced mesh with
// a wind-sway vertex shader (driven by the shared wind uniforms).
// ─────────────────────────────────────────────────────────────────────────

interface FoliageInstance {
  position: THREE.Vector3;
  /** 0 = COLORS.tree, 1 = COLORS.treeLight — used for theme recolouring. */
  variant: 0 | 1;
}

function buildTreeData(): { trunkVoxels: VoxelData[]; foliage: FoliageInstance[] } {
  const trunkVoxels: VoxelData[] = [];
  const foliage: FoliageInstance[] = [];

  for (let i = 0; i < TREE_POSITIONS.length; i++) {
    const [x, z] = TREE_POSITIONS[i];
    for (let y = 0; y < 3; y++) {
      trunkVoxels.push({ position: new THREE.Vector3(x, y, z), color: COLORS.treeTrunk });
    }
    const foliageRadius = 2;
    for (let fx = -foliageRadius; fx <= foliageRadius; fx++) {
      for (let fy = 0; fy <= foliageRadius * 2; fy++) {
        for (let fz = -foliageRadius; fz <= foliageRadius; fz++) {
          const dist = Math.sqrt(fx * fx + (fy - foliageRadius) ** 2 + fz * fz);
          if (dist <= foliageRadius + 0.5) {
            foliage.push({
              position: new THREE.Vector3(x + fx, 3 + fy, z + fz),
              variant: (fx + fy + fz + i) % 3 === 0 ? 1 : 0,
            });
          }
        }
      }
    }
  }

  return { trunkVoxels, foliage };
}

/**
 * Steady downwind lean of the canopy, in the flutter's own units.
 *
 * The fix for a canopy that answered to the wind's AXIS but not its SIGN. The flutter is a
 * sum of two sines -- zero-mean and symmetric -- so `flutter * uWindDir` was an oscillation
 * ABOUT the undisplaced vertex, and a bearing of theta produced motion identical to theta+pi.
 * That is a line, not a direction, and a direction is what the owner asked for. A real tree in
 * a steady wind LEANS downwind and flutters about that lean.
 *
 * ## How big this actually is on the screen, measured rather than asserted
 *
 * Projected through a 50-degree camera at `OPENING_SHOT` onto a 1920x1080 presented frame,
 * over the 31 of the world's 46 trees that are in that frame, at the canopy top (y = 7, so
 * `windHeight` = 4.5):
 *
 * | uWind                  | lean, nearest tree | lean, median tree | swing, nearest tree |
 * |------------------------|--------------------|-------------------|---------------------|
 * | clear, mean gust 0.104 | 0.69 px            | 0.30 px           | 3.69 px             |
 * | clear, peak gust 0.189 | 1.26 px            | 0.54 px           | 6.70 px             |
 * | rain,  mean gust 0.533 | 3.55 px            | 1.52 px           | 18.9 px             |
 * | rain,  peak gust 0.968 | 6.44 px            | 2.76 px           | 34.3 px             |
 *
 * So the lean is genuinely SUB-PIXEL in a calm and plainly visible in the gale, which is the
 * correct behaviour rather than a defect to tune away: a 0.16 breeze should not bend a tree
 * you can see bending. Getting the lean to a pixel on a median tree in clear weather would
 * take a lean of about 2.0 -- a permanent bend larger than the flutter's own peak of 1.6,
 * i.e. a tree held over harder by the calm than the gust ever pushes it. That is the trade,
 * and the swing wins it: the swing is the part the owner named, and it is held exactly.
 */
export const FOLIAGE_WIND_LEAN = 0.6;

/**
 * Scale on the flutter: exactly 1, because the SWING is what the owner asked not to change.
 *
 * This was 0.625, chosen to hold the peak bend at 1.6 -- and holding the peak is not holding
 * the motion. What a viewer reads as "how much the trees move" is the peak-to-trough
 * EXCURSION of the canopy, because the undisplaced vertex is not drawn anywhere and a
 * distance measured from it is not on the screen. Scaling the flutter to 0.625 took the swing
 * from -1.6..+1.6 (span 3.2) to -0.4..+1.6 (span 2.0): a 37.5% cut to the tree motion,
 * reported at the time as no change, because the quantity measured was the peak.
 *
 * At 1.0 the swing is {@link FOLIAGE_WIND_EXCURSION} = 3.2 again, exactly what shipped before
 * the direction fix, AND the canopy still sits {@link FOLIAGE_WIND_LEAN} downwind of rest --
 * the two are not in tension, because the lean is a BIAS on the swing and the swing's size
 * does not depend on where its centre is. The only quantity that moves is the peak, 1.6 ->
 * 2.2, which is a leaning tree's top reaching further downwind at the worst of a gust. That
 * is the quantity that MUST be allowed to move if the swing is to be held.
 *
 * Kept as a named constant rather than dropped from the expression: it is the knob that was
 * turned, and the test that holds the excursion reads it.
 */
export const FOLIAGE_WIND_FLUTTER = 1.0;

/** `|sin| + 0.6 * |sin|` with both terms in phase: what the flutter reaches at its worst. */
export const FOLIAGE_FLUTTER_PEAK = 1.6;

/**
 * Peak-to-trough of the canopy's bend: the quantity a viewer perceives as tree motion.
 *
 * Derived, and named because naming it is the whole lesson of this change. The steady lean
 * cancels out of a difference between two extremes, so the excursion is `2 * flutter scale *
 * flutter peak` and nothing else -- which is why a lean can be added for free and why the
 * peak is the wrong thing to hold fixed.
 */
export const FOLIAGE_WIND_EXCURSION = 2 * FOLIAGE_WIND_FLUTTER * FOLIAGE_FLUTTER_PEAK;

/**
 * Format a TypeScript number as a GLSL float literal.
 *
 * `${1}` is the string "1", and `1 * windFlutter` is an int times a float, which GLSL ES
 * refuses to compile. {@link FOLIAGE_WIND_FLUTTER} became exactly 1 in this change, so the
 * template literal below would have shipped a shader that no unit test and no GPU-less CI
 * machine ever compiles -- the failure would have arrived as a blank canopy in a browser.
 */
export function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

/**
 * The foliage's wind displacement, as the shipped GLSL.
 *
 * Written out here rather than inside `onBeforeCompile` so the constants above are the only
 * place the numbers live, and so the shipped string can be read by a test without a GPU.
 * Comments stay OUT of the template literal: a comment in a shader string is shipped bytes,
 * not stripped ones.
 *
 * 1.14127 is length(vec2(1.0, 0.55)), the hard-coded lean `uWindDir` replaced. That pair was
 * NOT a unit vector, so dropping its length would have quietly shrunk the canopy's motion by
 * 12% -- a retune of tree movement disguised as a direction fix.
 *
 * `windPhase` comes from the instance's own origin, so the canopy ripples across the world
 * instead of leaning as one slab: the lean and the direction are shared, the phase is not.
 * Both terms scale with `uWind`, so a dead calm still stands straight and the lean breathes
 * with the gust, because `uWind` carries the gust.
 */
export const FOLIAGE_WIND_CHUNK = /* glsl */ `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iorigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          float windPhase = iorigin.x * 0.43 + iorigin.z * 0.31;
          float windHeight = max(iorigin.y - 2.5, 0.0);
          float windFlutter = sin(uTime * 1.7 + windPhase) + 0.6 * sin(uTime * 2.9 + windPhase * 1.7);
          float windBend = ${glslFloat(FOLIAGE_WIND_LEAN)} + ${glslFloat(FOLIAGE_WIND_FLUTTER)} * windFlutter;
          float windAmp = uWind * 0.085 * windHeight * 1.14127;
          transformed.x += windBend * windAmp * uWindDir.x;
          transformed.z += windBend * windAmp * uWindDir.y;
        #endif
        `;

function buildFoliageMesh(
  foliage: FoliageInstance[],
  geometry: THREE.BoxGeometry,
  windUniforms: WindUniforms
): { mesh: THREE.InstancedMesh; material: THREE.MeshStandardMaterial } {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 });
  material.envMapIntensity = 0.2;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWind = windUniforms.uWind;
    shader.uniforms.uWindDir = windUniforms.uWindDir;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nuniform float uWind;\nuniform vec2 uWindDir;'
      )
      .replace('#include <begin_vertex>', FOLIAGE_WIND_CHUNK);
  };

  const mesh = new THREE.InstancedMesh(geometry, material, foliage.length);
  const dummy = new THREE.Object3D();
  const treeColor = new THREE.Color(COLORS.tree);
  const treeLightColor = new THREE.Color(COLORS.treeLight);
  for (let i = 0; i < foliage.length; i++) {
    dummy.position.copy(foliage[i].position);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, foliage[i].variant === 1 ? treeLightColor : treeColor);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return { mesh, material };
}

// ─────────────────────────────────────────────────────────────────────────
// World assembly
// ─────────────────────────────────────────────────────────────────────────

export interface WorldHandle {
  scene: THREE.Scene;
  voxelMeshes: THREE.Group;
  streetLights: THREE.PointLight[];
  streetGlowMesh: THREE.InstancedMesh;
  streetGlowMaterial: THREE.ShaderMaterial;
  busStopLights: THREE.PointLight[];
  busStopGlowMaterials: THREE.MeshStandardMaterial[];
  stationLights: THREE.PointLight[];
  stationGlowMaterials: THREE.MeshStandardMaterial[];
  stationGlowMesh: THREE.InstancedMesh;
  stationGlowMaterial: THREE.ShaderMaterial;
  windowLights: THREE.PointLight[];
  /** Deterministic residential groups controlled by the city clock. */
  windowGlowMaterials: ScheduledWindowMaterial[];
  /** 0..1 lying snow: whitens grass/roofs and grows snow caps on buildings & trees. */
  setSnowCover: (cover: number) => void;
  /** 0..1 rain wetness: roads darken and turn mirror-like. */
  setWetness: (wetness: number) => void;
  setEclipseReflection: (strength: number, sunDirection: THREE.Vector3) => void;
  /** Apply a diorama theme palette (original colour value → themed value). */
  /** The look of one theme, or of a point between two; `t` of 1 lands on `to` exactly. */
  setThemeBlend: (
    from: Record<number, number>,
    to: Record<number, number>,
    t: number,
    foliageFrom?: { tree: number; treeLight: number },
    foliageTo?: { tree: number; treeLight: number }
  ) => void;
  /** 0..1 — cyberpunk morph: megatowers rise out of the blocks. */
  setCyberRise: (factor: number) => void;
  setQuality: (profile: QualityProfile) => void;
  updateEnvironment: (
    elapsed: number,
    wind: number,
    rain: number,
    freeze: number,
    mist: number
  ) => void;
  dispose: () => void;
}

function buildStreetLightPools(): {
  mesh: THREE.InstancedMesh;
  geometry: THREE.PlaneGeometry;
  material: THREE.ShaderMaterial;
} {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    uniforms: { uNight: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 localPosition = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          localPosition = instanceMatrix * localPosition;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * localPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        float distanceFromLamp = distance(vUv, vec2(0.5));
        float radial = 1.0 - smoothstep(0.08, 0.5, distanceFromLamp);
        float alpha = radial * radial * uNight * 0.16;
        if (alpha < 0.001) discard;
        gl_FragColor = vec4(vec3(1.0, 0.58, 0.24) * radial, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, LAMP_SPECS.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < LAMP_SPECS.length; i++) {
    const lamp = LAMP_SPECS[i];
    dummy.position.set(lamp.x, GROUND_SURFACE_Y + 0.025, lamp.z + lamp.dz * 1.3);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(8, 11, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.name = 'street-light-pools';
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return { mesh, geometry, material };
}

/** Sleek megatowers that grow OVER the apartment blocks in cyberpunk mode. */
/**
 * The legacy Cyberpunk towers of the voxel world.
 *
 * `excludeBlocks` is the same set that keeps the voxel generator from building the plots
 * another representation owns. Without honouring it here, the hybrid city -- which is the
 * default world -- got these towers as well as its own Cyberpunk representation, two
 * different massings on two different footprints over one set of plots. In the voxel world
 * nothing is excluded and this behaves exactly as it did.
 */
function buildCyberTowers(
  excludeBlocks?: ReadonlySet<number>
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  group.name = 'cyber-towers';
  group.visible = false;
  group.scale.y = 0.0001;
  const disposables: Array<{ dispose: () => void }> = [];

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x10141b, metalness: 0.85, roughness: 0.28 });
  bodyMat.envMapIntensity = 1.7;
  const neonA = new THREE.MeshStandardMaterial({ color: 0x021014, emissive: 0x00e5ff, emissiveIntensity: 2.2 });
  const neonB = new THREE.MeshStandardMaterial({ color: 0x14020c, emissive: 0xff2da0, emissiveIntensity: 2.2 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x05070b, emissive: 0x9fd9ff, emissiveIntensity: 1.1 });
  disposables.push(bodyMat, neonA, neonB, bandMat);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  disposables.push(unitBox);
  const bodyInstances = new THREE.InstancedMesh(unitBox, bodyMat, BLOCK_CONFIGS.length * 2);
  const cyanCount = BLOCK_CONFIGS.filter((_, i) => i % 2 === 0).length * 5;
  const magentaCount = BLOCK_CONFIGS.filter((_, i) => i % 2 === 1).length * 5;
  const cyanInstances = new THREE.InstancedMesh(unitBox, neonA, cyanCount);
  const magentaInstances = new THREE.InstancedMesh(unitBox, neonB, magentaCount);
  const bandInstances = new THREE.InstancedMesh(unitBox, bandMat, BLOCK_CONFIGS.length * 3);
  const dummy = new THREE.Object3D();
  let bodyIndex = 0;
  let cyanIndex = 0;
  let magentaIndex = 0;
  let bandIndex = 0;

  const setInstance = (
    mesh: THREE.InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number
  ) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  };

  for (let i = 0; i < BLOCK_CONFIGS.length; i++) {
    if (excludeBlocks?.has(i)) continue;
    const block = BLOCK_CONFIGS[i];
    const height = Math.min(46, Math.max(26, block.h * 2.5));
    const width = block.w + 1.6;
    const depth = block.d + 1.6;
    const cx = block.x + block.w / 2 - 0.5;
    const cz = block.z + block.d / 2 - 0.5;

    setInstance(bodyInstances, bodyIndex++, cx, height / 2, cz, width, height, depth);
    setInstance(bodyInstances, bodyIndex++, cx, height + 3, cz, 0.3, 6, 0.3);

    const neonMesh = i % 2 === 0 ? cyanInstances : magentaInstances;
    let neonIndex = i % 2 === 0 ? cyanIndex : magentaIndex;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      setInstance(
        neonMesh,
        neonIndex++,
        cx + (sx * width) / 2,
        height / 2,
        cz + (sz * depth) / 2,
        0.28,
        height,
        0.28
      );
    }
    setInstance(neonMesh, neonIndex++, cx, height + 6.2, cz, 0.5, 0.5, 0.5);
    if (i % 2 === 0) cyanIndex = neonIndex;
    else magentaIndex = neonIndex;

    for (const factor of [0.3, 0.55, 0.8]) {
      setInstance(
        bandInstances,
        bandIndex++,
        cx,
        height * factor,
        cz,
        width + 0.12,
        0.55,
        depth + 0.12
      );
    }
  }

  bodyInstances.castShadow = true;
  bodyInstances.receiveShadow = true;
  // Trimmed to what was actually placed, and dropped entirely when that is nothing.
  //
  // The capacities above are worst-case: every block, five neon strips, three bands. In the
  // hybrid world `excludeBlocks` holds all thirty-four blocks, so the placement loop
  // `continue`s on every iteration and not one matrix is written -- yet these four meshes
  // were still added at full count, which is roughly 340 instances of a unit box sitting on
  // an identity matrix. Under Cyberpunk that is four draw calls and one geometry spent on
  // drawing nothing, and Cyberpunk is the tight case for both budgets. The file's own note
  // above says the hybrid world should not have these towers at all.
  for (const [mesh, placed] of [
    [bodyInstances, bodyIndex],
    [cyanInstances, cyanIndex],
    [magentaInstances, magentaIndex],
    [bandInstances, bandIndex],
  ] as const) {
    mesh.count = placed;
    if (placed === 0) {
      mesh.dispose();
      continue;
    }
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    group.add(mesh);
  }

  return { group, disposables };
}

/** Colours that react to rain wetness. */
const WET_COLOR_KEYS = new Set<number>([COLORS.road, COLORS.sidewalk, COLORS.roadMarking]);

/** Snowy replacement colours for the world palette (lerped by snow cover). */
const SNOW_TINTS: Partial<Record<number, number>> = {
  [COLORS.grass]: 0xe9eff5,
  [COLORS.grassDark]: 0xd7e2ea,
  [COLORS.roof]: 0xe9eef4,
  [COLORS.sidewalk]: 0xcdd2d7,
  [COLORS.road]: 0x4a4c52,
  [COLORS.reeds]: 0xbcc8cc,
  [COLORS.tree]: 0xd9e4ea,
  [COLORS.treeLight]: 0xe6eef2,
  [COLORS.concreteDark]: 0x8f989f,
  // The lake freezes over in deep winter.
  [COLORS.water]: 0xcfe3ee,
  [COLORS.waterDeep]: 0xb5cedd,
};

/** Build the static list of "snow cap" slab positions (roofs + tree crowns). */
function buildSnowCapPositions(excludeBlocks?: ReadonlySet<number>): THREE.Vector3[] {
  const positions: THREE.Vector3[] = [];
  for (const [index, block] of BLOCK_CONFIGS.entries()) {
    if (excludeBlocks?.has(index)) continue;
    for (let bx = 0; bx < block.w; bx++) {
      for (let bz = 0; bz < block.d; bz++) {
        positions.push(new THREE.Vector3(block.x + bx, block.h - 0.38, block.z + bz));
      }
    }
  }
  for (const [tx, tz] of TREE_POSITIONS) {
    positions.push(new THREE.Vector3(tx, 7.62, tz));
    positions.push(new THREE.Vector3(tx + 1, 6.62, tz));
    positions.push(new THREE.Vector3(tx - 1, 6.62, tz));
    positions.push(new THREE.Vector3(tx, 6.62, tz + 1));
    positions.push(new THREE.Vector3(tx, 6.62, tz - 1));
  }
  return positions;
}

function materialParamsFor(color: ColorHex): Partial<THREE.MeshStandardMaterialParameters> & {
  envIntensity: number;
} {
  switch (color) {
    case COLORS.window:
      return { roughness: 0.08, metalness: 0.65, envIntensity: 2.0 };
    case COLORS.windowLit:
      return {
        roughness: 0.18,
        metalness: 0.4,
        emissive: COLORS.windowLit,
        emissiveIntensity: 0.45,
        envIntensity: 1.1,
      };
    case COLORS.water:
    case COLORS.waterDeep:
      return { roughness: 0.08, metalness: 0.35, envIntensity: 1.4 };
    case COLORS.track:
      return { roughness: 0.4, metalness: 0.55, envIntensity: 0.7 };
    default:
      return { roughness: 0.85, metalness: 0.05, envIntensity: 0.25 };
  }
}

export interface WorldGeneratorOptions {
  /** BLOCK_CONFIGS indices rendered by another system (hybrid spike). */
  excludeBlocks?: ReadonlySet<number>;
  /** Ground cells rendered by another system. */
  excludeGroundCell?: (x: number, z: number) => boolean;
  /**
   * The neighbourhood grocery and its twin are drawn by another system.
   *
   * The signs are not: they are canvas text, they read "SPOŻYWCZY" whichever world is
   * running, and both worlds put the shopfront in the same place on purpose -- the UFO's
   * hover point, its crate and its "ZAMKNIĘTE" barrier are pinned to `KIOSK_MAIN`.
   */
  excludeKiosks?: boolean;
}

export function createWorld(
  scene: THREE.Scene,
  windUniforms: WindUniforms,
  options: WorldGeneratorOptions = {}
): WorldHandle {
  const allVoxels: VoxelData[] = [];
  const lakeSurface = new LakeSurface(scene);

  allVoxels.push(...generateGround(WORLD_HALF_SIZE, options.excludeGroundCell));
  allVoxels.push(...generateViaduct());
  allVoxels.push(...generateTrackBank());
  allVoxels.push(...generateTunnel(-1));
  allVoxels.push(...generateTunnel(1));

  for (const [index, block] of BLOCK_CONFIGS.entries()) {
    if (options.excludeBlocks?.has(index)) continue;
    allVoxels.push(...generateBlockBuilding(block));
  }

  const { trunkVoxels, foliage } = buildTreeData();
  allVoxels.push(...trunkVoxels);

  for (const lamp of LAMP_SPECS) {
    allVoxels.push(...generateStreetLamp(lamp.x, lamp.z, lamp.dz));
  }

  allVoxels.push(...generateCityProps(options.excludeKiosks));
  allVoxels.push(...generateLake());

  // Keep a candidate at every physical lamp. DayNightCycle activates only the
  // nearest profile-budgeted subset, so camera-local streets are illuminated
  // without increasing the simultaneous light count.
  const streetLights: THREE.PointLight[] = [];
  for (const lamp of LAMP_SPECS) {
    const light = new THREE.PointLight(0xffd58a, 0, 26, 2);
    light.position.set(lamp.x, 3.08, lamp.z + lamp.dz * 1.3);
    light.castShadow = false;
    light.visible = false;
    scene.add(light);
    streetLights.push(light);
  }

  const windowLights: THREE.PointLight[] = [];
  for (const block of BLOCK_CONFIGS) {
    const light = new THREE.PointLight(0xffcf86, 0, 18, 2);
    light.position.set(block.x + block.w / 2, Math.min(block.h - 2, 6), block.z + block.d / 2);
    light.castShadow = false;
    light.visible = false;
    scene.add(light);
    windowLights.push(light);
  }

  // ── Instanced voxel meshes, one per colour ──
  const boxGeometry = new THREE.BoxGeometry(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);
  const surfaceGeometry = new THREE.PlaneGeometry(VOXEL_SIZE, VOXEL_SIZE);
  surfaceGeometry.rotateX(-Math.PI / 2);
  const colorMap = new Map<
    string,
    {
      color: ColorHex;
      castShadow: boolean;
      geometry: 'box' | 'surface';
      windowCohort?: number;
      voxels: VoxelData[];
    }
  >();
  for (const voxel of allVoxels) {
    const castShadow = voxel.castShadow !== false;
    const geometry = voxel.geometry ?? 'box';
    const key = `${voxel.color}:${castShadow ? 1 : 0}:${voxel.windowCohort ?? -1}:${geometry}`;
    const batch = colorMap.get(key);
    if (batch) batch.voxels.push(voxel);
    else {
      colorMap.set(key, {
        color: voxel.color,
        castShadow,
        geometry,
        windowCohort: voxel.windowCohort,
        voxels: [voxel],
      });
    }
  }

  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const unitScale = new THREE.Vector3(1, 1, 1);
  const materials: THREE.MeshStandardMaterial[] = [];
  const windowGlowMaterials: ScheduledWindowMaterial[] = [];
  interface LookEntry {
    material: THREE.MeshStandardMaterial;
    colorKey: number;
    /** Theme base colour (original palette colour by default). */
    themed: THREE.Color;
    original: THREE.Color;
    snowTarget: THREE.Color | null;
    baseRoughness: number;
    baseMetalness: number;
    baseEnv: number;
    windowSchedule?: ScheduledWindowMaterial;
  }
  const lookEntries: LookEntry[] = [];

  for (const { color, castShadow, geometry, windowCohort, voxels } of colorMap.values()) {
    const params = materialParamsFor(color);
    const material = new THREE.MeshStandardMaterial({
      color: threeColorFromHex(color),
      roughness: params.roughness,
      metalness: params.metalness,
      emissive: params.emissive ?? 0x000000,
      emissiveIntensity: params.emissiveIntensity ?? 0,
    });
    material.envMapIntensity = params.envIntensity;
    materials.push(material);
    const windowSchedule =
      color === COLORS.windowLit && windowCohort !== undefined
        ? {
            material,
            cohort: windowCohort,
            litColor: material.color.clone(),
            darkColor: new THREE.Color(COLORS.window),
            activity: 1,
          }
        : undefined;
    if (windowSchedule) windowGlowMaterials.push(windowSchedule);
    const snowTint = SNOW_TINTS[color as number];
    lookEntries.push({
      material,
      colorKey: color as number,
      themed: material.color.clone(),
      original: material.color.clone(),
      snowTarget: snowTint !== undefined ? new THREE.Color(snowTint) : null,
      baseRoughness: params.roughness ?? 0.85,
      baseMetalness: params.metalness ?? 0.05,
      baseEnv: params.envIntensity,
      windowSchedule,
    });

    for (const [cell, instances] of partitionSpatially(voxels)) {
      const instancedMesh = new THREE.InstancedMesh(
        geometry === 'surface' ? surfaceGeometry : boxGeometry,
        material,
        instances.length
      );
      instancedMesh.name = `world-cell-${cell}`;
      for (let i = 0; i < instances.length; i++) {
        dummy.position.copy(instances[i].position);
        dummy.scale.copy(instances[i].scale ?? unitScale);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);
      }
      instancedMesh.computeBoundingBox();
      instancedMesh.computeBoundingSphere();
      instancedMesh.castShadow = castShadow;
      instancedMesh.receiveShadow = true;
      group.add(instancedMesh);
    }
    dummy.scale.copy(unitScale);
  }

  // ── Wind-swaying tree foliage ──
  const foliageBuilds = [...partitionSpatially(foliage)].map(([cell, instances]) => {
    const build = buildFoliageMesh(instances, boxGeometry, windUniforms);
    build.mesh.name = `foliage-cell-${cell}`;
    build.mesh.computeBoundingBox();
    // The shader bends crowns outside their static box. Keep that motion inside culling.
    build.mesh.computeBoundingSphere();
    if (build.mesh.boundingSphere) build.mesh.boundingSphere.radius += 2;
    return { ...build, instances };
  });
  const foliageMaterial = foliageBuilds[0]?.material;
  if (foliageMaterial) materials.push(foliageMaterial);
  for (const build of foliageBuilds) {
    if (build.material !== foliageMaterial) build.material.dispose();
    build.mesh.material = foliageMaterial!;
    group.add(build.mesh);
  }

  // ── Continuous rails + sleepers + ballast ──
  const trackDisposables: Array<{ dispose: () => void }> = [];
  buildTrackwork(group, trackDisposables);
  buildCatenary(group, trackDisposables);
  trackDisposables.push(...buildKioskSigns(group));
  const busStopDetails = buildBusShelterDetails(group);
  trackDisposables.push(...busStopDetails.disposables);
  const stationLighting = buildStationLighting(group);
  trackDisposables.push(...stationLighting.disposables);
  const streetGlow = buildStreetLightPools();
  group.add(streetGlow.mesh);
  trackDisposables.push(streetGlow.geometry, streetGlow.material);

  // ── Playground by the lake ──
  // Its own module rather than voxels: the frame is thin tube, which a voxel cannot be,
  // and the swings move, which a voxel instance has no hook for.
  const playground = buildPlayground();
  group.add(playground.group);
  trackDisposables.push(playground);

  // ── Cyberpunk megatowers (hidden until the theme morph) ──
  const cyberBuild = buildCyberTowers(options.excludeBlocks);
  scene.add(cyberBuild.group);
  const setCyberRise = (factor: number) => {
    cyberBuild.group.visible = factor > 0.01;
    cyberBuild.group.scale.y = Math.max(factor, 0.0001);
    playground.setCyber(factor);
  };

  // ── Snow caps (hidden until it actually snows) ──
  const snowCapPositions = buildSnowCapPositions(options.excludeBlocks);
  const snowCapGeo = new THREE.BoxGeometry(1, 0.26, 1);
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.85 });
  snowCapMat.envMapIntensity = 0.4;
  const snowCaps = new THREE.InstancedMesh(snowCapGeo, snowCapMat, snowCapPositions.length);
  snowCaps.castShadow = false;
  snowCaps.receiveShadow = true;
  snowCaps.visible = false;
  group.add(snowCaps);
  trackDisposables.push(snowCapGeo, snowCapMat);

  // ── Layered look: theme palette → snow whitening → rain wetness ──
  const look = { snow: 0, wet: 0 };
  let lookDirty = true;
  const tmpColor = new THREE.Color();

  const applyLook = () => {
    lookDirty = false;
    for (const entry of lookEntries) {
      tmpColor.copy(entry.themed);
      if (entry.snowTarget && look.snow > 0.001) {
        tmpColor.lerp(entry.snowTarget, look.snow);
      }
      const isWetKey = WET_COLOR_KEYS.has(entry.colorKey);
      if (isWetKey && look.wet > 0.001) {
        // Wet asphalt: darker, smoother, mirror-like.
        tmpColor.multiplyScalar(1 - look.wet * 0.38);
        entry.material.roughness = THREE.MathUtils.lerp(entry.baseRoughness, 0.12, look.wet);
        entry.material.metalness = THREE.MathUtils.lerp(entry.baseMetalness, 0.45, look.wet);
        entry.material.envMapIntensity = THREE.MathUtils.lerp(entry.baseEnv, 1.7, look.wet);
      } else if (isWetKey) {
        entry.material.roughness = entry.baseRoughness;
        entry.material.metalness = entry.baseMetalness;
        entry.material.envMapIntensity = entry.baseEnv;
      }
      if (entry.windowSchedule) {
        entry.windowSchedule.litColor.copy(tmpColor);
        entry.material.color
          .copy(entry.windowSchedule.darkColor)
          .lerp(entry.windowSchedule.litColor, entry.windowSchedule.activity);
      } else {
        entry.material.color.copy(tmpColor);
      }
    }

    // Frost the wind-blown foliage via emissive (its colours are per-instance).
    if (foliageMaterial) {
      foliageMaterial.emissive.setHex(0x9fb4c2);
      foliageMaterial.emissiveIntensity = look.snow * 0.55;
    }

    snowCaps.visible = look.snow > 0.03;
    if (snowCaps.visible) {
      const scale = Math.max(look.snow, 0.001);
      for (let i = 0; i < snowCapPositions.length; i++) {
        const p = snowCapPositions[i];
        dummy.position.set(p.x, p.y - 0.13 + 0.13 * scale, p.z);
        dummy.scale.set(1, scale, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        snowCaps.setMatrixAt(i, dummy.matrix);
      }
      snowCaps.instanceMatrix.needsUpdate = true;
    }
  };

  const setSnowCover = (cover: number) => {
    if (Math.abs(cover - look.snow) < 0.015 && !(cover <= 0 && look.snow > 0)) {
      if (!lookDirty) return;
    }
    look.snow = cover;
    applyLook();
  };

  const setWetness = (wetness: number) => {
    if (Math.abs(wetness - look.wet) < 0.02 && !(wetness <= 0 && look.wet > 0)) return;
    look.wet = wetness;
    applyLook();
  };

  /**
   * The look of one theme, or of a point between two.
   *
   * A theme change used to land in a single frame: every entry was overwritten with the new
   * colour and `applyLook` pushed it straight to the materials. Measured on the owner's shot
   * with the camera pinned, the city's own motion moves the frame by 0.93 of a luminance
   * level between frames and the frame a theme lands on moved it by 40.5 -- forty-three
   * times the background, and the whole of what read as the picture jumping, since the
   * Cyberpunk morph animated only the towers and swapped its actors at the midpoint.
   *
   * `setTheme` is now this with `t` of 1 and both ends the same, so there is one path and it
   * cannot drift. Entries with no override in either theme sit still, which is most of them.
   *
   * Scratch colours are reused: this runs every frame of a transition.
   */
  const blendFrom = new THREE.Color();
  const blendTo = new THREE.Color();
  const treeMix = new THREE.Color();
  const treeLightMix = new THREE.Color();

  const setThemeBlend = (
    from: Record<number, number>,
    to: Record<number, number>,
    t: number,
    foliageFrom?: { tree: number; treeLight: number },
    foliageTo?: { tree: number; treeLight: number }
  ) => {
    const mix = THREE.MathUtils.clamp(t, 0, 1);
    blendFrom.setHex(from[COLORS.window] ?? COLORS.window);
    blendTo.setHex(to[COLORS.window] ?? COLORS.window);
    blendFrom.lerp(blendTo, mix);
    for (const schedule of windowGlowMaterials) schedule.darkColor.copy(blendFrom);
    for (const entry of lookEntries) {
      const a = from[entry.colorKey];
      const b = to[entry.colorKey];
      if (a === undefined && b === undefined) {
        entry.themed.copy(entry.original);
        continue;
      }
      blendFrom.copy(entry.original);
      if (a !== undefined) blendFrom.setHex(a);
      blendTo.copy(entry.original);
      if (b !== undefined) blendTo.setHex(b);
      entry.themed.copy(blendFrom).lerp(blendTo, mix);
    }
    // Tree crowns carry their colour per instance, so a blend has to rewrite them all.
    blendFrom.setHex(foliageFrom?.tree ?? COLORS.tree);
    blendTo.setHex(foliageTo?.tree ?? COLORS.tree);
    treeMix.copy(blendFrom).lerp(blendTo, mix);
    blendFrom.setHex(foliageFrom?.treeLight ?? COLORS.treeLight);
    blendTo.setHex(foliageTo?.treeLight ?? COLORS.treeLight);
    treeLightMix.copy(blendFrom).lerp(blendTo, mix);
    for (const build of foliageBuilds) {
      for (let i = 0; i < build.instances.length; i++) {
        build.mesh.setColorAt(i, build.instances[i].variant === 1 ? treeLightMix : treeMix);
      }
      if (build.mesh.instanceColor) build.mesh.instanceColor.needsUpdate = true;
    }
    applyLook();
  };



  scene.add(group);

  return {
    scene,
    voxelMeshes: group,
    streetLights,
    streetGlowMesh: streetGlow.mesh,
    streetGlowMaterial: streetGlow.material,
    busStopLights: busStopDetails.lights,
    busStopGlowMaterials: busStopDetails.glowMaterials,
    stationLights: stationLighting.lights,
    stationGlowMaterials: stationLighting.glowMaterials,
    stationGlowMesh: stationLighting.glowMesh,
    stationGlowMaterial: stationLighting.glowMaterial,
    windowLights,
    windowGlowMaterials,
    setSnowCover,
    setWetness,
    setEclipseReflection(strength, sunDirection) {
      lakeSurface.setEclipseReflection(strength, sunDirection);
    },
    setThemeBlend,
    setCyberRise,
    setQuality(profile) {
      lakeSurface.setQuality(profile.waterDetail);
    },
    updateEnvironment(elapsed, wind, rain, freeze, mist) {
      lakeSurface.update(elapsed, wind, rain, freeze, mist);
      playground.update(elapsed, wind);
    },
    dispose() {
      lakeSurface.dispose();
      scene.remove(cyberBuild.group);
      cyberBuild.group.traverse((child) => {
        if (child instanceof THREE.InstancedMesh) child.dispose();
      });
      for (const item of cyberBuild.disposables) item.dispose();
      scene.remove(group);
      group.traverse((child) => {
        if (child instanceof THREE.InstancedMesh) child.dispose();
      });
      boxGeometry.dispose();
      surfaceGeometry.dispose();
      for (const material of materials) material.dispose();
      for (const item of trackDisposables) item.dispose();
      for (const light of streetLights) scene.remove(light);
      for (const light of windowLights) scene.remove(light);
    },
  };
}
