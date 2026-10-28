import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createBus } from './Bus';
import { busStopWaitingPlacements } from './BusStopNavigation';
import { BUS_STOPS, type BusStop } from './WorldLayout';
import { wallClock01 } from '../units.testing';

function line(offset: number) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(offset - 20, 0, 400), new THREE.Vector3(offset + 20, 0, 400),
    new THREE.Vector3(offset + 20, 0, 420), new THREE.Vector3(offset - 20, 0, 420),
  ], true, 'centripetal');
  const stop: BusStop = {
    ...BUS_STOPS[0], label: `line-${offset}`, atT: 0.1,
    shelterX: offset, shelterZ: 395,
  };
  return { curve, stop };
}

describe('independent bus lines', () => {
  it('keeps curve, progress, crowds and stop state local to each instance', () => {
    const scene = new THREE.Scene();
    const local = line(0), through = line(200);
    const a = createBus(scene, undefined, { route: local.curve, stops: [local.stop], crossingEnabled: false, lineId: 'local' });
    const b = createBus(scene, undefined, { route: through.curve, stops: [through.stop], crossingEnabled: false, lineId: 'through' });
    a.seekRouteProgress(0.35);
    b.seekRouteProgress(0.7);
    a.update(0, 0, true, wallClock01(0.5));
    b.update(0, 0, true, wallClock01(0.5));
    expect(a.getRouteProgress()).toBeCloseTo(0.35, 12);
    expect(b.getRouteProgress()).toBeCloseTo(0.7, 12);
    expect(a.getRouteState().stops).toEqual([local.stop.label]);
    expect(b.getRouteState().stops).toEqual([through.stop.label]);
    expect(a.getPosition().x).toBeLessThan(100);
    expect(b.getPosition().x).toBeGreaterThan(100);
    expect(a.getCrossingState().onCrossing).toBe(false);
    expect(a.getCrossingState().held).toBe(false);
    expect(a.debugStartDwell(through.stop.label)).toBe(false);
    expect(b.debugStartDwell(through.stop.label)).toBe(true);
    expect(a.getPassengerDebugState().every(p => p.stop === local.stop.label)).toBe(true);
    expect(b.getPassengerDebugState().every(p => p.stop === through.stop.label)).toBe(true);
    a.dispose(); b.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('computes door positions from the line curve rather than the default global curve', () => {
    const { curve, stop } = line(300);
    const placements = busStopWaitingPlacements(stop, curve);
    expect(placements).toHaveLength(4);
    expect(placements.every(p => p.doorPos.x > 200 && p.doorPos.z > 390)).toBe(true);
  });

  it('rejects a line without stops before allocating scene resources', () => {
    const scene = new THREE.Scene();
    expect(() => createBus(scene, undefined, { stops: [] })).toThrow(/non-empty/);
    expect(scene.children).toHaveLength(0);
  });

  it('brakes behind a car in its lane without freezing for a car behind', () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-300, 0, 400), new THREE.Vector3(300, 0, 400),
      new THREE.Vector3(300, 0, 430), new THREE.Vector3(-300, 0, 430),
    ], true, 'centripetal');
    const stop = { ...line(0).stop, atT: 0.8 };
    const obstacles: THREE.Vector3[] = [];
    const bus = createBus(new THREE.Scene(), undefined, {
      route: curve, stops: [stop], crossingEnabled: false, obstacles: () => obstacles,
    });
    bus.seekRouteProgress(0.1);
    bus.update(0, 0, false, wallClock01(0.5));
    obstacles.push(bus.getPosition().addScaledVector(bus.getDirection(), 11));
    for (let i = 0; i < 180; i++) bus.update(1 / 60, 0, false, wallClock01(0.5));
    expect(bus.getCrossingState().speed).toBeLessThan(1);
    expect(bus.getPosition().distanceTo(obstacles[0])).toBeGreaterThan(6.2);
    obstacles[0].copy(bus.getPosition()).addScaledVector(bus.getDirection(), -10);
    for (let i = 0; i < 180; i++) bus.update(1 / 60, 0, false, wallClock01(0.5));
    expect(bus.getCrossingState().speed).toBeGreaterThan(6);
    bus.dispose();
  });
});
