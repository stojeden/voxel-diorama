import * as THREE from 'three';
import { GROUND_SURFACE_Y } from '../WorldLayout';
import { roadBoundaryVisible } from '../../effects/RoadBoundary';
import { SLONECZNE, sloneczneSeed, type GroundPoint } from './layout';

const CAR_LENGTH = 4.2;
const CRUISE_SPEED = 7;
const BOUNDARY = { axis: 'x', min: -SLONECZNE.worldHalfSize, max: SLONECZNE.worldHalfSize } as const;
const COLORS = [0xabc3cf, 0xc9ac78, 0xe1d8c9, 0x8c4141, 0x505d6c, 0xb7bba4];
const wrap = (value: number) => ((value % 1) + 1) % 1;

interface TrafficCar {
  id: string;
  route: number;
  progress: number;
  speed: number;
  position: THREE.Vector3;
  direction: THREE.Vector3;
  visible: boolean;
}

export interface TrafficDebugCar {
  id: string;
  route: number;
  progress: number;
  speed: number;
  position: [number, number, number];
  visible: boolean;
}

export interface SloneczneTrafficHandle {
  update(delta: number, night: number, busPositions?: readonly THREE.Vector3[], cyber?: number): void;
  getDebugState(): TrafficDebugCar[];
  /** Stable array, updated in place; references only the visible cars' live positions. */
  getPositions(): readonly THREE.Vector3[];
  dispose(): void;
}

/** Longitudinal following rule shared by ordinary cars and bus yielding. */
export function trafficSpeedForGap(gap: number, cruiseSpeed = CRUISE_SPEED): number {
  return Math.min(cruiseSpeed, Math.max(0, (gap - 9) * 0.9));
}

/** Four separating axes of two actual car bodies, with a modest clearance. */
export function trafficBodiesOverlap(
  a: Readonly<{ x: number; z: number }>, ad: Readonly<{ x: number; z: number }>,
  b: Readonly<{ x: number; z: number }>, bd: Readonly<{ x: number; z: number }>,
): boolean {
  for (let axis = 0; axis < 4; axis++) {
    const d = axis < 2 ? ad : bd;
    const x = axis % 2 === 0 ? d.x : -d.z;
    const z = axis % 2 === 0 ? d.z : d.x;
    const radiusA = Math.abs(x * ad.x + z * ad.z) * 2.25 + Math.abs(-x * ad.z + z * ad.x) * 1.05;
    const radiusB = Math.abs(x * bd.x + z * bd.z) * 2.25 + Math.abs(-x * bd.z + z * bd.x) * 1.05;
    if (Math.abs((b.x - a.x) * x + (b.z - a.z) * z) >= radiusA + radiusB) return false;
  }
  return true;
}

function curveFor(points: readonly GroundPoint[]): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
}

/**
 * Small visual traffic layer, not a second transport simulation. Eight stable cars
 * share three instanced draws. Route logic remains alive beyond the road portals.
 */
export function createSloneczneTraffic(scene: THREE.Scene): SloneczneTrafficHandle {
  const routes = [curveFor(SLONECZNE.localBus), curveFor(SLONECZNE.throughBus)];
  const lengths = routes.map(route => route.getLength());
  const cars: TrafficCar[] = [];
  for (let route = 0; route < routes.length; route++) for (let slot = 0; slot < 4; slot++) {
    const id = `sloneczne/traffic/${route === 0 ? 'local' : 'through'}-${slot}`;
    cars.push({ id, route, progress: wrap(slot / 4 + (route === 0 ? 0.12 : 0.06)),
      speed: CRUISE_SPEED, position: new THREE.Vector3(), direction: new THREE.Vector3(), visible: true });
  }

  const group = new THREE.Group();
  group.name = 'sloneczne/traffic';
  const bodyGeometry = new THREE.BoxGeometry(1.8, 0.62, CAR_LENGTH);
  const cabinGeometry = new THREE.BoxGeometry(1.55, 0.6, 2.15);
  const wheelGeometry = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 8);
  wheelGeometry.rotateZ(Math.PI / 2);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const cabinMaterial = new THREE.MeshStandardMaterial({ color: 0x263b46, roughness: 0.3, metalness: 0.2 });
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.95 });
  const bodies = new THREE.InstancedMesh(bodyGeometry, bodyMaterial, cars.length);
  const cabins = new THREE.InstancedMesh(cabinGeometry, cabinMaterial, cars.length);
  const wheels = new THREE.InstancedMesh(wheelGeometry, wheelMaterial, cars.length * 4);
  const meshes = [bodies, cabins, wheels];
  bodies.name = 'sloneczne/traffic-bodies';
  cabins.name = 'sloneczne/traffic-cabins';
  wheels.name = 'sloneczne/traffic-wheels';
  for (const mesh of meshes) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SLONECZNE.worldHalfSize * 1.7);
    mesh.castShadow = true;
    group.add(mesh);
  }
  for (let i = 0; i < cars.length; i++) bodies.setColorAt(i, new THREE.Color(COLORS[sloneczneSeed(cars[i].id) % COLORS.length]));
  scene.add(group);

  const matrix = new THREE.Matrix4();
  const yaw = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const placed = new THREE.Vector3();
  const local = new THREE.Vector3();
  const candidatePosition = new THREE.Vector3();
  const candidateDirection = new THREE.Vector3();
  const visiblePositions: THREE.Vector3[] = [];
  const scale = new THREE.Vector3(1, 1, 1);
  let disposed = false;

  const sample = (car: TrafficCar) => {
    routes[car.route].getPointAt(car.progress, car.position);
    car.position.y = GROUND_SURFACE_Y;
    routes[car.route].getTangentAt(car.progress, car.direction).normalize();
    car.visible = roadBoundaryVisible(car.position, BOUNDARY, CAR_LENGTH / 2);
  };
  const place = (mesh: THREE.InstancedMesh, index: number, car: TrafficCar, x: number, y: number, z: number) => {
    local.set(x, y, z).applyQuaternion(yaw);
    placed.copy(car.position).add(local);
    scale.setScalar(car.visible ? 1 : 0);
    matrix.compose(placed, yaw, scale);
    mesh.setMatrixAt(index, matrix);
  };
  const present = () => {
    visiblePositions.length = 0;
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      if (car.visible) visiblePositions.push(car.position);
      yaw.setFromAxisAngle(up, Math.atan2(car.direction.x, car.direction.z));
      place(bodies, i, car, 0, 0.62, 0);
      place(cabins, i, car, 0, 1.2, -0.2);
      let wheel = i * 4;
      for (const x of [-0.85, 0.85]) for (const z of [-1.35, 1.35]) place(wheels, wheel++, car, x, 0.28, z);
    }
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  };
  for (const car of cars) sample(car);
  present();

  return {
    update(delta, night, busPositions = [], cyber = 0) {
      bodyMaterial.color.setScalar(1 - Math.min(1, Math.max(0, cyber)) * 0.7);
      cabinMaterial.emissive.setRGB(0.05, 0.55, 0.7);
      cabinMaterial.emissiveIntensity = cyber * 0.6 + night * 0.035;
      if (disposed || !Number.isFinite(delta) || delta < 0) return;
      // Substeps preserve following clearance on a slow frame without changing the
      // world's clock. Normal calls have one substep; only presentation is instanced.
      let remaining = delta;
      while (remaining > 0) {
        const step = Math.min(0.05, remaining);
        for (let i = 0; i < cars.length; i++) {
          const car = cars[i];
          let gap = Number.POSITIVE_INFINITY;
          for (const other of cars) {
            if (other === car) continue;
            if (other.route === car.route) {
              gap = Math.min(gap, wrap(other.progress - car.progress) * lengths[car.route]);
            } else {
              const dx = other.position.x - car.position.x, dz = other.position.z - car.position.z;
              const ahead = dx * car.direction.x + dz * car.direction.z;
              const lateral = Math.abs(dx * car.direction.z - dz * car.direction.x);
              if (ahead > 0 && lateral < 2.5) gap = Math.min(gap, ahead);
            }
          }
          for (const position of busPositions) {
            const dx = position.x - car.position.x, dz = position.z - car.position.z;
            const ahead = dx * car.direction.x + dz * car.direction.z;
            const lateral = Math.abs(dx * car.direction.z - dz * car.direction.x);
            if (ahead > 0 && lateral < 2.5) gap = Math.min(gap, ahead);
          }
          const target = trafficSpeedForGap(gap);
          car.speed += (target - car.speed) * (1 - Math.exp(-4 * step));
          const next = wrap(car.progress + car.speed * step / lengths[car.route]);
          routes[car.route].getPointAt(next, candidatePosition);
          routes[car.route].getTangentAt(next, candidateDirection).normalize();
          let blocked = false;
          if (car.visible) for (const other of cars) {
            if (other !== car && other.visible && trafficBodiesOverlap(candidatePosition, candidateDirection, other.position, other.direction)) {
              blocked = true; break;
            }
          }
          if (blocked) car.speed = 0;
          else { car.progress = next; sample(car); }
        }
        for (const car of cars) sample(car);
        remaining -= step;
      }
      present();
    },
    getDebugState() {
      return cars.map(car => ({ id: car.id, route: car.route, progress: car.progress, speed: car.speed,
        position: car.position.toArray() as [number, number, number], visible: car.visible }));
    },
    getPositions() { return visiblePositions; },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      for (const mesh of meshes) mesh.dispose();
      for (const geometry of [bodyGeometry, cabinGeometry, wheelGeometry]) geometry.dispose();
      for (const material of [bodyMaterial, cabinMaterial, wheelMaterial]) material.dispose();
    },
  };
}
