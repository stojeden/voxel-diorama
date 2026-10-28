import { describe, expect, test, vi } from 'vitest';
import { SLONECZNE, sloneczneSeed, wingContains } from './layout';
vi.mock('../../core/WorldVariant', () => ({ IS_SLONECZNE: true }));
import {
  ALL_BUS_STOPS, BLOCK_CONFIGS, BUILDING_ACCESS_CELLS, BUILDING_ENTRANCES,
  BUS_ROUTE_CURVE, BUS_STOPS, BUS_THROUGH_ROUTE_CURVE, BUS_THROUGH_STOPS,
  COW_MEADOW, KIOSK_MAIN, KIOSK_SPECS, ROAD_RECTS, STATION_STOPS, TRAIN_ROUTE_CURVE,
  WORLD_HALF_SIZE, getTunnelBounds, isOnRoad,
  TREE_POSITIONS, STATIC_PROP_FOOTPRINTS, distancePointToFootprint, stationPlatformCells,
} from '../WorldLayout';
import { stationPassengerRoutes } from '../StationNavigation';

describe('Słoneczne B3 deterministic layout', () => {
  test('stable identities, five straight groups and one connected multiwing 21', () => {
    expect(new Set(BLOCK_CONFIGS.map(b => b.id)).size).toBe(BLOCK_CONFIGS.length);
    const groups = new Map<string, typeof BLOCK_CONFIGS>();
    for (const b of BLOCK_CONFIGS) groups.set(b.groupId!, [...(groups.get(b.groupId!) ?? []), b]);
    expect([...groups.values()].filter(wings => wings.length === 1)).toHaveLength(5);
    const complex = groups.get('sloneczne/building-21')!;
    expect(complex).toHaveLength(5);
    const reached = new Set([complex[0]]);
    for (let pass = 0; pass < complex.length; pass++) for (const b of complex) {
      if ([...reached].some(a =>
        ((a.x + a.w === b.x || b.x + b.w === a.x) && Math.min(a.z + a.d, b.z + b.d) > Math.max(a.z, b.z)) ||
        ((a.z + a.d === b.z || b.z + b.d === a.z) && Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x)))) reached.add(b);
    }
    expect(reached.size).toBe(complex.length);
    expect(complex.filter(b => b.entryLabel === '21F')).toHaveLength(1);
    expect(complex.find(b => b.entryLabel === '21F')?.entranceSide).toBe('+z');
    expect(sloneczneSeed(complex[0].id!)).toBe(sloneczneSeed(complex[0].id!));
    expect(sloneczneSeed(complex[0].id!)).not.toBe(sloneczneSeed(complex[1].id!));
  });

  test('building wings have no volume overlaps, road incursions or lake incursions', () => {
    for (let i = 0; i < BLOCK_CONFIGS.length; i++) {
      const b = BLOCK_CONFIGS[i];
      for (const other of BLOCK_CONFIGS.slice(i + 1)) {
        const overlapX = Math.min(b.x + b.w, other.x + other.w) - Math.max(b.x, other.x);
        const overlapZ = Math.min(b.z + b.d, other.z + other.d) - Math.max(b.z, other.z);
        expect(overlapX > 0 && overlapZ > 0, `${b.id} overlaps ${other.id}`).toBe(false);
      }
      for (let x = b.x; x < b.x + b.w; x++) for (let z = b.z; z < b.z + b.d; z++) {
        expect(isOnRoad(x, z), `${b.id} road at ${x},${z}`).toBe(false);
        expect(((x - SLONECZNE.lake.x) / SLONECZNE.lake.radiusX) ** 2 + ((z - SLONECZNE.lake.z) / SLONECZNE.lake.radiusZ) ** 2).toBeGreaterThan(1);
      }
    }
  });

  test('exterior entrances and their paths never enter another building', () => {
    expect(BUILDING_ENTRANCES).toHaveLength(BLOCK_CONFIGS.length);
    for (const entry of BUILDING_ENTRANCES) {
      expect(BLOCK_CONFIGS.some(b => wingContains(b as typeof SLONECZNE.buildings[number], entry.outsideX, entry.outsideZ)), entry.block.id).toBe(false);
    }
    for (const [x, z] of BUILDING_ACCESS_CELLS) {
      expect(BLOCK_CONFIGS.some(b => wingContains(b as typeof SLONECZNE.buildings[number], x, z)), `path ${x},${z}`).toBe(false);
    }
  });

  test('two distinct bus routes, three local stops, one through stop and one northern station', () => {
    expect(BUS_ROUTE_CURVE).not.toBe(BUS_THROUGH_ROUTE_CURVE);
    expect(BUS_STOPS.map(s => s.id)).toEqual(SLONECZNE.stops.map(s => s.id));
    expect(BUS_THROUGH_STOPS.map(s => s.id)).toEqual(['sloneczne/stop-p0']);
    expect(ALL_BUS_STOPS).toHaveLength(4);
    expect(STATION_STOPS).toHaveLength(1);
    expect(STATION_STOPS[0].label).toBe('Słoneczne');
    expect(TRAIN_ROUTE_CURVE.getTangentAt(0.5).x).toBeLessThan(0);
    expect(stationPlatformCells(STATION_STOPS[0]).every(c => c.z < SLONECZNE.railZ)).toBe(true);
    expect(stationPassengerRoutes(STATION_STOPS[0]).every(r => r.path.every(p => p.z < SLONECZNE.railZ))).toBe(true);
    for (let i = 0; i <= 500; i++) {
      const p = TRAIN_ROUTE_CURVE.getPointAt(i / 500);
      expect(p.z).toBeCloseTo(125);
      expect(p.y).toBe(0);
    }
    expect(getTunnelBounds().every(b => b.minZ === 121 && b.maxZ === 129)).toBe(true);
  });

  test('the complete 8 m bus footprint stays on visible motor roads and clear wings', () => {
    const offRoad: string[] = [];
    for (const curve of [BUS_ROUTE_CURVE, BUS_THROUGH_ROUTE_CURVE]) {
      for (let i = 0; i <= 2000; i++) {
        const p = curve.getPointAt(i / 2000);
        if (Math.abs(p.x) > WORLD_HALF_SIZE) continue;
        expect(isOnRoad(p.x, p.z), `bus outside road ${p.x.toFixed(2)},${p.z.toFixed(2)}`).toBe(true);
        expect(BLOCK_CONFIGS.some(b => wingContains(b as typeof SLONECZNE.buildings[number], p.x, p.z))).toBe(false);
        const tangent = curve.getTangentAt(i / 2000).normalize();
        for (const along of [-4, 0, 4]) for (const side of [-1.25, 1.25]) {
          const x = p.x + tangent.x * along - tangent.z * side;
          const z = p.z + tangent.z * along + tangent.x * side;
          if (Math.abs(x) > WORLD_HALF_SIZE) continue;
          if (!isOnRoad(x, z) && offRoad.length < 30) offRoad.push(`${x.toFixed(2)},${z.toFixed(2)}`);
          expect(BLOCK_CONFIGS.some(b => wingContains(b as typeof SLONECZNE.buildings[number], x, z)), `bus hits wing ${x},${z}`).toBe(false);
        }
      }
    }
    expect(offRoad, 'bus corners outside road').toEqual([]);
  });

  test('southern meadow remains roadless; inner shop is separate from the UFO grocery', () => {
    expect(ROAD_RECTS.every(r => r.minZ > SLONECZNE.meadow.maxZ)).toBe(true);
    expect(COW_MEADOW.z + COW_MEADOW.wanderRadius).toBeLessThan(SLONECZNE.meadow.maxZ);
    expect(KIOSK_SPECS).toHaveLength(1);
    expect(KIOSK_MAIN).toEqual({ x: 70, z: 83 });
    expect(SLONECZNE.services.find(s => s.kind === 'inner')?.id).toBe('sloneczne/shop-inner');
    expect(SLONECZNE.services.find(s => s.kind === 'night')?.id).toBe('sloneczne/night');
  });

  test('every logical block has nearby motor access, and trees avoid services/court/parking', () => {
    const groups = new Set(BLOCK_CONFIGS.map(b => b.groupId));
    for (const group of groups) {
      const wings = BLOCK_CONFIGS.filter(b => b.groupId === group);
      const distance = Math.min(...wings.flatMap(b => ROAD_RECTS.map(r => {
        const dx = Math.max(r.minX - (b.x + b.w - 1), b.x - r.maxX, 0);
        const dz = Math.max(r.minZ - (b.z + b.d - 1), b.z - r.maxZ, 0);
        return Math.hypot(dx, dz);
      })));
      expect(distance, `${group} has no vehicle access`).toBeLessThanOrEqual(6);
    }
    for (const [x, z] of TREE_POSITIONS) {
      expect(z).toBeGreaterThanOrEqual(SLONECZNE.meadow.maxZ);
      for (const footprint of STATIC_PROP_FOOTPRINTS) expect(distancePointToFootprint(x, z, footprint)).toBeGreaterThanOrEqual(3.5);
    }
  });
});
