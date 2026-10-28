/** Boot-only preparation. Structural inputs keep this independent of WorldLayout. */
interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
interface Wing {
  id: string; x: number; z: number; w: number; d: number;
  entranceSide?: '+x' | '-x' | '+z' | '-z'; entranceAlong?: number;
}
interface Source<B extends Wing> {
  buildings: B[]; roads: Rect[]; worldHalfSize: number;
  lake: { x: number; z: number; radiusX: number; radiusZ: number };
  services: Array<{ id: string; kind: string; x: number; z: number; w: number; d: number }>;
  schoolCourt: Rect; parking: Rect[]; gardens: Rect[];
  pedestrian: Rect[];
  stops: Array<{ shelterX: number; shelterZ: number; axis: 'x' | 'z' }>;
  throughStop: { shelterX: number; shelterZ: number; axis: 'x' | 'z' };
}

export function prepareSloneczne<B extends Wing>(data: Source<B>) {
  const onRoad = (x: number, z: number) => data.roads.some(r => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
  const blockDistance = (x: number, z: number, b: B) => Math.hypot(
    Math.max(b.x - x, 0, x - (b.x + b.w - 1)),
    Math.max(b.z - z, 0, z - (b.z + b.d - 1)),
  );
  const nearestRoad = (x: number, z: number) => {
    let best = { x: 0, z: 0 }; let distance = Infinity;
    for (const r of data.roads) {
      const px = Math.max(r.minX, Math.min(r.maxX, x));
      const pz = Math.max(r.minZ, Math.min(r.maxZ, z));
      const d = Math.hypot(px - x, pz - z);
      if (d < distance) { distance = d; best = { x: Math.round(px), z: Math.round(pz) }; }
    }
    return best;
  };
  const inLake = (x: number, z: number, margin = 0) =>
    ((x - data.lake.x) / (data.lake.radiusX + margin)) ** 2 +
    ((z - data.lake.z) / (data.lake.radiusZ + margin)) ** 2 <= 1;

  const entrances = data.buildings.map(block => {
    // Explicit entrances (21F) win. All other doors choose an external face rather
    // than a seam, with nearest-road ordering identical to the original preparation.
    const alongX = Math.round(block.x + (block.w - 1) / 2 + (block.entranceAlong ?? 0));
    const alongZ = Math.round(block.z + (block.d - 1) / 2 + (block.entranceAlong ?? 0));
    const candidates = [
      { side: '+z', doorX: alongX, doorZ: block.z + block.d - 1, dx: 0, dz: 1 },
      { side: '-z', doorX: alongX, doorZ: block.z, dx: 0, dz: -1 },
      { side: '+x', doorX: block.x + block.w - 1, doorZ: alongZ, dx: 1, dz: 0 },
      { side: '-x', doorX: block.x, doorZ: alongZ, dx: -1, dz: 0 },
    ].filter(c => !block.entranceSide || c.side === block.entranceSide).filter(c => !data.buildings.some(other =>
      other !== block && blockDistance(c.doorX + c.dx, c.doorZ + c.dz, other) < 0.5));
    candidates.sort((a, b) => {
      const ar = nearestRoad(a.doorX + a.dx, a.doorZ + a.dz);
      const br = nearestRoad(b.doorX + b.dx, b.doorZ + b.dz);
      return Math.hypot(ar.x - a.doorX, ar.z - a.doorZ) - Math.hypot(br.x - b.doorX, br.z - b.doorZ);
    });
    const candidate = candidates[0];
    if (!candidate) throw new Error(`No exterior entrance for ${block.id}`);
    return { block, doorX: candidate.doorX, doorZ: candidate.doorZ,
      outsideX: candidate.doorX + candidate.dx, outsideZ: candidate.doorZ + candidate.dz };
  });

  // Joined wings invalidate the classic Manhattan shortcut. Search once at boot;
  // the result is shared by ground generation and navigation, not integrated per frame.
  const access = new Map<string, [number, number]>();
  const free = (x: number, z: number) => Math.abs(x) <= data.worldHalfSize && Math.abs(z) <= data.worldHalfSize &&
    !data.buildings.some(b => blockDistance(x, z, b) < 0.5) &&
    !data.services.some(s => x >= s.x && x < s.x + s.w && z >= s.z && z < s.z + s.d) && !inLake(x, z);
  for (const entrance of entrances) {
    const start: [number, number] = [entrance.outsideX, entrance.outsideZ];
    const queue: Array<[number, number]> = [start];
    const parents = new Map<string, [number, number] | null>([[`${start[0]},${start[1]}`, null]]);
    let end: [number, number] | null = null;
    for (let head = 0; head < queue.length; head++) {
      const [x, z] = queue[head];
      if (onRoad(x, z)) { end = [x, z]; break; }
      for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const nx = x + dx; const nz = z + dz;
        const key = `${nx},${nz}`;
        if (parents.has(key) || !free(nx, nz)) continue;
        parents.set(key, [x, z]); queue.push([nx, nz]);
      }
    }
    if (!end) throw new Error(`No pedestrian access for ${entrance.block.id}`);
    for (let at: [number, number] | null = end; at; at = parents.get(`${at[0]},${at[1]}`) ?? null) access.set(`${at[0]},${at[1]}`, at);
  }

  const footprints = [
    ...data.services.filter(s => s.kind !== 'grocery').map(s => ({
      id: s.id, minX: s.x - 1, maxX: s.x + s.w, minZ: s.z - 1, maxZ: s.z + s.d,
    })),
    { id: 'sloneczne/school-court', ...data.schoolCourt },
    ...data.parking.map((r, i) => ({ id: `sloneczne/parking-${i}`, ...r })),
    ...data.gardens.map((r, i) => ({ id: `sloneczne/garden-${i}`, ...r })),
  ];
  const lamps: Array<{ x: number; z: number; dz: number }> = [];
  for (let x = -140; x <= 140; x += 28) lamps.push({ x, z: 110, dz: -1 });
  for (let z = -50; z <= 85; z += 27) lamps.push({ x: 8, z, dz: 1 });
  for (let x = -140; x <= 70; x += 30) lamps.push({ x, z: 74, dz: 1 });
  const stops = [data.throughStop, ...data.stops];
  const sidewalk = (x: number, z: number): boolean => {
    if (onRoad(x, z)) return false;
    if (access.has(`${Math.round(x)},${Math.round(z)}`)) return true;
    if (data.pedestrian.some(r => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ)) return true;
    for (const stop of stops) {
      const cx = stop.shelterX + (stop.axis === 'x' ? 2 : 0);
      const cz = stop.shelterZ + (stop.axis === 'z' ? 2 : 0);
      if (Math.abs(x - cx) <= (stop.axis === 'x' ? 5 : 2) &&
          Math.abs(z - cz) <= (stop.axis === 'z' ? 5 : 2)) return true;
    }
    return data.roads.some(r => x >= r.minX - 2 && x <= r.maxX + 2 && z >= r.minZ - 2 && z <= r.maxZ + 2);
  };
  return { entrances, accessCells: [...access.values()], footprints,
    sidewalk,
    lamps: lamps.filter(s => !onRoad(s.x, s.z) && !inLake(s.x, s.z, 2) && data.buildings.every(b => blockDistance(s.x, s.z, b) >= 2)) };
}
