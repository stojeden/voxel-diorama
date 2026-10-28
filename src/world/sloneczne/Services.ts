import * as THREE from 'three';
import { SLONECZNE } from './layout';
import { Emitter, type Cluster } from '../hybrid/surface';
import { P } from '../hybrid/palette';
import { STYLE } from '../hybrid/HybridMaterial';
import { GROUND_SURFACE_Y as GROUND } from '../WorldLayout';

/** Small service shells share the existing snow/wet/theme pipeline and material atlas. */
export function emitSloneczneServices(): Cluster[] {
  return SLONECZNE.services.filter(s => s.kind !== 'grocery').map(s => {
    const e = new Emitter();
    const cx = s.x + s.w / 2;
    const cz = s.z + s.d / 2;
    const h = s.h;
    const wall = s.kind === 'inner' ? P.goodsB : s.kind === 'clinic' ? P.plasterGrey : P.plasterSand;
    e.box(P.plinth, cx, GROUND + 0.16, cz, s.w + 0.2, 0.32, s.d + 0.2);
    // Front is open between columns, not glass placed inside a solid wall.
    e.box(wall, cx, GROUND + h / 2, cz + 0.6, s.w, h, s.d - 1.2, { style: STYLE.seams });
    e.box(P.interior, cx, GROUND + 1.35, s.z + 1.25, s.w - 0.5, 2.3, 0.12);
    const panes = Math.max(2, Math.floor(s.w / 2.6));
    const bay = s.w / panes;
    for (let i = 0; i <= panes; i++) {
      e.box(wall, s.x + i * bay, GROUND + 1.45, s.z + 0.4, 0.18, 2.9, 0.8);
      if (i === panes) continue;
      const x = s.x + (i + 0.5) * bay;
      e.box(s.kind === 'night' ? P.nightGlow : P.glassWarm, x, GROUND + 1.45, s.z + 0.36,
        bay - 0.2, 2.2, 0.04, { style: STYLE.glass, cls: 'glassClear' });
      e.box(P.frame, x, GROUND + 0.4, s.z + 0.35, bay, 0.1, 0.12);
      if (s.kind !== 'school' && i % 2 === 0) {
        e.box(P.wood, x, GROUND + 0.65, s.z + 0.9, bay * 0.7, 0.08, 0.45, { layer: 1 });
        e.box(i % 3 ? P.goodsA : P.goodsB, x, GROUND + 0.85, s.z + 0.9,
          bay * 0.45, 0.32, 0.3, { layer: 1 });
      }
    }
    e.box(wall, cx, GROUND + h - 0.4, s.z + 0.35, s.w, 0.8, 0.8);
    e.box(P.roofFlat, cx, GROUND + h + 0.12, cz, s.w + 0.35, 0.24, s.d + 0.35);
    e.box(P.trim, cx, GROUND + h + 0.34, s.z, s.w + 0.5, 0.18, 0.2);
    e.box(P.pavement, cx, GROUND + 0.045, s.z - 1.3, s.w + 1, 0.09, 2.5, { style: STYLE.pavement });
    if (s.kind === 'inner' || s.kind === 'bakery' || s.kind === 'greengrocer') {
      e.box(s.kind === 'bakery' ? P.accentGold : P.goodsB, cx, GROUND + (s.kind === 'inner' ? 2 : 2.7),
        s.z - 0.55, s.w - 0.35, 0.12, 1.8, { rx: 0.12 });
    }
    if (s.kind === 'school') {
      e.box(P.asphalt, cx, GROUND + 0.025, s.z - 12, s.w - 2, 0.05, 17);
      for (const dx of [-1, 1]) {
        e.box(P.steel, cx + dx * 10, GROUND + 1.25, s.z - 12, 0.1, 2.5, 3.5, { layer: 1 });
      }
    }
    return e.cluster(s.id, [cx, GROUND + h / 2, cz], Math.hypot(s.w, s.d) / 2 + 20);
  });
}

/** Text is a physical sign, not a startup panel or a label covering the estate. */
export function addSloneczneSigns(scene: THREE.Scene): () => void {
  const group = new THREE.Group();
  group.name = 'sloneczne-service-signs';
  const resources: Array<{ dispose(): void }> = [];
  for (const s of SLONECZNE.services) {
    if (s.kind === 'grocery') continue; // Existing grocery already owns its fascia.
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 96;
    const context = canvas.getContext('2d');
    if (!context) continue;
    context.fillStyle = s.kind === 'night' ? '#182b36' : '#e7dfc2';
    context.fillRect(0, 0, 512, 96);
    context.fillStyle = s.kind === 'night' ? '#f5d991' : '#27392e';
    context.font = `700 ${s.kind === 'inner' ? 34 : 44}px sans-serif`;
    context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillText(s.label, 256, 48, 490);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const geometry = new THREE.PlaneGeometry(Math.min(s.w - 0.4, 10), 0.7);
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(geometry, material);
    sign.name = `${s.id}/sign`;
    sign.rotation.y = Math.PI;
    sign.position.set(s.x + s.w / 2, GROUND + Math.min(s.h - 0.45, 3.3), s.z - 0.08);
    group.add(sign);
    resources.push(texture, geometry, material);
  }
  for (const wing of SLONECZNE.buildings) {
    if (!wing.entryLabel) continue;
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#eee8cf'; ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#24332c'; ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(wing.entryLabel, 64, 32);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const geometry = new THREE.PlaneGeometry(0.85, 0.42);
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(geometry, material);
    sign.name = `${wing.id}/address`;
    sign.position.set(wing.x + wing.w / 2 + 1.2, GROUND + 2, wing.z + wing.d - 0.48);
    group.add(sign); resources.push(texture, geometry, material);
  }
  scene.add(group);
  return () => { group.removeFromParent(); resources.forEach(r => r.dispose()); };
}
