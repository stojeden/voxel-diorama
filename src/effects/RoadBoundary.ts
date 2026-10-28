/** Axis-aligned connection to a currently unbuilt neighbouring district. */
export interface RoadBoundary {
  axis: 'x' | 'z';
  min: number;
  max: number;
}

/**
 * Keep a vehicle until its entire body crossed the portal. Its visual core
 * occludes the portion beyond the plane; the logical return leg continues.
 */
export function roadBoundaryVisible(
  position: Readonly<{ x: number; z: number }>,
  boundary: RoadBoundary,
  halfExtent = 0,
): boolean {
  const coordinate = position[boundary.axis];
  return coordinate >= boundary.min - halfExtent && coordinate <= boundary.max + halfExtent;
}
