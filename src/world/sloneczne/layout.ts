import { prepareSloneczne } from './prepare';
/** B3 in metres: north +Z, east +X. Pure district data; no browser or renderer. */
export interface SloneczneRect { minX: number; maxX: number; minZ: number; maxZ: number }
export interface SloneczneWing {
  id: string; groupId: string; x: number; z: number; w: number; d: number; h: number;
  accent: number; entranceSide?: '+x' | '-x' | '+z' | '-z';
  entranceAlong?: number; entryLabel?: string;
}
export interface SloneczneService {
  id: string; label: string; kind: 'school' | 'clinic' | 'bakery' | 'greengrocer' | 'night' | 'grocery' | 'inner';
  x: number; z: number; w: number; d: number; h: number;
}
export type GroundPoint = readonly [number, number];
const yellow = 0xd9b554;
const wing = (group: string, part: string, x: number, z: number, w: number, d: number, h: number,
  extra: Partial<SloneczneWing> = {}): SloneczneWing => ({
  id: `sloneczne/building-${group}/wing-${part}`, groupId: `sloneczne/building-${group}`,
  x, z, w, d, h: Math.round(h * 1.5 / 3) * 3, accent: yellow, ...extra,
});

const buildings: SloneczneWing[] = [
  wing('01', 'a', -100, 55, 55, 10, 15),
  wing('01', 'b', -55, 37, 10, 18, 15),
  wing('02', 'a', 20, 22, 10, 48, 18),
  wing('02', 'b', 30, 22, 33, 10, 18),
  wing('03', 'a', -98, -20, 10, 45, 15),
  wing('03', 'b', -88, -20, 30, 10, 15),
  wing('04', 'a', 33, -35, 40, 10, 15),
  wing('04', 'b', 63, -58, 10, 23, 15),
  // Five separate straight buildings, not detached-house substitutes.
  wing('05', 'a', -35, 65, 18, 10, 12),
  wing('06', 'a', -36, 37, 22, 10, 15),
  wing('07', 'a', -52, -2, 34, 10, 15),
  wing('08', 'a', 48, 52, 24, 10, 12),
  wing('09', 'a', 18, -53, 30, 10, 15),
  // Butt joints: x+w/z+d is the next wing's first voxel centre. No volume overlap.
  wing('21', 'a', -135, -95, 40, 10, 18, { entranceSide: '+z' }),
  wing('21', 'b', -95, -95, 10, 25, 18, { entranceSide: '-x' }),
  wing('21', 'c', -85, -80, 40, 10, 18, { entranceSide: '+z' }),
  wing('21', 'd', -45, -100, 10, 30, 18, { entranceSide: '+x' }),
  wing('21', 'e', -35, -100, 20, 10, 18, { entranceSide: '+z', entryLabel: '21F' }),
];

const rect = (minX: number, maxX: number, minZ: number, maxZ: number): SloneczneRect => ({ minX, maxX, minZ, maxZ });
const roads: SloneczneRect[] = [
  rect(-180, 180, 99, 107), // Słoneczna: two opposing lanes and portal approaches.
  rect(-35, 10, 90, 109), // rounded junction approach, inside the existing street junction
  rect(-5, 5, -65, 103), // estate spine
  rect(-150, 80, 77, 81),
  rect(-118, 5, 29, 35),
  rect(-118, 5, -41, -35),
  rect(5, 82, -21, -15),
  rect(5, 15, 37, 43),
  rect(64, 82, 23, 29),
  rect(20, 24, -64, -55),
  rect(-145, 5, -61, -55),
  rect(-118, -112, -61, 83),
  rect(76, 82, -65, 83),
  rect(-5, 72, -72, -61), // loop approach: separate outbound/return lanes
  rect(-5, 16, -65, -50), // broad corner apron for the bus's complete swept footprint
  rect(-127, -121, -83, -55), // 21's estate-facing access, never behind it
  rect(-16, -5, 0, 5), // access to straight building 07
  rect(-112, -103, 68, 72), rect(-112, -101, -5, 0),
  rect(-73, -67, -55, -46), rect(5, 14, 45, 51),
  rect(73, 79, 38, 42), rect(45, 49, -15, -12),
];
// The ring is a union of short road rectangles, not asphalt across its green centre.
for (let i = 0; i < 40; i++) {
  const angle = i * Math.PI * 2 / 40;
  const x = 70 + 18 * Math.cos(angle);
  const z = -85 + 18 * Math.sin(angle);
  roads.push(rect(x - 4, x + 4, z - 4, z + 4));
}

const services: SloneczneService[] = [
  { id: 'sloneczne/school', label: 'SZKOŁA', kind: 'school', x: -150, z: 39, w: 29, d: 23, h: 7 },
  { id: 'sloneczne/clinic', label: 'PRZYCHODNIA', kind: 'clinic', x: 15, z: 85, w: 15, d: 9, h: 4 },
  { id: 'sloneczne/bakery', label: 'PIEKARNIA', kind: 'bakery', x: 34, z: 85, w: 10, d: 9, h: 4 },
  { id: 'sloneczne/greengrocer', label: 'WARZYWNIAK', kind: 'greengrocer', x: 48, z: 85, w: 10, d: 9, h: 4 },
  { id: 'sloneczne/night', label: 'NOCNY', kind: 'night', x: 61, z: 85, w: 6, d: 8, h: 4 },
  { id: 'sloneczne/grocery', label: 'SPOŻYWCZY 06–23', kind: 'grocery', x: 70, z: 83, w: 6, d: 5, h: 3 },
  { id: 'sloneczne/shop-inner', label: 'SKLEPIK OSIEDLOWY', kind: 'inner', x: -27, z: -30, w: 5, d: 5, h: 3 },
];

// Both curves close only beyond the western/eastern road portals, out of view.
const localBus: GroundPoint[] = [
  [-175, 101], [-145, 101], [-45, 101], [-18, 101], [-6, 96], [-2, 86],
  [-2, 50], [-2, 0], [-2, -43], [-1, -57], [5, -65], [20, -68], [50, -68],
  [70, -67], [83, -73], [88, -85], [83, -97], [70, -103], [57, -97], [52, -85],
  [57, -73], [50, -64], [25, -64], [12, -62], [4, -54], [2, -40], [2, 0],
  [2, 50], [2, 86], [-2, 97], [-14, 105], [-45, 105], [-145, 105], [-175, 105],
];
const throughBus: GroundPoint[] = [
  [-175, 101], [-120, 101], [-30, 101], [40, 101], [120, 101], [175, 101],
  [180, 103], [175, 105], [120, 105], [30, 105], [-40, 105], [-120, 105], [-175, 105], [-180, 103],
];

export const SLONECZNE = {
  /** Keep S-only preparation with this independently cached district module. */
  prepare: prepareSloneczne,
  id: 'sloneczne', version: 1, seed: 20261028, worldHalfSize: 160,
  north: '+z', east: '+x', buildings, roads, services,
  railZ: 125, railEndpoints: [[-159, 125], [159, 125]] as GroundPoint[],
  railPorts: [{ id: 'sloneczne/rail-west', x: -160, z: 125, direction: -1 }, { id: 'sloneczne/rail-east', x: 160, z: 125, direction: 1 }],
  roadPorts: [{ id: 'sloneczne/road-west', x: -160, z: 103, direction: -1, futureTarget: null }, { id: 'sloneczne/road-east', x: 160, z: 103, direction: 1, futureTarget: 'warszawska' }],
  station: { id: 'sloneczne/station', label: 'Słoneczne', x: -15, z: 125 },
  lake: { x: 110, z: 10, radiusX: 25, radiusZ: 40 },
  meadow: { minZ: -160, maxZ: -110 },
  cow: { x: 65, z: -137, wanderRadius: 4 },
  loop: { x: 70, z: -85, radius: 18 },
  chimney: { x: 135, z: -78, height: 36 },
  rtv: { x: 114, z: -78, height: 42 },
  crosswalk: { minX: -5, maxX: 5, minZ: 72, maxZ: 75, stripes: 7 },
  northCrosswalk: { minX: -20, maxX: -10, minZ: 99, maxZ: 107, stripes: 7 },
  forecourt: rect(69, 77, 79, 82),
  playground: { x: 30, z: -10 },
  benches: [
    { x: 81, z: 8, rotate: true }, { x: 108, z: -34, rotate: false },
    { x: -32, z: -25, rotate: false }, { x: 25, z: -5, rotate: false },
    { x: 101, z: 54, rotate: false }, { x: -63, z: -64, rotate: false },
  ],
  schoolCourt: rect(-150, -121, 18, 36),
  localBus, throughBus,
  stops: [
    { id: 'sloneczne/stop-p1', label: 'P1 · Słoneczne', x: -2, z: 43, shelterX: -10, shelterZ: 41, axis: 'z' as const, benchSign: 1 as const },
    { id: 'sloneczne/stop-p2', label: 'P2 · Sklepik', x: -2, z: -29, shelterX: -10, shelterZ: -31, axis: 'z' as const, benchSign: 1 as const },
    { id: 'sloneczne/stop-p3', label: 'P3 · Pętla', x: 35, z: -64, shelterX: 32, shelterZ: -59, axis: 'x' as const, benchSign: -1 as const },
  ],
  throughStop: { id: 'sloneczne/stop-p0', label: 'P0 · Słoneczna', x: 17, z: 101, shelterX: 14, shelterZ: 96, axis: 'x' as const, benchSign: 1 as const },
  parking: [rect(-110, -103, 65, 75), rect(-110, -103, -17, 10), rect(-81, -57, -53, -46), rect(11, 18, 38, 61), rect(62, 73, 35, 45), rect(36, 54, -12, -4)],
  gardens: [rect(-128, -104, -83, -77), rect(-81, -56, -69, -64), rect(-33, -17, -89, -82)],
  pedestrian: [rect(-20, -10, 108, 122), rect(-20, 20, 94, 98), rect(-30, -5, -34, -26)],
  fisherman: { x: 84.4, z: 6, facingLake: true },
  fishermanHome: { x: 63, z: 26 },
  dog: { x: -108, z: -49 },
  mailStops: [[-105, -58], [-28, -58], [2, 28]] as GroundPoint[],
  postmanRoute: [
    [-140, -57], [-100, -57], [-30, -57], [-4, -54], [-3, 20], [-5, 31],
    [-35, 33], [-90, 33], [-114, 30], [-114, -20], [-114, -39], [-139, -55],
  ] as GroundPoint[],
};

export function containsPoint(rectangle: SloneczneRect, x: number, z: number): boolean {
  return x >= rectangle.minX && x <= rectangle.maxX && z >= rectangle.minZ && z <= rectangle.maxZ;
}
export function isSloneczneRoad(x: number, z: number): boolean {
  return roads.some(r => containsPoint(r, x, z));
}
export function wingContains(wing: SloneczneWing, x: number, z: number): boolean {
  return x >= wing.x - 0.5 && x <= wing.x + wing.w - 0.5 && z >= wing.z - 0.5 && z <= wing.z + wing.d - 0.5;
}
/** Stable local seed: adding/reordering another object cannot consume this object's RNG. */
export function sloneczneSeed(id: string): number {
  let hash = SLONECZNE.seed >>> 0;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619) >>> 0;
  return hash;
}
