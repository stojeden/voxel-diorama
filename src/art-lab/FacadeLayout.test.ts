import { describe, expect, test } from 'vitest';
import { SECONDARY_OPENINGS, windowParts } from './FacadeLayout';
import { ENTRY } from './Layout';

describe('B3 secondary facade architecture', () => {
  test('each gable has one smaller room-window stack, not a duplicate front', () => {
    for (const side of ['east', 'west'] as const) {
      const windows = SECONDARY_OPENINGS.filter(w => w.side === side);
      expect(windows).toHaveLength(4);
      expect(new Set(windows.map(w => w.along)).size).toBe(1);
      expect(windows.every(w => w.width === .85 && w.height === 1.25)).toBe(true);
      expect(windows.map(w => w.y)).toEqual([1.55, 4.55, 7.55, 10.55]);
    }
  });
  test('rear apartments and stairwell are distinct; stair windows align with the entry', () => {
    const rear = SECONDARY_OPENINGS.filter(w => w.side === 'rear');
    expect(rear).toHaveLength(12);
    expect(rear.filter(w => w.use === 'apartment')).toHaveLength(8);
    const stairs = rear.filter(w => w.use === 'stair');
    expect(stairs).toHaveLength(4);
    expect(stairs.every(w => w.along === ENTRY.x)).toBe(true);
    expect(stairs.map(w => w.y)).toEqual([2.6, 5.6, 8.6, 11.1]);
  });
  test('actual window parts face outward and remain inside the wall extents', () => {
    for (const opening of SECONDARY_OPENINGS) {
      const parts = windowParts(opening);
      expect(parts.some(p => p.role === 'glazing')).toBe(true);
      for (const p of parts) {
        expect(p.y - p.h / 2).toBeGreaterThan(.5);
        expect(p.y + p.h / 2).toBeLessThan(12);
        if (opening.side === 'rear') {
          expect(p.z + p.d / 2).toBeLessThanOrEqual(-7);
          expect(p.x - p.w / 2).toBeGreaterThan(-7);
          expect(p.x + p.w / 2).toBeLessThan(1);
        } else {
          expect(p.z - p.d / 2).toBeGreaterThan(-7);
          expect(p.z + p.d / 2).toBeLessThan(-2);
          if (opening.side === 'east') expect(p.x - p.w / 2).toBeGreaterThanOrEqual(1);
          else expect(p.x + p.w / 2).toBeLessThanOrEqual(-7);
        }
      }
    }
  });
  test('glass is in front of the reveal and not coplanar with the wall', () => {
    for (const opening of SECONDARY_OPENINGS) {
      const parts = windowParts(opening);
      const reveal = parts.find(p => p.role === 'reveal')!;
      const glass = parts.find(p => p.role === 'glazing')!;
      if (opening.side === 'rear') expect(glass.z + glass.d / 2).toBeLessThan(reveal.z - reveal.d / 2);
      else if (opening.side === 'east') expect(glass.x - glass.w / 2).toBeGreaterThan(reveal.x + reveal.w / 2);
      else expect(glass.x + glass.w / 2).toBeLessThan(reveal.x - reveal.w / 2);
    }
  });
});
