import * as THREE from 'three';
import { IS_SLONECZNE, WORLD_VARIANT } from './core/WorldVariant';
import type { RoadPortals } from './effects/RoadPortals';
import type { SloneczneTrafficHandle } from './world/sloneczne/Traffic';

import { bootstrap } from './bootstrap';
import { mountUi } from './ui';
import type { TourFrame } from './CinematicTour';
import { createWorld, type WindUniforms } from './world/WorldGenerator';
import { createTrain } from './world/Train';
import { createBus } from './world/Bus';
import { Birds, eclipseDirectionFor } from './world/Birds';
import { PassengerCrowd, sunGazeFrom } from './world/PassengerCrowd';
import { LakeLife } from './world/LakeLife';
import { LakesideCow, type UfoEvent } from './world/LakesideCow';
import { RailSignals } from './world/RailSignals';
import { DayNightCycle } from './environment/DayNightCycle';
import { NO_EXTERNAL_WIND_FLOOR, CHECKPOINT_WIND_CLOCK, Weather } from './environment/Weather';
import {
  DormantRainbow,
  type RainbowFrameInput,
  type RainbowHandle,
} from './environment/RainbowHandle';
import type { RealTimeSync } from './environment/RealTime';
import { PortalGlow } from './effects/PortalGlow';
import { Balloon } from './effects/Balloon';
import { Fisherman } from './world/Fisherman';
import { Postman } from './world/Postman';
import { chapterForProgress } from './experience/RouteChapters';
import { EclipseTimeline } from './experience/EclipseTimeline';
import { EclipseSchedule } from './experience/EclipseSchedule';
import { eclipseWorldReactionAt } from './experience/EclipseWorldReaction';
import { EclipseCrowdProps } from './effects/EclipseCrowdProps';
import { themeById, type DioramaTheme } from './experience/Themes';
import { DAY_SECONDS, LEVEL_CROSSING, BUS_THROUGH_ROUTE_CURVE, BUS_THROUGH_STOPS } from './world/WorldLayout';
import { createWorldRandom } from './core/Random';
import { createFrameContext } from './experience/FrameContext';
import { ActorLocality } from './performance/ActorLocality';
import type { FrameContext } from './experience/FrameContext';
import { createWorldFrame } from './experience/WorldFrame';
import type { WorldFrame } from './experience/WorldFrame';
import { ExperienceDirector } from './experience/ExperienceDirector';
import { CameraDirector, type CameraMode } from './experience/CameraDirector';
import {
  AmbientEventProjection,
  type AmbientEvent,
  type AmbientWorldSnapshot,
} from './experience/AmbientEvents';
import { warmRenderer } from './experience/RendererWarmup';
import { formatClock, updateEclipseHud } from './experience/Hud';
import {
  WORLD_LAYOUT_SEED,
  getCheckpoint,
  type CheckpointDefinition,
  type CheckpointId,
} from './experience/Checkpoints';
import {
  eclipseClockApproach,
  eclipseClockAt,
  eclipseViewCameraPosition,
  eclipseViewClock,
} from './experience/EclipseView';
import {
  clockFromSolarPhase,
  solarPhaseAt,
  highSunFactor,
  sceneBloomStrength,
  sceneExposure,
  sunColorAt,
  sunDirectionAt,
  sunElevationAt,
} from './environment/sky';
import { adaptingLuminance, viewerAdaptation } from './environment/ViewerAdaptation';
import {
  QualityManager,
  type QualityMode,
} from './performance/QualityManager';
import type { DevStatsHandle } from './performance/DevStats';
import type { FrameTiming } from './debug/frameTiming';
import type { DioramaDebugHandle } from './debug/DioramaDebugTypes';
import { isSpikeGroundCell, parseWorldMode, SPIKE_BLOCK_SET, strategyOf } from './world/hybrid/spikeFlag';
import type { HybridFrame, HybridHandle } from './world/hybrid/HybridSpike';
import type { Clock01, Degrees, Radians, SolarPhase01, WallClock01 } from './units';

const query = new URLSearchParams(window.location.search);
const scalabilityPreview = !IS_SLONECZNE && query.get('districts') === '4';
const actorLocality = new ActorLocality();
const requestedCheckpoint = getCheckpoint(query.get('checkpoint'));
// Reversible hybrid spike: `?world=hybrid-direct` swaps one fragment.
const worldMode = parseWorldMode(query.get('world'));
const hybridStrategy = strategyOf(worldMode);
const worldRandom = createWorldRandom(query.get('seed') ?? undefined);
// Temporal accumulation, on unless refused with `?taa=0`.
//
// It is the only measured answer to sub-pixel flicker, and now that it reaches the screen
// at all it earns its place: on the shaded facade that was reported, flicker is down 43.5%
// and the worst single pixel 51%, for 4.2% of sharpness. That 4.2% is the same on the smoke
// plume -- the fastest thing in the frame -- as it is on static geometry, which is how the
// variance clip standing in for the velocity buffer this pass does not have was checked.
//
// Cost, measured paired inside one session because separate page loads put it under the
// run-to-run scatter and even came out negative twice: +0.65 ms on low of a 7.35 ms frame,
// +0.16 on medium, +0.19 on high, with per-pair scatter of the same order as the effect.
// The pass's own chunk is fetched at startup either way -- `bootstrap` imports it
// statically -- so this default costs nothing to load.
const temporalResolve = query.get('taa') !== '0';
const qualityParam = query.get('quality');
const requestedQuality = qualityParam === 'low' || qualityParam === 'medium' || qualityParam === 'high'
  ? qualityParam
  : undefined;
// An explicit query parameter is a benchmark/debug override. Checkpoints only
// provide the default profile when the caller did not request one.
const quality = new QualityManager(undefined, requestedQuality ?? requestedCheckpoint?.quality);
/**
 * The rainbow is fetched on demand; until then the frame loop talks to a real object that
 * reports the truth about a dry sky. `DormantRainbow` is the whole of the eager cost.
 */
const dormantRainbow = new DormantRainbow();
let rainbow: RainbowHandle = dormantRainbow;
const env = bootstrap(quality.getProfile(), { temporalResolve });
const ui = mountUi();
ui.setLoadingProgress(4, 'RENDERER GOTOWY');

// Shared uniforms: Weather writes the world's ONE wind -- strength and direction -- and the
// tree foliage shader and the chimney plume both read it. `uWindDir` is a unit vector in the
// ground plane pointing the way the wind blows toward; `src/environment/wind.ts` owns that
// convention, and `Weather.getWindVector()` is the same fact for TypeScript callers.
const windUniforms: WindUniforms = {
  uTime: { value: 0 },
  uWind: { value: 0 },
  uWindDir: { value: new THREE.Vector2(1, 0) },
};

// ─── World ───
const world = createWorld(
  env.scene,
  windUniforms,
  hybridStrategy
    ? { excludeBlocks: SPIKE_BLOCK_SET, excludeGroundCell: isSpikeGroundCell, excludeKiosks: true }
    : {}
);
let hybrid: HybridHandle | null = null;
let hybridBloomDirty = false;
let disposeExpansionGround: (() => void) | null = null;
let disposeSloneczneSigns: (() => void) | null = null;
/** One mutable frame object for the hybrid, like `FrameContext`: no per-frame allocation. */
const hybridFrame: HybridFrame = {
  camera: env.camera,
  viewportHeightPx: 0,
  sunT: 0 as Clock01,
  clockT: 0 as WallClock01,
  night: 0,
  dt: 0,
  elapsed: 0,
  shopRobbed: false,
  wind: 0,
  windDirX: 1,
  windDirZ: 0,
};
ui.setLoadingProgress(10, 'MIASTO I KRAJOBRAZ');
const train = createTrain(env.scene);
let sloneczneTraffic: SloneczneTrafficHandle | null = null;
const noRoadObstacles: readonly THREE.Vector3[] = [];
const bus = createBus(env.scene, worldRandom.stream('bus'), IS_SLONECZNE
  ? { crossingEnabled: false, doorSide: -1, lineId: 'sloneczne/local', bodyColor: 0x3e779a,
      obstacles: () => sloneczneTraffic?.getPositions() ?? noRoadObstacles,
      boundary: { axis: 'x', min: -160, max: 160 } } : undefined);
const throughBus = IS_SLONECZNE ? createBus(env.scene, worldRandom.stream('sloneczne/through-bus'), {
  route: BUS_THROUGH_ROUTE_CURVE, stops: BUS_THROUGH_STOPS, crossingEnabled: false,
  lineId: 'sloneczne/through', doorSide: -1, bodyColor: 0xda8332,
  obstacles: () => sloneczneTraffic?.getPositions() ?? noRoadObstacles,
  boundary: { axis: 'x', min: -160, max: 160 },
}) : null;
const throughBusPosition = new THREE.Vector3();
const roadVehiclePositions = [new THREE.Vector3(), throughBusPosition];
let roadPortals: RoadPortals | null = null;
const birds = new Birds(env.scene, worldRandom.stream('birds'));
const passengerCrowd = new PassengerCrowd(env.scene, worldRandom.stream('station-crowd'));
const lakeLife = new LakeLife(env.scene, 4, worldRandom.stream('lake-life'));
const lakesideCow = new LakesideCow(env.scene, worldRandom.stream('cow'));
const fisherman = new Fisherman(env.scene, worldRandom.stream('fisherman'));
const postman = new Postman(env.scene);
const eclipseCrowdProps = new EclipseCrowdProps(env.scene);
const balloon = new Balloon(env.scene, worldRandom.stream('balloon'));
const railSignals = new RailSignals(env.scene);
ui.setLoadingProgress(16, 'POJAZDY I MIESZKAŃCY');
// Two streams, not one: the weather stream is positional -- every raindrop, snowflake and
// cloud puff is a draw from it in order -- so the storm takes its own rather than shifting a
// world several checkpoints are pinned to.
const weather = new Weather(
  env.scene,
  windUniforms,
  worldRandom.stream('weather'),
  worldRandom.stream('storm')
);
const dayNight = new DayNightCycle(env.scene, env.renderer, {
  streetLights: world.streetLights,
  streetGlowMesh: world.streetGlowMesh,
  streetGlowMaterial: world.streetGlowMaterial,
  busStopLights: world.busStopLights,
  busStopGlowMaterials: world.busStopGlowMaterials,
  stationLights: world.stationLights,
  stationGlowMaterials: world.stationGlowMaterials,
  stationGlowMesh: world.stationGlowMesh,
  stationGlowMaterial: world.stationGlowMaterial,
  windowLights: world.windowLights,
  windowGlowMaterials: world.windowGlowMaterials,
}, worldRandom.stream('day-night-stars'), worldRandom.stream('shooting-stars'));
ui.setLoadingProgress(20, 'OŚWIETLENIE I POGODA');
env.setOcclusionExclusions([
  ...weather.getOcclusionExclusions(),
  ...dayNight.getOcclusionExclusions(),
]);
const portalGlow = new PortalGlow(env.scene, worldRandom.stream('portal'));
dayNight.camera = env.camera;
let realTime: RealTimeSync | null = null;

const bloomTargets: THREE.Object3D[] = [];
env.scene.traverse((object) => {
  if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line)) return;
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  const glows = materials.some((material) => {
    if (material.blending === THREE.AdditiveBlending) return true;
    if (!(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial)) {
      return false;
    }
    return material.emissiveIntensity > 0 &&
      material.emissive.r + material.emissive.g + material.emissive.b > 0.08;
  });
  if (glows) bloomTargets.push(object);
});
for (const object of dayNight.getBloomObjects()) {
  if (!bloomTargets.includes(object)) bloomTargets.push(object);
}
env.setBloomSelection(bloomTargets);

const unsubscribeQuality = quality.subscribe((profile, snapshot) => {
  env.setQuality(profile);
  // A different profile means different buffers and different sampling, so the history is
  // no longer comparable with what is being drawn now.
  env.resetTemporal();
  dayNight.setQuality(profile);
  weather.setQuality(profile);
  rainbow.setQuality(profile.level);
  world.setQuality(profile);
  hybrid?.setQuality(profile);
  // A switch into or out of Low rebuilds the hybrid's window and glow meshes, and the bloom
  // selection still holds the ones it replaced: postprocessing tags an object's layer only
  // when it is added, so the new meshes never bloomed again after the first trip through Low.
  if (hybrid) env.setBloomSelection([...bloomTargets, ...hybrid.getBloomObjects()]);
  birds.setDensity(profile.actorDensity);
  passengerCrowd.setDensity(profile.actorDensity);
  eclipseCrowdProps.setQuality(profile.level);
  ui.setQuality(snapshot);
});

ui.onQualityCycle(() => {
  interruptCameraForUi();
  const mode = quality.cycleMode();
  ui.showToast(`JAKOŚĆ: ${mode.toUpperCase()}`);
});

// ─── Loading manager ───
env.loadingManager.onProgress = (_url, loaded, total) => {
  if (total > 0) ui.setLoadingProgress(4 + (loaded / total) * 6, 'ZASOBY SCENY');
};

// ─── State ───
let cameraMode: CameraMode = 'free';
const eclipseTimeline = new EclipseTimeline({ durationSeconds: 96 });
let eclipseState = eclipseTimeline.getState();
let eclipseReaction = eclipseWorldReactionAt(0, 0);
let eclipseDebugStrength: number | null = null;
let eclipseCheckpointLocked = false;
const eclipseSchedule = new EclipseSchedule((index) => worldRandom.sample('eclipse-schedule', index));
/**
 * The clock the eclipse schedule last saw, so it can spot the trigger hour being crossed.
 *
 * A clock reading, not a solar phase: it is compared against `t01`. It is seeded from the
 * experience's own opening clock once the season is known -- see `setPhaseToClock` below --
 * and nothing reads it before then, because only the frame loop does.
 */
let previousDayProgress: Clock01 = 0 as Clock01;
const eclipseViewCamera = new THREE.Vector3();
const eclipseViewTarget = new THREE.Vector3(0, 36, 0);
const eclipseReflectionSun = new THREE.Vector3();
const rainbowSunColor = new THREE.Color();
const rainbowFrame: RainbowFrameInput = {
  camera: env.camera,
  sunDirection: eclipseReflectionSun,
  sunElevation: 0 as Radians,
  sunColor: rainbowSunColor,
  directSun: 0,
  cloudCover: 0,
  rainIntensity: 0,
  airborneMoisture: 0,
  wind: 0,
  realDelta: 0,
  elapsed: 0,
};

let rainbowReady: Promise<void> | null = null;
/**
 * Frames the atmosphere pass is held enabled after its chunk lands, so its program links on a
 * frame that draws nothing. Two, because one is the frame the composer rebuilds its chain on.
 */
const ATMOSPHERE_WARM_FRAMES = 2;
let rainbowWarmFrames = 0;

/**
 * Fetch the rainbow's chunk, once, and hand the composer its post-process.
 *
 * `RainbowAtmosphere` is 11.5 kB of the built bundle and draws nothing whatsoever until a
 * shower has been and gone, so it has no business in the first load. It used to be moved out
 * of the entry chunk into the eagerly-loaded `atmosphere-physics` chunk, which is not the
 * same thing: that chunk is fetched on the first frame like the entry, so the split saved
 * nobody a single byte and only moved the weight to a gate that was not watching. This is the
 * defect that prevents.
 *
 * **When.** Called from the frame loop the first tick `weather.getAirborneMoisture()` is
 * anything but zero. That is the earliest instant the module can matter and it is not the
 * first frame: `RainbowAtmosphere.update` computes `extinction = airborneMoisture * clearing`
 * and holds both `uStrength` and `uExtinction` at or below it, so with no moisture in the air
 * the effect provably cannot put a pixel on the screen. It is also early with room to spare —
 * `Weather` only raises moisture while `rain > 0.4`, and the arc needs that same shower to
 * fall back under 0.5 before `clearing` lets any sunlight through, so the fetch has the whole
 * tail of a downpour to land in rather than the frame the colours are wanted.
 *
 * **The compile.** `warmRenderer` exists so the first frame of an effect is not a compile
 * stall, and a pass that arrives after it has missed that. So the pass is held enabled for a
 * few frames here, while `uStrength` is still 0 and the arc is invisible, to link its program
 * at a moment nothing is on screen to hitch — rather than on the frame the rainbow appears,
 * which is the frame the owner is looking at.
 *
 * This was an out-of-band `env.composer.render(0)` and it linked nothing. `presentWorld` sets
 * `setAtmosphereEnabled(rainbow.isEffectActive())` every frame and the dormant handle answers
 * false, so `attachAtmosphereEffect` added the pass already disabled — and postprocessing's
 * composer begins its loop with `if (!pass.enabled) continue`, so the program was never built
 * and the shader still compiled on the first frame the arc was drawn. The extra composite was
 * not free either: it ran the whole chain a second time on an already-presented world state,
 * blending a duplicate sample into the temporal history and overwriting the metrics pass's
 * triangle and call counts out of band.
 */
function ensureRainbow(): Promise<void> {
  rainbowReady ??= import('./environment/RainbowAtmosphere').then(({ RainbowAtmosphere }) => {
    // `stream` is keyed by name, not by call order, so a late construction draws exactly the
    // same sequence an eager one would have: the zone a seed picks does not depend on when.
    const live = new RainbowAtmosphere(worldRandom.stream('rainbow-source'));
    live.setQuality(quality.getProfile().level);
    // Replay anything a checkpoint or the debug handle pinned while the chunk was in flight.
    if (dormantRainbow.debugSource !== null) live.debugSetSource(dormantRainbow.debugSource);
    env.attachAtmosphereEffect(live.effect);
    rainbowWarmFrames = ATMOSPHERE_WARM_FRAMES;
    rainbow = live;
  });
  return rainbowReady;
}

let activeCheckpoint: CheckpointDefinition | null = null;
/**
 * Nothing in the runtime starts the tour on its own. This flag keeps that an
 * invariant rather than an audit: only the two explicit entry points set it, so
 * the ambient status can never report a chapter the user did not ask for.
 */
let tourRequestedExplicitly = false;

// ─── "Co dzieje się teraz": one reusable snapshot, one reusable projection ───
const ambientEvents = new AmbientEventProjection();
const ambientWorld: AmbientWorldSnapshot = {
  eclipseActive: false,
  tourChapterLabel: null,
  rainbowVisible: false,
  rainbowZone: 'lake',
  trainStopLabel: null,
  trainStopSecondsLeft: 0,
  busStopLabel: null,
  cameraAutomation: null,
};
let ambientEvent: AmbientEvent | null = null;
/** How many times the HUD block has latched the projection. */
let ambientTicks = 0;

const experience = new ExperienceDirector({
  daySeconds: DAY_SECONDS,
  random: worldRandom.stream('experience'),
  onNewDay: () => {
    eclipseSchedule.beginNextDay();
    previousDayProgress = 0 as Clock01;
  },
});

const cameraDirector = new CameraDirector({
  controls: env.controls,
  inputElement: env.renderer.domElement,
  onInterrupt: () => handleCameraInterrupt(),
  onModeChange: (mode) => {
    cameraMode = mode;
    ui.setCameraMode(mode);
  },
});

function endTourOverrides(): void {
  tourRequestedExplicitly = false;
  experience.stopTour();
  cameraDirector.stopTour();
  experience.setClockLocked(false);
  eclipseCheckpointLocked = false;
  // A tour chapter's eclipse is staged presentation, not a real event. `stop()`
  // alone only clears `running` and leaves the timeline parked at the chapter's
  // progress, so interrupting the totality chapter used to leave the city in
  // permanent total eclipse. Rewind so the world — and the status that reports
  // it — return to no eclipse.
  eclipseState = eclipseTimeline.seek(0, false);
  weather.setExternal(null, NO_EXTERNAL_WIND_FLOOR);
  ui.setTourActive(false);
  ui.setInfoText('PRZECIĄGNIJ — OBRÓT • PRAWY PRZYCISK — PRZESUŃ • SCROLL — ZOOM');
}

function releaseCheckpointState(interruptCamera: boolean): void {
  // A checkpoint's eclipse is a frozen frame of one, seeked rather than started. Released as it
  // was, it stayed parked at its progress -- totality -- while the clock ran again: the city in
  // total eclipse with the crowd frozen and the HUD saying so, until the next natural eclipse or
  // E. The first drag on a totality checkpoint was enough. Letting go now lets the eclipse go
  // on from where it was frozen and end by itself, the clock carried through it as through any.
  const stagedEclipse = activeCheckpoint?.eclipseProgress != null && !eclipseState.running;
  activeCheckpoint = null;
  experience.releaseCheckpoint();
  experience.setClockLocked(false);
  eclipseCheckpointLocked = false;
  weather.setExternal(null, NO_EXTERNAL_WIND_FLOOR);
  rainbow.releaseDebugSource();
  if (stagedEclipse) {
    eclipseState = eclipseTimeline.seek(eclipseState.progress, true);
    experience.setClockLocked(true);
    eclipseSchedule.recordOccurrence();
  }
  if (interruptCamera) cameraDirector.interrupt('explicit');
}

function handleCameraInterrupt(): void {
  if (activeCheckpoint) releaseCheckpointState(false);
  if (experience.isTourActive()) endTourOverrides();
}

ui.setInfoText('PRZECIĄGNIJ — OBRÓT • PRAWY PRZYCISK — PRZESUŃ • SCROLL — ZOOM');
ui.setTimeScale(1);
ui.setWeatherLabel('POGODA: AUTO');

function setCameraMode(mode: 'train' | 'bus'): void {
  if (experience.isTourActive()) {
    endTourOverrides();
  }
  cameraDirector.toggleVehicleMode(mode);
}

ui.onCameraMode(setCameraMode);

// ─── Diorama themes ───
let currentTheme: DioramaTheme = themeById('classic');
/** 0..1 — animated cyberpunk morph (megatowers rise / sink). */
let cyberFactor = 0;
/**
 * The four actors that change with the Cyberpunk city, and when each one does.
 *
 * All four used to switch on the same test -- `cyberFactor > 0.5` -- so the birds vanished,
 * the angler became a hologram, the cow was suppressed and the balloon changed mode inside
 * one frame, alongside every building plot doing the same. Measured with the camera pinned
 * against a background of 0.92 luminance levels of the city's own motion, that frame moved
 * 16.1; spreading the plots took it to 6.9 and left these four as the batch still standing.
 *
 * Spread across the same window the plots use, and interleaved with them rather than sitting
 * on the plot boundaries. Each keeps its own memory, so a morph interrupted half way and
 * reversed puts every actor back at its own threshold rather than all at once.
 */
const CYBER_ACTOR_SWAPS: { at: number; on: boolean; apply: (on: boolean) => void }[] = [
  { at: 0.43, on: false, apply: (on) => birds.setHidden(on) },
  { at: 0.51, on: false, apply: (on) => fisherman.setHologram(on) },
  { at: 0.57, on: false, apply: (on) => lakesideCow.setSuppressed(on) },
  { at: 0.64, on: false, apply: (on) => balloon.setCyberMode(on) },
];

/**
 * The theme being faded out of, and how far the fade has got.
 *
 * A theme change used to repaint the city in one frame. Measured on the owner's shot with
 * the camera pinned, the city's own motion moves the frame by 0.93 of a luminance level
 * between frames and the frame the theme landed on moved it by 40.5 -- forty-three times the
 * background. The Cyberpunk morph animated the towers rising over two seconds and swapped
 * its actors at the midpoint, but the colours, the foliage and the grade all cut, so the
 * biggest single event of a "morph" happened before the towers had risen two percent.
 *
 * The fade is driven per theme change rather than off `cyberFactor`, because every theme had
 * this cut and only Cyberpunk had a morph to hide behind.
 */
let previousTheme: DioramaTheme = currentTheme;
let themeBlend = 1;
/** Matched to the Cyberpunk ramp below, so the colours arrive with the towers. */
const THEME_BLEND_RATE = 0.45;

/**
 * One theme's number, or a point between two.
 *
 * The four scalars this exists for are read out of `currentTheme` on every frame, so
 * swapping the theme moved all four in a single frame -- and they are the whole tone of the
 * picture, not a detail of it. Cyberpunk against Classic: exposure 0.64 against 1, night
 * floor 0.62 against 0, bloom 1.45 against 1, turbidity 5 against 0. A 36% exposure cut and
 * an instant eternal dusk is what the measured 34-level whole-frame jump was, AFTER the
 * palettes and the grade had been put on a fade; those were real cuts too, but together they
 * were only 15% of it. The lesson is in the order: the palette was the obvious suspect and
 * the wrong one.
 */
/**
 * Generic so a blend of two `Degrees` is still `Degrees`.
 *
 * It used to hand back a bare `number`, which laundered the brand off the busiest
 * degrees-to-radians conversion in the product: `sunDeclination()` blends two
 * `sunDeclinationDeg` and then converts, and with the brand erased a DELETED conversion
 * still compiled there. Generics erase, so the emitted function is unchanged.
 */
const themeMix = <T extends number>(from: T, to: T, blend: number): T =>
  (from + (to - from) * blend) as T;

/**
 * The season this frame is lit by, in radians, mid-morph included.
 *
 * Declination blends like every other theme scalar, so switching to Golden Autumn walks the
 * sun down the sky and the sunset back across the afternoon over the same 2.2 seconds the
 * palette takes, instead of teleporting the world into October between two frames.
 */
const sunDeclination = (): Radians =>
  realTime?.isActive()
    ? realTime.getDeclination()
    : (THREE.MathUtils.degToRad(
        themeMix(previousTheme.sunDeclinationDeg, currentTheme.sunDeclinationDeg, themeBlend)
      ) as Radians);

function applyThemeBlend(): void {
  world.setThemeBlend(
    previousTheme.palette,
    currentTheme.palette,
    themeBlend,
    previousTheme.foliage,
    currentTheme.foliage
  );
  hybrid?.setThemeBlend(previousTheme.palette, currentTheme.palette, themeBlend);
  env.setThemeGradeBlend(previousTheme.id, currentTheme.id, themeBlend, previousTheme, currentTheme);
}

function applyTheme(id: string, immediate = false): void {
  // The theme already showing, or already being faded to: nothing to change. Going through
  // with it made the new "previous" theme the same as the current one, which threw away a
  // fade in progress -- a double-click cut the picture -- and faded the theme's own colour
  // grade out to nothing on a settled re-click, where it stayed until another theme was picked.
  if (id === currentTheme.id && !(immediate && themeBlend < 1)) return;
  // A theme change repaints everything, so accumulated history describes a city that no
  // longer exists. Still true of a fade: its first frame is already a different city.
  env.resetTemporal();
  previousTheme = currentTheme;
  currentTheme = themeById(id);
  themeBlend = immediate ? 1 : 0;
  applyThemeBlend();
  // The livery is a repaint of four train cars, not a palette, and is left as a cut.
  train.setLivery(currentTheme.livery ?? 'modern');
  ui.setThemeActive(id);
  ui.showToast(`STYL: ${currentTheme.label.toUpperCase()}`);
}

function setCyberFactorImmediate(factor: number): void {
  cyberFactor = THREE.MathUtils.clamp(factor, 0, 1);
  world.setCyberRise(cyberFactor);
  // The hybrid owns the drawn city, so it owns the swap: it hides the plots and dominants
  // the Cyberpunk representation stands in for. Without this the two representations were
  // simply both present, which is what put ordinary balconies through the megablocks.
  hybrid?.setCyberRise(cyberFactor);
  bus.setCyberLook(cyberFactor);
  throughBus?.setCyberLook(cyberFactor);
  train.setCyberLook(cyberFactor);
  for (const swap of CYBER_ACTOR_SWAPS) {
    const on = cyberFactor > swap.at;
    if (on === swap.on) continue;
    swap.on = on;
    swap.apply(on);
  }
}

function interruptCameraForUi(): void {
  if (cameraDirector.isAutomated()) cameraDirector.interrupt('explicit');
}

ui.onThemeChange((id) => {
  interruptCameraForUi();
  applyTheme(id);
});

function applyTourChapter(frame: TourFrame): void {
  const chapter = frame.chapter;
  if (chapter.trainProgress !== undefined) train.seekRouteProgress(chapter.trainProgress);
  if (chapter.busProgress !== undefined) bus.seekRouteProgress(chapter.busProgress);
  weather.debugSetImmediate(chapter.weather);
  if (currentTheme.id !== chapter.theme) applyTheme(chapter.theme);
  if (chapter.eclipseProgress === null) {
    // Leaving the staged totality chapter must clear its preserved timeline
    // progress; `stop()` alone would freeze Cyberpunk under a total eclipse.
    eclipseState = eclipseTimeline.seek(0, false);
    eclipseCheckpointLocked = false;
    experience.setClockLocked(false);
  } else {
    experience.setTime(clockFromSolarPhase(chapter.dayProgress, sunDeclination()));
    experience.setClockLocked(true);
    eclipseState = eclipseTimeline.seek(chapter.eclipseProgress, false);
    eclipseCheckpointLocked = true;
  }
  ui.setChapter(`TOUR · ${chapter.label}`);
}

ui.onTourButton(() => {
  if (experience.isTourActive()) {
    endTourOverrides();
  } else {
    if (realTime?.isActive()) {
      realTime.disable();
      weather.setExternal(null, NO_EXTERNAL_WIND_FLOOR);
      ui.setRealTime(false);
    }
    activeCheckpoint = null;
    experience.releaseCheckpoint();
    tourRequestedExplicitly = true;
    const first = experience.startTour(() => endTourOverrides());
    applyTourChapter(first);
    cameraDirector.startTour(first);
    ui.setInfoText('PRZECIĄGNIJ, PRZEWIŃ LUB DOTKNIJ, ABY PRZEJĄĆ KAMERĘ');
  }
});

ui.onWeatherCycle(() => {
  interruptCameraForUi();
  if (realTime?.isActive()) {
    ui.showToast('POGODA STEROWANA TRYBEM NA ŻYWO');
    return;
  }
  weather.cycle();
  ui.setWeatherLabel(`POGODA: ${weather.getSetting() === 'auto' ? 'AUTO' : weather.getLabel()}`);
  ui.showToast(`POGODA: ${weather.getSetting() === 'auto' ? 'AUTO' : weather.getLabel()}`);
});

ui.onPauseToggle(() => {
  interruptCameraForUi();
  experience.setPaused(ui.paused);
});

ui.onTimeScale((scale) => {
  interruptCameraForUi();
  if (realTime?.isActive()) return;
  experience.setTimeScale(scale);
  ui.setTimeScale(scale);
});

let realTimePending = false;
ui.onRealTimeToggle(() => {
  interruptCameraForUi();
  if (realTimePending) return;
  if (realTime?.isActive()) {
    realTime.disable();
    weather.setExternal(null, NO_EXTERNAL_WIND_FLOOR);
    ui.setRealTime(false);
    ui.showToast('TRYB SYMULACJI');
    return;
  }
  realTimePending = true;
  ui.setRealTime(true, '…');
  void import('./environment/RealTime')
    .then(({ RealTimeSync }) => {
      realTime ??= new RealTimeSync();
      return realTime.enable();
    })
    .then((label) => {
      ui.setRealTime(true, label);
      ui.showToast(`CZAS RZECZYWISTY · ${label}`);
      // Snap the clock to the real sun immediately.
      experience.setTime(realTime!.getCycleT());
    })
    .catch((error: unknown) => {
      console.error('[RealTime] activation failed', error);
      ui.setRealTime(false);
      ui.showToast('TRYB NA ŻYWO NIEDOSTĘPNY');
    })
    .finally(() => {
      realTimePending = false;
    });
});

let devStats: DevStatsHandle | null = null;
let profilerLoading = false;

async function toggleProfiler(): Promise<boolean> {
  const diagnosticsEnabled =
    import.meta.env.DEV || new URLSearchParams(window.location.search).has('profile');
  if (!diagnosticsEnabled) return false;
  if (devStats) {
    devStats.dispose();
    devStats = null;
    return false;
  }
  if (profilerLoading) return false;
  profilerLoading = true;
  try {
    const { mountDevStats } = await import('./performance/DevStats');
    devStats = await mountDevStats(env.renderer);
    return true;
  } finally {
    profilerLoading = false;
  }
}

ui.onProfilerToggle(() => {
  interruptCameraForUi();
  void toggleProfiler().then((active) => ui.showToast(active ? 'PROFILER: WŁĄCZONY' : 'PROFILER: WYŁĄCZONY'));
});

function focusEclipseView(): void {
  if (experience.isTourActive()) {
    endTourOverrides();
  }

  // Opposite the sun of the same hour the clock is locked to -- one conversion, in one place.
  eclipseViewCameraPosition(sunDeclination(), eclipseViewCamera);
  cameraDirector.focusEclipse(eclipseViewCamera, eclipseViewTarget);
}

type EclipseStartSource = 'manual' | 'automatic';

/**
 * A natural eclipse on its way to the staged hour: where the clock started, and for how long it
 * has been travelling. Null when there is nothing to carry -- a manual start sets the hour
 * outright, because it cuts the camera to the eclipse view in the same frame anyway.
 */
let eclipseClockTrip: { from: Clock01; elapsed: number } | null = null;

function startEclipse(source: EclipseStartSource = 'manual'): void {
  const manual = source === 'manual';
  eclipseClockTrip = manual ? null : { from: experience.getState().t01, elapsed: 0 };
  // End the tour before the timeline starts: `endTourOverrides` rewinds the
  // eclipse, so running it afterwards would cancel the eclipse being requested.
  if (manual && experience.isTourActive()) endTourOverrides();
  if (realTime?.isActive()) {
    realTime.disable();
    weather.setExternal(null, NO_EXTERNAL_WIND_FLOOR);
    ui.setRealTime(false);
  }
  // The eclipse drives the clock from here on: it runs through the eclipse, an hour of it
  // centred on totality, and hands over at last contact to the ordinary pace, where it is.
  if (manual) experience.setTime(eclipseClockAt(sunDeclination(), 0));
  experience.setClockLocked(true);
  eclipseState = eclipseTimeline.start();
  eclipseSchedule.recordOccurrence();
  eclipseDebugStrength = null;
  eclipseCheckpointLocked = false;
  if (manual) {
    focusEclipseView();
    ui.showToast('ZAĆMIENIE SŁOŃCA · CZAS ZJAWISKA SKOMPRESOWANY');
  }
}

ui.onEclipseStart(() => {
  interruptCameraForUi();
  startEclipse();
});

// ─── "Pokaż": a deliberate click hands one live event to CameraDirector. ───
// The world event itself is never touched, started or restarted here.
const ambientShowcasePosition = new THREE.Vector3();
const ambientShowcaseTarget = new THREE.Vector3();
const ambientShowcaseOffset = new THREE.Vector3();

/** Frames a halted vehicle from outside its district, looking back inwards. */
function frameVehicleStop(subject: 'train' | 'bus'): void {
  if (subject === 'train') train.getPosition(ambientShowcaseTarget);
  else bus.getPosition(ambientShowcaseTarget);
  ambientShowcaseTarget.y += 2.4;
  ambientShowcaseOffset.set(ambientShowcaseTarget.x, 0, ambientShowcaseTarget.z);
  if (ambientShowcaseOffset.lengthSq() < 1e-6) ambientShowcaseOffset.set(1, 0, 1);
  ambientShowcaseOffset.normalize();
  ambientShowcasePosition
    .copy(ambientShowcaseTarget)
    .addScaledVector(ambientShowcaseOffset, 19);
  ambientShowcasePosition.y += 11;
  cameraDirector.frameAbsolute(
    ambientShowcasePosition,
    ambientShowcaseTarget,
    true,
    subject === 'train' ? 'train-stop' : 'bus-stop'
  );
}

/**
 * A rainbow is observer-relative, so the shot is the antisolar azimuth: stand on
 * the Sun side of the moisture curtain and look through it.
 */
function frameRainbowView(): void {
  rainbow.getSourceCenter(ambientShowcaseTarget);
  sunDirectionAt(experience.getState().t01, sunDeclination(), ambientShowcaseOffset);
  ambientShowcaseOffset.y = 0;
  if (ambientShowcaseOffset.lengthSq() < 1e-6) ambientShowcaseOffset.set(0, 0, 1);
  ambientShowcaseOffset.normalize();
  ambientShowcasePosition
    .copy(ambientShowcaseTarget)
    .addScaledVector(ambientShowcaseOffset, 74);
  ambientShowcasePosition.y = 30;
  ambientShowcaseTarget.y += 10;
  cameraDirector.frameAbsolute(ambientShowcasePosition, ambientShowcaseTarget, true, 'rainbow');
}

ui.onAmbientAction((kind) => {
  // A tour owns the camera by design; the status never hijacks it mid-shot.
  if (experience.isTourActive()) return;
  switch (kind) {
    case 'eclipse':
      focusEclipseView();
      break;
    case 'rainbow':
      frameRainbowView();
      break;
    case 'train-stop':
      frameVehicleStop('train');
      break;
    case 'bus-stop':
      frameVehicleStop('bus');
      break;
    default:
      break;
  }
});

if (import.meta.env.DEV && !requestedCheckpoint) {
  const eclipseCheckpoint = query.get('eclipse');
  const checkpoints: Record<string, number> = {
    c1: 0.18,
    c2: 0.39,
    totality: 0.5,
    c3: 0.61,
    c4: 0.82,
  };
  const checkpoint = eclipseCheckpoint ? checkpoints[eclipseCheckpoint] : undefined;
  if (checkpoint !== undefined) {
    // The hour a running eclipse would be at by this point, not the totality hour.
    experience.setTime(eclipseClockAt(sunDeclination(), checkpoint));
    eclipseState = eclipseTimeline.seek(checkpoint, false);
    eclipseCheckpointLocked = true;
    focusEclipseView();
  }
}

const checkpointCameraPosition = new THREE.Vector3();
const checkpointCameraTarget = new THREE.Vector3();

function applyBootCheckpoint(checkpoint: CheckpointDefinition): void {
  experience.stopTour();
  cameraDirector.stopTour();
  ui.setTourActive(false);
  activeCheckpoint = checkpoint;
  experience.lockCheckpoint(clockFromSolarPhase(checkpoint.timeOfDay, sunDeclination()));
  weather.debugSetImmediate(checkpoint.weather);
  // A checkpoint states the second its weather clock is on rather than inheriting whatever
  // had accumulated before the lock froze the delta to zero. That clock is what the wind
  // bearing, the gust and the foliage's phase are functions of, so this is what makes a
  // checkpoint's canopy and its balloon the same in the next run as in this one.
  weather.pinClock(CHECKPOINT_WIND_CLOCK);
  weather.debugSetAirborneMoisture(checkpoint.rainbowMoisture ?? 0);
  if (checkpoint.rainbowSource !== undefined) {
    rainbow.debugSetSource(checkpoint.rainbowSource);
  } else {
    rainbow.releaseDebugSource();
  }
  // A checkpoint puts moisture in the air outright instead of raining for it, so the fetch
  // does not get the tail of a shower to land in. Start it here, and -- at boot -- let the
  // warm-up wait on it, or the frame a harness screenshots is a frame without the arc.
  if ((checkpoint.rainbowMoisture ?? 0) > 0 || checkpoint.rainbowSource !== undefined) {
    void ensureRainbow();
  }
  applyTheme(checkpoint.theme, true);
  setCyberFactorImmediate(checkpoint.theme === 'cyberpunk' ? 1 : 0);
  if (checkpoint.trainProgress !== undefined) train.seekRouteProgress(checkpoint.trainProgress);
  if (checkpoint.busProgress !== undefined) bus.seekRouteProgress(checkpoint.busProgress);
  eclipseDebugStrength = null;
  if (checkpoint.eclipseProgress === null) {
    eclipseState = eclipseTimeline.stop();
    eclipseCheckpointLocked = false;
  } else {
    eclipseState = eclipseTimeline.seek(checkpoint.eclipseProgress, false);
    eclipseCheckpointLocked = true;
  }
  experience.setClockLocked(checkpoint.eclipseProgress !== null);
  checkpointCameraPosition.fromArray(checkpoint.camera.position);
  checkpointCameraTarget.fromArray(checkpoint.camera.target);
  cameraDirector.frameAbsolute(checkpointCameraPosition, checkpointCameraTarget, false, 'overview');
  ui.setChapter(`CHECKPOINT · ${checkpoint.id.toUpperCase()}`);
}

function releaseCheckpoint(): void {
  releaseCheckpointState(true);
}

if (requestedCheckpoint) applyBootCheckpoint(requestedCheckpoint);

/**
 * Authored moments are written against the sun, not against a clock.
 *
 * "GOLDEN HOUR" and "CYBERPUNK" are claims about the light, and the hour that satisfies them
 * moves with the season -- golden hour is 04:40 in June and 07:30 in October. Resolving them
 * through the live declination keeps every checkpoint and tour chapter meaning what its name
 * says; reading them as clock times would have put golden hour in the mid-morning glare and
 * the neon chapter in dusk.
 *
 * Installing this also resolves the experience's own opening moment, which is authored the
 * same way ("just after sunrise") and could only be seeded through the identity mapping
 * while nobody owned the sun. It has to happen before the first frame reads the clock, which
 * is why it sits here, above the animation section and above the boot checkpoint's only
 * other chance to speak.
 */
experience.setPhaseToClock((phase) => clockFromSolarPhase(phase, sunDeclination()));
/** The schedule's "previous" clock starts where the experience actually opens. */
previousDayProgress = experience.getState().t01;

// ─── Animation ───
const timer = new THREE.Timer();
timer.connect(document);
const frame = createFrameContext();
let rafId = 0;
let running = true;
let loadingHidden = false;
let loadingCompletedAt = -1;
let optionalActorAccumulator = 0;
let hudAccumulator = 0;
let shadowFocusAccumulator = 0;
let rendererWarm = false;
const trainPosition = new THREE.Vector3();
const trainDirection = new THREE.Vector3();
const busPosition = new THREE.Vector3();
const busDirection = new THREE.Vector3();
const cameraSubjects = { trainPosition, trainDirection, busPosition, busDirection };
const postFocusTarget = new THREE.Vector3();
const boardingStations = new Set<string>();
/** The seam itself: one carrier, reused, written by `stepWorld` and read by `presentWorld`. */
const worldFrame = createWorldFrame(experience.getState(), train.getStationState());

/**
 * One frame, in three phases: the camera the viewer drives, the world, then the picture.
 *
 * The order is load-bearing, which is why this is three phases and not two. Damping runs
 * before the world steps, because the hybrid LOD measures pixels per metre against the camera
 * damping has just moved. Camera *automation* -- tour rigs, the train and bus chases -- runs
 * after it, inside presentation, because it follows vehicles the world has just moved.
 */
function animate(timestamp?: number) {
  if (!running) return;
  rafId = requestAnimationFrame(animate);
  timer.update(timestamp);
  const measuredDelta = timer.getDelta();
  // A frame delta is never negative. `timer.reset()` runs synchronously just
  // before the first `animate()`, and the first rAF timestamp afterwards can
  // predate that reset by up to one frame period — harmless at 60 Hz, but a
  // software renderer produces a delta near -2 s, which then ran the clock,
  // weather, camera damping and the HUD cadence backwards for many frames.
  const rawDelta = Math.min(Math.max(measuredDelta, 0), 0.1);
  if (!document.hidden) quality.sampleFrame(measuredDelta);
  const presentationDelta = experience.isCheckpointLocked() ? 0 : rawDelta;
  const delta = experience.isPaused() ? 0 : presentationDelta;
  frame.frameIndex++;
  frame.timestampMs = timestamp ?? performance.now();
  frame.realDelta = rawDelta;
  frame.simulationDelta = delta;
  frame.elapsedSimulation += delta;

  env.controls.update(presentationDelta);
  env.controls.getTarget(postFocusTarget);
  actorLocality.beginFrame(env.camera, presentationDelta, postFocusTarget, quality.getProfile().optionalActorHz);
  shadowFocusAccumulator += presentationDelta;
  if (shadowFocusAccumulator >= 0.2) {
    const shadowRadius = env.camera.position.distanceTo(postFocusTarget) * 0.72;
    dayNight.setShadowFocus(postFocusTarget, shadowRadius);
    shadowFocusAccumulator = 0;
  }

  worldFrame.realDelta = rawDelta;
  worldFrame.presentationDelta = presentationDelta;
  worldFrame.simulationDelta = delta;
  stepWorld(frame, worldFrame);
  presentWorld(frame, worldFrame);
}

/**
 * Advance the world. Knows the clock, the weather, the lighting solution, the vehicles and
 * the actors; knows nothing about how any of it will be drawn.
 *
 * Everything a presenter needs afterwards is written into `world` at the end, and those eight
 * values are the whole seam. Everything else stays private to this phase on purpose: a
 * presenter that reaches past the carrier for a subsystem handle has re-created the coupling
 * the split exists to remove.
 */
function stepWorld(frame: FrameContext, carrier: WorldFrame): void {
  const { presentationDelta, simulationDelta: delta } = carrier;
  // Read once per frame: every light, colour and shadow below must agree on the same sun.
  const declination = sunDeclination();

  // ── Clock: one owner for simulation, real time and tour overrides ──
  let experienceState = experience.update(
    frame,
    realTime?.isActive() ? realTime.getCycleT() : null
  );
  if (!eclipseState.running) eclipseClockTrip = null;
  if (eclipseState.running) {
    if (eclipseClockTrip) {
      eclipseClockTrip.elapsed += delta;
      const step = eclipseClockApproach(
        eclipseClockTrip.from,
        eclipseClockAt(declination, 0),
        eclipseClockTrip.elapsed
      );
      experience.setTime(step.t01);
      if (step.done) eclipseClockTrip = null;
    } else {
      // The clock keeps running through the eclipse, on the eclipse's own timeline.
      experience.setTime(eclipseClockAt(declination, eclipseState.progress));
    }
    experienceState = experience.getState();
  }
  const t01 = experienceState.t01;
  /**
   * The hour of day, which is not the lighting clock.
   *
   * In simulation they are the same number -- the HUD prints `t01 * 24`. In real time `t01`
   * is the viewer's solar time, half an hour off their hour in a Warsaw summer, so anything
   * that means an hour -- the timetable, the shops, the windows -- asks the wall clock instead.
   */
  const clockT: WallClock01 = realTime?.isActive()
    ? realTime.getDayFraction()
    : // Simulation only: the two axes are the same number, so this re-labels rather than
      // converts. The cast is the seam -- in real time the branch above supplies a genuine
      // wall clock, and neither branch can silently become the other.
      (t01 as number as WallClock01);

  // Natural eclipses are world events, not camera commands. Day zero is quiet;
  // later days use a deterministic named RNG stream and never occur back-to-back.
  if (
    eclipseSchedule.consumeIfDue(
      previousDayProgress,
      t01,
      !realTime?.isActive() &&
        !activeCheckpoint &&
        !experience.isCheckpointLocked() &&
        !experience.isTourActive() &&
        !eclipseCheckpointLocked &&
        eclipseDebugStrength === null &&
        !eclipseState.running
    )
  ) {
    startEclipse('automatic');
  }
  previousDayProgress = t01;
  if (experienceState.tour?.entered) applyTourChapter(experienceState.tour);

  // ── Moon & aurora ──
  if (realTime?.isActive()) {
    const moon = realTime.getMoon();
    dayNight.setMoonPhase(moon.phase, moon.fraction);
  } else {
    dayNight.setMoonPhase(experienceState.moonPhase, experienceState.moonIllumination);
  }
  dayNight.setAuroraStrength(experienceState.auroraEnabled && weather.isClearNight() ? 0.85 : 0);

  // ── Eclipse 2.0: deterministic, compressed event with explicit phases ──
  // A natural eclipse may start from the deterministic day schedule above, but
  // never moves the camera. Manual activation still frames it deliberately.
  // Held at its first frame while the clock is still on its way: the moon does not start across
  // a sun that is still moving over the sky.
  eclipseState = eclipseTimeline.update(eclipseState.running && !eclipseClockTrip ? delta : 0);
  if (eclipseState.phase === 'complete' && !activeCheckpoint) {
    experience.setClockLocked(false);
  }
  eclipseReaction = eclipseWorldReactionAt(eclipseState.coverage, eclipseState.totality);
  passengerCrowd.setEclipseReaction(eclipseReaction);
  bus.setEclipseReaction(eclipseReaction);
  throughBus?.setEclipseReaction(eclipseReaction);
  postman.setEclipseReaction(eclipseReaction);
  const eclipseActive = eclipseState.running || eclipseState.phase !== 'complete' && eclipseState.progress > 0;
  if (eclipseDebugStrength === null) {
    dayNight.setEclipseState({
      active: eclipseActive,
      coverage: eclipseState.coverage,
      separation: eclipseState.separation,
      irradiance: eclipseState.irradiance,
      corona: eclipseState.corona,
      beads: eclipseState.beads,
      stars: eclipseState.stars,
      totality: eclipseState.totality,
    });
  } else {
    dayNight.setEclipse(eclipseDebugStrength);
  }

  // ── Weather (live override or auto machine) ──
  if (realTime?.isActive()) {
    const live = realTime.getWeather();
    weather.setExternal(live ? live.kind : null, live?.windNorm ?? 0);
  }
  weather.update(delta * experience.getTimeScale(), presentationDelta);

  // ── Lighting ──
  const skyCloud = Math.min(
    1,
    weather.getCloudCover() +
      themeMix(previousTheme.turbidityAdd, currentTheme.turbidityAdd, themeBlend) * 0.1
  );
  dayNight.setCameraMode(cameraMode);
  // A storm lights the city, not only the cloud it is inside. Exactly zero in dry weather.
  dayNight.setStormFlash(weather.getStormFlash());
  const light = dayNight.update(
    t01,
    presentationDelta,
    skyCloud,
    declination,
    themeMix(previousTheme.nightFloor, currentTheme.nightFloor, themeBlend),
    weather.getCloudCover(),
    clockT
  );
  sunDirectionAt(t01, declination, eclipseReflectionSun);
  // The crowd looks along the same vector the lake reflects and the disc is drawn on. It was
  // computed here every frame and reached exactly one consumer, which is why thirty-two
  // figures tipped their heads back by a constant and faced whatever they had been facing.
  const sunGaze = eclipseActive ? sunGazeFrom(eclipseReflectionSun) : null;
  passengerCrowd.setSunGaze(sunGaze);
  bus.setSunGaze(sunGaze);
  throughBus?.setSunGaze(sunGaze);
  sunColorAt(t01, declination, rainbowSunColor);
  env.renderer.toneMappingExposure = sceneExposure(
    light.night,
    light.golden,
    themeMix(previousTheme.exposureMul, currentTheme.exposureMul, themeBlend),
    light.eclipse,
    // Only a Polish June climbs high enough for this to do anything; October never does.
    highSunFactor(light.sunElevation),
    // The viewer, not the sky: how far a person standing in the diorama would have
    // dark-adapted to this hour. A pure function of the clock, the city's own lamps and the
    // snow on the roofs -- no history, no render target, and nothing about where the camera
    // is pointed, so the exposure stays reproducible frame for frame.
    viewerAdaptation(
      adaptingLuminance(
        THREE.MathUtils.radToDeg(light.sunElevation) as Degrees,
        light.night,
        weather.getSnowCover()
      )
    )
  );

  // ── Vehicles & life ──
  train.update(delta, frame.elapsedSimulation, light.night);
  train.getPosition(trainPosition);
  bus.update(
    delta,
    light.night,
    train.isGroundPointOccupied(LEVEL_CROSSING.x, LEVEL_CROSSING.z, 5),
    clockT
  );
  throughBus?.update(delta, light.night, false, clockT);
  if (roadPortals) {
    bus.getPosition(roadVehiclePositions[0]);
    throughBus?.getPosition(throughBusPosition);
    if (!bus.isVisible()) roadVehiclePositions[0].set(1e8, 0, 1e8);
    if (!throughBus?.isVisible()) throughBusPosition.set(1e8, 0, 1e8);
    sloneczneTraffic?.update(delta, light.night, roadVehiclePositions, cyberFactor);
    roadPortals.update(frame.elapsedSimulation, presentationDelta, roadVehiclePositions);
  }
  const activeCameraRig = experienceState.tour?.chapter.cameraRig;
  const cameraAutomation = cameraDirector.getAutomation();
  if (cameraAutomation === 'train' || cameraAutomation === 'tour' && activeCameraRig === 'train') {
    train.getDirection(trainDirection);
  }
  if (cameraAutomation === 'bus' || cameraAutomation === 'tour' && activeCameraRig === 'bus') {
    bus.getPosition(busPosition);
    bus.getDirection(busDirection);
  }
  // Do not pay the global fragment-shader cost of the other vehicle's spotlights
  // in a chase camera. The followed vehicle keeps its physical headlights.
  train.setHeadlightsEnabled(diagnosticLocalLights && cameraMode !== 'bus');
  bus.setHeadlightsEnabled(diagnosticLocalLights && cameraMode !== 'train');
  throughBus?.setHeadlightsEnabled(diagnosticLocalLights && cameraMode !== 'train' && cameraMode !== 'bus');
  world.setSnowCover(weather.getSnowCover());
  world.setWetness(weather.getWetness());
  bus.setRoadWetness(weather.getWetness());
  throughBus?.setRoadWetness(weather.getWetness());
  if (hybrid) {
    hybrid.setSnowCover(weather.getSnowCover());
    hybrid.setWetness(weather.getWetness());
    hybridFrame.camera = env.camera;
    hybridFrame.viewportHeightPx = env.renderer.domElement.clientHeight || window.innerHeight;
    hybridFrame.sunT = t01;
    hybridFrame.clockT = clockT;
    hybridFrame.night = light.night;
    hybridFrame.dt = presentationDelta;
    hybridFrame.elapsed = frame.elapsedSimulation;
    hybridFrame.shopRobbed = lakesideCow.isKioskRobbed();
    // The world's own wind, the one the weather already publishes to the foliage shader.
    // The plume leans with the trees rather than inventing a private breeze -- direction
    // included, which is what it used to make up for itself.
    hybridFrame.wind = windUniforms.uWind.value;
    hybridFrame.windDirX = windUniforms.uWindDir.value.x;
    hybridFrame.windDirZ = windUniforms.uWindDir.value.y;
    hybrid.update(hybridFrame);
  }
  world.setEclipseReflection(
    eclipseState.corona * (0.45 + eclipseState.totality * 0.55),
    eclipseReflectionSun
  );
  world.updateEnvironment(
    frame.elapsedSimulation,
    weather.getWind(),
    weather.getKind() === 'rain' ? 1 : 0,
    THREE.MathUtils.smoothstep(weather.getSnowCover(), 0.42, 0.82),
    Math.max(weather.getKind() === 'fog' ? 1 : 0, light.golden * (1 - skyCloud) * 0.38)
  );

  railSignals.update(trainPosition);
  portalGlow.update(frame.elapsedSimulation, presentationDelta, trainPosition);

  // ── Theme fade: colours, foliage and grade travel with the morph instead of cutting ──
  if (themeBlend < 1) {
    themeBlend = Math.min(1, themeBlend + presentationDelta * THEME_BLEND_RATE);
    applyThemeBlend();
  }

  // ── Cyberpunk morph: towers rise/sink, actors swap at the midpoint ──
  const cyberTarget = currentTheme.cyber ? 1 : 0;
  if (Math.abs(cyberTarget - cyberFactor) > 0.001) {
    setCyberFactorImmediate(
      cyberFactor + Math.sign(cyberTarget - cyberFactor) *
      Math.min(presentationDelta * 0.45, Math.abs(cyberTarget - cyberFactor))
    );
  }

  optionalActorAccumulator += delta;
  const actorInterval = 1 / quality.getProfile().optionalActorHz;
  const stationState = train.getStationState();
  birds.setEclipseState(eclipseState.coverage, eclipseDirectionFor(eclipseActive, eclipseState.progress));
  // Routes/events and random streams run on the simulation clock, independently of how
  // often a distant resident's limbs or a fish's current analytic pose are presented.
  boardingStations.clear();
  if (stationState.kind === 'dwelling') boardingStations.add(stationState.stationLabel);
  passengerCrowd.update(delta, boardingStations, actorLocality);
  lakeLife.update(delta, weather.getSnowCover() > 0.5, actorLocality);
  if (optionalActorAccumulator >= actorInterval) {
    const actorDelta = optionalActorAccumulator;
    optionalActorAccumulator = 0;
    birds.update(actorDelta, frame.elapsedSimulation, weather.getWind(), light.night);
    lakesideCow.update(actorDelta, frame.elapsedSimulation, light.night);
    fisherman.update(actorDelta, frame.elapsedSimulation, light.night, weather.getSnowCover());
    // The round is authored from sunrise to noon, so it reads the phase, not the clock: the
    // literals are 0.28 and 0.5, and 0.25 is sunrise in every season.
    postman.update(actorDelta, frame.elapsedSimulation, solarPhaseAt(t01, carrier.sunDeclination));
    // The balloon takes the whole wind, not just its strength: it enters on the upwind edge
    // and drifts downwind, so a north wind carries it south.
    const windVector = weather.getWindVector();
    balloon.update(
      actorDelta,
      frame.elapsedSimulation,
      light.night,
      weather.getCloudCover(),
      windVector.strength,
      windVector.x,
      windVector.z
    );

  }
  eclipseCrowdProps.update(eclipseReaction, eclipseState.separation);

  // `world` is the generator; `carrier` is the seam. Two different things, one unlucky word.
  carrier.t01 = t01;
  carrier.skyCloud = skyCloud;
  carrier.sunDeclination = declination;
  carrier.light = light;
  carrier.experienceState = experienceState;
  carrier.stationState = stationState;
  carrier.eclipseActive = eclipseActive;
}

/**
 * Draw the world that was just stepped, and nothing else: camera automation, post, the HUD
 * and the composer.
 *
 * The deltas come from `world` rather than being recomputed, because picking the wrong one is
 * a real bug and not a style question -- `realDelta` keeps the HUD counting while a checkpoint
 * has frozen every visual delta to zero.
 */
function presentWorld(frame: FrameContext, carrier: WorldFrame): void {
  const {
    t01, light, skyCloud, experienceState, stationState, eclipseActive,
    presentationDelta, realDelta: rawDelta,
  } = carrier;

  cameraDirector.update(frame, experienceState.tour, cameraSubjects);
  // A future camera rig may move an ancestor rather than the camera itself.
  // Update dirty parents as well so rainbow reconstruction and frustum culling
  // consume the same current world transform as the renderer.
  env.camera.updateWorldMatrix(true, false);

  // ── Post FX ──
  rainbowFrame.sunElevation = sunElevationAt(t01, carrier.sunDeclination);
  rainbowFrame.directSun = light.directSun;
  rainbowFrame.cloudCover = skyCloud;
  rainbowFrame.rainIntensity = weather.getRainIntensity();
  rainbowFrame.airborneMoisture = weather.getAirborneMoisture();
  rainbowFrame.wind = weather.getWind();
  rainbowFrame.realDelta = presentationDelta;
  rainbowFrame.elapsed = frame.elapsedSimulation;
  // The first moisture in the air is the trigger for the rainbow's chunk; see `ensureRainbow`.
  // Guarded on the promise rather than on the module, so a loaded rainbow costs this loop one
  // null check per frame instead of a call.
  if (rainbowReady === null && rainbowFrame.airborneMoisture > 0) void ensureRainbow();
  rainbow.update(rainbowFrame);
  // `|| rainbowWarmFrames` is the compile warm-up: the pass runs with the arc at zero strength
  // for two frames after the chunk lands, which is the only way its program gets built before
  // the frame the rainbow is actually wanted.
  env.setAtmosphereEnabled(rainbow.isEffectActive() || rainbowWarmFrames > 0);
  if (rainbowWarmFrames > 0) rainbowWarmFrames -= 1;
  const gradeNight = light.eclipse > 0.001 ? Math.min(light.night, 0.25) : light.night;
  env.gradeEffect.parameters.time.value = frame.elapsedSimulation;
  env.gradeEffect.parameters.golden.value = light.golden;
  env.gradeEffect.parameters.night.value = gradeNight;
  env.setEnvironmentGrade(light.golden, gradeNight);
  env.setBloomStrength(
    sceneBloomStrength(
      light.night,
      light.golden,
      themeMix(previousTheme.bloomMul, currentTheme.bloomMul, themeBlend)
    )
  );
  env.controls.getTarget(postFocusTarget);
  const cameraFocusDistance = env.camera.position.distanceTo(postFocusTarget);
  env.setCameraFocusDistance(cameraFocusDistance);
  env.setCameraPerformanceMode(cameraMode);
  dayNight.setCameraFocusDistance(cameraFocusDistance);
  env.setCinematicFocus(experience.isTourActive(), postFocusTarget);

  // ── HUD: DOM does not need a 60 Hz update cadence. ──
  // UI cadence may advance while a checkpoint freezes every visual simulation delta.
  hudAccumulator += rawDelta;
  if (hudAccumulator >= 0.1) {
    hudAccumulator = 0;
    if (realTime?.isActive()) {
      const now = new Date();
      ui.setClock(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} · NA ŻYWO`
      );
    } else {
      const timeScale = experience.getTimeScale();
      // Simulation branch only -- real time prints the viewer's own wall clock a few lines
      // up -- and here the two axes are the same number, so this re-labels rather than
      // converts. `clockT` above holds the same value and is not substituted, because this
      // refactor changes no runtime expression; the cast is written inline for the same
      // reason, since a named local for it is the one thing here that would emit a byte.
      ui.setClock(
        `${formatClock(t01 as number as WallClock01)}${timeScale > 1 ? ` · ${timeScale}×` : ''}`
      );
    }
    if (!realTime?.isActive() && weather.getSetting() === 'auto') {
      ui.setWeatherLabel(`POGODA: AUTO · ${weather.getLabel().replace('AUTO · ', '')}`);
    } else if (realTime?.isActive()) {
      ui.setWeatherLabel(`POGODA: ${weather.getLabel()}`);
    }
    if (!experience.isTourActive() && !activeCheckpoint) {
      ui.setChapter(chapterForProgress(train.getRouteProgress(), IS_SLONECZNE));
    }
    ui.setStation(stationState);
    updateEclipseHud(ui, eclipseState, eclipseActive);

    // Rewrite the shared snapshot from the systems that already own each truth,
    // then let the projection pick at most one entered event.
    ambientWorld.eclipseActive = eclipseActive;
    ambientWorld.tourChapterLabel = tourRequestedExplicitly && experienceState.tour
      ? experienceState.tour.chapter.label
      : null;
    ambientWorld.rainbowVisible = rainbow.isVisible();
    ambientWorld.rainbowZone = rainbow.getSourceId();
    ambientWorld.trainStopLabel =
      stationState.kind === 'dwelling' ? stationState.stationLabel : null;
    ambientWorld.trainStopSecondsLeft = stationState.dwellRemaining;
    const busStop = bus.getStopState();
    ambientWorld.busStopLabel = busStop.dwelling ? busStop.label : null;
    ambientWorld.cameraAutomation = cameraDirector.getAutomation();
    ambientEvent = ambientEvents.select(ambientWorld, frame.timestampMs * 0.001);
    ambientTicks++;
    ui.setAmbientEvent(ambientEvent);
  }

  if (hybridBloomDirty && hybrid) {
    env.setBloomSelection([...bloomTargets, ...hybrid.getBloomObjects()]);
    hybridBloomDirty = false;
  }
  env.renderer.info.reset();
  // Diagnostic only: time the frame the user actually sees. The previous probe
  // bracketed an extra `captureFrame`, which renders a second frame and then reads
  // the framebuffer back and JPEG-encodes it, so it measured neither this render
  // nor anything reproducible.
  const frameQuery = frameTiming?.begin() ?? null;
  env.composer.render(presentationDelta);
  frameTiming?.end(frameQuery);
  if (quality.getProfile().labels) env.labelRenderer.render(env.scene, env.camera);
  devStats?.update();

  if (!loadingHidden && rendererWarm) {
    if (loadingCompletedAt < 0) {
      loadingCompletedAt = performance.now();
      ui.setLoadingProgress(100, 'GOTOWE');
    } else if (performance.now() - loadingCompletedAt >= 140) {
      ui.hideLoadingScreen();
      loadingHidden = true;
      debugHandle.ready = true;
      window.dispatchEvent(new CustomEvent('diorama-ready'));
    }
  }
}

/**
 * Diagnostic gate for every local light. The frame loop reassigns the bus and train
 * headlamps from the camera mode on each frame, so a one-shot disable was undone
 * immediately -- the same trap as `DayNightCycle` reassigning `visible`.
 */
let diagnosticLocalLights = true;

/**
 * Frame-timing and light-counting diagnostics load on demand, so the entry chunk pays
 * for a nullable handle and two optional calls rather than for the instrumentation.
 */
let frameTiming: FrameTiming | null = null;
const loadDiagnostics = () => import('./debug/frameTiming');

const debugHandle: DioramaDebugHandle = {
  ready: false,
  setTime: (t01: Clock01) => experience.setTime(t01),
  getState: () => ({
    t01: experience.getState().t01,
    /** Rendered frames of the single RAF loop — one loop, one counter. */
    frameIndex: frame.frameIndex,
    /**
     * Simulated seconds, which is not wall time and not frames.
     *
     * Every per-frame delta is clamped to 0.1 s above, so this advances by at most a tenth
     * of a second however long the frame took. It is the clock the LOD cooldown, the
     * hysteresis and every actor actually run on, so anything waiting for the world to
     * settle should wait on this rather than on a frame count: the same number of frames
     * buys 3 s here at 60 Hz and 18 s on a software rasteriser.
     */
    elapsedSimulation: frame.elapsedSimulation,
    simulationSeed: worldRandom.seed,
    layoutSeed: WORLD_LAYOUT_SEED,
    world: worldMode,
    layout: WORLD_VARIANT,
    checkpoint: activeCheckpoint
      ? { id: activeCheckpoint.id, revision: activeCheckpoint.revision }
      : null,
    cameraMode: cameraDirector.getMode(),
    cameraAutomation: cameraDirector.getAutomation(),
    tourChapter: experience.getState().tour?.chapter.id ?? null,
    /** Live projection snapshot; the object is reused between updates. */
    ambient: ambientEvent,
    ambientTicks,
    ambientProjection: ambientEvents.getDebugState(),
    ambientWorld,
    theme: currentTheme.id,
    themeBlend,
    cyberFactor,
    weather: weather.getKind(),
    cloud: weather.getCloudCover(),
    wind: weather.getWind(),
    rain: weather.getRainIntensity(),
    /** 0..1 this frame's storm flash, so a harness can read the schedule without a camera. */
    storm: weather.getStormFlash(),
    airborneMoisture: weather.getAirborneMoisture(),
    rainbow: rainbow.getDebugState(),
    trainProgress: train.getRouteProgress(),
    busProgress: bus.getRouteProgress(),
    eclipse: eclipseState,
    eclipseSchedule: eclipseSchedule.getState(),
    eclipseReaction,
  }),
  getMetrics: () => {
    const info = env.renderer.info;
    const gl = env.renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      ready: debugHandle.ready,
      quality: quality.getSnapshot(),
      simulationSeed: worldRandom.seed,
      layoutSeed: WORLD_LAYOUT_SEED,
      world: worldMode,
      layout: WORLD_VARIANT,
      buses: throughBus ? [bus.getRouteState(), throughBus.getRouteState()] : [bus.getRouteState()],
      traffic: sloneczneTraffic?.getDebugState() ?? [],
      hybrid: hybrid?.getMetrics() ?? null,
      checkpoint: activeCheckpoint
        ? { id: activeCheckpoint.id, revision: activeCheckpoint.revision }
        : null,
      renderer: {
        gpu: debugInfo
          ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
          : String(gl.getParameter(gl.RENDERER)),
        vendor: debugInfo
          ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL))
          : String(gl.getParameter(gl.VENDOR)),
        calls: info.render.calls,
        triangles: info.render.triangles,
        lines: info.render.lines,
        points: info.render.points,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        programs: info.programs?.length ?? 0,
        pixelRatio: env.renderer.getPixelRatio(),
        canvasWidth: env.renderer.domElement.width,
        canvasHeight: env.renderer.domElement.height,
        primaryTriangles: env.getPrimaryPassInfo().triangles,
        primaryCalls: env.getPrimaryPassInfo().calls,
      },
    };
  },
  setQuality: (mode: QualityMode) => quality.setMode(mode),
  toggleProfiler,
  /**
   * Returns once the rainbow chunk has landed, if this weather is one that summons it.
   *
   * `debugSetImmediate('rain')` sets `airborneMoisture` outright, which now starts an 11 757
   * byte fetch that did not exist when the rainbow was in the entry chunk. A harness that set
   * the weather, waited a fixed number of frames and captured would race it and photograph a
   * sky with no arc -- so the promise is handed back rather than left for the caller to guess at.
   */
  setWeather: (kind: 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog') => {
    weather.debugSetImmediate(kind);
    return rainbowReady ?? Promise.resolve();
  },
  clearWeather: () => weather.setExternal(null, NO_EXTERNAL_WIND_FLOOR),
  setRainbowSource: (index: number, strength = 1) => {
    weather.debugSetAirborneMoisture(
      Number.isFinite(strength) ? THREE.MathUtils.clamp(strength, 0, 1) : 0
    );
    rainbow.debugSetSource(Number.isFinite(index) ? index : 0);
    // The chunk is lazy, so hand the fetch back: a harness that does not await this would
    // otherwise photograph the frame before the arc exists and report a missing rainbow.
    return ensureRainbow();
  },
  releaseRainbowSource: () => rainbow.releaseDebugSource(),
  loadCheckpoint: (id: CheckpointId) => {
    const checkpoint = getCheckpoint(id);
    if (!checkpoint) throw new Error(`Unknown checkpoint: ${id}`);
    const url = new URL(window.location.href);
    url.searchParams.set('seed', String(worldRandom.seed));
    url.searchParams.set('checkpoint', checkpoint.id);
    url.searchParams.set('quality', checkpoint.quality);
    window.location.assign(url);
  },
  releaseCheckpoint,
  hybridGroundContact: () => hybrid?.checkGroundContact() ?? null,
  scene: env.scene,
  renderer: env.renderer,
  controls: env.controls,
  /**
   * Diagnostic only. Anti-aliasing and resolution are the two settings whose cost has to
   * be compared inside one process: rebuilding between variants puts each number on a
   * different GPU state, and this repository has already been burned by that. With the
   * composer reachable a harness can sweep `multisampling` and the pixel ratio live and
   * time the frames that follow.
   */
  composer: env.composer,
  /**
   * Exposed for one reason: a light budget cannot be compared before and after unless a
   * harness can put the runtime back into the old configuration and let it light the
   * scene itself. Reconstructing the intensities outside the runtime would be a
   * different scene wearing the same numbers.
   */
  dayNight,
  /**
   * Exposed for the same reason as `dayNight`: a day/night comparison of the same
   * carriage has to be able to *place* the train, not wait for it to come round the
   * loop while the clock runs on. `seekRouteProgress` plus `update` with a zero delta
   * places the cars without advancing anything.
   */
  train,
  cameraPose: () => {
    env.controls.getTarget(postFocusTarget, false);
    return {
      position: env.camera.position.toArray(),
      target: postFocusTarget.toArray(),
      distance: env.camera.position.distanceTo(postFocusTarget),
    };
  },
  placeCowAtMeadow: () => lakesideCow.debugPlaceCowAtMeadow(),
  summonUfo: (event?: UfoEvent) => lakesideCow.debugSummonUfo(event),
  debugWinterFisherman: () => {
    weather.setExternal('snow', NO_EXTERNAL_WIND_FLOOR);
    weather.debugSetSnowCover(1);
    fisherman.debugSetWinterFishing();
  },
  debugSetSnowCover: (cover: number) => weather.debugSetSnowCover(cover),
  fishermanState: () => fisherman.getDebugState(),
  debugBusStop: (label: string) => bus.debugStartDwell(label),
  busPassengers: () => bus.getPassengerDebugState(),
  busService: () => bus.getServiceDebugState(),
  /**
   * The level crossing, and the two handles a demonstration of it needs.
   *
   * Exposed for the same reason as `train`: whether the bus stops for a train cannot be
   * shown by waiting for the two to meet on their own. `seekBus` places the bus a chosen
   * distance short of the rails and `busCrossing` reports what its throttle is doing.
   */
  busCrossing: () => bus.getCrossingState(),
  seekBus: (progress: number) => bus.seekRouteProgress(progress),
  /**
   * The same affordance for the train, and for the same reason.
   *
   * Framing it on a curve or against a platform means waiting for it to get there, and a
   * frame captured "whenever it arrived" is not comparable between runs. Checkpoints
   * already set `trainProgress`; this exposes the one call they use.
   */
  seekTrain: (progress: number) => train.seekRouteProgress(progress),
  /**
   * The residential window rhythm, from whichever representation is actually driving it.
   *
   * The voxel city gives every window group its own material, so listing materials is the
   * observation. The hybrid drives all of its windows from one uniform per cohort, and in
   * the hybrid all thirty-four blocks are excluded from the voxel generator -- so the
   * material list is *empty*, and a diagnostic that only knew about it reported nothing at
   * all in the default world. Each entry carries `windows`, the size of the population it
   * speaks for, so a caller can weight them and can tell "no data" from "all dark".
   */
  windowRhythm: () => {
    const voxel = world.windowGlowMaterials.map((entry) => ({
      source: 'voxel' as const,
      cohort: entry.cohort,
      windows: 1,
      activity: entry.activity,
      emissiveIntensity: entry.material.emissiveIntensity,
    }));
    const hybridCohorts = (hybrid?.getWindowCohorts() ?? []).map((entry) => ({
      source: 'hybrid' as const,
      cohort: entry.cohort,
      windows: entry.windows,
      activity: entry.activity,
      emissiveIntensity: null,
    }));
    return [...voxel, ...hybridCohorts];
  },
  debugTrainStation: (label: string) => passengerCrowd.debugStartDwell(label),
  stationPassengers: () => passengerCrowd.getPassengerDebugState(),
  eclipseCrowdProps: () => eclipseCrowdProps.getDebugState(),
  postmanState: () => postman.getDebugState(),
  applyTheme,
  debugSetClockLocked: (locked: boolean) => experience.setClockLocked(locked),
  /** 'automatic' runs the path a scheduled eclipse takes: no camera cut, the clock carried. */
  startEclipse: (source: EclipseStartSource = 'manual') => {
    startEclipse(source);
  },
  setEclipseProgress: (progress: number, running = false) => {
    eclipseClockTrip = null;
    experience.setTime(eclipseClockAt(sunDeclination(), progress));
    experience.setClockLocked(true);
    eclipseDebugStrength = null;
    eclipseState = eclipseTimeline.seek(progress, running);
    eclipseCheckpointLocked = !running;
  },
  focusEclipseView,
  startTour: () => {
    if (experience.isTourActive()) return;
    tourRequestedExplicitly = true;
    const first = experience.startTour(() => endTourOverrides());
    applyTourChapter(first);
    cameraDirector.startTour(first);
    ui.setTourActive(true);
  },
  stopTour: () => {
    endTourOverrides();
  },
  seekTourChapter: (id: Parameters<ExperienceDirector['seekTour']>[0], progress = 0) => {
    tourRequestedExplicitly = true;
    const tourFrame = experience.seekTour(id, progress);
    applyTourChapter(tourFrame);
    cameraDirector.startTour(tourFrame);
  },
  setEclipseStrength: (s: number) => {
    eclipseState = eclipseTimeline.stop();
    eclipseCheckpointLocked = false;
    experience.setClockLocked(false);
    eclipseDebugStrength = s > 0 ? THREE.MathUtils.clamp(s, 0, 1) : null;
    if (eclipseDebugStrength === null) dayNight.setEclipse(0);
  },
  /** Render one frame synchronously and return it as a JPEG data URL
   * (the WebGL buffer isn't preserved, so render+read must share a tick). */
  /**
   * One composer frame and nothing else. `captureFrame` also copies the framebuffer
   * into a 2D canvas and JPEG-encodes it, so a GPU timer query around it measures the
   * readback and the encode as well as the render -- which is why it reported ~44 ms
   * for a 16.8 ms frame.
   */
  renderFrame: () => {
    env.composer.render(0);
  },
  /**
   * Diagnostic only. `DayNightCycle.update` reassigns `visible` on every local light
   * each frame, so a benchmark setting `visible = false` once had it back by the next
   * frame; bus and train headlamps behave the same through their own flags. This
   * holds all of them off for a whole measurement window, and restores them.
   */
  debugSetLocalLightsEnabled: (enabled: boolean) => {
    // The frame loop already derives the bus and train headlamps from this flag every
    // frame, so setting them here as well only duplicated that a frame earlier.
    diagnosticLocalLights = enabled;
    dayNight.setLocalLightsEnabled(enabled);
  },
  /** Begin timing `count` real animation frames on the GPU. */
  debugStartFrameTiming: async (count: number) => {
    if (!frameTiming) {
      const { createFrameTiming } = await loadDiagnostics();
      frameTiming = createFrameTiming(env.renderer);
    }
    // A new series may only begin once the previous one is closed, so cancel first:
    // that releases any queries still in flight instead of letting their results
    // arrive inside the next measurement.
    frameTiming.cancel();
    return frameTiming.start(count);
  },
  debugCancelFrameTiming: () => frameTiming?.cancel(),
  /** Null until a diagnostic has asked for a series: the probe is a lazy import. */
  debugReadFrameTiming: () => frameTiming?.read() ?? null,
  captureFrame: (width = 960, jpegQuality = 0.82, format: 'jpeg' | 'png' = 'jpeg') => {
    env.composer.render(0);
    const source = env.renderer.domElement;
    const scale = width / source.width;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(source.height * scale);
    canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
    return format === 'png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', jpegQuality);
  },
};

window.__diorama = debugHandle;
// The spike chunk loads on demand; the renderer warms up only once its meshes exist.
const wantsSpikeFrame = !requestedCheckpoint && (query.get('checkpoint') ?? '').startsWith('spike-');
const hybridReady: Promise<void> = hybridStrategy || wantsSpikeFrame
  ? import('./world/hybrid/HybridSpike').then(async (spike) => {
      if (hybridStrategy) {
        if (IS_SLONECZNE) {
          const services = await import('./world/sloneczne/Services');
          disposeSloneczneSigns = services.addSloneczneSigns(env.scene);
          const traffic = await import('./world/sloneczne/Traffic');
          sloneczneTraffic = traffic.createSloneczneTraffic(env.scene);
          const portals = await import('./effects/RoadPortals');
          roadPortals = new portals.RoadPortals(env.scene, [
            { id: 'sloneczne/road-west', x: -160, z: 103, axis: 'x' },
            { id: 'sloneczne/road-east', x: 160, z: 103, axis: 'x' },
          ]);
          env.scene.getObjectByName('sloneczne/road-portals')?.traverse(object => {
            if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshBasicMaterial
              && object.material.transparent) bloomTargets.push(object);
          });
        }
        const expansion = scalabilityPreview ? await import('./world/hybrid/CityExpansion') : null;
        if (expansion) {
          disposeExpansionGround = expansion.addExpansionGround(env.scene);
          env.controls.maxDistance = 580;
        }
        hybrid = spike.attachHybridSpike({
          scene: env.scene,
          strategy: hybridStrategy,
          quality: quality.getProfile(),
          themePalette: currentTheme.palette,
          cyberRise: cyberFactor,
          onResidencyChange: () => { hybridBloomDirty = true; },
          model: expansion?.fourDistrictModel(),
        });
        env.setBloomSelection([...bloomTargets, ...hybrid.getBloomObjects()]);
        // The gulls sit on and fly over the city that is drawn, not the voxel blocks.
        birds.setRoofs(hybrid.getGullRoofs(), hybrid.getGullMasts());
      }
      // The spike frames are the same cameras for the voxel baseline, so the
      // benchmark can compare like with like.
      const spikeCheckpoint = wantsSpikeFrame ? spike.getSpikeCheckpoint(query.get('checkpoint')) : null;
      if (spikeCheckpoint) applyBootCheckpoint(spikeCheckpoint);
      if (scalabilityPreview && !query.get('checkpoint')) {
        experience.setTime(clockFromSolarPhase(0.5 as SolarPhase01, sunDeclination()));
        void env.controls.setLookAt(270, 180, 290, 80, 0, 80, false);
      }
      if (IS_SLONECZNE && !query.get('checkpoint')) {
        experience.setTime(clockFromSolarPhase(0.5 as SolarPhase01, sunDeclination()));
      }
    })
  : Promise.resolve();
void hybridReady
  // A boot checkpoint can ask for the rainbow (`applyBootCheckpoint`). Wait for its chunk
  // before warming, so `warmRenderer` compiles the atmosphere pass along with everything
  // else rather than leaving it to stall the first frame that actually shows the arc.
  .then(() => rainbowReady)
  .then(() => warmRenderer({
    env,
    ui,
    dayNight,
    weather,
    focusTarget: postFocusTarget,
    // A clock reading, because that is what `dayNight.update` takes -- resolved against the
    // same theme declination the warm-up lights that frame with.
    eclipseViewTime: eclipseViewClock(
      THREE.MathUtils.degToRad(currentTheme.sunDeclinationDeg) as Radians
    ),
    getTheme: () => currentTheme,
    getDayProgress: () => experience.getState().t01,
    getEclipseState: () => eclipseState,
  }))
  .finally(() => {
    rendererWarm = true;
    timer.reset();
    animate();
  });

// HMR cleanup
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    running = false;
    cancelAnimationFrame(rafId);
    unsubscribeQuality();
    cameraDirector.dispose();
    disposeExpansionGround?.();
    disposeSloneczneSigns?.();
    roadPortals?.dispose();
    throughBus?.dispose();
    sloneczneTraffic?.dispose();
    timer.dispose();
    devStats?.dispose();
    train.dispose();
    bus.dispose();
    birds.dispose();
    passengerCrowd.dispose();
    eclipseCrowdProps.dispose();
    lakeLife.dispose();
    lakesideCow.dispose();
    fisherman.dispose();
    postman.dispose();
    balloon.dispose();
    railSignals.dispose();
    portalGlow.dispose();
    dayNight.dispose();
    world.dispose();
    hybrid?.dispose();
    weather.dispose();
    realTime?.dispose();
    ui.dispose();
    env.dispose();
    delete (window as Partial<Window>).__diorama;
  });
}
