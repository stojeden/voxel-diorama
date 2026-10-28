import { describe, expect, test } from 'vitest';
import type { BuildingSpec } from './CityModel';
import { buildingIdHash, exposedFacadeSpans, facadeOpeningIsExposed, joinedFacadesOf } from './SegmentFacades';

const wing = (id: string, x: number, z: number, w: number, d: number, groupId = 'estate/block'): BuildingSpec => ({
  id, groupId, index: 0, family: 'slab', pointTower: false,
  x, z, w, d, cx: x + w / 2 - 0.5, cz: z + d / 2 - 0.5,
  heightMetres: 18, bodyHeight: 16.8, floorHeight: 2.8, floors: 6,
  groundFloorHeight: 2.8, roof: 'flat', roofHeight: 0,
  accent: 0, tint: 0, seed: 0, entrance: null, avenueSide: '+z',
});

describe('joined wing facades', () => {
  test('finds a partial butt joint and removes only its covered horizontal interval', () => {
    const a = wing('a', 0, 0, 30, 10);
    const b = wing('b', 20, 10, 10, 20);
    a.joined = joinedFacadesOf(a, [a, b]);
    b.joined = joinedFacadesOf(b, [a, b]);
    expect(a.joined['+z']).toEqual([{ from: 5, to: 15, height: 16.8 }]);
    expect(b.joined['-z']).toEqual([{ from: -5, to: 5, height: 16.8 }]);
    expect(exposedFacadeSpans(a, '+z')).toEqual([[-15, 5]]);
    expect(exposedFacadeSpans(b, '-z')).toEqual([]);
    expect(facadeOpeningIsExposed(a, '+z', 3, 3)).toBe(true);
    expect(facadeOpeningIsExposed(a, '+z', 5, 3)).toBe(false);
    expect(facadeOpeningIsExposed(a, '+z', 10, 3)).toBe(false);
  });

  test('unrelated neighbours and gapped wings cannot erase each other', () => {
    const a = wing('a', 0, 0, 30, 10);
    const different = wing('b', 20, 10, 10, 20, 'another/block');
    const gapped = wing('c', 20, 10.1, 10, 20);
    expect(joinedFacadesOf(a, [a, different, gapped])).toEqual({});
  });

  test('keeps the portion of the facade above a shorter neighbour', () => {
    const a = wing('a', 0, 0, 30, 10);
    const shorter = { ...wing('b', 20, 10, 10, 20), bodyHeight: 8.4 };
    a.joined = joinedFacadesOf(a, [a, shorter]);
    expect(exposedFacadeSpans(a, '+z', 7)).toEqual([[-15, 5]]);
    expect(exposedFacadeSpans(a, '+z', 9)).toEqual([[-15, 15]]);
  });

  test('subtracts disjoint and overlapping contacts without a negative span', () => {
    const a = wing('a', 0, 0, 30, 10);
    a.joined = { '+z': [
      { from: -12, to: -5, height: 18 },
      { from: -7, to: 0, height: 18 },
      { from: 5, to: 9, height: 18 },
    ] };
    expect(exposedFacadeSpans(a, '+z')).toEqual([[-15, -12], [0, 5], [9, 15]]);
  });

  test('object hash is stable and not affected by unrelated objects', () => {
    const before = buildingIdHash('sloneczne/building-21/wing-e');
    buildingIdHash('another-neighbour');
    expect(buildingIdHash('sloneczne/building-21/wing-e')).toBe(before);
    expect(buildingIdHash('sloneczne/building-21/wing-d')).not.toBe(before);
  });
});
