import type { BuildingSpec, Side } from './CityModel';

export interface JoinedFacade {
  from: number;
  to: number;
  /** Neighbour body height above the common ground plane. */
  height: number;
}

export type JoinedFacades = Partial<Record<Side, JoinedFacade[]>>;

/** Stable per-object hashing; inserting another plot cannot repaint this one. */
export function buildingIdHash(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** Butt-joined rectangular wings share only a boundary, never overlapping volumes. */
export function joinedFacadesOf(b: BuildingSpec, buildings: readonly BuildingSpec[]): JoinedFacades {
  const joined: JoinedFacades = {};
  if (!b.groupId) return joined;
  const epsilon = 1e-6;
  const add = (side: Side, lo: number, hi: number, center: number, height: number) => {
    if (hi - lo > epsilon) (joined[side] ??= []).push({ from: lo - center, to: hi - center, height });
  };
  for (const n of buildings) {
    if (n === b || n.groupId !== b.groupId) continue;
    const x0 = Math.max(b.cx - b.w / 2, n.cx - n.w / 2);
    const x1 = Math.min(b.cx + b.w / 2, n.cx + n.w / 2);
    const z0 = Math.max(b.cz - b.d / 2, n.cz - n.d / 2);
    const z1 = Math.min(b.cz + b.d / 2, n.cz + n.d / 2);
    if (Math.abs(b.cz + b.d / 2 - (n.cz - n.d / 2)) < epsilon) add('+z', x0, x1, b.cx, n.bodyHeight);
    if (Math.abs(b.cz - b.d / 2 - (n.cz + n.d / 2)) < epsilon) add('-z', x0, x1, b.cx, n.bodyHeight);
    if (Math.abs(b.cx + b.w / 2 - (n.cx - n.w / 2)) < epsilon) add('+x', z0, z1, b.cz, n.bodyHeight);
    if (Math.abs(b.cx - b.w / 2 - (n.cx + n.w / 2)) < epsilon) add('-x', z0, z1, b.cz, n.bodyHeight);
  }
  for (const intervals of Object.values(joined)) intervals.sort((a, c) => a.from - c.from);
  return joined;
}

/** Visible horizontal pieces of a facade at a specified height. */
export function exposedFacadeSpans(b: BuildingSpec, side: Side, height = 0): Array<[number, number]> {
  const length = side === '+x' || side === '-x' ? b.d : b.w;
  let spans: Array<[number, number]> = [[-length / 2, length / 2]];
  for (const joint of b.joined?.[side] ?? []) {
    if (joint.height <= height) continue;
    const next: Array<[number, number]> = [];
    for (const [lo, hi] of spans) {
      if (joint.to <= lo || joint.from >= hi) { next.push([lo, hi]); continue; }
      if (joint.from > lo) next.push([lo, Math.min(hi, joint.from)]);
      if (joint.to < hi) next.push([Math.max(lo, joint.to), hi]);
    }
    spans = next;
  }
  return spans;
}

export function facadeOpeningIsExposed(b: BuildingSpec, side: Side, along: number, width: number, height = 0): boolean {
  return exposedFacadeSpans(b, side, height).some(([lo, hi]) => along - width / 2 >= lo - 1e-6 && along + width / 2 <= hi + 1e-6);
}
