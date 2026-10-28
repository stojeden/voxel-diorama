import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RoadPortals, roadBoundaryVisible } from './RoadPortals';

describe('road portal boundary contract', () => {
  it('hides only when the whole vehicle passed the plane and restores on return', () => {
    const boundary = { axis: 'x', min: -160, max: 160 } as const;
    expect(roadBoundaryVisible({ x: 163.9, z: 101 }, boundary, 4)).toBe(true);
    expect(roadBoundaryVisible({ x: 164.1, z: 101 }, boundary, 4)).toBe(false);
    expect(roadBoundaryVisible({ x: -164.1, z: 105 }, boundary, 4)).toBe(false);
    expect(roadBoundaryVisible({ x: -163.9, z: 105 }, boundary, 4)).toBe(true);
    expect(roadBoundaryVisible({ x: 0, z: 105 }, boundary, 4)).toBe(true);
  });

  it('works on a second axis without coupling the boundary to the route clock', () => {
    const boundary = { axis: 'z', min: -80, max: 80 } as const;
    expect(roadBoundaryVisible({ x: 999, z: 82 }, boundary, 2)).toBe(true);
    expect(roadBoundaryVisible({ x: 0, z: -82.01 }, boundary, 2)).toBe(false);
  });

  it('owns just two portal cores/rings and disposes idempotently', () => {
    const scene = new THREE.Scene();
    const specs = [
      { id: 'west', x: -160, z: 103, axis: 'x' as const },
      { id: 'east', x: 160, z: 103, axis: 'x' as const },
    ];
    const portals = new RoadPortals(scene, specs);
    expect(scene.children).toHaveLength(1);
    expect(scene.children[0].children).toHaveLength(4);
    portals.update(1, 1 / 60, [new THREE.Vector3(-155, 0, 101)]);
    expect(portals.getSpecs()).toEqual(specs);
    portals.dispose();
    portals.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
