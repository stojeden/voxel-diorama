import * as THREE from 'three';
import { IS_SLONECZNE } from '../core/WorldVariant';
import { SLONECZNE } from './sloneczne/layout';
const slonecznePrepared = IS_SLONECZNE ? SLONECZNE.prepare(SLONECZNE) : null;

/**
 * Single source of truth for the diorama geometry: world bounds, the train
 * route, the road network, the bus loop, building/tree/lamp placement and
 * the colour palette. Everything here is pure data + pure helpers so it can
 * be unit-tested without a renderer.
 */

export const WORLD_HALF_SIZE = IS_SLONECZNE ? SLONECZNE.worldHalfSize : 80;
/** Top of the voxel ground layer (ground cubes are centred at y=-1). */
export const GROUND_SURFACE_Y = -0.5;
export const TUNNEL_LENGTH = 11; // tunnels occupy x ∈ [±(80-10), ±80]
export const TUNNEL_WIDTH = 4;
/** Distance from track centre to each rail and wheel tread centre. */
export const TRACK_HALF_GAUGE = 0.52;
// Tall enough that the locomotive pantograph (~4.8 m) clears the arch (5.5 m).
export const TUNNEL_HEIGHT = 8;
// Route centre height on the flat viaduct span. The one-metre deck below it
// still leaves the bus a safe clearance on the east cross street.
export const VIADUCT_RANGE = { minX: -4, maxX: 56, deckY: 5.2 } as const;

/** Real seconds for one full simulated day at 1× clock speed. */
export const DAY_SECONDS = 240;

/** Lead car stops this many metres past a station marker (≈ half train length). */
export const TRAIN_STOP_OFFSET_METERS = 14;

export const LAKE = IS_SLONECZNE ? SLONECZNE.lake : { x: -40, z: 62, radiusX: 15, radiusZ: 9 };

export const COLORS = {
  concrete: 0x8a8a8a,
  concreteDark: 0x6a6a6a,
  concreteLight: 0x9e9e9e,
  window: 0x24465f,
  windowLit: 0xffdd88,
  balcony: 0x7a7a7a,
  roof: 0x545454,
  grass: 0x3f7d2c,
  grassDark: 0x2f6020,
  road: 0x2e2e30,
  sidewalk: 0x7a7a6a,
  tree: 0x2e6b1d,
  treeLight: 0x49992f,
  treeTrunk: 0x5a3a1a,
  accent: 0xd4a84e,
  accentPink: 0xe09f9f,
  accentBlue: 0x6fb0cc,
  track: 0x5d6063,
  sleeper: 0x4f3a24,
  tunnelInterior: 0x151515,
  signalRed: 0xcc3333,
  signalGreen: 0x55dd88,
  roadMarking: 0xd8d1a8,
  carBlue: 0x2d5f9a,
  carRed: 0xa33a35,
  carYellow: 0xc8a536,
  kiosk: 0x246b3b,
  shopLime: 0x74b84a,
  shopCream: 0xf1edcf,
  steel: 0x5d6872,
  water: 0x2380a8,
  waterDeep: 0x14506e,
  reeds: 0x6f7d33,
  bird: 0xe8e2cf,
  door: 0x49382f,
} as const;

export type ColorHex = (typeof COLORS)[keyof typeof COLORS] | number;

export interface BlockConfig {
  id?: string;
  groupId?: string;
  entranceSide?: '+x' | '-x' | '+z' | '-z';
  entranceAlong?: number;
  entryLabel?: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  accent: ColorHex;
}

// ─────────────────────────────────────────────────────────────────────────
// Train route
//
// One gentle S-curve from deep inside the WEST tunnel to deep inside the
// EAST tunnel. Both endpoints run parallel to +X at z=0 so the portal wrap
// (east end → west end) is invisible inside the tunnels. The middle of the
// route climbs onto a viaduct and descends again with shallow gradients —
// no kinks, no sudden direction reversals.
// ─────────────────────────────────────────────────────────────────────────

export const TRAIN_ROUTE_POINTS: THREE.Vector3[] = IS_SLONECZNE
  ? [159, 120, 60, 0, -60, -120, -159].map(x => new THREE.Vector3(x, 0, SLONECZNE.railZ))
  : [
  new THREE.Vector3(-79, 0, 0),
  new THREE.Vector3(-71.5, 0, -0.2),
  new THREE.Vector3(-65, 0, -0.8),
  new THREE.Vector3(-57, 0, -2),
  new THREE.Vector3(-44, 0, -4.5),
  // The line dips through the level crossing and only starts climbing east of it.
  //
  // It used to be 0.6 m up and still rising where the west cross street goes over, so the
  // ballast bed crossed the asphalt as a floating strip with daylight under it and the bus
  // drove through the lot. Forty centimetres down puts the rail head one hand above the
  // road: the sleepers and the ballast pass below the surface and only the crowns of the
  // rails break it, which is what a flush crossing looks like and costs no extra geometry.
  // The climb to the viaduct starts past the crossing instead and is correspondingly
  // steeper -- the steepest gradient on the line is still the eastern descent, unchanged.
  new THREE.Vector3(-36, -0.4, -6.35),
  new THREE.Vector3(-30, -0.14, -6.95),
  new THREE.Vector3(-19, 1.15, -7.85),
  new THREE.Vector3(-6, 2.75, -7.7),
  new THREE.Vector3(5, 3.9, -5),
  new THREE.Vector3(18, VIADUCT_RANGE.deckY, 0),
  new THREE.Vector3(32, VIADUCT_RANGE.deckY, 5),
  new THREE.Vector3(39, 4.45, 6.4),
  new THREE.Vector3(46, 3.7, 6.5),
  new THREE.Vector3(52.5, 2.95, 5.9),
  new THREE.Vector3(59, 2.2, 4.8),
  new THREE.Vector3(65, 1.45, 2.8),
  new THREE.Vector3(70.5, 0.8, 1.2),
  new THREE.Vector3(75, 0.3, 0.3),
  new THREE.Vector3(79, 0, 0),
];

export const TRAIN_ROUTE_CURVE = new THREE.CatmullRomCurve3(
  TRAIN_ROUTE_POINTS,
  false,
  'centripetal',
  0.5
);

export const ROUTE_LENGTH = TRAIN_ROUTE_CURVE.getLength();

/** Wrap an arc-length parameter onto the cyclic (portal) route domain. */
export function wrapT(t: number): number {
  return ((t % 1) + 1) % 1;
}

/** Nearest arc-length parameter on a curve to a ground (x,z) position. */
export function nearestCurveT(
  curve: THREE.Curve<THREE.Vector3>,
  x: number,
  z: number,
  samples = 600
): number {
  let bestT = 0;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPointAt(t);
    const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
    if (d < bestD) {
      bestD = d;
      bestT = t;
    }
  }
  return bestT;
}

export interface StationStop {
  /** Arc-length parameter (0..1) of the braking marker (stop point − 14 m). */
  atT: number;
  /** Arc-length parameter of the platform centre (= where the lead car halts). */
  centerT: number;
  /** Polish UI label. */
  label: string;
  /** Seconds the train holds at the platform. */
  dwellSeconds: number;
  /** Platform length in metres. */
  platformLength: number;
}

function makeStation(x: number, z: number, label: string, dwellSeconds: number, platformLength: number): StationStop {
  const centerT = nearestCurveT(TRAIN_ROUTE_CURVE, x, z);
  return {
    centerT,
    atT: wrapT(centerT - TRAIN_STOP_OFFSET_METERS / ROUTE_LENGTH),
    label,
    dwellSeconds,
    platformLength,
  };
}

export const STATION_STOPS: StationStop[] = IS_SLONECZNE
  ? [makeStation(SLONECZNE.station.x, SLONECZNE.station.z, SLONECZNE.station.label, 5, 24)]
  : [
  makeStation(-55, -2.5, 'Stacja Zachodnia', 5, 18),
  // Short elevated platform — only the flat stretch of the viaduct deck.
  makeStation(25, 3, 'Przystanek Wiadukt', 4, 18),
];

export interface StationPlatformCell {
  x: number;
  z: number;
  depth: number;
  along: number;
}

export function stationPlatformCells(station: StationStop): StationPlatformCell[] {
  const center = TRAIN_ROUTE_CURVE.getPointAt(station.centerT);
  const tangent = TRAIN_ROUTE_CURVE.getTangentAt(station.centerT).normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  const cells: StationPlatformCell[] = [];
  const seen = new Set<string>();
  const half = station.platformLength / 2;
  for (let along = -half; along <= half; along += 1) {
    for (let depth = 0; depth < 3; depth++) {
      const x = Math.round(center.x + tangent.x * along + normal.x * (2.5 + depth));
      const z = Math.round(center.z + tangent.z * along + normal.z * (2.5 + depth));
      const key = `${x},${z}`;
      if (seen.has(key)) continue;
      seen.add(key);
      cells.push({ x, z, depth, along });
    }
  }
  return cells;
}

// ─────────────────────────────────────────────────────────────────────────
// Road network
// ─────────────────────────────────────────────────────────────────────────

export interface RoadRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const ROAD_RECTS: RoadRect[] = IS_SLONECZNE ? [...SLONECZNE.roads] : [
  { minX: -64, maxX: 64, minZ: 22, maxZ: 26 },   // Aleja Południowa (bus, eastbound z=25)
  { minX: -64, maxX: 64, minZ: 46, maxZ: 50 },   // Aleja Parkowa (bus, westbound z=47)
  { minX: -58, maxX: -54, minZ: 22, maxZ: 50 },  // connector west
  { minX: 54, maxX: 58, minZ: 22, maxZ: 50 },    // connector east
  { minX: -70, maxX: 70, minZ: -50, maxZ: -46 }, // south road
  { minX: -36, maxX: -32, minZ: -46, maxZ: 46 }, // west cross street (level crossing, reaches Aleja Parkowa)
  { minX: 32, maxX: 36, minZ: -46, maxZ: 22 },   // east cross street (passes under the viaduct)
  // Corner aprons so the bus loop's rounded corners stay on asphalt:
  { minX: 50, maxX: 58, minZ: 22, maxZ: 30 },
  { minX: 50, maxX: 58, minZ: 42, maxZ: 50 },
  { minX: -58, maxX: -50, minZ: 22, maxZ: 30 },
  { minX: -58, maxX: -50, minZ: 42, maxZ: 50 },
  { minX: 31, maxX: 39, minZ: 20, maxZ: 28 },
  { minX: -39, maxX: -31, minZ: 20, maxZ: 28 },
  { minX: 31, maxX: 39, minZ: -52, maxZ: -44 },
  { minX: -39, maxX: -31, minZ: -52, maxZ: -44 },
  { minX: -42, maxX: -31, minZ: 42, maxZ: 50 }, // west cross street × Aleja Parkowa
];

export function isOnRoad(x: number, z: number): boolean {
  for (const r of ROAD_RECTS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
  }
  return false;
}

/**
 * Pavement wider than the one-metre strip a road gets by default, where what stands
 * on it needs the room. The Osiedle Centralne stop is the case that forced this: its
 * shelter roof is 1.7 m deep and its posts stand a metre behind the kerb, so on the
 * default strip the shelter, the bench, the stop sign and everyone waiting stood on
 * grass, and the path around the shelter ran over a lawn. The carriageway is left
 * alone -- it is 5 m wide and the bus is 2.45 m, so the vehicle was never the problem.
 *
 * Deliberately local: this is one apron at one stop, not a decision to widen every
 * pavement in the city.
 */
export function isOnSidewalk(x: number, z: number): boolean {
  if (slonecznePrepared) return slonecznePrepared.sidewalk(x, z);
  if (isOnRoad(x, z)) return false;
  if (BUILDING_ACCESS_CELL_KEYS.has(`${Math.round(x)},${Math.round(z)}`)) return true;
  // The Osiedle Centralne apron, inline rather than a table: one stop needs it.
  if (x >= -16 && x <= -6 && z >= 27 && z <= 30) return true;
  for (const r of ROAD_RECTS) {
    if (x >= r.minX - 1 && x <= r.maxX + 1 && z >= r.minZ - 1 && z <= r.maxZ + 1) return true;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────
// Bus loop — a grand clockwise loop through the WHOLE city: Aleja
// Południowa east, the east cross street under the (raised) viaduct, the
// south road west and the west cross street north over the level crossing.
// ─────────────────────────────────────────────────────────────────────────

export const BUS_ROUTE_POINTS: THREE.Vector3[] = IS_SLONECZNE
  ? SLONECZNE.localBus.map(([x, z]) => new THREE.Vector3(x, 0, z))
  : [
  // Aleja Południowa, eastbound
  new THREE.Vector3(-49, 0, 24.5),
  new THREE.Vector3(-30, 0, 24),
  new THREE.Vector3(-10, 0, 24),
  new THREE.Vector3(12, 0, 24),
  new THREE.Vector3(28, 0, 24),
  // east cross street, southbound (under the viaduct)
  new THREE.Vector3(34, 0, 21),
  new THREE.Vector3(35, 0, 12),
  new THREE.Vector3(35, 0, -14),
  new THREE.Vector3(35, 0, -40),
  new THREE.Vector3(34, 0, -45),
  // south road, westbound
  new THREE.Vector3(28, 0, -48),
  new THREE.Vector3(2, 0, -48),
  new THREE.Vector3(-24, 0, -48),
  new THREE.Vector3(-34, 0, -45),
  // west cross street, northbound (over the level crossing) up to Aleja Parkowa
  new THREE.Vector3(-35, 0, -40),
  new THREE.Vector3(-35, 0, -14),
  new THREE.Vector3(-35, 0, 12),
  new THREE.Vector3(-35, 0, 32),
  new THREE.Vector3(-35, 0, 40),
  new THREE.Vector3(-36.5, 0, 44.8),
  // Aleja Parkowa, westbound — past the lakeside stop
  new THREE.Vector3(-41, 0, 47),
  new THREE.Vector3(-46, 0, 47),
  new THREE.Vector3(-51, 0, 46.5),
  // west connector, southbound, back to Aleja Południowa
  new THREE.Vector3(-54.5, 0, 42),
  new THREE.Vector3(-54.5, 0, 36),
  new THREE.Vector3(-54, 0, 29),
  new THREE.Vector3(-52.5, 0, 26),
];

export const BUS_ROUTE_CURVE = new THREE.CatmullRomCurve3(
  BUS_ROUTE_POINTS,
  true,
  'centripetal',
  0.5
);

/**
 * Where the bus loop crosses the railway at grade (the level crossing).
 *
 * This is the intersection itself, sampled from the two curves. The old value was
 * 5.4 m south of it, which is why the bus yielded to a train it had already let pass
 * and why the occupancy probe's five-metre radius did not reach the rails at all.
 */
export const LEVEL_CROSSING = IS_SLONECZNE ? { x: -160, z: 125 } : { x: -35, z: -6.2 };


export interface BusStop {
  id?: string;
  atT: number;
  label: string;
  dwellSeconds: number;
  /** Shelter anchor (voxel coordinates). */
  shelterX: number;
  shelterZ: number;
  /** Street direction the shelter is built along. */
  axis: 'x' | 'z';
  /** Perpendicular offset direction of the bench (toward the street). */
  benchSign: 1 | -1;
}

export const BUS_STOPS: BusStop[] = IS_SLONECZNE
  ? SLONECZNE.stops.map(stop => ({ ...stop, atT: nearestCurveT(BUS_ROUTE_CURVE, stop.x, stop.z), dwellSeconds: 4 }))
  : [
  {
    atT: nearestCurveT(BUS_ROUTE_CURVE, -10, 24),
    label: 'Osiedle Centralne',
    dwellSeconds: 4,
    shelterX: -13,
    shelterZ: 28,
    axis: 'x',
    benchSign: -1,
  },
  {
    atT: nearestCurveT(BUS_ROUTE_CURVE, -44, 47),
    label: 'Park Nadjeziorny',
    dwellSeconds: 4,
    shelterX: -47,
    shelterZ: 44,
    axis: 'x',
    benchSign: 1,
  },
  {
    atT: nearestCurveT(BUS_ROUTE_CURVE, 35, -18),
    label: 'Pod Wiaduktem',
    dwellSeconds: 4,
    shelterX: 39,
    shelterZ: -20,
    axis: 'z',
    benchSign: -1,
  },
  {
    atT: nearestCurveT(BUS_ROUTE_CURVE, 2, -48),
    label: 'Dworzec Południowy',
    dwellSeconds: 4,
    shelterX: -1,
    shelterZ: -53,
    axis: 'x',
    benchSign: 1,
  },
  {
    atT: nearestCurveT(BUS_ROUTE_CURVE, -35, -32),
    label: 'Przejazd Kolejowy',
    dwellSeconds: 4,
    shelterX: -39,
    shelterZ: -34,
    axis: 'z',
    benchSign: 1,
  },
];

export const BUS_THROUGH_ROUTE_CURVE = IS_SLONECZNE
  ? new THREE.CatmullRomCurve3(SLONECZNE.throughBus.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal', 0.5)
  : BUS_ROUTE_CURVE;
export const BUS_THROUGH_STOPS: BusStop[] = IS_SLONECZNE
  ? [{ ...SLONECZNE.throughStop, atT: nearestCurveT(BUS_THROUGH_ROUTE_CURVE, SLONECZNE.throughStop.x, SLONECZNE.throughStop.z), dwellSeconds: 5 }]
  : BUS_STOPS;
/** Physical shelters across both lines; classic keeps its original five exactly once. */
export const ALL_BUS_STOPS: BusStop[] = IS_SLONECZNE ? [...BUS_THROUGH_STOPS, ...BUS_STOPS] : BUS_STOPS;

/** Shelter centre in world space (axis-aware — shelters are 5 voxels long). */
export function busShelterCenter(stop: BusStop): { x: number; z: number } {
  return stop.axis === 'x'
    ? { x: stop.shelterX + 2, z: stop.shelterZ }
    : { x: stop.shelterX, z: stop.shelterZ + 2 };
}

// ─────────────────────────────────────────────────────────────────────────
// Buildings — laid out in bands that avoid the rail corridor, every road
// and the lake. Verified by unit tests.
// ─────────────────────────────────────────────────────────────────────────

export const BLOCK_CONFIGS: BlockConfig[] = IS_SLONECZNE ? SLONECZNE.buildings : [
  // mid band — between the rail corridor and Aleja Południowa
  { x: -72, z: 6, w: 8, d: 5, h: 11, accent: COLORS.accent },
  { x: -58, z: 8, w: 9, d: 6, h: 13, accent: COLORS.accentPink },
  { x: -45, z: 4, w: 8, d: 5, h: 10, accent: COLORS.accentBlue },
  { x: -24, z: 2, w: 9, d: 5, h: 15, accent: COLORS.accent },
  { x: -8, z: 4, w: 10, d: 6, h: 12, accent: COLORS.accentPink },
  { x: 8, z: 8, w: 8, d: 5, h: 16, accent: COLORS.accentBlue },
  { x: 22, z: 14, w: 8, d: 5, h: 14, accent: COLORS.accent },
  { x: 58, z: 14, w: 8, d: 5, h: 11, accent: COLORS.accentBlue },
  // south band — between rail corridor and south road
  { x: -66, z: -30, w: 9, d: 5, h: 12, accent: COLORS.accentPink },
  { x: -48, z: -34, w: 8, d: 6, h: 10, accent: COLORS.accent },
  { x: -30, z: -28, w: 10, d: 6, h: 16, accent: COLORS.accentBlue },
  { x: -12, z: -32, w: 8, d: 5, h: 13, accent: COLORS.accentPink },
  { x: 6, z: -28, w: 9, d: 6, h: 11, accent: COLORS.accent },
  { x: 20, z: -34, w: 9, d: 6, h: 15, accent: COLORS.accentBlue },
  { x: 42, z: -28, w: 8, d: 5, h: 12, accent: COLORS.accentPink },
  { x: 60, z: -34, w: 9, d: 5, h: 14, accent: COLORS.accent },
  // deep south band — below the south road
  { x: -68, z: -64, w: 9, d: 6, h: 11, accent: COLORS.accentBlue },
  { x: -46, z: -70, w: 10, d: 6, h: 13, accent: COLORS.accent },
  { x: -22, z: -62, w: 8, d: 5, h: 17, accent: COLORS.accentPink },
  { x: 2, z: -68, w: 9, d: 6, h: 12, accent: COLORS.accentBlue },
  { x: 26, z: -62, w: 10, d: 6, h: 14, accent: COLORS.accent },
  { x: 50, z: -70, w: 9, d: 5, h: 11, accent: COLORS.accentPink },
  { x: 66, z: -60, w: 8, d: 5, h: 12, accent: COLORS.accentBlue },
  // between the avenues
  { x: -48, z: 32, w: 9, d: 6, h: 12, accent: COLORS.accent },
  { x: -26, z: 34, w: 8, d: 5, h: 10, accent: COLORS.accentPink },
  { x: -4, z: 32, w: 10, d: 6, h: 15, accent: COLORS.accentBlue },
  { x: 20, z: 34, w: 9, d: 5, h: 11, accent: COLORS.accent },
  { x: 38, z: 32, w: 8, d: 6, h: 13, accent: COLORS.accentPink },
  // north of Aleja Parkowa (around the lake park)
  { x: -70, z: 58, w: 8, d: 5, h: 10, accent: COLORS.accentBlue },
  { x: -14, z: 56, w: 9, d: 6, h: 12, accent: COLORS.accent },
  { x: 8, z: 60, w: 10, d: 6, h: 15, accent: COLORS.accentPink },
  { x: 30, z: 56, w: 8, d: 5, h: 11, accent: COLORS.accentBlue },
  { x: 48, z: 60, w: 9, d: 6, h: 13, accent: COLORS.accent },
  { x: 64, z: 56, w: 8, d: 5, h: 12, accent: COLORS.accentPink },
];

export interface BuildingEntrance {
  block: BlockConfig;
  doorX: number;
  doorZ: number;
  outsideX: number;
  outsideZ: number;
}

function nearestRoadPoint(x: number, z: number): { x: number; z: number } {
  let best = { x: 0, z: 0 };
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const road of ROAD_RECTS) {
    const px = THREE.MathUtils.clamp(x, road.minX, road.maxX);
    const pz = THREE.MathUtils.clamp(z, road.minZ, road.maxZ);
    const distance = Math.hypot(px - x, pz - z);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { x: Math.round(px), z: Math.round(pz) };
    }
  }
  return best;
}

export const BUILDING_ENTRANCES: BuildingEntrance[] = slonecznePrepared?.entrances ?? BLOCK_CONFIGS.map((block) => {
  const centerX = block.x + Math.floor(block.w / 2);
  const centerZ = block.z + Math.floor(block.d / 2);
  const road = nearestRoadPoint(centerX, centerZ);
  const dx = road.x - centerX;
  const dz = road.z - centerZ;
  if (Math.abs(dx) > Math.abs(dz)) {
    const side = Math.sign(dx) || 1;
    const doorX = side > 0 ? block.x + block.w - 1 : block.x;
    return { block, doorX, doorZ: centerZ, outsideX: doorX + side, outsideZ: centerZ };
  }
  const side = Math.sign(dz) || 1;
  const doorZ = side > 0 ? block.z + block.d - 1 : block.z;
  return { block, doorX: centerX, doorZ, outsideX: centerX, outsideZ: doorZ + side };
});

export const BUILDING_ACCESS_CELLS: Array<[number, number]> = (() => {
  if (slonecznePrepared) return slonecznePrepared.accessCells;
  const cells = new Map<string, [number, number]>();
  for (const entrance of BUILDING_ENTRANCES) {
    const road = nearestRoadPoint(entrance.outsideX, entrance.outsideZ);
    let x = entrance.outsideX;
    let z = entrance.outsideZ;
    cells.set(`${x},${z}`, [x, z]);
    while (x !== road.x) {
      x += Math.sign(road.x - x);
      cells.set(`${x},${z}`, [x, z]);
    }
    while (z !== road.z) {
      z += Math.sign(road.z - z);
      cells.set(`${x},${z}`, [x, z]);
    }
  }
  return [...cells.values()];
})();

const BUILDING_ACCESS_CELL_KEYS = new Set(
  BUILDING_ACCESS_CELLS.map(([x, z]) => `${x},${z}`)
);

export interface FenceSpec {
  x: number;
  z: number;
  length: number;
  alongX: boolean;
}

export interface BenchSpec {
  x: number;
  z: number;
  rotate: boolean;
}

/** Human-scale street bench dimensions in world metres. */
/**
 * Roof underside of a bus shelter, metres above the walking surface. The voxel
 * version put its roof slab at integer y = 3, which with the ground at -0.5 is
 * 4.00 m: taller than the bus it shelters (2.95 m) and 2.09x the waiting passenger
 * (1.915 m). A real shelter is 2.3-2.6 m.
 */
export const BUS_SHELTER_ROOF_Y = 2.28;
/**
 * The shelter members that more than one module has to agree about: the generator
 * builds them and the navigation collides with them. They did not agree -- a 0.16 m
 * post carried a 1.0 m collision box, which spent 1.7 m of the 4 m between the posts
 * and left four waiting figures nowhere to stand apart from each other. The roof's own
 * dimensions stay in the generator, which is the only place that draws it.
 */
export const BUS_SHELTER_POST_SIZE = 0.16;
export const BUS_SHELTER_SIGN_SIZE = 0.09;

/**
 * A three-seat street bench. Was 2.8 m long with a back reaching 1.17 m above the
 * pavement -- 1.46x the height of the passenger sitting on it, where a real bench is
 * about 0.95x. Length and back come down; the seat height was already right.
 */
export const BENCH_DIMENSIONS = {
  length: 1.7,
  depth: 0.58,
  seatHeight: 0.46,
  seatThickness: 0.14,
  backHeight: 0.42,
} as const;

export interface PropFootprint {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const KIOSK_SPECS = IS_SLONECZNE ? SLONECZNE.services.filter(s => s.kind === 'grocery') : [
  { x: -30, z: 16 },
  { x: 20, z: 53 },
];

export const PLAYGROUND = IS_SLONECZNE ? SLONECZNE.playground : { x: -12, z: 68 };

export const FENCE_SPECS: FenceSpec[] = IS_SLONECZNE
  ? SLONECZNE.gardens.map(g => ({ x: g.minX, z: g.maxZ, length: g.maxX - g.minX + 1, alongX: true }))
  : [
  { x: -62, z: 4, length: 14, alongX: true },
  { x: -50, z: -22, length: 12, alongX: true },
  { x: 40, z: 19, length: 8, alongX: true },
];

export const BENCH_SPECS: BenchSpec[] = IS_SLONECZNE ? SLONECZNE.benches : [
  { x: -52, z: 72, rotate: false },
  { x: -28, z: 74, rotate: true },
  { x: 4, z: 53, rotate: false },
  { x: -20, z: -40, rotate: false },
  { x: 30, z: -40, rotate: true },
  { x: 50, z: 20, rotate: false },
];

export const STATIC_PROP_FOOTPRINTS: PropFootprint[] = [
  ...(slonecznePrepared?.footprints ?? []),
  ...KIOSK_SPECS.map((kiosk, index) => ({
    id: `kiosk-${index}`,
    minX: kiosk.x - 1,
    maxX: kiosk.x + 4,
    minZ: kiosk.z - 1,
    maxZ: kiosk.z + 3,
  })),
  {
    id: 'playground',
    minX: PLAYGROUND.x - 4,
    maxX: PLAYGROUND.x + 2,
    minZ: PLAYGROUND.z - 2,
    maxZ: PLAYGROUND.z + 2,
  },
  ...FENCE_SPECS.map((fence, index) => ({
    id: `fence-${index}`,
    minX: fence.x,
    maxX: fence.x + (fence.alongX ? fence.length - 1 : 0),
    minZ: fence.z,
    maxZ: fence.z + (fence.alongX ? 0 : fence.length - 1),
  })),
  ...BENCH_SPECS.map((bench, index) => ({
    id: `bench-${index}`,
    minX: bench.x - 1,
    maxX: bench.x + (bench.rotate ? 0 : 1),
    minZ: bench.z - 1,
    maxZ: bench.z + (bench.rotate ? 1 : 0),
  })),
];

// ─────────────────────────────────────────────────────────────────────────
// Procedural tree / lamp placement (deterministic, collision-checked)
// ─────────────────────────────────────────────────────────────────────────

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function distancePointToBlock(px: number, pz: number, block: BlockConfig): number {
  const minX = block.x;
  const maxX = block.x + block.w - 1;
  const minZ = block.z;
  const maxZ = block.z + block.d - 1;
  const dx = Math.max(minX - px, 0, px - maxX);
  const dz = Math.max(minZ - pz, 0, pz - maxZ);
  return Math.hypot(dx, dz);
}

const ROUTE_ALL_SAMPLES: THREE.Vector3[] = (() => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= 400; i++) {
    out.push(TRAIN_ROUTE_CURVE.getPointAt(i / 400));
  }
  return out;
})();

const ROUTE_GROUND_SAMPLES: THREE.Vector3[] = ROUTE_ALL_SAMPLES.filter((p) => p.y < 2.5);

/** Horizontal distance to the nearest ground-level piece of track. */
export function distanceToGroundRail(x: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (const p of ROUTE_GROUND_SAMPLES) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Horizontal distance to ANY piece of track (including the viaduct) — tall
 * props like trees must respect this one, otherwise their crowns poke into
 * the elevated deck.
 */
export function distanceToAnyRail(x: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (const p of ROUTE_ALL_SAMPLES) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best) best = d;
  }
  return best;
}

function nearRoad(x: number, z: number, margin: number): boolean {
  for (const r of ROAD_RECTS) {
    if (
      x >= r.minX - margin &&
      x <= r.maxX + margin &&
      z >= r.minZ - margin &&
      z <= r.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

function insideLake(x: number, z: number, margin: number): boolean {
  const nx = (x - LAKE.x) / (LAKE.radiusX + margin);
  const nz = (z - LAKE.z) / (LAKE.radiusZ + margin);
  return nx * nx + nz * nz <= 1;
}

export function distancePointToFootprint(px: number, pz: number, footprint: PropFootprint): number {
  const dx = Math.max(footprint.minX - px, 0, px - footprint.maxX);
  const dz = Math.max(footprint.minZ - pz, 0, pz - footprint.maxZ);
  return Math.hypot(dx, dz);
}

export interface LampSpec {
  x: number;
  z: number;
  /** Direction the lamp arm points (toward the road). */
  dz: number;
}

const SAFE_LAMP_SPECS: LampSpec[] = (() => {
  if (slonecznePrepared) return slonecznePrepared.lamps;
  const specs: LampSpec[] = [];
  for (let x = -56; x <= 60; x += 20) specs.push({ x, z: 20, dz: 1 });
  for (let x = -46; x <= 50; x += 20) specs.push({ x, z: 52, dz: -1 });
  for (let x = -60; x <= 60; x += 24) specs.push({ x, z: -52, dz: 1 });
  specs.push({ x: -58, z: 66, dz: 1 }, { x: -22, z: 72, dz: -1 });
  specs.push({ x: -50, z: -1, dz: -1 }, { x: -40, z: -1, dz: -1 });
  return specs.filter(
    (spec) =>
      !isOnRoad(spec.x, spec.z) &&
      distanceToGroundRail(spec.x, spec.z) >= 5 &&
      !insideLake(spec.x, spec.z, 2)
  );
})();

function isPlaceableProp(x: number, z: number, railClearance: number): boolean {
  if (Math.abs(x) > WORLD_HALF_SIZE - 3 || Math.abs(z) > WORLD_HALF_SIZE - 3) return false;
  // Tunnel approach corridor (incl. grassy embankment skirts)
  const railZ = IS_SLONECZNE ? SLONECZNE.railZ : 0;
  if (Math.abs(z - railZ) < TUNNEL_WIDTH + 9 && Math.abs(x) > WORLD_HALF_SIZE - TUNNEL_LENGTH - 4) return false;
  if (IS_SLONECZNE && z < SLONECZNE.meadow.maxZ) return false;
  if (nearRoad(x, z, 2)) return false;
  if (insideLake(x, z, 3)) return false;
  // Trees are tall — keep them clear of the ELEVATED track too.
  if (distanceToAnyRail(x, z) < railClearance) return false;
  for (const block of BLOCK_CONFIGS) {
    if (distancePointToBlock(x, z, block) < 3) return false;
  }
  for (const stop of ALL_BUS_STOPS) {
    const c = busShelterCenter(stop);
    if (Math.hypot(x - c.x, z - c.z) < 8) return false;
  }
  for (const footprint of STATIC_PROP_FOOTPRINTS) {
    if (distancePointToFootprint(x, z, footprint) < 3.5) return false;
  }
  for (const lamp of SAFE_LAMP_SPECS) {
    if (Math.hypot(x - lamp.x, z - lamp.z) < 5) return false;
  }
  return true;
}

export const WORLD_LAYOUT_SEED = IS_SLONECZNE ? SLONECZNE.seed : 20260610;

export const TREE_POSITIONS: Array<[number, number]> = (() => {
  const rng = mulberry32(WORLD_LAYOUT_SEED);
  const out: Array<[number, number]> = [];
  let attempts = 0;
  while (out.length < (IS_SLONECZNE ? 110 : 46) && attempts < (IS_SLONECZNE ? 12000 : 4000)) {
    attempts++;
    const x = Math.round((rng() * 2 - 1) * (WORLD_HALF_SIZE - 6));
    const z = Math.round((rng() * 2 - 1) * (WORLD_HALF_SIZE - 6));
    if (!isPlaceableProp(x, z, 10)) continue;
    if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 7)) continue;
    out.push([x, z]);
  }
  return out;
})();

export const LAMP_SPECS: LampSpec[] = SAFE_LAMP_SPECS;

export const LAMP_POSITIONS: Array<[number, number]> = LAMP_SPECS.map((s) => [s.x, s.z]);

export const RAIL_SIGNAL_POSITIONS: Array<[number, number, boolean]> = IS_SLONECZNE ? [
  [-60, 130, true], [65, 130, true],
] : [
  [-56, 2, true],
  [-30, -19, false],
  [62, 12, true],
];

// ─────────────────────────────────────────────────────────────────────────
// Story actors — anchor points exported so the layout tests can verify they
// never collide with roads, rails, buildings or the lake.
// ─────────────────────────────────────────────────────────────────────────

/** Cow meadow just east of the lake shore. */
export const COW_MEADOW = IS_SLONECZNE ? SLONECZNE.cow : { x: LAKE.x + LAKE.radiusX + 5, z: LAKE.z - 7, wanderRadius: 2.4 };

/**
 * Open, naturally humid parts of the diorama where a receding rain curtain
 * can remain lit after the wider storm has moved on. These are atmospheric
 * source volumes, not fixed "ends" of a rainbow; the observer/Sun geometry
 * still decides where the bow appears to touch the landscape.
 */
export const RAINBOW_MOISTURE_ZONES = [
  {
    id: 'lake',
    x: LAKE.x,
    z: LAKE.z,
    baseY: -0.35,
    jitterX: LAKE.radiusX * 0.8,
    jitterZ: LAKE.radiusZ * 0.8,
  },
  {
    id: 'lakeside-meadow',
    x: COW_MEADOW.x,
    z: COW_MEADOW.z,
    baseY: 0,
    jitterX: 8,
    jitterZ: 7,
  },
  {
    id: 'north-park',
    x: PLAYGROUND.x - 8,
    z: PLAYGROUND.z - 8,
    baseY: 0,
    jitterX: 10,
    jitterZ: 8,
  },
] as const;

/** Fisherman's stool — right at the water line on the west shore. */
export const FISHERMAN_SPOT = IS_SLONECZNE ? SLONECZNE.fisherman : { x: -55.6, z: 59.6, facingLake: true };

/** Fisherman's flat — door of the block just west of the lake. */
export const FISHERMAN_HOME = IS_SLONECZNE ? SLONECZNE.fishermanHome : { x: -62, z: 60 };

/** The main kiosk — also the target of occasional alien "shopping" raids. */
export const KIOSK_MAIN = IS_SLONECZNE ? { x: 70, z: 83 } : { x: -30, z: 16 };

/**
 * Where the goods crate stands, and where the saucer hovers to lift it.
 *
 * In front of the shop, clear of it. The beam used to come down on the middle of the roof
 * while the crate rested beside the west wall -- and the lift *teleported* the crate under
 * the roof to the hover point before raising it, so it rose through the building. That was
 * invisible enough in a voxel box with a flat lid; it is not something to keep.
 *
 * The shopfront faces -z, so this is on the grass in front of it, and far enough out that
 * the *beam* clears the building and not merely the crate: the cone is still two metres
 * across at roof height, so two metres of margin would have drawn it through the hood.
 *
 * It is also off to the side of the entrance rather than square in front of the windows.
 * Dead centre cleared the beam perfectly well and stood a crate in front of the display
 * for the twenty-three hours a day when nothing is being stolen.
 */
export const KIOSK_RAID = { x: KIOSK_MAIN.x + 4.6, z: KIOSK_MAIN.z - 3.4 } as const;

/** Dog's yard — it chases the postman when he cycles past. */
export const DOG_HOME = IS_SLONECZNE ? SLONECZNE.dog : { x: 24, z: -43 };

/**
 * Postman's morning loop — rides the outer edges of the south road (the
 * 4-voxel-wide asphalt gives the curve room to round the corners without
 * ever leaving the pavement). Parked cars occupy the middle lanes.
 */
export const POSTMAN_ROUTE_POINTS: THREE.Vector3[] = IS_SLONECZNE
  ? SLONECZNE.postmanRoute.map(([x, z]) => new THREE.Vector3(x, 0, z))
  : [
  new THREE.Vector3(-58, 0, -46),
  new THREE.Vector3(-20, 0, -46),
  new THREE.Vector3(20, 0, -46),
  new THREE.Vector3(58, 0, -46),
  new THREE.Vector3(62, 0, -48),
  new THREE.Vector3(58, 0, -50),
  new THREE.Vector3(20, 0, -50),
  new THREE.Vector3(-20, 0, -50),
  new THREE.Vector3(-58, 0, -50),
  new THREE.Vector3(-62, 0, -48),
];

export const POSTMAN_ROUTE_CURVE = new THREE.CatmullRomCurve3(
  POSTMAN_ROUTE_POINTS,
  true,
  'centripetal',
  0.5
);

/** Mail stops along the postman loop (he pauses to deliver). */
export const MAIL_STOPS: Array<[number, number]> = IS_SLONECZNE ? SLONECZNE.mailStops.map(([x, z]) => [x, z]) : [
  [-18, -50],
  [6, -50],
  [30, -50],
];

// ─────────────────────────────────────────────────────────────────────────
// Helpers shared with tests
// ─────────────────────────────────────────────────────────────────────────

export function threeColorFromHex(color: ColorHex): THREE.Color {
  return new THREE.Color(color);
}

export function sampleRoutePoints(points: THREE.Vector3[], sampleCount: number): THREE.Vector3[] {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  const samples: THREE.Vector3[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    samples.push(curve.getPointAt(i / sampleCount));
  }
  return samples;
}

export function getTunnelBounds(): Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> {
  const railZ = IS_SLONECZNE ? SLONECZNE.railZ : 0;
  return [
    {
      minX: -WORLD_HALF_SIZE,
      maxX: -WORLD_HALF_SIZE + TUNNEL_LENGTH - 1,
      minZ: railZ - TUNNEL_WIDTH,
      maxZ: railZ + TUNNEL_WIDTH,
    },
    {
      minX: WORLD_HALF_SIZE - TUNNEL_LENGTH + 1,
      maxX: WORLD_HALF_SIZE,
      minZ: railZ - TUNNEL_WIDTH,
      maxZ: railZ + TUNNEL_WIDTH,
    },
  ];
}
