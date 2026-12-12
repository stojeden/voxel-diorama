import * as THREE from 'three';
import { fallbackRandom, type RandomSource } from '../core/Random';

/**
 * Hot-air balloon (and, in cyberpunk mode, a space jet).
 *
 * The balloon no longer pops into existence: it enters LOW at the map edge,
 * climbs gently to cruise altitude, and descends again before slipping off
 * the far side. It also flies at dusk — when the burner bursts, the flame
 * lights the envelope from below (point light + emissive), which looks
 * gorgeous against the evening sky.
 *
 * It also FLIES WITH THE WIND. It used to enter at `x = -EDGE` and travel `+x` whatever the
 * weather was doing, so it drifted west to east in a gale from the north; the wind set only
 * how fast it crossed. Now the world's one wind (`src/environment/wind.ts`) picks the edge it
 * enters on and the line it takes, so a north wind carries it south. Its TRACK is the wind;
 * its yaw is not, and deliberately: see the free spin in `update`.
 *
 * The space jet is deliberately exempt. It flies under power, it has a nose, and a craft with
 * engines does not go where the air goes — it keeps its old west-to-east pass, which
 * `planBalloonCrossing` reproduces exactly when handed the direction (1, 0).
 */

const CRUISE_Y = 46;
const ENTRY_Y = 16;
const EDGE = 115;

export interface BalloonDomain {
  bounds:{minX:number;maxX:number;minZ:number;maxZ:number};
  /** Whole-crossing clearance profile, supplied by the actual world. */
  entryY?:number;
  cruiseY?:number;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Where a crossing starts, where it ends, and how far that is. All in world units. */
export interface BalloonCrossing {
  entryX: number;
  entryZ: number;
  exitX: number;
  exitZ: number;
  /** Metres from entry to exit. Varies with the bearing — see below. */
  length: number;
  /**
   * The unit direction the crossing was actually laid out along.
   *
   * Normally the direction passed in. It differs when that direction could not describe a
   * line — both components zero, or either one not finite — and the planner fell back; the
   * caller must fly along THIS pair, or it would fly a direction the entry and exit do not
   * belong to. See {@link planBalloonCrossing}.
   */
  dirX: number;
  dirZ: number;
}

/** The fallback track: the west-to-east pass the balloon flew before it had a wind at all. */
const FALLBACK_DIR_X = 1;
const FALLBACK_DIR_Z = 0;

/**
 * Lay out one crossing of the world square along the wind.
 *
 * The craft travels along `(dirX, dirZ)` — the downwind unit vector — through a point
 * `lateral` metres to the side of the centre, and the entry and exit are where that line
 * meets the world's ±`EDGE` square. Two things follow that the old `-EDGE → +EDGE` track
 * could not do. The entry always lands UPWIND of the exit, for every bearing, which is the
 * whole point. And the crossing distance is no longer a constant: an axis-aligned pass is
 * 2·EDGE, a diagonal one up to 2·√2·EDGE, so the profile below has to run on PROGRESS along
 * the crossing rather than on `x`.
 *
 * Exported so the geometry can be checked without a renderer; a balloon that enters
 * downwind is a sign error nobody would catch by eye in a light breeze.
 *
 * ## The degenerate direction
 *
 * ONE zero component is an axis-aligned crossing and is handled by the slab loop below. BOTH
 * zero is not a direction at all: it is a point, there is no line to intersect, and the loop
 * used to fall straight through it leaving `enter` at -Infinity and `exit` at +Infinity — so
 * every returned coordinate was `0 * -Infinity`, which is NaN, and a NaN position removes the
 * craft from the scene silently. The old comment claimed the degenerate case was handled; it
 * handled the half of it that has a line. A zero vector is now caught here, and so is a
 * non-finite one, and the crossing falls back to the historical west-to-east track. The
 * direction used is returned, because the caller flies along it.
 */
export function planBalloonCrossing(
  dirX: number,
  dirZ: number,
  lateral: number,
  edge: number
): BalloonCrossing {
  const lengthSquared = dirX * dirX + dirZ * dirZ;
  // `> 0` and not `!== 0`: a NaN component makes this comparison false, so the same guard
  // catches a direction that is not a direction and one that is not a number.
  const usable = lengthSquared > 0 && Number.isFinite(lengthSquared);
  const dx = usable ? dirX : FALLBACK_DIR_X;
  const dz = usable ? dirZ : FALLBACK_DIR_Z;
  // A point on the track: `lateral` along the left-hand normal of the direction.
  const cx = -dz * lateral;
  const cz = dx * lateral;
  // Slab intersection, one axis at a time, entry and exit computed SEPARATELY. They are not
  // symmetric about the track's midpoint once the track is off-centre and off-axis, and
  // assuming they were put the entry 13 metres inside the map on an oblique bearing — a
  // balloon popping into existence, which is the defect the climb-in profile exists to
  // prevent. A direction component of exactly zero never leaves its slab, so that axis
  // constrains nothing; it gets infinite bounds rather than a division that returns NaN. The
  // other axis is guaranteed non-zero by the guard above, so one of the two always bounds it.
  let enter = -Infinity;
  let exit = Infinity;
  for (const [c, d] of [[cx, dx], [cz, dz]] as const) {
    if (d === 0) continue;
    const a = (edge - c) / d;
    const b = (-edge - c) / d;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
  }
  return {
    entryX: cx + dx * enter,
    entryZ: cz + dz * enter,
    exitX: cx + dx * exit,
    exitZ: cz + dz * exit,
    length: exit - enter,
    dirX: dx,
    dirZ: dz,
  };
}

/** The same wind track through an arbitrary rectangular map, not an enlarged square. */
export function planBalloonCrossingInBounds(dirX:number,dirZ:number,lateral:number,bounds:BalloonDomain['bounds']):BalloonCrossing {
  const values=[bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ];
  if(!values.every(Number.isFinite)||bounds.maxX<=bounds.minX||bounds.maxZ<=bounds.minZ)throw new Error('Balloon requires finite, non-empty bounds');
  const norm=Math.hypot(dirX,dirZ),dx=Number.isFinite(norm)&&norm>0?dirX/norm:1,dz=Number.isFinite(norm)&&norm>0?dirZ/norm:0;
  const hx=(bounds.maxX-bounds.minX)/2,hz=(bounds.maxZ-bounds.minZ)/2;
  // A lateral point must remain inside both slabs even for a caller's excessive offset.
  const reach=Math.min(Math.abs(dz)>1e-10?hx/Math.abs(dz):Infinity,Math.abs(dx)>1e-10?hz/Math.abs(dx):Infinity)*.95;
  const offset=THREE.MathUtils.clamp(Number.isFinite(lateral)?lateral:0,-reach,reach);
  const cx=(bounds.minX+bounds.maxX)/2-dz*offset,cz=(bounds.minZ+bounds.maxZ)/2+dx*offset;
  let enter=-Infinity,exit=Infinity;
  for(const [c,d,min,max]of [[cx,dx,bounds.minX,bounds.maxX],[cz,dz,bounds.minZ,bounds.maxZ]]){
    if(d===0)continue;
    const a=(min-c)/d,b=(max-c)/d;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
  }
  return {entryX:cx+dx*enter,entryZ:cz+dz*enter,exitX:cx+dx*exit,exitZ:cz+dz*exit,length:exit-enter,dirX:dx,dirZ:dz};
}

export class Balloon {
  private readonly domain?:BalloonDomain;
  private readonly entryY:number;
  private readonly cruiseY:number;
  private readonly random: RandomSource;
  private readonly scene: THREE.Scene;
  private readonly group = new THREE.Group();
  private readonly balloonGroup = new THREE.Group();
  private readonly jetGroup = new THREE.Group();
  private readonly burnerMaterial: THREE.MeshStandardMaterial;
  private readonly envelopeMaterial: THREE.MeshStandardMaterial;
  private readonly burnerLight: THREE.PointLight;
  private readonly engineMaterial: THREE.MeshStandardMaterial;
  private readonly arm: THREE.Mesh;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private cyber = false;
  private flying = false;
  private cooldown = 18;
  /** Offset from the centre line, across the track rather than along world z. */
  private lateral = 0;
  private bobPhase = 0;
  /**
   * The crossing, frozen at launch.
   *
   * The bearing is sampled ONCE, when the flight starts, and the craft then holds that line.
   * A balloon that re-read the veering wind every frame would curve, and — worse for the
   * thing this change is about — its entry point would stop being upwind of its exit halfway
   * across. A real balloon in a veering wind does curve; a 25-minute veer over a 90-second
   * crossing is not what a viewer is looking at.
   */
  private dirX = 1;
  private dirZ = 0;
  private entryX = -EDGE;
  private entryZ = 0;
  private crossLength = EDGE * 2;
  private travelled = 0;

  constructor(scene: THREE.Scene, random = fallbackRandom('balloon'), domain?:BalloonDomain) {
    if(domain)planBalloonCrossingInBounds(1,0,0,domain.bounds);
    if(domain&&[domain.entryY??ENTRY_Y,domain.cruiseY??CRUISE_Y].some(v=>!Number.isFinite(v)||v<6))throw new Error('Balloon flight heights must be finite and above its basket');
    this.domain=domain?{...domain,bounds:{...domain.bounds}}:undefined;
    this.entryY=domain?.entryY??ENTRY_Y;this.cruiseY=domain?.cruiseY??CRUISE_Y;
    this.scene = scene;
    this.random = random;
    this.group.name = 'balloon-flight';
    this.group.rotation.order = 'YXZ';

    // ── Balloon model ──
    this.envelopeMaterial = new THREE.MeshStandardMaterial({ color: 0xd23a3a, roughness: 0.6 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xf2c84b, roughness: 0.6 });
    const basketMat = new THREE.MeshStandardMaterial({ color: 0x7a5a32, roughness: 0.9 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.8 });
    this.burnerMaterial = new THREE.MeshStandardMaterial({
      color: 0xffc46b,
      emissive: 0xff9a2e,
      emissiveIntensity: 0.4,
    });
    this.disposables.push(this.envelopeMaterial, bandMat, basketMat, ropeMat, this.burnerMaterial);

    const envelopeGeo = new THREE.SphereGeometry(3, 16, 14);
    this.disposables.push(envelopeGeo);
    const envelope = new THREE.Mesh(envelopeGeo, this.envelopeMaterial);
    envelope.scale.set(1, 1.15, 1);
    envelope.castShadow = true;
    this.balloonGroup.add(envelope);

    const bandGeo = new THREE.CylinderGeometry(3.02, 3.02, 1.1, 16, 1, true);
    this.disposables.push(bandGeo);
    this.balloonGroup.add(new THREE.Mesh(bandGeo, bandMat));

    const basketGeo = new THREE.BoxGeometry(1.4, 1, 1.4);
    this.disposables.push(basketGeo);
    const basket = new THREE.Mesh(basketGeo, basketMat);
    basket.position.y = -4.6;
    basket.castShadow = true;
    this.balloonGroup.add(basket);

    const ropeGeo = new THREE.BoxGeometry(0.06, 1.8, 0.06);
    this.disposables.push(ropeGeo);
    for (const [rx, rz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]] as const) {
      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.position.set(rx, -3.4, rz);
      this.balloonGroup.add(rope);
    }

    const burnerGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    this.disposables.push(burnerGeo);
    const burner = new THREE.Mesh(burnerGeo, this.burnerMaterial);
    burner.position.y = -3.6;
    this.balloonGroup.add(burner);

    // The burner flame lights the envelope from below at dusk.
    this.burnerLight = new THREE.PointLight(0xff9a2e, 0, 16, 1.6);
    this.burnerLight.position.y = -3.2;
    // Same reason as the UFO glow: a dark light is still an iteration per pixel.
    this.burnerLight.visible = false;
    this.balloonGroup.add(this.burnerLight);

    // Tiny waving passenger
    const passengerMat = new THREE.MeshStandardMaterial({ color: 0x2b5f9a, roughness: 0.8 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xe8c39a, roughness: 0.8 });
    const bodyGeo = new THREE.BoxGeometry(0.45, 0.6, 0.35);
    const headGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const armGeo = new THREE.BoxGeometry(0.14, 0.55, 0.14);
    this.disposables.push(passengerMat, headMat, bodyGeo, headGeo, armGeo);
    const body = new THREE.Mesh(bodyGeo, passengerMat);
    body.position.set(0.3, -4.0, 0);
    this.balloonGroup.add(body);
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0.3, -3.55, 0);
    this.balloonGroup.add(head);
    this.arm = new THREE.Mesh(armGeo, passengerMat);
    this.arm.position.set(0.62, -3.85, 0);
    this.balloonGroup.add(this.arm);

    // ── Space jet (cyberpunk) — front faces +x (direction of travel) ──
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x1a2029, metalness: 0.9, roughness: 0.25 });
    hullMat.envMapIntensity = 1.6;
    this.engineMaterial = new THREE.MeshStandardMaterial({
      color: 0x06262e,
      emissive: 0x35e6ff,
      emissiveIntensity: 2.4,
    });
    this.disposables.push(hullMat, this.engineMaterial);

    const fuselageGeo = new THREE.BoxGeometry(5.2, 0.9, 1.1);
    this.disposables.push(fuselageGeo);
    const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
    this.jetGroup.add(fuselage);

    const noseGeo = new THREE.ConeGeometry(0.55, 1.8, 4);
    this.disposables.push(noseGeo);
    const nose = new THREE.Mesh(noseGeo, hullMat);
    nose.rotation.z = -Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.position.x = 3.4;
    this.jetGroup.add(nose);

    const wingGeo = new THREE.BoxGeometry(1.6, 0.12, 4.6);
    this.disposables.push(wingGeo);
    const wing = new THREE.Mesh(wingGeo, hullMat);
    wing.position.x = -0.4;
    this.jetGroup.add(wing);

    const engineGeo = new THREE.BoxGeometry(0.7, 0.5, 0.5);
    this.disposables.push(engineGeo);
    for (const ez of [-1.6, 1.6]) {
      const engine = new THREE.Mesh(engineGeo, this.engineMaterial);
      engine.position.set(-2.4, -0.1, ez);
      this.jetGroup.add(engine);
    }
    this.jetGroup.visible = false;

    this.group.add(this.balloonGroup, this.jetGroup);
    this.group.visible = false;
    scene.add(this.group);
  }

  /** Cyberpunk swap: balloon ⇄ space jet. */
  setCyberMode(on: boolean): void {
    if (on === this.cyber) return;
    this.cyber = on;
    this.balloonGroup.visible = !on;
    this.jetGroup.visible = on;
    if (this.flying) {
      // Whatever is mid-air just leaves; the next flight uses the new craft.
      this.flying = false;
      this.group.visible = false;
      this.cooldown = 6;
    }
  }

  /**
   * @param windDirX x of the world's one downwind unit vector (`Weather.getWindVector`)
   * @param windDirZ z of that same vector
   * @param wind 0..1 strength — still only sets how fast the balloon crosses
   */
  update(
    delta: number,
    elapsed: number,
    night: number,
    cloudCover: number,
    wind: number,
    windDirX: number,
    windDirZ: number
  ): void {
    if (!this.flying) {
      this.cooldown -= delta;
      // The jet flies anytime; the balloon flies in fair weather, day & dusk.
      const weatherOk = this.cyber || (night < 0.8 && cloudCover < 0.4);
      if (this.cooldown <= 0 && weatherOk) {
        this.flying = true;
        const lateralSpan=this.domain?Math.min(this.domain.bounds.maxX-this.domain.bounds.minX,this.domain.bounds.maxZ-this.domain.bounds.minZ)*.39:90;
        this.lateral = (this.random() - 0.5) * lateralSpan;
        this.bobPhase = this.random() * Math.PI * 2;
        // The jet is under power and keeps its old west-to-east pass; handing the planner
        // (1, 0) reproduces the previous entry and exit exactly rather than special-casing
        // the geometry twice.
        const crossing = this.domain?planBalloonCrossingInBounds(this.cyber?1:windDirX,this.cyber?0:windDirZ,this.lateral,this.domain.bounds):planBalloonCrossing(
          this.cyber ? 1 : windDirX,
          this.cyber ? 0 : windDirZ,
          this.lateral,
          EDGE
        );
        // Read back rather than kept: if the wind handed over a direction that is not one,
        // the planner laid the crossing along its fallback and the craft has to fly the line
        // its own entry and exit sit on.
        this.dirX = crossing.dirX;
        this.dirZ = crossing.dirZ;
        this.entryX = crossing.entryX;
        this.entryZ = crossing.entryZ;
        this.crossLength = crossing.length;
        this.travelled = 0;
        // Every flight starts from a clean attitude. The balloon's free spin used to carry
        // into the next jet pass, which never set a heading, so after one balloon flight the
        // jet crossed the city sideways or tail-first at whatever angle the spin had reached.
        this.group.rotation.set(0, this.cyber ? Math.atan2(-this.dirZ, this.dirX) : 0, 0);
        this.group.position.set(
          this.entryX,
          this.cyber ? this.cruiseY - 6 : this.entryY,
          this.entryZ
        );
        this.group.visible = true;
      }
      return;
    }

    // The strength law is untouched, floor included. A balloon really does go at the speed
    // of the air, but at the calmest weather here (fog, 0.07) that is a crawl, and a craft
    // that needs ten minutes to cross is a craft nobody sees. The 3 m/s floor keeps the
    // worst case — a diagonal crossing of 325 m in a dead calm — at about 108 seconds, and
    // the wind now shows itself in the HEADING rather than only in the pace.
    const speed = this.cyber ? 19 : 3 + wind * 3.5;
    this.travelled += speed * delta;
    const progress = this.travelled / this.crossLength;
    // Progress along the crossing, not `x`: the crossing is 230 m on an axis and up to
    // 325 m on a diagonal, so `x` stopped being a measure of how far through it is.
    this.group.position.x = this.entryX + this.dirX * this.travelled;
    this.group.position.z = this.entryZ + this.dirZ * this.travelled;
    // The cross-track wobble has to be ACROSS the track, or an oblique flight would wander
    // along its own heading and the entry/exit line would stop meaning anything.
    const acrossX = -this.dirZ;
    const acrossZ = this.dirX;

    if (this.cyber) {
      // Fast, flat pass with a slight bank.
      this.group.position.y = this.cruiseY - 6 + Math.sin(elapsed * 0.9 + this.bobPhase) * 1.2;
      const sway = Math.sin(elapsed * 0.5 + this.bobPhase) * 8;
      this.group.position.x += acrossX * sway;
      this.group.position.z += acrossZ * sway;
      // Nose along +x, so a bank is a roll about x. The order is YXZ (set at construction),
      // which rolls about the craft's own axis whatever heading it launched on.
      this.group.rotation.x = Math.sin(elapsed * 0.5 + this.bobPhase) * 0.12;
      this.engineMaterial.emissiveIntensity = 2 + Math.sin(elapsed * 26) * 0.7;
    } else {
      // Graceful profile: climb in, cruise, descend out.
      const lift = smoothstep(0, 0.22, progress) * (1 - smoothstep(0.78, 1, progress));
      this.group.position.y =
        this.entryY + (this.cruiseY - this.entryY) * lift + Math.sin(elapsed * 0.35 + this.bobPhase) * 2;
      const sway = Math.sin(elapsed * 0.2 + this.bobPhase) * 5;
      this.group.position.x += acrossX * sway;
      this.group.position.z += acrossZ * sway;
      // FREE SPIN, deliberately — do not "fix" this into a heading lock again.
      //
      // A heading lock was tried here and is wrong physics. A free balloon travels WITH the
      // air, so it has no airspeed and no relative wind to weathervane into; it has no
      // heading at all. Real envelopes rotate slowly and arbitrarily on whatever torque the
      // basket and the shear give them, which is what this is. The owner asked for the
      // balloon to fly with the wind, and it does — that is the track, not the yaw. A
      // balloon's nose pointing dutifully downwind is the tell of a model that thinks it is
      // an aircraft. The jet below IS an aircraft and keeps its bank.
      this.group.rotation.y = elapsed * 0.06;

      // Burner: periodic roar — at dusk it beautifully lights the envelope.
      const burst = Math.sin(elapsed * 0.7 + this.bobPhase) > 0.45;
      const flicker = burst ? 1 + Math.sin(elapsed * 30) * 0.3 : 0;
      this.burnerMaterial.emissiveIntensity = 0.35 + flicker * 2.2;
      this.burnerLight.intensity = flicker * (8 + night * 90);
      this.burnerLight.visible = flicker > 0;
      this.envelopeMaterial.emissive.setHex(0xff5a20);
      this.envelopeMaterial.emissiveIntensity = flicker * (0.04 + night * 0.5);

      this.arm.rotation.z = -2.4 + Math.sin(elapsed * 5) * 0.35;
    }

    if (progress >= 1) {
      this.flying = false;
      this.group.visible = false;
      this.cooldown = 50 + this.random() * 100;
    }
  }

  dispose(): void {
    this.scene.remove(this.group);
    for (const d of this.disposables) d.dispose();
  }
}
