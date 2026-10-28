import { describe, expect, it } from 'vitest';
import { emitSloneczneServices } from './Services';
import { SLONECZNE } from './layout';
import { P } from '../hybrid/palette';
import { GROUND_SURFACE_Y } from '../WorldLayout';

describe('estate service shells', () => {
  const clusters = emitSloneczneServices();
  it('retains independent services and the small shop without duplicating the UFO grocery', () => {
    expect(clusters).toHaveLength(6);
    expect(new Set(clusters.map(c => c.id)).size).toBe(6);
    expect(clusters.some(c => c.id === 'sloneczne/shop-inner')).toBe(true);
    expect(clusters.some(c => c.id === 'sloneczne/grocery')).toBe(false);
  });
  it('keeps the inner awning below the sign fascia rather than through the text', () => {
    const s = SLONECZNE.services.find(s => s.kind === 'inner')!;
    const canopy = clusters.find(c => c.id === s.id)!.primitives.find(p =>
      p.kind === 'box' && p.rx === 0.12)!;
    expect(canopy.kind).toBe('box');
    if (canopy.kind !== 'box') return;
    const top = canopy.y + canopy.h / 2 + canopy.d / 2 * Math.sin(canopy.rx);
    const fasciaBottom = GROUND_SURFACE_Y + Math.min(s.h - 0.45, 3.3) - 0.35;
    expect(top).toBeLessThan(fasciaBottom);
  });
  it('uses clear panes and keeps the night shop on an independent emissive entry', () => {
    const panes = clusters.flatMap(c => c.primitives.filter(p => p.cls === 'glassClear'));
    expect(panes.length).toBeGreaterThan(10);
    const nocturnal = clusters.find(c => c.id === 'sloneczne/night')!;
    expect(nocturnal.primitives.some(p => p.palette === P.nightGlow)).toBe(true);
    expect(nocturnal.primitives.some(p => p.palette === P.shopGlow)).toBe(false);
  });
});
