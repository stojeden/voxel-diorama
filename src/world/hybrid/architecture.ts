import { COLORS, type ColorHex } from '../WorldLayout';
import { GROUND, layoutHash01, type BuildingSpec, type Side } from './CityModel';
import { STYLE } from './HybridMaterial';
import { P } from './palette';
import { Emitter, gableRoofPositions, hipRoofPositions, type Cluster, type PrimOptions } from './surface';
import { exposedFacadeSpans, facadeOpeningIsExposed } from './SegmentFacades';

/**
 * Building families → surface primitives. Ported from the accepted hero-corner
 * sketch: metre heights from the layout, real floors, glass windows flush with
 * the wall and a baked shadow that reads as a recess, living ground floors.
 *
 * Layers: 0 massing, roofs, plinths and the glazing itself · 1 reveals, sills,
 * lintels, loggias, balconies, shop bays, canopies · 2 frames, mullions, goods,
 * small trim.
 *
 * The pane lives in layer 0 on purpose. It is what makes a distant cluster read as
 * a building rather than a blank box, and it costs nothing extra: the simplification
 * at level 0 is the absence of everything around the pane, not the absence of the
 * pane. Drawing a separate level 0 stand-in behind the real pane was measured at
 * -11 FPS in the night street frame, because it doubles the glass area every local
 * light has to shade.
 */

const SIDES: Record<Side, { nx: number; nz: number; ry: number }> = {
  '+z': { nx: 0, nz: 1, ry: 0 },
  '-z': { nx: 0, nz: -1, ry: Math.PI },
  '+x': { nx: 1, nz: 0, ry: Math.PI / 2 },
  '-x': { nx: -1, nz: 0, ry: -Math.PI / 2 },
};
const SIDE_INDEX: Record<Side, number> = { '+z': 0, '-z': 1, '+x': 2, '-x': 3 };

interface Frame {
  len: (s: Side) => number;
  pos: (s: Side, along: number, y: number, out: number) => { x: number; y: number; z: number; ry: number };
}

function frame(b: BuildingSpec): Frame {
  return {
    len: (s) => (s === '+z' || s === '-z' ? b.w : b.d),
    pos(s, along, y, out) {
      const k = SIDES[s];
      if (s === '+z' || s === '-z') return { x: b.cx + along, y, z: b.cz + k.nz * (b.d / 2 + out), ry: k.ry };
      return { x: b.cx + k.nx * (b.w / 2 + out), y, z: b.cz + along, ry: k.ry };
    },
  };
}

function sideBox(E: Emitter, palette: number, F: Frame, s: Side, along: number, y: number, out: number, len: number, h: number, depth: number, o: PrimOptions = {}): void {
  const p = F.pos(s, along, y, out);
  E.box(palette, p.x, p.y, p.z, len, h, depth, { ...o, ry: p.ry, rx: o.rx ?? 0 });
}

function sidePlane(E: Emitter, palette: number, F: Frame, s: Side, along: number, y: number, out: number, w: number, h: number, o: PrimOptions = {}): void {
  const p = F.pos(s, along, y, out);
  E.plane(palette, p.x, p.y, p.z, w, h, { ...o, ry: p.ry });
}

function accentPalette(accent: ColorHex): number {
  if (accent === COLORS.accentPink) return P.accentRose;
  if (accent === COLORS.accentBlue) return P.accentBlue;
  return P.accentGold;
}

interface Bay { i: number; along: number }
function facadeGrid(F: Frame, s: Side, bay: number): Bay[] {
  const L = F.len(s);
  const bays = Math.max(1, Math.floor((L - 0.8) / bay));
  const margin = (L - bays * bay) / 2;
  return Array.from({ length: bays }, (_, i) => ({ i, along: -L / 2 + margin + bay * (i + 0.5) }));
}

/** Deterministic window "life": glass tint and night cohort per opening. */
function windowLook(b: BuildingSpec, s: Side, bay: number, floor: number): { palette: number; cohort: number } {
  const key = b.randomKey ?? b.index;
  const r = layoutHash01(key, SIDE_INDEX[s] * 100 + bay, floor);
  const cohort = Math.floor(layoutHash01(key * 7 + 1, SIDE_INDEX[s], bay * 31 + floor) * 5) % 5;
  const palette = r < 0.14 ? P.glassWarm : r < 0.26 ? P.curtain : P.glass;
  return { palette, cohort };
}

/** Flush glass + baked shadow strips (reads as a recess) + protruding frame + sill. */
function windowAt(E: Emitter, b: BuildingSpec, F: Frame, s: Side, bay: number, floor: number, along: number, yc: number, ww: number, wh: number, lintel: boolean): void {
  const look = windowLook(b, s, bay, floor);
  sidePlane(E, look.palette, F, s, along, yc, 0.015, ww, wh, { layer: 0, cls: 'glass', style: STYLE.glass, cohort: look.cohort });
  sidePlane(E, P.interior, F, s, along, yc + wh / 2 - 0.09, 0.03, ww, 0.18, { layer: 1, ao: 0.55 });
  sidePlane(E, P.interior, F, s, along - ww / 2 + 0.05, yc, 0.03, 0.1, wh, { layer: 1, ao: 0.6 });
  sideBox(E, P.frame, F, s, along, yc + wh / 2 + 0.035, 0.04, ww + 0.14, 0.07, 0.08, { layer: 2 });
  sideBox(E, P.frame, F, s, along - ww / 2 - 0.035, yc, 0.04, 0.07, wh + 0.07, 0.08, { layer: 2 });
  sideBox(E, P.frame, F, s, along + ww / 2 + 0.035, yc, 0.04, 0.07, wh + 0.07, 0.08, { layer: 2 });
  if (ww >= 0.9) sideBox(E, P.frame, F, s, along, yc, 0.035, 0.045, wh, 0.05, { layer: 2 });
  if (wh >= 1.6) sideBox(E, P.frame, F, s, along, yc + wh * 0.2, 0.035, ww, 0.045, 0.05, { layer: 2 });
  sideBox(E, P.trimBand, F, s, along, yc - wh / 2 - 0.04, 0.1, ww + 0.28, 0.07, 0.26, { layer: 1 });
  if (lintel) sideBox(E, P.trimBand, F, s, along, yc + wh / 2 + 0.15, 0.08, ww + 0.36, 0.16, 0.18, { layer: 1 });
}

function doorAt(E: Emitter, F: Frame, s: Side, along: number, y0: number, dw: number, dh: number, canopy: number | null, board: boolean): void {
  sidePlane(E, P.glassWarm, F, s, along, y0 + dh / 2, 0.015, dw, dh, { layer: 0, cls: 'glass', style: STYLE.glass });
  sideBox(E, P.wood, F, s, along, y0 + dh / 2 + 0.3, 0.02, 0.06, dh - 0.6, 0.03, { layer: 2 });
  sideBox(E, P.frame, F, s, along - dw / 2 - 0.04, y0 + dh / 2, 0.04, 0.08, dh, 0.1, { layer: 2 });
  sideBox(E, P.frame, F, s, along + dw / 2 + 0.04, y0 + dh / 2, 0.04, 0.08, dh, 0.1, { layer: 2 });
  sideBox(E, P.frame, F, s, along, y0 + dh + 0.04, 0.04, dw + 0.16, 0.08, 0.1, { layer: 2 });
  if (canopy !== null) sideBox(E, canopy, F, s, along, y0 + dh + 0.32, 0.7, dw + 1.3, 0.14, 1.4, { layer: 1 });
  sideBox(E, P.concrete, F, s, along, y0 + 0.07, 0.35, dw + 0.8, 0.14, 0.7, { layer: 1 });
  sideBox(E, P.concrete, F, s, along, y0 + 0.2, 0.15, dw + 0.8, 0.12, 0.3, { layer: 1 });
  sideBox(E, P.interior, F, s, along, y0 + 0.28, 0.42, dw - 0.3, 0.02, 0.5, { layer: 2, ao: 0.9 });
  if (board) {
    sideBox(E, P.wood, F, s, along + dw / 2 + 0.75, y0 + 1.6, 0.04, 1.0, 0.8, 0.06, { layer: 2 });
    sideBox(E, P.trim, F, s, along + dw / 2 + 0.75, y0 + 1.6, 0.075, 0.88, 0.68, 0.02, { layer: 2 });
  }
}

function loggiaAt(E: Emitter, b: BuildingSpec, F: Frame, s: Side, bay: number, floor: number, along: number, y0: number, floorH: number, bayW: number, accent: number, top: boolean): void {
  const w = bayW - 0.2;
  sideBox(E, P.trimBand, F, s, along, y0 + 0.08, 0.65, w, 0.16, 1.3, { layer: 1, ao: 0.9 });
  sideBox(E, b.tint, F, s, along - w / 2 + 0.07, y0 + floorH / 2, 0.65, 0.14, floorH, 1.3, { layer: 1, ao: 0.92 });
  sideBox(E, b.tint, F, s, along + w / 2 - 0.07, y0 + floorH / 2, 0.65, 0.14, floorH, 1.3, { layer: 1, ao: 0.92 });
  sideBox(E, accent, F, s, along, y0 + 0.16 + 0.52, 1.26, w - 0.28, 1.04, 0.08, { layer: 1 });
  sideBox(E, P.steel, F, s, along, y0 + 1.24, 1.26, w - 0.28, 0.05, 0.05, { layer: 2 });
  const look = windowLook(b, s, bay, floor);
  sidePlane(E, look.palette, F, s, along, y0 + 1.15, 0.015, 1.05, 2.15, { layer: 0, cls: 'glass', style: STYLE.glass, cohort: look.cohort });
  if (top) sideBox(E, P.trimBand, F, s, along, y0 + floorH + 0.08, 0.65, w, 0.16, 1.3, { layer: 1 });
}

function roofFlat(E: Emitter, b: BuildingSpec, H: number, towers: number, mast: boolean): void {
  const y = GROUND + H;
  if (b.joined) E.plane(P.roofFlat, b.cx, y + 0.011, b.cz, b.w, b.d, { layer: 0, rx: -Math.PI / 2 });
  else E.box(P.roofFlat, b.cx, y + 0.05, b.cz, b.w - 0.1, 0.1, b.d - 0.1, { layer: 0 });
  if (b.joined) {
    exteriorBand(E, b, P.trim, y + 0.21, 0.42, 0.24, 1, H - 0.001);
  } else {
    E.box(P.trim, b.cx, y + 0.21, b.cz + b.d / 2, b.w + 0.24, 0.42, 0.24, { layer: 1 });
    E.box(P.trim, b.cx, y + 0.21, b.cz - b.d / 2, b.w + 0.24, 0.42, 0.24, { layer: 1 });
    E.box(P.trim, b.cx + b.w / 2, y + 0.21, b.cz, 0.24, 0.42, b.d + 0.24, { layer: 1 });
    E.box(P.trim, b.cx - b.w / 2, y + 0.21, b.cz, 0.24, 0.42, b.d + 0.24, { layer: 1 });
  }
  const key = b.randomKey ?? b.index;
  for (let i = 0; i < towers; i++) {
    const tx = b.cx + (towers === 1 ? 0 : i === 0 ? -b.w / 4 : b.w / 4);
    const tz = b.cz + (layoutHash01(key, 40 + i) - 0.5) * (b.d - 3);
    E.box(b.tint, tx, y + 1.25, tz, 2.4, 2.5, 2.6, { layer: 1, ao: 0.97 });
    E.box(P.trim, tx, y + 2.56, tz, 2.8, 0.12, 3.0, { layer: 1 });
  }
  for (let i = 0; i < 3; i++) {
    E.cylinder(P.steel, b.cx + (layoutHash01(key, 50 + i) - 0.5) * (b.w - 2), y + 0.35, b.cz + (layoutHash01(key, 60 + i) - 0.5) * (b.d - 2), 0.22, 0.22, 0.7, 10, { layer: 2 });
  }
  if (mast) {
    const mx = b.cx + b.w / 2 - 0.6;
    const mz = b.cz - b.d / 2 + 0.6;
    E.cylinder(P.steel, mx, y + 1.6, mz, 0.04, 0.05, 3.2, 6, { layer: 2 });
    E.box(P.steel, mx, y + 3.0, mz, 0.9, 0.03, 0.03, { layer: 2 });
  }
}

/** External horizontal trim is split at wing joins, so no parapet bisects a roof. */
function exteriorBand(E: Emitter, b: BuildingSpec, palette: number, y: number, h: number, depth: number, layer: 0 | 1, height = 0): void {
  const F = frame(b);
  for (const s of ['+z', '-z', '+x', '-x'] as Side[]) {
    for (const [lo, hi] of exposedFacadeSpans(b, s, height)) {
      sideBox(E, palette, F, s, (lo + hi) / 2, y, 0, hi - lo, h, depth, { layer });
    }
  }
}

/** A wing emits its exposed shell, not the full boxes that meet inside its neighbours. */
function segmentedShell(E: Emitter, b: BuildingSpec): void {
  const positions: number[] = [];
  const F = frame(b);
  const quad = (points: Array<{ x: number; y: number; z: number }>) => {
    for (const i of [0, 1, 2, 0, 2, 3]) positions.push(points[i].x, points[i].y, points[i].z);
  };
  for (const s of ['+z', '-z', '+x', '-x'] as Side[]) {
    // Different-height neighbours expose only the portion above their roof.
    const levels = [...new Set([0, b.bodyHeight, ...(b.joined?.[s] ?? []).map(j => Math.min(j.height, b.bodyHeight))])].sort((a, c) => a - c);
    for (let k = 1; k < levels.length; k++) {
      const y0 = GROUND + levels[k - 1], y1 = GROUND + levels[k];
      if (y1 <= y0) continue;
      for (const [lo, hi] of exposedFacadeSpans(b, s, levels[k - 1] + 0.001)) {
        const corners = [F.pos(s, lo, y0, 0), F.pos(s, hi, y0, 0), F.pos(s, hi, y1, 0), F.pos(s, lo, y1, 0)];
        // Along increases +X on z faces and +Z on x faces.
        quad(s === '-z' || s === '+x' ? [...corners].reverse() : corners);
      }
    }
  }
  const x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2;
  const z0 = b.cz - b.d / 2, z1 = b.cz + b.d / 2;
  const top = GROUND + b.bodyHeight;
  quad([{ x: x0, y: top, z: z0 }, { x: x0, y: top, z: z1 }, { x: x1, y: top, z: z1 }, { x: x1, y: top, z: z0 }]);
  E.prism(b.tint, new Float32Array(positions), { layer: 0, style: STYLE.seams });
}

function slab(E: Emitter, b: BuildingSpec): void {
  const F = frame(b);
  const H = b.bodyHeight;
  const floorH = b.floorHeight;
  const accent = accentPalette(b.accent);
  if (b.joined) {
    segmentedShell(E, b);
    exteriorBand(E, b, P.plinth, GROUND + 0.275, 0.55, 0.14, 0);
  } else {
    E.box(b.tint, b.cx, GROUND + H / 2, b.cz, b.w, H, b.d, { layer: 0, style: STYLE.seams });
    E.box(P.plinth, b.cx, GROUND + 0.275, b.cz, b.w + 0.14, 0.55, b.d + 0.14, { layer: 0, ao: 0.85 });
  }
  const entrances = b.entrances ?? (b.entrance ? [b.entrance] : []);
  const longSides: Side[] = b.w >= b.d ? ['+z', '-z'] : ['+x', '-x'];
  for (const s of ['+z', '-z', '+x', '-x'] as Side[]) {
    const bay = 3.0;
    const isLong = longSides.includes(s);
    for (const { i, along } of facadeGrid(F, s, bay)) {
      const loggia = isLong && i % 3 === 1;
      for (let f = 0; f < b.floors; f++) {
        const y0 = GROUND + f * floorH;
        if (b.joined && !facadeOpeningIsExposed(b, s, along, loggia ? bay : 1.9, f * floorH)) continue;
        if (f === 0 && entrances.some(entry => s === entry.side && Math.abs(along - entry.along) < 1.6)) continue;
        if (loggia) loggiaAt(E, b, F, s, i, f, along, y0, floorH, bay, accent, f === b.floors - 1);
        else windowAt(E, b, F, s, i, f, along, y0 + 0.95 + 0.7, 1.5, 1.4, false);
      }
    }
  }
  for (const entry of entrances) doorAt(E, F, entry.side, entry.along, GROUND, 1.3, 2.2, accent, true);
  if (b.joined) exteriorBand(E, b, accent, GROUND + H - 0.28, 0.5, 0.04, 1, H - 0.6);
  else E.box(accent, b.cx, GROUND + H - 0.28, b.cz, b.w + 0.02, 0.5, b.d + 0.02, { layer: 1 });
  roofFlat(E, b, H, b.w >= 9 ? 2 : 1, true);
}

function tower(E: Emitter, b: BuildingSpec): void {
  const F = frame(b);
  const H = b.bodyHeight;
  const floorH = b.floorHeight;
  const accent = accentPalette(b.accent);
  E.box(b.tint, b.cx, GROUND + H / 2, b.cz, b.w, H, b.d, { layer: 0, style: STYLE.seams });
  E.box(P.plinth, b.cx, GROUND + 0.3, b.cz, b.w + 0.14, 0.6, b.d + 0.14, { layer: 0, ao: 0.85 });
  for (const s of ['+z', '-z', '+x', '-x'] as Side[]) {
    for (const { i, along } of facadeGrid(F, s, 2.8)) {
      for (let f = 0; f < b.floors; f++) {
        const y0 = GROUND + f * floorH;
        if (b.entrance && s === b.entrance.side && f === 0 && Math.abs(along - b.entrance.along) < 1.5) continue;
        if (s === '-x' && Math.abs(along) < 1.0) continue;
        windowAt(E, b, F, s, i, f, along, y0 + 0.9 + 0.65, 1.4, 1.3, false);
      }
    }
  }
  sideBox(E, P.glass, F, '-x', 0, GROUND + H / 2, 0.02, 1.3, H - 0.6, 0.12, { layer: 0, cls: 'glass', style: STYLE.glass });
  sideBox(E, P.frame, F, '-x', -0.72, GROUND + H / 2, 0.04, 0.1, H - 0.6, 0.16, { layer: 2 });
  sideBox(E, P.frame, F, '-x', 0.72, GROUND + H / 2, 0.04, 0.1, H - 0.6, 0.16, { layer: 2 });
  for (const [sx, sz] of [[1, 1], [-1, -1]] as const) {
    for (let f = 1; f < b.floors; f++) {
      const y0 = GROUND + f * floorH;
      const sA: Side = sz > 0 ? '+z' : '-z';
      const sB: Side = sx > 0 ? '+x' : '-x';
      const aA = sx * (b.w / 2 - 1.15);
      const aB = sz * (b.d / 2 - 1.15);
      sideBox(E, P.trimBand, F, sA, aA, y0 + 0.07, 0.6, 2.3, 0.14, 1.2, { layer: 1, ao: 0.9 });
      sideBox(E, P.trimBand, F, sB, aB, y0 + 0.07, 0.6, 2.3, 0.14, 1.2, { layer: 1, ao: 0.9 });
      sideBox(E, accent, F, sA, aA, y0 + 0.64, 1.16, 2.3, 1.0, 0.08, { layer: 1 });
      sideBox(E, accent, F, sB, aB, y0 + 0.64, 1.16, 2.3, 1.0, 0.08, { layer: 1 });
    }
  }
  if (b.entrance) doorAt(E, F, b.entrance.side, b.entrance.along, GROUND, 1.3, 2.2, P.roofSheet, true);
  roofFlat(E, b, H, 1, false);
  E.box(b.tint, b.cx, GROUND + H + 1.4, b.cz, 3.6, 2.8, 2.6, { layer: 1, ao: 0.96 });
  // Pale, not steel, and that is a stability decision with a number behind it.
  //
  // A frame-wide flicker map of the owner's default shot -- every 40 px cell creeped two
  // buffer pixels and detrended, so a boundary sliding through a cell cannot pose as
  // flicker -- put this mast at the top of 2304 cells, at 1.5% Weber where roughly 1% is
  // visible. At 96 m the shot runs 7.3 px/m, so a 0.12-0.18 m mast is 0.9-1.3 px wide, and
  // backlit its darkest pixel reads 1 against a sky of 235: the largest contrast in the
  // frame, on the thinnest thing in it. Flicker tracks that contrast, so the fix is to
  // close the gap -- upwards here, because the background is sky. The same rule as
  // `trimBand` in `palette.ts`, pointing the other way.
  //
  //   steel  short  thin   THICK   pale(trim)  PALE(frame)   culled at distance
  //   0.260% 0.313% 0.451% 0.312%    0.113%      0.103%          0.032%
  //
  // Thicker is worse, and so is thinner: 0.06/0.09 already sits near the best width, so
  // there is nothing to win in geometry. Shortening the mast to end at its beacon, which
  // is how a real mast is built, wins nothing either. Culling wins most and is not taken:
  // the beacon is layer 0 and would hang in the sky with nothing under it -- photographed
  // before it was ruled out.
  //
  // `P.frame` rather than a new palette entry because the last two spare slots are what let
  // things be driven separately, and this needs no driving. An obstruction mast is painted
  // for visibility anyway, so pale is the more truthful colour as well as the steadier one.
  E.cylinder(P.frame, b.cx, GROUND + H + 2.8 + 3.5, b.cz, 0.06, 0.09, 7, 8, { layer: 1 });
  E.cylinder(P.aviationRed, b.cx, GROUND + H + 6.45, b.cz, 0.18, 0.18, 0.36, 8, { layer: 0, cls: 'glow' });
}

function tenement(E: Emitter, b: BuildingSpec): void {
  const F = frame(b);
  const groundH = b.groundFloorHeight;
  const floorH = b.floorHeight;
  const upper = b.floors - 1;
  const H = b.bodyHeight;
  const accent = accentPalette(b.accent);
  const front = b.avenueSide;
  E.box(b.tint, b.cx, GROUND + H / 2, b.cz, b.w, H, b.d, { layer: 0 });
  E.box(P.plinth, b.cx, GROUND + 0.35, b.cz, b.w + 0.12, 0.7, b.d + 0.12, { layer: 0, ao: 0.85 });
  E.box(P.trimBand, b.cx, GROUND + groundH, b.cz, b.w + 0.26, 0.14, b.d + 0.26, { layer: 1 });
  E.box(P.trim, b.cx, GROUND + H - 0.5, b.cz, b.w + 0.34, 0.14, b.d + 0.34, { layer: 1 });
  E.box(P.trim, b.cx, GROUND + H - 0.16, b.cz, b.w + 0.62, 0.32, b.d + 0.62, { layer: 1 });
  const roofPalette = b.seed > 0.5 ? P.roofTile : P.roofSheet;
  const long = b.w >= b.d;
  const ridge = Math.max(0, long ? b.w - b.d : b.d - b.w);
  E.prism(roofPalette, hipRoofPositions(b.cx, GROUND + H, b.cz, long ? b.w : b.d, long ? b.d : b.w, b.roofHeight, ridge, 0.4, !long), { layer: 0 });
  for (const k of [-0.5, 0.5]) {
    const off = k * Math.max(ridge - 1, 1.2);
    const cxk = b.cx + (long ? off : 0);
    const czk = b.cz + (long ? 0 : off);
    E.box(b.tint, cxk, GROUND + H + b.roofHeight * 0.7 + 0.4, czk, 0.7, 1.3, 0.7, { layer: 1, ao: 0.85 });
    E.box(P.trim, cxk, GROUND + H + b.roofHeight * 0.7 + 1.1, czk, 0.82, 0.1, 0.82, { layer: 2 });
  }
  const doorAlong = 0.3;
  for (const s of ['+z', '-z', '+x', '-x'] as Side[]) {
    const bay = 2.7;
    for (const { i, along } of facadeGrid(F, s, bay)) {
      if (s === front && Math.abs(along - doorAlong) < 1.4) {
        // stairwell door bay
      } else if (s === front) {
        shopBay(E, b, F, s, i, along, bay);
      } else {
        windowAt(E, b, F, s, i, 0, along, GROUND + 1.0 + 0.9, 1.05, 1.8, true);
      }
      for (let f = 0; f < upper; f++) {
        const y0 = GROUND + groundH + f * floorH;
        const balcony = s === front && i % 2 === 1;
        if (balcony) {
          sideBox(E, P.trimBand, F, s, along, y0 + 0.06, 0.42, 1.8, 0.12, 0.84, { layer: 1, ao: 0.9 });
          sideBox(E, P.steel, F, s, along, y0 + 0.62, 0.82, 1.8, 0.04, 0.04, { layer: 2 });
          sideBox(E, P.steel, F, s, along, y0 + 1.12, 0.82, 1.8, 0.04, 0.04, { layer: 2 });
          for (const k of [-0.86, -0.29, 0.29, 0.86]) sideBox(E, P.steel, F, s, along + k, y0 + 0.62, 0.82, 0.04, 1.0, 0.04, { layer: 2 });
          const look = windowLook(b, s, i, f + 1);
          sidePlane(E, look.palette, F, s, along, y0 + 1.15, 0.015, 1.05, 2.15, { layer: 0, cls: 'glass', style: STYLE.glass, cohort: look.cohort });
          sideBox(E, P.trimBand, F, s, along, y0 + 2.3, 0.04, 1.35, 0.16, 0.14, { layer: 1 });
        } else {
          windowAt(E, b, F, s, i, f + 1, along, y0 + 0.95 + 0.92, 1.05, 1.85, true);
        }
      }
    }
  }
  doorAt(E, F, front, doorAlong, GROUND, 1.5, 2.7, null, true);
  if (b.entrance && b.entrance.side !== front) doorAt(E, F, b.entrance.side, b.entrance.along, GROUND, 1.3, 2.2, null, false);
  void accent;
}

/** A shop bay in world space: where it is, which way it faces, how wide it is. */
export interface Shopfront {
  block: number;
  bayIndex: number;
  x: number;
  y: number;
  z: number;
  /** Facade rotation about y, so an awning hangs the way the wall faces. */
  ry: number;
  width: number;
  /** Palette index of this bay's sign, so an awning matches the shop under it. */
  sign: number;
}

/** The bay width every shopfront is laid out on. */
const SHOP_BAY = 2.7;
/** Sign colours, cycled per bay. The awning over a bay takes the same one. */
const SHOP_SIGNS = [P.accentRose, P.accentBlue, P.accentGold, P.goodsB, P.roofSheet];
/** Where the stairwell door sits on the front, measured along the facade. */
const SHOP_DOOR_ALONG = 0.3;

/**
 * Every shop bay of a building, in world coordinates.
 *
 * The emitter and the awnings both read this. They used to have no way to agree: the
 * bays were computed inside the emitter from `facadeGrid`, so anything hung on a
 * shopfront afterwards would have had to recompute the same arithmetic and drift from it
 * the first time a bay width changed.
 */
export function shopfrontsOf(b: BuildingSpec): Shopfront[] {
  if (b.family !== 'tenement') return [];
  const F = frame(b);
  const front: Side = b.avenueSide;
  return facadeGrid(F, front, SHOP_BAY)
    .filter(({ along }) => Math.abs(along - SHOP_DOOR_ALONG) >= 1.4)
    .map(({ i, along }) => {
      const at = F.pos(front, along, GROUND + 3.05, 0.05);
      const sign = SHOP_SIGNS[(b.index + i) % SHOP_SIGNS.length];
      return { block: b.index, bayIndex: i, x: at.x, y: at.y, z: at.z, ry: at.ry, width: SHOP_BAY, sign };
    });
}

/** Shop display bay protruding from the wall, with visible interior and goods. */
function shopBay(E: Emitter, b: BuildingSpec, F: Frame, s: Side, i: number, along: number, bay: number): void {
  const sign = SHOP_SIGNS[(b.index + i) % SHOP_SIGNS.length];
  const gw = bay - 0.55;
  const gh = 2.3;
  const gy = GROUND + 0.5 + gh / 2;
  const out = 0.26;
  sideBox(E, P.interior, F, s, along, gy, 0.02, gw, gh, 0.03, { layer: 0, ao: 0.85 });
  const goods = [P.goodsA, P.goodsB, P.accentRose];
  for (let g = 0; g < 3; g++) {
    const gx = along - gw / 2 + 0.35 + (g * (gw - 0.7)) / 2;
    const gh2 = 0.42 + layoutHash01(b.index, i, g) * 0.3;
    sideBox(E, goods[(g + i) % goods.length], F, s, gx, GROUND + 0.95 + layoutHash01(b.index, i + 9, g) * 0.6, 0.12, 0.42, gh2, 0.16, { layer: 2 });
  }
  sideBox(E, b.tint, F, s, along, GROUND + 0.35, out / 2, gw + 0.16, 0.7, out, { layer: 1, ao: 0.72 });
  sideBox(E, b.tint, F, s, along - gw / 2 - 0.04, gy, out / 2, 0.08, gh, out, { layer: 1, ao: 0.8 });
  sideBox(E, b.tint, F, s, along + gw / 2 + 0.04, gy, out / 2, 0.08, gh, out, { layer: 1, ao: 0.8 });
  sideBox(E, b.tint, F, s, along, gy + gh / 2 + 0.04, out / 2, gw + 0.16, 0.08, out, { layer: 1, ao: 0.7 });
  sideBox(E, P.glass, F, s, along, gy, out - 0.02, gw, gh, 0.03, { layer: 1, cls: 'glassClear', style: STYLE.glass });
  sideBox(E, P.frame, F, s, along - gw / 2 - 0.04, gy, out, 0.08, gh, 0.06, { layer: 2 });
  sideBox(E, P.frame, F, s, along + gw / 2 + 0.04, gy, out, 0.08, gh, 0.06, { layer: 2 });
  sideBox(E, sign, F, s, along, GROUND + 3.05, 0.05, bay - 0.3, 0.55, 0.1, { layer: 1 });
  sideBox(E, P.trim, F, s, along, GROUND + 3.05, 0.11, bay - 1.3, 0.16, 0.02, { layer: 2 });
  sideBox(E, sign, F, s, along + (bay - 0.3) / 2 - 0.05, GROUND + 2.55, 0.42, 0.06, 0.42, 0.7, { layer: 2 });
  // No awning is baked here any more. Every other bay used to get a fixed tilted sheet,
  // which cannot open at ten and close at six: it is merged into the cluster's static
  // geometry. `Awnings.ts` hangs a moving one on the bays that have one.
}

function walkup(E: Emitter, b: BuildingSpec): void {
  const F = frame(b);
  const H = b.bodyHeight;
  const floorH = b.floorHeight;
  const accent = accentPalette(b.accent);
  const long = b.w >= b.d;
  const stairSide: Side = long ? (b.cz > 0 ? '-z' : '+z') : b.cx > 0 ? '-x' : '+x';
  E.box(b.tint, b.cx, GROUND + H / 2, b.cz, b.w, H, b.d, { layer: 0 });
  E.box(P.plinth, b.cx, GROUND + 0.25, b.cz, b.w + 0.12, 0.5, b.d + 0.12, { layer: 0, ao: 0.85 });
  const L = F.len(stairSide);
  const stairAlongs = [-L / 4, L / 4];
  for (const s of ['+z', '-z', '+x', '-x'] as Side[]) {
    for (const { i, along } of facadeGrid(F, s, 3.2)) {
      if (s === stairSide && stairAlongs.some((a) => Math.abs(a - along) < 1.6)) continue;
      for (let f = 0; f < b.floors; f++) windowAt(E, b, F, s, i, f, along, GROUND + f * floorH + 0.9 + 0.68, 1.25, 1.35, false);
    }
  }
  for (const a of stairAlongs) {
    doorAt(E, F, stairSide, a, GROUND, 1.1, 2.1, accent, false);
    for (let f = 0; f < b.floors - 1; f++) {
      const yc = GROUND + (f + 1) * floorH + 0.2;
      // Layer 0 like every other pane: at distance a walkup loses the frames and sills
      // around its stairwell window, not the window. This sat in layer 1 while no walkup
      // was inside the rendered fragment, so nothing had ever drawn it far away.
      sidePlane(E, P.glass, F, stairSide, a, yc, 0.015, 0.8, 1.1, { layer: 0, cls: 'glass', style: STYLE.glass });
      sideBox(E, P.trim, F, stairSide, a, yc - 0.6, 0.05, 1.0, 0.07, 0.16, { layer: 2 });
    }
  }
  E.prism(P.roofSheet, gableRoofPositions(b.cx, GROUND + H, b.cz, long ? b.w : b.d, long ? b.d : b.w, b.roofHeight, 0.45, !long), { layer: 0 });
  for (const k of [-0.3, 0.3]) {
    const off = k * (long ? b.w : b.d);
    E.box(b.tint, b.cx + (long ? off : 0), GROUND + H + b.roofHeight * 0.6 + 0.4, b.cz + (long ? 0 : off), 0.55, 1.1, 0.55, { layer: 1, ao: 0.85 });
  }
}

export function emitBuilding(b: BuildingSpec): Cluster {
  const E = new Emitter();
  if (b.family === 'tower') tower(E, b);
  else if (b.family === 'tenement') tenement(E, b);
  else if (b.family === 'walkup') walkup(E, b);
  else slab(E, b);
  const height = b.bodyHeight + b.roofHeight;
  return E.cluster(`building-${b.index}`, [b.cx, GROUND + height / 2, b.cz], Math.hypot(b.w, b.d, height) / 2);
}
