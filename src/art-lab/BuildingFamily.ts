import {anchorDoors,finishGroundFloor} from './RaisedGroundFloor';
import * as THREE from 'three';
import { getArtMaterials } from './ArtMaterials';

export type FamilyVariant = 'short' | 'long' | 'corner';
export interface FamilyDefinition {variant:FamilyVariant;floors:number}
type Point = readonly [number, number];
export interface FamilyEdge {
  id: string; from: Point; to: Point; normal: Point; length: number;
  role: 'front' | 'rear' | 'end';
}
export interface FamilyOpening {
  edgeId: string; along: number; y: number; width: number; height: number;
  kind: 'window' | 'balcony' | 'stair'; variant: number;
}
export interface FamilyEntrance { edgeId: string; along: number; x: number; z: number; normal: Point }
export interface FamilyPlan {
  variant: FamilyVariant; outline: readonly Point[]; height: number; floors: number;
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };
  edges: FamilyEdge[]; openings: FamilyOpening[]; entrances: FamilyEntrance[];
}

/** Only the exposed union boundary exists: joining wings never creates a hidden facade. */
export function getFamilyPlan(input: FamilyVariant|FamilyDefinition): FamilyPlan {
  const {variant,floors}=typeof input==='string'?{variant:input,floors:4}:input;
  if(!['short','long','corner'].includes(variant)||!Number.isInteger(floors)||floors<1||floors>16)throw new Error('Invalid family dimensions');
  const height=floors*3;
  const width = variant === 'short' ? 8 : 24;
  const outline: readonly Point[] = variant === 'corner'
    ? [[0, 0], [24, 0], [24, 16], [19, 16], [19, 5], [0, 5]]
    : [[0, 0], [width, 0], [width, 5], [0, 5]];
  const edges: FamilyEdge[] = outline.map((point, i) => {
    const next = outline[(i + 1) % outline.length];
    const dx = next[0] - point[0], dz = next[1] - point[1], length = Math.hypot(dx, dz);
    const normal: Point = [dz / length, -dx / length];
    // Keep +X/+Z as the bay direction regardless of polygon winding.
    const reverse = dx < 0 || dz < 0;
    const role = variant === 'corner'
      ? (['rear', 'rear', 'end', 'front', 'front', 'end'] as const)[i]
      : (['rear', 'end', 'front', 'end'] as const)[i];
    return { id: `edge-${i}`, from: reverse ? next : point, to: reverse ? point : next, normal, length, role };
  });
  const openings: FamilyOpening[] = [], entrances: FamilyEntrance[] = [];
  for (const edge of edges) {
    if (edge.role === 'end') {
      for (let floor = 0; floor < floors; floor++) openings.push({ edgeId: edge.id, along: edge.length / 2,
        y: floor * 3 + 1.55, width: .85, height: 1.25, kind: 'window', variant: floor });
      continue;
    }
    const modules = Math.floor(edge.length / 8), margin = (edge.length - modules * 8) / 2;
    for (let module = 0; module < modules; module++) {
      const origin = margin + module * 8;
      if (edge.role === 'front') {
        const along = origin + 5.55, [x, z] = onEdge(edge, along);
        entrances.push({ edgeId: edge.id, along, x, z, normal: edge.normal });
        for (let floor = 0; floor < floors; floor++) {
          for (const [bay, offset] of [1.25, 3.24, 5.04, 6.85].entries()) {
            if (floor === 0 && bay > 1) continue;
            const balcony = floor > 0 && bay === 1;
            openings.push({ edgeId: edge.id, along: origin + offset,
              y: floor * 3 + (balcony ? 1.5 : floor === 0 ? 1.55 : 1.35),
              width: balcony ? 1.75 : bay === 2 ? 1.03 : bay === 3 ? 1.12 : 1.2,
              height: balcony ? 2.4 : 1.45, kind: balcony ? 'balcony' : 'window',
              variant: floor === 0 ? (bay === 0 ? 3 : 2) : floor + (bay === 1 ? 0 : bay === 3 ? 4 : bay) });
          }
        }
      } else {
        for (let floor = 0; floor < floors; floor++) {
          for (const [bay, offset] of [1.25, 3.24].entries()) openings.push({ edgeId: edge.id,
            along: origin + offset, y: floor * 3 + 1.55, width: 1.22, height: 1.45,
            kind: 'window', variant: floor + bay });
        }
      }
    }
  }
  // A stair belongs to an actual entrance, not to an independently centred rear bay grid.
  // Project its axis through the building onto the nearest opposite rear facade.
  for(const entry of entrances){
    const candidates=edges.filter(edge=>edge.role==='rear'&&
      edge.normal[0]*entry.normal[0]+edge.normal[1]*entry.normal[1]<-.99)
      .map(edge=>{
        const tx=(edge.to[0]-edge.from[0])/edge.length,tz=(edge.to[1]-edge.from[1])/edge.length;
        const along=(entry.x-edge.from[0])*tx+(entry.z-edge.from[1])*tz;
        const [x,z]=onEdge(edge,along);
        return {edge,along,distance:Math.hypot(x-entry.x,z-entry.z),inside:
          (x-entry.x)*entry.normal[0]+(z-entry.z)*entry.normal[1]<-.1};
      }).filter(candidate=>candidate.inside&&candidate.along>.5&&candidate.along<candidate.edge.length-.5)
      .sort((a,b)=>a.distance-b.distance);
    const target=candidates[0];
    if(!target)throw new Error(`No opposite stair facade for ${variant}/${entry.edgeId}/${entry.along}`);
    // The actual window/frame widths reserve the staircase column; remove apartment bays
    // that would occupy the same piece of wall rather than hiding one behind the other.
    for(let i=openings.length-1;i>=0;i--){
      const opening=openings[i];
      if(opening.edgeId===target.edge.id&&Math.abs(opening.along-target.along)<(opening.width+.27+.65+.27)/2+.1)
        openings.splice(i,1);
    }
    for(let floor=0;floor<floors;floor++)openings.push({edgeId:target.edge.id,along:target.along,
      y:floor*3+(floor===floors-1?2.1:2.6),width:.65,height:1.05,kind:'stair',variant:2});
  }
  return { variant, outline, height, floors,
    bounds: { minX: 0, minZ: 0, maxX: width, maxZ: variant === 'corner' ? 16 : 5 }, edges, openings, entrances };
}

function onEdge(edge: FamilyEdge, along: number, depth = 0): [number, number] {
  return [edge.from[0] + (edge.to[0] - edge.from[0]) * along / edge.length + edge.normal[0] * depth,
    edge.from[1] + (edge.to[1] - edge.from[1]) * along / edge.length + edge.normal[1] * depth];
}

type Finish = keyof ReturnType<typeof getArtMaterials>;
export interface FamilyPart {
  finish: Finish; edgeId: string; purpose: 'window' | 'balcony' | 'entry' | 'trim' | 'roof';
  x: number; y: number; z: number; w: number; h: number; d: number; rotation: number;
}

/** The renderer consumes these exact boxes; tests do not recreate an alternate facade. */
export function familyParts(plan: FamilyPlan): FamilyPart[] {
  const parts: FamilyPart[] = [];
  const add = (edge: FamilyEdge, purpose: FamilyPart['purpose'], finish: Finish,
    along: number, y: number, depth: number, w: number, h: number, d: number) => {
    const [x, z] = onEdge(edge, along, depth);
    parts.push({ finish, edgeId: edge.id, purpose, x, y, z, w, h, d,
      rotation: Math.atan2(-(edge.to[1] - edge.from[1]), edge.to[0] - edge.from[0]) });
  };
  for (const edge of plan.edges) {
    // Butt-ended strips plus one corner piece avoid overlapping horizontal faces.
    add(edge, 'trim', 'pale', edge.length / 2, plan.height+.24, 0, edge.length - .18, .32, .18);
    for (let floor = 1; floor < plan.floors; floor++) add(edge, 'trim', 'pale', edge.length / 2, floor * 3, .035, edge.length, .09, .09);
  }
  for(const point of plan.outline){
    const edge=plan.edges.find(e=>e.from===point||e.to===point)!;
    parts.push({finish:'pale',edgeId:edge.id,purpose:'trim',x:point[0],y:plan.height+.24,z:point[1],w:.18,h:.32,d:.18,rotation:0});
  }
  for (const opening of plan.openings) {
    const edge = plan.edges.find(e => e.id === opening.edgeId)!;
    const { along: u, y, width: w, height: h, variant } = opening;
    const window = (offset: number, vertical: number, depth: number, width: number, height: number, thick: number, finish: Finish) =>
      add(edge, opening.kind === 'balcony' ? 'balcony' : 'window', finish, u + offset, y + vertical, depth, width, height, thick);
    if (opening.kind === 'balcony') {
      window(0, .1, .11, 1.5, 2.35, .18, 'dark');
      window(-.25, .1, .23, .7, 2.12, .035, 'glass');
      window(.11, .1, .28, .06, 2.14, .08, 'frame');
      window(0, -1.1, .64, 1.75, .15, 1.32, 'pale');
      window(-.81, .03, .64, .13, 2.4, 1.32, 'pale');
      window(.81, .03, .64, .13, 2.4, 1.32, 'pale');
      window(0, -.55, 1.27, 1.5, .95, .12, variant % 2 ? 'olive' : 'ochre');
      window(0, -.04, 1.31, 1.62, .045, .065, 'steel');
      if (variant % 2 === 0) {
        window(.29, .05, 1.25, .64, .17, .25, 'wood');
        window(.29, .19, 1.25, .66, .16, .28, 'green');
        window(-.35, -.13, 1.35, .46, .06, .2, 'curtain');
        window(-.35, -.35, 1.425, .46, .42, .045, 'curtain');
      }
    } else {
      window(0, 0, .1, w + .19, h + .2, .15, 'dark');
      window(0, 0, .195, w, h, .035, variant % 3 === 0 ? 'glassLight' : 'glass');
      window(-w / 2 - .025, 0, .235, .075, h + .13, .12, 'frame');
      window(w / 2 + .025, 0, .235, .075, h + .13, .12, 'frame');
      window(0, h / 2 + .025, .235, w + .12, .075, .12, 'frame');
      window(0, -h / 2 - .04, .28, w + .27, .09, .27, 'frame');
      window(.12, 0, .25, .055, h, .07, 'frame');
      if (opening.kind !== 'stair' && variant % 3 === 0) window(-w * .3, 0, .225, w * .2, h - .1, .025, 'curtain');
    }
  }
  for (const edge of plan.edges.filter(e => e.role === 'rear')) {
    for (const stair of plan.openings.filter(o => o.edgeId === edge.id && o.kind === 'stair' && o.y === (plan.floors===1?2.1:2.6)))
      add(edge, 'trim', 'olive', stair.along, plan.height/2, .045, 1.02, plan.height-.4, .09);
  }
  for (const entry of plan.entrances) {
    const edge = plan.edges.find(e => e.id === entry.edgeId)!;
    const e = (finish: Finish, offset: number, y: number, depth: number, w: number, h: number, d: number) =>
      add(edge, 'entry', finish, entry.along + offset, y, depth, w, h, d);
    e('olive', .32, plan.height/2+.25, .06, .3, plan.height-.5, .1);
    e('dark', 0, 1.21, .12, 1.24, 2.42, .21);
    e('wood', 0, 1.21, .27, 1.08, 2.25, .12);
    e('glass', 0, 1.48, .35, .75, 1.35, .035);
    e('steel', .37, 1.07, .43, .04, .32, .065);
    e('concrete', 0, .09, .61, 1.65, .18, .95);
    e('olive', 0, 2.72, .68, 1.8, .12, 1.36);
    e('steel', 1.01, 1.52, .16, .23, .35, .12);
    e('warm', 1.01, 1.52, .23, .13, .27, .035);
    // The same stair-head and broad vents as the approved sample, once per module.
    add(edge,'roof','cream',entry.along-3.75,plan.height+.46,-3.8,1.35,.8,1.1);
    add(edge,'roof','olive',entry.along-3.75,plan.height+.9,-3.8,1.5,.11,1.25);
    add(edge,'roof','concrete',entry.along+.25,plan.height+.36,-3.8,.45,.5,.65);
    add(edge,'roof','concrete',entry.along+1.05,plan.height+.36,-3.8,.45,.5,.65);
  }
  return parts;
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const geometryCache = new Map<string, { body: THREE.BufferGeometry; plinth: THREE.BufferGeometry; roof: THREE.BufferGeometry }>();
/** Intersect the offset lines at each orthogonal corner, including the re-entrant L join. */
export function offsetFamilyOutline(outline: readonly Point[], distance: number): readonly Point[] {
  return outline.map((point,i)=>{
    const previous=outline[(i+outline.length-1)%outline.length],next=outline[(i+1)%outline.length];
    const before=[point[0]-previous[0],point[1]-previous[1]],after=[next[0]-point[0],next[1]-point[1]];
    const bl=Math.hypot(...before),al=Math.hypot(...after);
    return [point[0]+distance*(before[1]/bl+after[1]/al),
      point[1]-distance*(before[0]/bl+after[0]/al)] as Point;
  });
}
function outlineShape(plan: FamilyPlan, offset=0): THREE.Shape {
  const shape = new THREE.Shape(offsetFamilyOutline(plan.outline,offset).map(([x, z]) => new THREE.Vector2(x, -z)));
  shape.closePath(); return shape;
}
function extrusion(plan: FamilyPlan, depth: number, bevel: number, offset=0): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(outlineShape(plan,offset), { depth, steps: 1, bevelEnabled: true,
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 1 });
  geometry.rotateX(-Math.PI / 2); return geometry;
}

export function createFamilyBuilding(input: FamilyVariant|FamilyDefinition, fit?:(group:THREE.Group,plan:FamilyPlan,parts:FamilyPart[])=>void,lift=0): THREE.Group {
  const plan = getFamilyPlan(input), group = new THREE.Group(), materials = getArtMaterials(),key=`${plan.variant}/${plan.floors}`;
  group.name = `B3 / ${plan.variant}`; group.userData.variant = plan.variant; group.userData.plan = plan;
  if (!geometryCache.has(key)) geometryCache.set(key, {
    body: extrusion(plan, plan.height, .055), plinth: extrusion(plan, .48, .045, .065), roof: extrusion(plan, .18, .055),
  });
  const geometries = geometryCache.get(key)!;
  const mass = (name: string, geometry: THREE.BufferGeometry, finish: Finish, y: number) => {
    const mesh = new THREE.Mesh(geometry, materials[finish]); mesh.name = name; mesh.position.y = y;
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  };
  mass('continuous-body', geometries.body, 'cream', 0);
  mass('continuous-plinth', geometries.plinth, 'concrete', 0);
  mass('single-roof-cap', geometries.roof, 'roof', plan.height+.02);
  const fittings=familyParts(plan);anchorDoors(fittings,lift);
  if(fit){fit(group,plan,fittings);return finishGroundFloor(group,plan,lift);}
  const batches = new Map<Finish, THREE.Matrix4[]>(), transform = new THREE.Object3D();
  for (const part of fittings) {
    transform.position.set(part.x, part.y, part.z); transform.rotation.set(0, part.rotation, 0);
    transform.scale.set(part.w, part.h, part.d); transform.updateMatrix();
    const list = batches.get(part.finish) ?? []; list.push(transform.matrix.clone()); batches.set(part.finish, list);
  }
  for (const [finish, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, materials[finish], matrices.length);
    mesh.name = `fittings / ${finish}`;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere(); group.add(mesh);
  }
  return finishGroundFloor(group,plan,lift);
}
