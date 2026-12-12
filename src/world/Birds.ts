import * as THREE from 'three';
import {
  BLOCK_CONFIGS,
  COLORS,
  LAKE,
  WORLD_HALF_SIZE,
  type BlockConfig,
} from './WorldLayout';
import { mergeStaticMeshes } from '../performance/mergeStaticMeshes';
import { fallbackRandom, type RandomSource } from '../core/Random';
import { advanceFoldedness, applyWingFold, foldednessTarget, wingFoldPose } from './WingFold';
import type { Radians } from '../units';

/**
 * Seagulls with believable flight: they steer smoothly toward wandering
 * targets (with a bias toward the lake), bank into turns, and alternate
 * between flapping bursts and long glides — instead of orbiting on rails
 * with constant wing-flapping.
 */

const GULL_COUNT = 11;

export interface BirdsDomain {
  bounds:{minX:number;maxX:number;minZ:number;maxZ:number};
  lake:{x:number;z:number;radiusX:number;radiusZ:number;shoreY?:number};
}
export interface GullVisualPose {
  elapsed:number;phase:number;wingMode:'flap'|'glide';foldedness:number;roosting:boolean;
}
/** Custom model owns its resources and optional disposer; controller owns movement. */
export interface GullVisual {
  group:THREE.Group;leftWing:THREE.Group;rightWing:THREE.Group;
  seat?:number;
  applyPose?:(pose:GullVisualPose)=>void;
  dispose?:()=>void;
}
export interface BirdsOptions {domain?:BirdsDomain;createModel?:()=>GullVisual}
const DEFAULT_BIRDS_DOMAIN:BirdsDomain={bounds:{minX:-WORLD_HALF_SIZE,maxX:WORLD_HALF_SIZE,minZ:-WORLD_HALF_SIZE,maxZ:WORLD_HALF_SIZE},lake:LAKE};

/**
 * A roof a gull can stand on and must fly over, whatever city drew it.
 *
 * Gulls read their roofs from `BLOCK_CONFIGS`, the voxel world's blocks -- while the city that
 * ships is the hybrid one, with other buildings on the same plots: roosting gulls hung up to
 * 3.3 m over walkup and slab roofs, one sat half a metre inside a slab, and the three point
 * towers (27.5 m with a 2.8 m machine room) stood where the gulls' flight floor was 18 m.
 * The city that is drawn hands its roofs over with `Birds.setRoofs`; the voxel blocks are only
 * the default until it does.
 */
export interface GullRoof {
  /** Footprint, world metres. */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Height of the surface a gull stands on at a point of the footprint: slope, ridge, deck. */
  surfaceAt(x: number, z: number): number;
  /** The highest solid point, for flight clearance -- a ridge, a machine room. */
  peak: number;
  /** What stands on the roof and must not have a gull inside it: stair houses, machine rooms. */
  obstacles?: readonly { minX: number; maxX: number; minZ: number; maxZ: number }[];
}

/**
 * Something too tall to climb over, that a gull must fly round: the chimney, the RTV tower.
 *
 * Not a roof. A stack or a mast is no roost, and a clearance floor round one at a 2.2 m/s climb
 * would be a lurch that still hits it -- so these never raise the flight floor. They only close
 * a course, and the gull picks another.
 */
export interface GullMast {
  x: number;
  z: number;
  /** The widest it gets at the heights gulls fly, metres. */
  radius: number;
  top: number;
}

/** Clear of every obstacle on the roof, with room for a gull's body round the point. */
function perchIsClear(roof: GullRoof, x: number, z: number): boolean {
  const margin = 0.45;
  for (const box of roof.obstacles ?? []) {
    if (x > box.minX - margin && x < box.maxX + margin && z > box.minZ - margin && z < box.maxZ + margin) {
      return false;
    }
  }
  return true;
}

/**
 * A perch on this roof: the preferred point if it is clear, otherwise one of the roof's clear
 * points picked by the seed -- deterministic, so a gull goes back to the same spot.
 *
 * A grid rather than a run of random tries: a point tower's deck is mostly machine room and
 * stair house, and twelve tries still left one gull in fifty inside a wall.
 */
function perchOn(roof: GullRoof, x: number, z: number, seed: number, out: THREE.Vector3): THREE.Vector3 {
  if (perchIsClear(roof, x, z)) return out.set(x, 0, z);
  const insetX = Math.min(.6,(roof.maxX-roof.minX)/2);
  const insetZ = Math.min(.6,(roof.maxZ-roof.minZ)/2);
  const cells = 9;
  let clear = 0;
  const pick = (index: number | null): boolean => {
    let n = 0;
    for (let i = 0; i < cells; i++) {
      for (let j = 0; j < cells; j++) {
        const px = THREE.MathUtils.lerp(roof.minX + insetX, roof.maxX - insetX, i / (cells - 1));
        const pz = THREE.MathUtils.lerp(roof.minZ + insetZ, roof.maxZ - insetZ, j / (cells - 1));
        if (!perchIsClear(roof, px, pz)) continue;
        if (index === n) {
          out.set(px, 0, pz);
          return true;
        }
        n += 1;
      }
    }
    clear = n;
    return false;
  };
  pick(null);
  if (clear === 0) return out.set(x, 0, z);
  pick(Math.floor(deterministicUnit(seed) * clear));
  return out;
}

/** The voxel world's blocks as roofs: flat, the top of the highest voxel layer. */
export function voxelRoofs(blocks: readonly BlockConfig[] = BLOCK_CONFIGS): GullRoof[] {
  return blocks.map((block) => {
    // Layers 0..h-1 are centred on whole metres, so the top face is at h - 0.5.
    const top = block.h - 0.5;
    return {
      minX: block.x,
      maxX: block.x + block.w - 1,
      minZ: block.z,
      maxZ: block.z + block.d - 1,
      surfaceAt: () => top,
      peak: top,
    };
  });
}

const VOXEL_ROOFS = voxelRoofs();
/** Scratch for `Birds.retarget`, so a new target allocates nothing. */
const retargetScratch = new THREE.Vector3();

/** The gull body: a sphere of this radius, squashed vertically by this much. */
const GULL_BODY_RADIUS = 0.34;
const GULL_BODY_SCALE_Y = 0.78;
/**
 * How far above the roof a sitting gull's origin is, at unit scale: the underside of its body.
 * It sat at a fixed 0.55 over the top, which was the height a voxel block's `h` put the roof
 * at rather than where the roof is -- a metre in the air over the voxel city.
 */
export const GULL_SEAT = GULL_BODY_RADIUS * GULL_BODY_SCALE_Y;
const MIN_ALTITUDE = 13;
const MAX_ALTITUDE = 27;
const BUILDING_AVOIDANCE_BUFFER = 3;
const MAX_TURN_RATE = 0.65; // rad/s
const CLIMB_RATE = 2.2; // m/s
export const ECLIPSE_ROOST_COVERAGE = 0.85;
export const ECLIPSE_TAKE_OFF_COVERAGE = 0.65;

/**
 * How close to its roost a gull has to be before it lets go of the local ceiling and comes
 * down to the roof's own height.
 *
 * It is *not* when the wings start to fold, though it used to be, on the grounds that these
 * were one event. They are not: the last 6 m are flown, and the rig's own landing law floors
 * at 0.7 m/s, so they take about 4.2 s. A gull with 6 m to go is on final approach, wings
 * out. See `WingFold.foldednessTarget`.
 */
const LANDING_APPROACH_DISTANCE = 6;

/** How far above its roof a gull climbs before it stops taking off and starts flying. */
const TAKE_OFF_CLEARANCE = 5.5;

/** The dihedral a settled gull holds -- a hint of a V -- as the right wing's `rotation.z`. */
export const ROOST_DIHEDRAL = 0.05 as Radians;

type WingMode = 'flap' | 'glide';
type LifeMode = 'fly' | 'toRoost' | 'roost' | 'takeOff';
type RoostReason = 'night' | 'eclipse' | null;
export type EclipseCoverageDirection = 'increasing' | 'decreasing';

/**
 * Eclipse roost hysteresis. A gull commits only on the incoming phase and
 * remains committed through totality until daylight has clearly returned.
 */
export function eclipseRoostRequested(
  wasRequested: boolean,
  coverage: number,
  direction: EclipseCoverageDirection
): boolean {
  if (!Number.isFinite(coverage)) return wasRequested;
  if (direction === 'increasing' && coverage >= ECLIPSE_ROOST_COVERAGE) return true;
  if (direction === 'decreasing' && coverage <= ECLIPSE_TAKE_OFF_COVERAGE) return false;
  return wasRequested;
}

/**
 * Which way the eclipse is going, as the roost latch needs to hear it.
 *
 * An eclipse that is not running is on its way out, whatever its progress reads. Reading the
 * direction off progress alone kept the latch shut after a rewind: starting the tour in the
 * middle of totality seeks the timeline to zero, coverage 0 at progress 0 reads as the
 * *incoming* phase, and every gull stayed on its eclipse roof through the night, the dawn and
 * the days after, until some later eclipse happened to release it.
 */
export function eclipseDirectionFor(active: boolean, progress: number): EclipseCoverageDirection {
  return active && progress < 0.5 ? 'increasing' : 'decreasing';
}

const GULL_GEOMETRIES = {
  body: new THREE.SphereGeometry(GULL_BODY_RADIUS, 8, 6),
  belly: new THREE.SphereGeometry(0.24, 8, 6),
  beak: new THREE.ConeGeometry(0.08, 0.24, 4),
  wing: new THREE.BoxGeometry(0.62, 0.08, 0.2),
};

const GULL_MATERIALS = {
  body: new THREE.MeshStandardMaterial({ color: 0xf2ead5, roughness: 0.68 }),
  belly: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
  wing: new THREE.MeshStandardMaterial({ color: 0xd9d0bb, roughness: 0.76 }),
  beak: new THREE.MeshStandardMaterial({ color: COLORS.carYellow, roughness: 0.65 }),
};

interface Gull {
  visual?:GullVisual;
  visualPose?:GullVisualPose;
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  position: THREE.Vector3;
  heading: number;
  speed: number;
  target: THREE.Vector3;
  altitudeTarget: number;
  wingMode: WingMode;
  modeTimeLeft: number;
  bank: number;
  phase: number;
  lifeMode: LifeMode;
  roostReason: RoostReason;
  nightRoost: THREE.Vector3;
  activeRoost: THREE.Vector3;
  /** This bird's own `GULL_SEAT`: its scale varies, and so does how high its belly is. */
  seat: number;
  /** A detour being held: the heading, and when to ask the direct course again. */
  steer: { heading: number; until: number } | null;
  /** The side it last went round an obstacle, +1 or -1: tried first next time. */
  avoidSide: number;
  takeOffClearanceY: number;
  /** 0 spread, 1 folded against the flank. Continuous: see `WingFold.ts`. */
  foldedness: number;
}

/**
 * The pose of a settled gull, and the only place it is written.
 *
 * There used to be two copies of this, identical literals in two branches -- and the second
 * was already dead, because the frame that landed a gull went on to overwrite it with the
 * flight pose four lines later. One term now, called from both places, and the caller that
 * used to be clobbered no longer is.
 */
function applyRoostWingPose(gull: Gull): void {
  if(gull.visual?.applyPose)return;
  gull.leftWing.rotation.z = -ROOST_DIHEDRAL;
  gull.rightWing.rotation.z = ROOST_DIHEDRAL;
  applyWingFold(gull.leftWing, gull.rightWing, wingFoldPose(gull.foldedness));
}

/**
 * Leaves a roost for open flight: the one take-off, and the only way into `takeOff`.
 *
 * NOT the only way off a perch, and the difference is worth knowing. A gull that is already
 * roosting can also be sent straight to `toRoost` -- when an eclipse begins while it sleeps,
 * and when night falls on one that roosted for the eclipse. Those are transfers from one roof
 * to another, not take-offs, and they leave the perch with the wings still mostly shut
 * (measured: 0.82 folded on the first frame). That is fine rather than a defect, because
 * `openness` scales thrust and climb: a bird 82 per cent folded pushes off at 18 per cent and
 * is airborne properly by the time it has opened. What it is not is a take-off, and an earlier
 * draft of this comment claimed it could not happen.
 *
 * Both exits used to be written out longhand, except that the dawn one was not written at all
 * -- it set `lifeMode = 'fly'` and let the flight branch have the bird at full cruise speed on
 * the very next frame with its wings still shut. Dawn is the commonest exit by far, so the
 * half of the request that is "rozwijają je do lotu, jak startują" -- they open them for
 * flight, as they take off -- was the half that almost never happened. One function now, so
 * the take-off cannot be missing from a path again: climb to clearance, on a heading straight
 * ahead, and (see `update`) push off only as hard as the wings are open.
 */
function beginTakeOff(gull: Gull): void {
  gull.roostReason = null;
  gull.lifeMode = 'takeOff';
  gull.takeOffClearanceY = Math.max(MIN_ALTITUDE, gull.activeRoost.y + TAKE_OFF_CLEARANCE);
  gull.altitudeTarget = gull.takeOffClearanceY;
  gull.target.set(
    gull.position.x + Math.sin(gull.heading) * 8,
    0,
    gull.position.z + Math.cos(gull.heading) * 8
  );
}

/**
 * A cruising gull predicts its own track 1.5 m at a time, this many steps: 48 m ahead. Steps of
 * 3 m integrated the turn in half-second pieces and put the predicted track a metre or two off
 * the flown one on a bend -- enough to cut the corner of a tower it had just flown round.
 */
const LOOKAHEAD_STEP = 1.5;
const LOOKAHEAD_STEPS = 32;
/** How far outside a footprint a predicted point still counts as over it, metres. */
const FOOTPRINT_MARGIN = 2.5;
/** How much a course may still be short of its clearance and count as flyable, metres. */
const COURSE_SLACK = 0.3;
/**
 * How short a detour already being flown may fall before it is given up, metres. Looser than
 * choosing one: re-predicted from half a second further on, a detour that cleared by a margin
 * read as grazing it, was dropped for another, and the bird swapped detours until it had no
 * room left to make any of them.
 */
const HOLD_SLACK = 1.5;
/** Alternative courses are tried in steps of this, out to six steps each side. */
const AVOID_STEP = THREE.MathUtils.degToRad(20);
const AVOID_STEPS = 6;
/** A chosen detour is held this long before the direct course is asked again, seconds. */
const AVOID_HOLD = 1.5;
/** Room kept between a gull and a mast, metres, on top of the mast's own radius. */
const MAST_MARGIN = 2.5;
/**
 * Inside this distance of its roost a gull glides straight at it; further out it flies a
 * course like any cruising gull, round what it cannot climb over. The straight glide from any
 * distance flew through a point tower on the way to the shore and through the chimney once.
 */
const ROOST_GLIDE_DISTANCE = 20;

interface CoursePlan {
  /** The height the gull must be at NOW to clear every roof on this course in time. */
  need: number;
  /** How far short of that it is, or of a mast's top: zero when the course is flyable. */
  shortfall: number;
}

/**
 * Fly a course ahead of time: towards the target, or towards a fixed heading.
 *
 * The flight floor used to be read only within 6 m of the gull, which climbs at 2.2 m/s, so it
 * learned about a point tower a second and a half before impact. So the track is predicted the
 * way the gull will fly it -- turning at its own rate, drifting with the wind -- and at each
 * point the requirement is the roof's clearance less the climb it can still make before it
 * gets there. When even a full climb cannot make it, or a mast stands on the course, the course
 * has a shortfall and the gull looks for another (`chooseCourse`).
 */
function planTrack(
  gull: Pick<Gull, 'position' | 'heading' | 'target'>,
  steerHeading: number | null,
  cruise: number,
  drift: number,
  climbRate: number,
  roofs: readonly GullRoof[],
  masts: readonly GullMast[],
  /** The roof being landed on, which is a destination and not an obstacle. */
  landing: GullRoof | null = null,
  /** How far to look, metres: a glide in to a roost stops at the roost. */
  reach = LOOKAHEAD_STEP * LOOKAHEAD_STEPS
): CoursePlan {
  if (cruise < 1e-6) return { need: 0, shortfall: 0 };
  let x = gull.position.x;
  let z = gull.position.z;
  let heading = gull.heading;
  const dt = LOOKAHEAD_STEP / cruise;
  let need = 0;
  let mastShort = 0;
  for (let step = 1; step * LOOKAHEAD_STEP <= reach; step++) {
    const desired = steerHeading ?? Math.atan2(gull.target.x - x, gull.target.z - z);
    let error = desired - heading;
    while (error > Math.PI) error -= Math.PI * 2;
    while (error < -Math.PI) error += Math.PI * 2;
    heading += THREE.MathUtils.clamp(error, -MAX_TURN_RATE * dt, MAX_TURN_RATE * dt);
    x += (Math.sin(heading) * cruise + drift) * dt;
    z += Math.cos(heading) * cruise * dt;
    const climbable = climbRate * dt * step;
    for (const roof of roofs) {
      if (roof === landing) continue;
      if (
        x < roof.minX - FOOTPRINT_MARGIN ||
        x > roof.maxX + FOOTPRINT_MARGIN ||
        z < roof.minZ - FOOTPRINT_MARGIN ||
        z > roof.maxZ + FOOTPRINT_MARGIN
      ) {
        continue;
      }
      need = Math.max(need, roof.peak + BUILDING_AVOIDANCE_BUFFER - climbable);
    }
    for (const mast of masts) {
      if (Math.hypot(x - mast.x, z - mast.z) > mast.radius + MAST_MARGIN) continue;
      mastShort = Math.max(mastShort, mast.top + BUILDING_AVOIDANCE_BUFFER - (gull.position.y + climbable));
    }
  }
  return { need, shortfall: Math.max(0, need - gull.position.y, mastShort) };
}

/**
 * Where a cruising gull actually steers: its target, or the nearest detour that clears.
 *
 * Climbing handles everything a gull has time to climb over. What it cannot -- a point tower a
 * new target has put a few metres ahead, the chimney, the RTV tower -- it now flies round: the
 * courses either side of the target are tried in 20-degree steps out to 120, nearest first and
 * on the side it last went round, and the first that clears is held for a second and a half so
 * the bird commits to it rather than dithering at the edge. Returns the heading to steer by
 * (null: straight at the target) and the clearance that course needs.
 */
function chooseCourse(
  gull: Gull,
  elapsed: number,
  cruise: number,
  drift: number,
  climbRate: number,
  roofs: readonly GullRoof[],
  masts: readonly GullMast[],
  landing: GullRoof | null = null
): { heading: number | null; need: number } {
  if (gull.steer && elapsed < gull.steer.until) {
    const held = planTrack(gull, gull.steer.heading, cruise, drift, climbRate, roofs, masts, landing);
    if (held.shortfall <= HOLD_SLACK) return { heading: gull.steer.heading, need: held.need };
  }
  gull.steer = null;
  const direct = planTrack(gull, null, cruise, drift, climbRate, roofs, masts, landing);
  if (direct.shortfall <= COURSE_SLACK) return { heading: null, need: direct.need };

  const toTarget = Math.atan2(gull.target.x - gull.position.x, gull.target.z - gull.position.z);
  let best = direct;
  let bestHeading: number | null = null;
  for (let k = 1; k <= AVOID_STEPS; k++) {
    for (const side of [gull.avoidSide, -gull.avoidSide]) {
      const heading = toTarget + side * k * AVOID_STEP;
      const plan = planTrack(gull, heading, cruise, drift, climbRate, roofs, masts, landing);
      if (plan.shortfall <= COURSE_SLACK) {
        // One step wider if that clears too: the berth is the margin against prediction error.
        const wider = heading + side * AVOID_STEP;
        const widerPlan =
          k < AVOID_STEPS ? planTrack(gull, wider, cruise, drift, climbRate, roofs, masts, landing) : null;
        const pick = widerPlan && widerPlan.shortfall <= COURSE_SLACK ? { heading: wider, plan: widerPlan } : { heading, plan };
        gull.steer = { heading: pick.heading, until: elapsed + AVOID_HOLD };
        gull.avoidSide = side;
        return { heading: pick.heading, need: pick.plan.need };
      }
      if (plan.shortfall < best.shortfall) {
        best = plan;
        bestHeading = heading;
      }
    }
  }
  // Nothing clears: the least bad, briefly, and ask again soon.
  if (bestHeading !== null) gull.steer = { heading: bestHeading, until: elapsed + AVOID_HOLD / 3 };
  return { heading: bestHeading, need: best.need };
}

function maxBuildingHeightNear(
  x: number,
  z: number,
  radius: number,
  roofs: readonly GullRoof[]
): number {
  let maxH = 0;
  for (const roof of roofs) {
    const dx = Math.max(roof.minX - x, 0, x - roof.maxX);
    const dz = Math.max(roof.minZ - z, 0, z - roof.maxZ);
    if (Math.hypot(dx, dz) < radius && roof.peak > maxH) maxH = roof.peak;
  }
  return maxH;
}

export function createWing(side: -1 | 1): THREE.Group {
  const wing = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const segment = new THREE.Mesh(GULL_GEOMETRIES.wing, GULL_MATERIALS.wing);
    segment.position.set(side * (0.38 + i * 0.46), 0, 0.06 + i * 0.08);
    segment.rotation.z = side * (0.08 + i * 0.1);
    segment.rotation.y = side * 0.14;
    segment.scale.set(1 - i * 0.12, 1, 1);
    wing.add(segment);
  }
  mergeStaticMeshes(wing);
  return wing;
}

function createGullMesh(): { group: THREE.Group; leftWing: THREE.Group; rightWing: THREE.Group } {
  const group = new THREE.Group();
  const body = new THREE.Mesh(GULL_GEOMETRIES.body, GULL_MATERIALS.body);
  body.scale.set(0.95, GULL_BODY_SCALE_Y, 1.08);
  group.add(body);

  const belly = new THREE.Mesh(GULL_GEOMETRIES.belly, GULL_MATERIALS.belly);
  belly.position.set(0, -0.08, -0.05);
  belly.scale.set(0.9, 0.55, 0.72);
  group.add(belly);

  const head = new THREE.Mesh(GULL_GEOMETRIES.body, GULL_MATERIALS.body);
  head.position.set(0, 0.08, -0.42);
  head.scale.setScalar(0.53);
  group.add(head);

  const beak = new THREE.Mesh(GULL_GEOMETRIES.beak, GULL_MATERIALS.beak);
  beak.position.set(0, 0.08, -0.62);
  beak.rotation.x = -Math.PI / 2;
  group.add(beak);

  const leftWing = createWing(-1);
  const rightWing = createWing(1);
  leftWing.position.set(-0.18, 0.02, -0.03);
  rightWing.position.set(0.18, 0.02, -0.03);
  group.add(leftWing, rightWing);
  mergeStaticMeshes(group);

  return { group, leftWing, rightWing };
}

/**
 * A target inside a mast's keep-out cannot be reached: the gull must come within 10 m of it
 * and may not come within the mast's radius plus margin, and at a 9 m turning circle it
 * circled the ring between them -- 69 s between targets once. Such a target is moved out,
 * radially, to where it can be reached.
 */
function clearOfMasts(target: THREE.Vector3, masts: readonly GullMast[]): THREE.Vector3 {
  for (const mast of masts) {
    const reach = mast.radius + MAST_MARGIN + 8;
    const dx = target.x - mast.x;
    const dz = target.z - mast.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= reach) continue;
    const scale = distance > 1e-6 ? reach / distance : 0;
    target.x = mast.x + (distance > 1e-6 ? dx * scale : reach);
    target.z = mast.z + (distance > 1e-6 ? dz * scale : 0);
  }
  return target;
}

function pickTarget(out: THREE.Vector3, random: RandomSource, domain:BirdsDomain=DEFAULT_BIRDS_DOMAIN): void {
  const {lake,bounds}=domain;
  // Gulls love the lake — bias targets toward it.
  if (random() < 0.35) {
    out.set(
      lake.x + (random() - 0.5) * lake.radiusX * 2.4,
      0,
      lake.z + (random() - 0.5) * lake.radiusZ * 2.4
    );
  } else {
    out.set(
      (bounds.minX+bounds.maxX)/2+(random() - 0.5) * (bounds.maxX-bounds.minX-20),
      0,
      (bounds.minZ+bounds.maxZ)/2+(random() - 0.5) * (bounds.maxZ-bounds.minZ-20)
    );
  }
}

function roostSpotFor(index: number, roofs: readonly GullRoof[], seat: number, domain:BirdsDomain=DEFAULT_BIRDS_DOMAIN): THREE.Vector3 {
  // Most gulls sleep on rooftops, a couple at the lake shore.
  if (index % 4 === 3) {
    const angle = (index / GULL_COUNT) * Math.PI * 2;
    return new THREE.Vector3(
      domain.lake.x + Math.cos(angle) * (domain.lake.radiusX + 2),
      domain.lake.shoreY??0.4,
      domain.lake.z + Math.sin(angle) * (domain.lake.radiusZ + 2)
    );
  }
  const roof = roofs[(index * 7) % roofs.length];
  const spot = perchOn(
    roof,
    THREE.MathUtils.clamp((roof.minX + roof.maxX) / 2 + (index % 3) - 1, roof.minX, roof.maxX),
    (roof.minZ + roof.maxZ) / 2,
    (index + 1) * 2654435761,
    new THREE.Vector3()
  );
  spot.y = roof.surfaceAt(spot.x, spot.z) + seat;
  return spot;
}

function deterministicUnit(seed: number): number {
  let value = seed | 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value ^= value >>> 16;
  return (value >>> 0) / 4294967296;
}

function roofCoordinate(min: number, max: number, seed: number): number {
  const extent = Math.max(0, max - min);
  const margin = Math.min(1.25, extent * 0.3);
  return min + margin + deterministicUnit(seed) * Math.max(0, extent - margin * 2);
}

/** Selects a stable, spread-out point on the nearest roof for this gull. */
export function nearestEclipseRoost(
  position: Pick<THREE.Vector3, 'x' | 'z'>,
  gullIndex: number,
  roofs: readonly GullRoof[] = VOXEL_ROOFS,
  seat: number = GULL_SEAT
): THREE.Vector3 {
  if (roofs.length === 0) throw new Error('Cannot select an eclipse roost without buildings');

  let nearest = roofs[0];
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (let roofIndex = 0; roofIndex < roofs.length; roofIndex++) {
    const roof = roofs[roofIndex];
    const closestX = THREE.MathUtils.clamp(position.x, roof.minX, roof.maxX);
    const closestZ = THREE.MathUtils.clamp(position.z, roof.minZ, roof.maxZ);
    const distance = (closestX - position.x) ** 2 + (closestZ - position.z) ** 2;
    if (distance < nearestDistance) {
      nearest = roof;
      nearestIndex = roofIndex;
      nearestDistance = distance;
    }
  }

  const seed = (gullIndex + 1) * 73856093 ^ (nearestIndex + 1) * 19349663;
  const spot = perchOn(
    nearest,
    roofCoordinate(nearest.minX, nearest.maxX, seed),
    roofCoordinate(nearest.minZ, nearest.maxZ, seed ^ 0x9e3779b9),
    seed,
    new THREE.Vector3()
  );
  spot.y = nearest.surfaceAt(spot.x, spot.z) + seat;
  return spot;
}

export class Birds {
  private readonly domain:BirdsDomain;
  private readonly random: RandomSource;
  private gulls: Gull[] = [];
  private readonly scene: THREE.Scene;
  private hidden = false;
  /** Voxel blocks until the drawn city hands over its own: see `GullRoof`. */
  private roofs: readonly GullRoof[] = VOXEL_ROOFS;
  /** What is flown round rather than over. The voxel world has none. */
  private masts: readonly GullMast[] = [];
  private activeCount = GULL_COUNT;
  private eclipseRoostActive = false;

  private applyVisualPose(gull:Gull,elapsed:number,roosting:boolean):void {
    const pose=gull.visualPose;if(!pose||!gull.visual?.applyPose)return;
    pose.elapsed=elapsed;pose.phase=gull.phase;pose.wingMode=gull.wingMode;pose.foldedness=gull.foldedness;pose.roosting=roosting;
    gull.visual.applyPose(pose);
  }

  /**
   * Supplies the physical eclipse state independently from the day/night light.
   * Call on every eclipse frame so threshold crossings remain deterministic.
   */
  setEclipseState(coverage: number, direction: EclipseCoverageDirection): void {
    const normalizedCoverage = Number.isFinite(coverage)
      ? THREE.MathUtils.clamp(coverage, 0, 1)
      : coverage;
    this.eclipseRoostActive = eclipseRoostRequested(
      this.eclipseRoostActive,
      normalizedCoverage,
      direction
    );
  }

  /** Cyberpunk: no gulls over the megacity. */
  /**
   * The roofs of the city that is actually drawn. Called once the hybrid city has built.
   *
   * Every night roost is re-derived; a gull already on its way to one, or sitting on one,
   * flies to the new spot rather than being put there, because this lands a moment after
   * boot, when the viewer may already be looking.
   */
  setRoofs(roofs: readonly GullRoof[], masts: readonly GullMast[] = []): void {
    if (roofs.length === 0) return;
    this.roofs = roofs;
    this.masts = masts;
    for (const gull of this.gulls) {
      clearOfMasts(gull.target, masts);
      // A gull placed at random may have been placed inside a building of THIS city.
      const under = maxBuildingHeightNear(gull.position.x, gull.position.z, 1, roofs);
      if (gull.lifeMode === 'fly' && gull.position.y < under + BUILDING_AVOIDANCE_BUFFER) {
        gull.position.y = under + BUILDING_AVOIDANCE_BUFFER;
      }
    }
    this.gulls.forEach((gull, index) => {
      gull.nightRoost.copy(roostSpotFor(index, roofs, gull.seat,this.domain));
      if (gull.roostReason === 'night') gull.activeRoost.copy(gull.nightRoost);
      else if (gull.roostReason === 'eclipse') {
        gull.activeRoost.copy(nearestEclipseRoost(gull.position, index, roofs, gull.seat));
      } else return;
      if (gull.lifeMode === 'roost') gull.lifeMode = 'toRoost';
      gull.target.set(gull.activeRoost.x, 0, gull.activeRoost.z);
    });
  }

  /**
   * A new wander target, preferably one the gull can fly straight at from where it is.
   *
   * Nearly all of what was left after the detours were gulls handed a target with a tower a few
   * metres off the beak: no climb and no turn could make it any more. Up to six draws; if none
   * is directly flyable the least-bad one is kept and the detours take it from there.
   */
  private retarget(gull: Gull, wind: number): void {
    const cruise = gull.speed * (1 + wind * 0.15);
    let bestShortfall = Number.POSITIVE_INFINITY;
    for (let attempt = 0; attempt < 6; attempt++) {
      pickTarget(gull.target, this.random,this.domain);
      clearOfMasts(gull.target, this.masts);
      const { shortfall } = planTrack(gull, null, cruise, wind * 1.6, CLIMB_RATE, this.roofs, this.masts);
      if (shortfall <= COURSE_SLACK) return;
      if (shortfall < bestShortfall) {
        bestShortfall = shortfall;
        retargetScratch.copy(gull.target);
      }
    }
    gull.target.copy(retargetScratch);
  }

  setHidden(hidden: boolean): void {
    if (hidden === this.hidden) return;
    this.hidden = hidden;
    this.syncVisibility();
  }

  setDensity(density: number): void {
    this.activeCount = Math.max(3, Math.round(GULL_COUNT * THREE.MathUtils.clamp(density, 0, 1)));
    this.syncVisibility();
  }

  private syncVisibility(): void {
    for (let i = 0; i < this.gulls.length; i++) {
      this.gulls[i].group.visible = !this.hidden && i < this.activeCount;
    }
  }

  constructor(scene: THREE.Scene, random = fallbackRandom('birds'), options:BirdsOptions={}) {
    const domain=options.domain??DEFAULT_BIRDS_DOMAIN,b=domain.bounds,l=domain.lake;
    if(![b.minX,b.maxX,b.minZ,b.maxZ,l.x,l.z,l.radiusX,l.radiusZ,l.shoreY??.4].every(Number.isFinite)||b.maxX-b.minX<=40||b.maxZ-b.minZ<=40||l.radiusX<=0||l.radiusZ<=0)throw new Error('Birds require finite estate bounds and a positive lake ellipse');
    this.domain={bounds:{...b},lake:{...l}};
    this.scene = scene;
    this.random = random;

    for (let i = 0; i < GULL_COUNT; i++) {
      const mesh:GullVisual = options.createModel?.()??createGullMesh();
      mesh.group.scale.setScalar(0.85 + random() * 0.35);
      scene.add(mesh.group);
      const seat = (mesh.seat??GULL_SEAT) * mesh.group.scale.y;

      const target = new THREE.Vector3();
      pickTarget(target, random,this.domain);

      const nightRoost = roostSpotFor(i, this.roofs, seat,this.domain);
      this.gulls.push({
        visual:options.createModel?mesh:undefined,
        visualPose:options.createModel?{elapsed:0,phase:0,wingMode:'glide',foldedness:0,roosting:false}:undefined,
        group: mesh.group,
        leftWing: mesh.leftWing,
        rightWing: mesh.rightWing,
        position: new THREE.Vector3(
          (b.minX+b.maxX)/2+(random() - 0.5) * (b.maxX-b.minX-40),
          MIN_ALTITUDE + random() * (MAX_ALTITUDE - MIN_ALTITUDE),
          (b.minZ+b.maxZ)/2+(random() - 0.5) * (b.maxZ-b.minZ-40)
        ),
        heading: random() * Math.PI * 2,
        speed: 4.2 + random() * 2.4,
        target,
        altitudeTarget: MIN_ALTITUDE + random() * (MAX_ALTITUDE - MIN_ALTITUDE),
        wingMode: random() > 0.5 ? 'glide' : 'flap',
        modeTimeLeft: 1 + random() * 3,
        bank: 0,
        phase: random() * Math.PI * 2,
        lifeMode: 'fly',
        roostReason: null,
        nightRoost,
        activeRoost: nightRoost.clone(),
        seat,
        steer: null,
        avoidSide: i % 2 === 0 ? 1 : -1,
        takeOffClearanceY: MIN_ALTITUDE,
        foldedness: 0,
      });
    }
  }

  update(delta: number, elapsed: number, wind: number, night: number): void {
    if (this.hidden) return;
    for (let gullIndex = 0; gullIndex < this.activeCount; gullIndex++) {
      const gull = this.gulls[gullIndex];
      // Explicit eclipse state takes precedence over eclipse-darkened lighting.
      if (this.eclipseRoostActive && gull.roostReason !== 'eclipse') {
        gull.activeRoost.copy(nearestEclipseRoost(gull.position, gullIndex, this.roofs, gull.seat));
        gull.roostReason = 'eclipse';
        gull.lifeMode = 'toRoost';
        gull.target.set(gull.activeRoost.x, 0, gull.activeRoost.z);
      } else if (!this.eclipseRoostActive && gull.roostReason === 'eclipse') {
        if (night > 0.62) {
          gull.activeRoost.copy(gull.nightRoost);
          gull.roostReason = 'night';
          gull.lifeMode = 'toRoost';
          gull.target.set(gull.activeRoost.x, 0, gull.activeRoost.z);
        } else {
          beginTakeOff(gull);
        }
      } else if (!this.eclipseRoostActive && night > 0.62 && gull.roostReason !== 'night') {
        gull.activeRoost.copy(gull.nightRoost);
        gull.roostReason = 'night';
        gull.lifeMode = 'toRoost';
        gull.target.set(gull.activeRoost.x, 0, gull.activeRoost.z);
      } else if (night < 0.45 && gull.roostReason === 'night') {
        // Dawn is a take-off, exactly like the end of an eclipse. It used to go straight to
        // `fly`, which is how the unfold came to be the half of the request that never ran.
        beginTakeOff(gull);
      }

      // ── Wings: one continuous term, driven by the life mode ──
      // Out for everything but sitting on the roof: a gull on final approach is flying, and
      // it opens them again the moment it means to leave.
      gull.foldedness = advanceFoldedness(gull.foldedness, foldednessTarget(gull.lifeMode), delta);
      // How much of a wing there is to fly on, 0 shut to 1 spread. A gull whose wings are
      // still closed has no thrust and no lift, which is what makes the unfold *be* the
      // take-off rather than something that happens while the bird is already leaving.
      const openness = 1 - gull.foldedness;

      if (gull.lifeMode === 'roost') {
        // Asleep: sit still, wings folded, gentle breathing.
        gull.group.position.set(
          gull.activeRoost.x,
          gull.activeRoost.y + Math.sin(elapsed * 1.1 + gull.phase) * 0.02,
          gull.activeRoost.z
        );
        gull.group.rotation.set(0, gull.heading + Math.PI, 0);
        applyRoostWingPose(gull);
        this.applyVisualPose(gull,elapsed,true);
        continue;
      }

      if (gull.lifeMode === 'toRoost') {
        gull.target.set(gull.activeRoost.x, 0, gull.activeRoost.z);
        const horizontal = Math.hypot(
          gull.activeRoost.x - gull.position.x,
          gull.activeRoost.z - gull.position.z
        );
        // Glide down toward the roost height as the gull approaches.
        gull.altitudeTarget = gull.activeRoost.y + Math.min(horizontal * 0.4, 14);
      } else if (gull.lifeMode === 'takeOff' && gull.position.y >= gull.takeOffClearanceY - 0.1) {
        gull.lifeMode = 'fly';
        this.retarget(gull, wind);
        gull.altitudeTarget = MIN_ALTITUDE + this.random() * (MAX_ALTITUDE - MIN_ALTITUDE);
      }
      // ── Steering: turn smoothly toward the current target ──
      const toTargetX = gull.target.x - gull.position.x;
      const toTargetZ = gull.target.z - gull.position.z;
      const distToTarget = Math.hypot(toTargetX, toTargetZ);
      if (distToTarget < 10 && gull.lifeMode === 'fly') {
        this.retarget(gull, wind);
        gull.altitudeTarget = MIN_ALTITUDE + this.random() * (MAX_ALTITUDE - MIN_ALTITUDE);
      }

      const climbRate = CLIMB_RATE * openness;
      const cruise = gull.speed * (1 + wind * 0.15) * openness;
      // The last stretch in to a roost is a straight glide down onto it: nothing to plan.
      const gliding = gull.lifeMode === 'toRoost' && distToTarget < ROOST_GLIDE_DISTANCE;
      const landing =
        gull.lifeMode === 'toRoost'
          ? this.roofs.find(
              (roof) =>
                gull.activeRoost.x >= roof.minX && gull.activeRoost.x <= roof.maxX &&
                gull.activeRoost.z >= roof.minZ && gull.activeRoost.z <= roof.maxZ
            ) ?? null
          : null;
      const course = gliding
        ? { heading: null, need: 0 }
        : chooseCourse(gull, elapsed, cruise, wind * 1.6 * openness, climbRate, this.roofs, this.masts, landing);
      const desiredHeading = course.heading ?? Math.atan2(toTargetX, toTargetZ);
      let headingError = desiredHeading - gull.heading;
      while (headingError > Math.PI) headingError -= Math.PI * 2;
      while (headingError < -Math.PI) headingError += Math.PI * 2;
      const turn = THREE.MathUtils.clamp(headingError, -MAX_TURN_RATE * delta, MAX_TURN_RATE * delta);
      gull.heading += turn;

      // ── Altitude: stay above the buildings beneath, ease toward target ──
      const localCeiling =
        maxBuildingHeightNear(gull.position.x, gull.position.z, 6, this.roofs) +
        BUILDING_AVOIDANCE_BUFFER;
      const landingDistance =
        gull.lifeMode === 'toRoost'
          ? Math.hypot(gull.activeRoost.x - gull.position.x, gull.activeRoost.z - gull.position.z)
          : Number.POSITIVE_INFINITY;
      // A take-off already climbs to its own clearance.
      // The glide in to a roost clears what stands between the gull and it -- a point tower on
      // the way to the shore was flown through at 17 m -- but not the roof it lands on.
      const ahead =
        gull.lifeMode === 'fly' || (gull.lifeMode === 'toRoost' && !gliding)
          ? course.need
          : gliding
            ? planTrack(gull, null, cruise, 0, climbRate, this.roofs, [], landing, distToTarget).need
            : 0;
      const avoidanceFloor =
        landingDistance < LANDING_APPROACH_DISTANCE
          ? gull.activeRoost.y
          : Math.max(localCeiling, ahead);
      const wantY = Math.max(gull.altitudeTarget, avoidanceFloor);
      const dy = THREE.MathUtils.clamp(wantY - gull.position.y, -climbRate * delta, climbRate * delta);
      gull.position.y += dy;

      // ── Move forward; wind pushes everyone gently downwind (+x) ──
      // Both scaled by `openness`, so a gull that is still opening up is still on its roof.
      // In level flight it is exactly 1 and these are the same numbers as before, bit for bit.
      const speed = gull.speed * (1 + wind * 0.15) * openness;
      if (gliding) {
        const distance = Math.max(distToTarget, 1e-6);
        const landingSpeed = Math.min(speed, Math.max(0.7, distToTarget * 0.65));
        const step = Math.min(distance, landingSpeed * delta);
        gull.position.x += (toTargetX / distance) * step;
        gull.position.z += (toTargetZ / distance) * step;
      } else {
        gull.position.x += Math.sin(gull.heading) * speed * delta + wind * 1.6 * openness * delta;
        gull.position.z += Math.cos(gull.heading) * speed * delta;
      }

      if (
        gull.lifeMode === 'toRoost' &&
        gull.position.distanceToSquared(gull.activeRoost) < 1e-8
      ) {
        gull.lifeMode = 'roost';
        applyRoostWingPose(gull);
      }

      // Soft world bounds — steer back inside.
      const bounds=this.domain.bounds;
      if (gull.position.x<bounds.minX-14||gull.position.x>bounds.maxX+14||gull.position.z<bounds.minZ-14||gull.position.z>bounds.maxZ+14) {
        gull.target.set((bounds.minX+bounds.maxX)/2,0,(bounds.minZ+bounds.maxZ)/2);
      }

      // ── Wing mode machine: flap bursts ↔ long glides ──
      gull.modeTimeLeft -= delta;
      const climbing = dy > 0.2 * delta * CLIMB_RATE;
      if (gull.modeTimeLeft <= 0) {
        if (gull.wingMode === 'glide') {
          gull.wingMode = 'flap';
          gull.modeTimeLeft = 0.9 + this.random() * 1.6 + (climbing ? 1.2 : 0);
        } else {
          gull.wingMode = 'glide';
          gull.modeTimeLeft = 2.2 + this.random() * 3.5 - (climbing ? 1.5 : 0);
        }
      }

      // A gull that landed on this very frame already holds the roost pose; the flight pose
      // used to overwrite it here, which is what made the second copy of it dead code.
      if (gull.lifeMode !== 'roost'&&!gull.visual?.applyPose) {
        let wingAngle: number;
        if (gull.wingMode === 'flap') {
          wingAngle = Math.sin(elapsed * 9 + gull.phase) * 0.55;
        } else {
          // Glide: wings held in a shallow V with a tiny tremble.
          wingAngle = -0.12 + Math.sin(elapsed * 1.4 + gull.phase) * 0.04;
        }
        gull.leftWing.rotation.z = -0.18 + wingAngle;
        gull.rightWing.rotation.z = 0.18 - wingAngle;
        // Spread (foldedness 0) leaves those two writes bit-identical; see `applyWingFold`.
        applyWingFold(gull.leftWing, gull.rightWing, wingFoldPose(gull.foldedness));
      }

      // ── Bank into the turn ──
      const targetBank = -THREE.MathUtils.clamp(headingError, -1, 1) * 0.45;
      gull.bank += (targetBank - gull.bank) * Math.min(1, delta * 3);

      // ── Apply transform (lookAt convention: -Z forward → rotate y by atan2) ──
      gull.group.position.copy(gull.position);
      gull.group.rotation.set(0, gull.heading + Math.PI, 0); // model faces -Z
      gull.group.rotateZ(gull.bank);
      gull.group.rotateX(THREE.MathUtils.clamp(-dy / Math.max(delta, 1e-4) / CLIMB_RATE, -1, 1) * 0.18);
      this.applyVisualPose(gull,elapsed,gull.lifeMode==='roost');
    }
  }

  dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>(Object.values(GULL_GEOMETRIES));
    for (const gull of this.gulls) {
      this.scene.remove(gull.group);
      if(gull.visual){gull.visual.dispose?.();continue;}
      gull.group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          geometries.add(child.geometry);
        }
      });
    }
    for (const geometry of geometries) geometry.dispose();
    for (const material of Object.values(GULL_MATERIALS)) material.dispose();
    this.gulls.length = 0;
  }
}
