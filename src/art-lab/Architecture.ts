import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ENTRY, KIOSK_ENTRY } from './Layout';
import { SECONDARY_OPENINGS, windowParts } from './FacadeLayout';
import { getArtMaterials } from './ArtMaterials';
import { createGrocery } from './Grocery';

/** A hand-composed, procedural B3 facade sample. Metres; front faces +Z. */
export function createArchitecture(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'B3 / fragment wielkiej płyty';
  group.userData.entrances = { residential: { ...ENTRY }, kiosk: { ...KIOSK_ENTRY } };
  group.userData.secondaryOpenings = SECONDARY_OPENINGS;
  const materials = getArtMaterials();
  type MaterialKey = keyof typeof materials;
  const boxes = new Map<MaterialKey, THREE.Matrix4[]>();
  const transform = new THREE.Object3D();
  const box = (m: MaterialKey, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0) => {
    transform.position.set(x, y, z);
    transform.rotation.set(rx, ry, 0);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    const list = boxes.get(m) ?? [];
    list.push(transform.matrix.clone());
    boxes.set(m, list);
  };
  const rounded = (m: MaterialKey, x: number, y: number, z: number, w: number, h: number, d: number, radius: number) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), materials[m]);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };

  // The roof is a single cap with a broad, tangible edge, not stacked coplanar faces.
  rounded('cream', -3, 6, -4.5, 8, 12, 5, 0.055);
  rounded('concrete', -3, 0.24, -4.5, 8.12, 0.48, 5.12, 0.045);
  rounded('roof', -3, 12.04, -4.5, 8.12, 0.18, 5.12, 0.055);
  box('pale', -3, 12.24, -1.96, 8.2, 0.32, 0.18);
  box('pale', -3, 12.24, -7.04, 8.2, 0.32, 0.18);
  box('pale', -7.04, 12.24, -4.5, 0.18, 0.32, 4.94);
  box('pale', 1.04, 12.24, -4.5, 0.18, 0.32, 4.94);
  rounded('cream', -5.2, 12.46, -5.8, 1.35, 0.8, 1.1, 0.04);
  box('olive', -5.2, 12.9, -5.8, 1.5, 0.11, 1.25);
  box('concrete', -0.4, 12.36, -5.8, 0.45, 0.5, 0.65);
  box('concrete', -1.2, 12.36, -5.8, 0.45, 0.5, 0.65);

  // Floor belts, end-wall panel rhythm and a quieter olive entrance stack.
  for (let floor = 1; floor < 4; floor++) {
    box('pale', -3, floor * 3, -1.965, 8, 0.09, 0.09);
    box('pale', 1.035, floor * 3, -4.5, 0.09, 0.09, 5);
    box('pale', -7.035, floor * 3, -4.5, 0.09, 0.09, 5);
    box('pale', -3, floor * 3, -7.035, 8, 0.09, 0.09);
  }
  box('pale', -6.97, 6.15, -1.94, 0.17, 11.7, 0.14);
  box('olive', -1.13, 6.25, -1.94, 0.3, 11.5, 0.1);
  box('ochre', 0.96, 6.15, -1.94, 0.12, 11.7, 0.14);

  const frontWindow = (x: number, y: number, width = 1.22, height = 1.5, variant = 0) => {
    // Broad dark reveal and frame surround provide depth at the overview scale.
    box('dark', x, y, -1.9, width + 0.19, height + 0.2, 0.15);
    box(variant % 3 === 0 ? 'glassLight' : 'glass', x, y, -1.805, width, height, 0.035);
    box('frame', x - width / 2 - 0.025, y, -1.765, 0.075, height + 0.13, 0.12);
    box('frame', x + width / 2 + 0.025, y, -1.765, 0.075, height + 0.13, 0.12);
    box('frame', x, y + height / 2 + 0.025, -1.765, width + 0.12, 0.075, 0.12);
    box('frame', x, y - height / 2 - 0.04, -1.72, width + 0.27, 0.09, 0.27);
    box('frame', x + 0.16, y, -1.75, 0.055, height, 0.07);
    if (variant % 4 === 0) box('curtain', x - width * 0.33, y, -1.775, width * 0.21, height - 0.1, 0.025);
    if (variant % 5 === 0) box('warm', x + width * 0.34, y, -1.775, width * 0.2, height - 0.08, 0.025);
  };
  const balcony = (x: number, y: number, variant: number) => {
    box('dark', x, y + 0.1, -1.89, 1.5, 2.35, 0.18);
    box('glass', x - 0.25, y + 0.1, -1.77, 0.7, 2.12, 0.035);
    box('frame', x + 0.11, y + 0.1, -1.72, 0.06, 2.14, 0.08);
    box('pale', x, y - 1.1, -1.36, 1.75, 0.15, 1.32);
    box('pale', x - 0.81, y + 0.03, -1.36, 0.13, 2.4, 1.32);
    box('pale', x + 0.81, y + 0.03, -1.36, 0.13, 2.4, 1.32);
    box(variant % 2 ? 'olive' : 'ochre', x, y - 0.55, -0.73, 1.5, 0.95, 0.12);
    box('steel', x, y - 0.04, -0.69, 1.62, 0.045, 0.065);
    if (variant % 2 === 0) {
      box('wood', x + 0.29, y + 0.05, -0.75, 0.64, 0.17, 0.25);
      box('green', x + 0.29, y + 0.19, -0.75, 0.66, 0.16, 0.28);
      // One visible, folded linen throw, kept broad enough to read without microgeometry.
      box('curtain', x - .35, y - .13, -.65, .46, .06, .2);
      box('curtain', x - .35, y - .35, -.575, .46, .42, .045);
    }
  };
  for (let floor = 1; floor < 4; floor++) {
    const y = floor * 3 + 1.35;
    frontWindow(-5.75, y, 1.2, 1.45, floor);
    balcony(-3.76, y + 0.15, floor);
    frontWindow(-1.96, y, 1.03, 1.45, floor + 2);
    frontWindow(-0.15, y, 1.12, 1.45, floor + 4);
  }
  // Quiet gables, full rear facade and a stair stack aligned with the entrance axis.
  box('olive', ENTRY.x, 6, -7.045, 1.02, 11.6, .09);
  for (const opening of SECONDARY_OPENINGS) {
    for (const p of windowParts(opening)) box(p.finish, p.x, p.y, p.z, p.w, p.h, p.d);
  }

  // The B3 shop is a separate kiosk in the garden, not a shop built into the slab.
  frontWindow(-5.75, 1.55, 1.2, 1.45, 3);
  frontWindow(-3.76, 1.55, 1.2, 1.45, 2);

  const sign = (text: string, x: number, y: number, z: number, w: number, h: number, small = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = small ? '#eee8ce' : '#305b49'; ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = small ? '#64684d' : '#c0c798'; ctx.lineWidth = 8; ctx.strokeRect(5, 5, 1014, 182);
    ctx.fillStyle = small ? '#3b493d' : '#fff1ca';
    ctx.font = `600 ${small ? 134 : 79}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 512, 102, 950);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 }));
    mesh.position.set(x, y, z); group.add(mesh);
  };
  group.add(createGrocery());
  // Residential entry with a low concrete stoop and a thin olive rain canopy.
  box('dark', ENTRY.x, 1.21, ENTRY.z - 0.02, 1.24, 2.42, 0.21);
  box('wood', ENTRY.x, 1.21, ENTRY.z + 0.13, 1.08, 2.25, 0.12);
  box('glass', ENTRY.x, 1.48, ENTRY.z + 0.21, 0.75, 1.35, 0.035);
  box('steel', ENTRY.x + 0.37, 1.07, ENTRY.z + 0.29, 0.04, 0.32, 0.065);
  rounded('concrete', ENTRY.x, 0.09, ENTRY.z + 0.47, 1.65, 0.18, 0.95, 0.035);
  box('olive', ENTRY.x, 2.72, ENTRY.z + 0.54, 1.8, 0.12, 1.36);
  sign('21F', ENTRY.x + 1.02, 2.18, ENTRY.z + 0.04, 0.45, 0.26, true);
  box('steel', ENTRY.x + 1.01, 1.52, ENTRY.z + 0.02, 0.23, 0.35, 0.12);
  box('warm', ENTRY.x + 1.01, 1.52, ENTRY.z + 0.09, 0.13, 0.27, 0.035);
  box('concrete', ENTRY.x + 1.53, 0.28, ENTRY.z + 0.66, 0.68, 0.56, 0.65);
  box('green', ENTRY.x + 1.53, 0.61, ENTRY.z + 0.66, 0.61, 0.2, 0.58);

  // One draw per finish. All fittings share the same unit-box buffer.
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  for (const [key, matrices] of boxes) {
    const mesh = new THREE.InstancedMesh(unitBox, materials[key], matrices.length);
    mesh.name = `architecture / ${key}`;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
