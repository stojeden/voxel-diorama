import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createSloneczneTraffic, trafficSpeedForGap, trafficBodiesOverlap } from './Traffic';

describe('bounded estate traffic', () => {
  it('slows for headway without accelerating beyond the cruise speed', () => {
    expect(trafficSpeedForGap(5)).toBe(0);
    expect(trafficSpeedForGap(9)).toBe(0);
    expect(trafficSpeedForGap(12)).toBeCloseTo(2.7);
    expect(trafficSpeedForGap(Infinity)).toBe(7);
  });

  it('separates opposite lanes but catches crossing body footprints', () => {
    expect(trafficBodiesOverlap({ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 4, z: 0 }, { x: 0, z: -1 })).toBe(false);
    expect(trafficBodiesOverlap({ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 0 })).toBe(true);
  });

  it('uses eight stable cars in three shared instanced draws and disposes them', () => {
    const scene = new THREE.Scene();
    const traffic = createSloneczneTraffic(scene);
    expect(scene.children).toHaveLength(1);
    expect(scene.children[0].children).toHaveLength(3);
    expect(scene.children[0].children.every(o => o instanceof THREE.InstancedMesh)).toBe(true);
    const start = traffic.getDebugState();
    const stablePositions = traffic.getPositions();
    expect(start).toHaveLength(8);
    expect(new Set(start.map(car => car.id)).size).toBe(8);
    traffic.update(1, 0);
    expect(traffic.getPositions()).toBe(stablePositions);
    const moved = traffic.getDebugState();
    expect(moved.every(car => car.progress >= 0 && car.progress < 1 && car.position.every(Number.isFinite))).toBe(true);
    expect(moved.some((car, i) => car.progress !== start[i].progress)).toBe(true);
    traffic.dispose(); traffic.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('starts with the same layout independent of global randomness and ignores invalid delta', () => {
    const a = createSloneczneTraffic(new THREE.Scene());
    const b = createSloneczneTraffic(new THREE.Scene());
    expect(a.getDebugState()).toEqual(b.getDebugState());
    const before = a.getDebugState();
    a.update(Number.NaN, 0);
    a.update(-1, 0);
    expect(a.getDebugState()).toEqual(before);
    a.dispose(); b.dispose();
  });
});
