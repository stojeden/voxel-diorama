import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { CityModel, Side } from './CityModel';
import type { emitBuilding as EmitBuilding } from './architecture';

let model: CityModel;
let emitBuilding: typeof EmitBuilding;
let ground: number;

beforeAll(async () => {
  vi.stubGlobal('window', { location: { search: '?layout=sloneczne' } });
  vi.resetModules();
  const city = await import('./CityModel');
  const architecture = await import('./architecture');
  model = city.buildCityModel();
  ground = city.GROUND;
  emitBuilding = architecture.emitBuilding;
});

afterAll(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('Sloneczne connected architecture', () => {
  test('retains independent spatial wing clusters and one 21F entrance in the folded complex', () => {
    const wings = model.buildings.filter(b => b.groupId === 'sloneczne/building-21');
    expect(wings.length).toBeGreaterThanOrEqual(4);
    expect(new Set(wings.map(b => b.id)).size).toBe(wings.length);
    const entries = wings.flatMap(b => b.entrances ?? []);
    expect(entries.length).toBeGreaterThan(wings.length);
    expect(entries.filter(e => e.label === '21F')).toHaveLength(1);
    expect(entries.find(e => e.label === '21F')?.side).toBe('+z');
    for (const b of wings) {
      expect(b.family).toBe('slab');
      expect(b.pointTower).toBe(false);
      expect(b.joined).toBeDefined();
    }
  });

  test('body triangle soup has no interior vertical face at any shared wing join', () => {
    let joins = 0;
    for (const b of model.buildings) {
      const body = emitBuilding(b).primitives.find(p => p.kind === 'prism' && p.style === 1 && p.layer === 0);
      expect(body, b.id).toBeDefined();
      if (!body || body.kind !== 'prism') continue;
      for (const [side, contacts] of Object.entries(b.joined ?? {}) as Array<[Side, NonNullable<typeof b.joined>[Side]]>) {
        for (const contact of contacts ?? []) {
          joins++;
          const xFace = side === '+x' || side === '-x';
          const plane = xFace ? b.cx + (side === '+x' ? 1 : -1) * b.w / 2 : b.cz + (side === '+z' ? 1 : -1) * b.d / 2;
          for (let i = 0; i < body.positions.length; i += 9) {
            const vertices = [0, 3, 6].map(k => ({ x: body.positions[i + k], y: body.positions[i + k + 1], z: body.positions[i + k + 2] }));
            if (!vertices.every(v => Math.abs((xFace ? v.x : v.z) - plane) < 0.001)) continue;
            // A roof triangle may share one boundary edge, but never all three vertices.
            const along = vertices.reduce((sum, v) => sum + (xFace ? v.z - b.cz : v.x - b.cx), 0) / 3;
            const height = vertices.reduce((sum, v) => sum + v.y - ground, 0) / 3;
            expect(along > contact.from + 0.001 && along < contact.to - 0.001 && height < contact.height - 0.001,
              `${b.id} has internal triangle on ${side}`).toBe(false);
          }
        }
      }
    }
    expect(joins).toBeGreaterThan(8);
  });

  test('moving a stable-ID wing to another array index cannot repaint its windows or rooftop equipment', () => {
    const b = model.buildings[0];
    expect(emitBuilding({ ...b, index: b.index + 1000 }).primitives).toEqual(emitBuilding(b).primitives);
  });

  test('entry canopies stay outside hidden shared facades', async () => {
    const { facadeOpeningIsExposed } = await import('./SegmentFacades');
    for (const b of model.buildings) for (const entry of b.entrances ?? []) {
      expect(facadeOpeningIsExposed(b, entry.side, entry.along, 3), entry.id).toBe(true);
    }
  });
});
