import * as THREE from 'three';

export { roadBoundaryVisible, type RoadBoundary } from './RoadBoundary';

export interface RoadPortalSpec {
  id: string;
  x: number;
  z: number;
  axis: 'x' | 'z';
}

interface PortalVisual {
  spec: RoadPortalSpec;
  ring: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  pulse: number;
}

/** A small road-specific effect, separate from the train's tunnel/portal machinery. */
export class RoadPortals {
  private readonly group = new THREE.Group();
  private readonly ringGeometry = new THREE.TorusGeometry(4.7, 0.12, 6, 40);
  private readonly coreGeometry = new THREE.CircleGeometry(4.57, 40);
  private readonly coreMaterial = new THREE.MeshBasicMaterial({ color: 0x090c24, side: THREE.DoubleSide });
  private readonly portals: PortalVisual[] = [];
  private disposed = false;

  constructor(scene: THREE.Scene, specs: readonly RoadPortalSpec[]) {
    this.group.name = 'sloneczne/road-portals';
    for (const spec of specs) {
      const material = new THREE.MeshBasicMaterial({
        color: 0x7764ff, transparent: true, opacity: 0.65,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(this.ringGeometry, material);
      const core = new THREE.Mesh(this.coreGeometry, this.coreMaterial);
      ring.name = `${spec.id}/ring`;
      core.name = `${spec.id}/boundary`;
      for (const mesh of [ring, core]) {
        mesh.position.set(spec.x, 2.45, spec.z);
        mesh.scale.y = 0.64;
        mesh.rotation.y = spec.axis === 'x' ? Math.PI / 2 : 0;
      }
      this.group.add(core, ring);
      this.portals.push({ spec, ring, pulse: 0 });
    }
    scene.add(this.group);
  }

  update(elapsed: number, delta: number, vehiclePositions: readonly THREE.Vector3[]): void {
    for (const portal of this.portals) {
      let distance = Number.POSITIVE_INFINITY;
      for (const position of vehiclePositions) {
        distance = Math.min(distance, Math.hypot(position.x - portal.spec.x, position.z - portal.spec.z));
      }
      const target = Math.max(0, 1 - distance / 25);
      portal.pulse += (target - portal.pulse) * Math.min(1, Math.max(0, delta) * 4);
      portal.ring.material.opacity = 0.48 + portal.pulse * 0.48 + Math.sin(elapsed * 1.7) * 0.06;
    }
  }

  getSpecs(): readonly RoadPortalSpec[] { return this.portals.map(portal => ({ ...portal.spec })); }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.group.removeFromParent();
    for (const portal of this.portals) portal.ring.material.dispose();
    this.ringGeometry.dispose();
    this.coreGeometry.dispose();
    this.coreMaterial.dispose();
  }
}
