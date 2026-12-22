import "./style.css";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Clock,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { NPCS, type NpcDefinition } from "./data/npcs";
import { createInput, readMoveAxes } from "./game/input";
import {
  broadcastPlayerEmote,
  createNpcRuntimes,
  showEmote,
  updateNpcBehaviors,
  type EmoteKind,
} from "./game/npcBehaviors";
import { createNpcActor, createVillager } from "./scene/characters";
import {
  buildVillageColliders,
  clampWalkable,
  resolveColliders,
} from "./scene/collisions";
import {
  CAM_CATCH_ZOOM,
  CAM_DIALOGUE_ZOOM,
  CAM_OFFSET,
  CURVATURE,
  NPC_RADIUS,
  PLAYER_SPEED,
  SHADOW_EXTENT,
  TALK_RADIUS,
} from "./scene/constants";
import {
  createContactShadows,
  updateContactShadows,
} from "./scene/contactShadows";
import {
  animateHeldCritter,
  createCritterWorld,
  nearestBug,
  nearestFishShadow,
  updateCritters,
  type CritterActor,
} from "./scene/critters";
import { createVillageHouses, updateHouseSmoke } from "./scene/houses";
import { createIsland } from "./scene/island";
import { createAmbiance } from "./scene/ambiance";
import { createAtmosphere } from "./scene/atmosphere";
import { DOCK, HOME_PADS, SANCTUARY } from "./scene/layout";
import { createSanctuary, updateMonuments } from "./scene/monuments";
import { createBenches, createFallenFruit } from "./scene/props";
import {
  createRollingUniforms,
  setRollingWorldEnabled,
} from "./scene/rollingWorld";
import {
  createCatchStars,
  createFishingLine,
  createNetTool,
  createRodTool,
  createSplashRing,
  createWorldBobber,
  updateFishingLine,
} from "./scene/tools";
import {
  createEasterEggs,
  nearestEasterInspect,
} from "./scene/easterEggs";
import { createVegetation, updateDistanceCulling } from "./scene/vegetation";
import { mountOverlay } from "./ui/overlay";

const canvas = document.querySelector<HTMLCanvasElement>("#scene");
const app = document.querySelector<HTMLDivElement>("#app");
if (!canvas || !app) {
  throw new Error("Canvas introuvable");
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;

const scene = new Scene();
scene.background = new Color("#3a98f2");
scene.fog = new Fog("#b8e6ff", 65, 138);

const camera = new PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(CAM_OFFSET.x, CAM_OFFSET.y, CAM_OFFSET.z);
let camZoom = 1;

const hemi = new HemisphereLight("#d8f0ff", "#5c9e3c", 0.72);
const sun = new DirectionalLight("#fff3d6", 1.18);
sun.position.set(18, 26, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(512, 512);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 70;
sun.shadow.camera.left = -SHADOW_EXTENT;
sun.shadow.camera.right = SHADOW_EXTENT;
sun.shadow.camera.top = SHADOW_EXTENT;
sun.shadow.camera.bottom = -SHADOW_EXTENT;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target, new AmbientLight("#fff6e4", 0.14));

const rolling = createRollingUniforms();
rolling.uCurvature.value = CURVATURE;

const island = createIsland(rolling);
const vegetation = createVegetation(rolling);
const houses = createVillageHouses(NPCS, rolling);
const sanctuary = createSanctuary(rolling);
const critters = createCritterWorld(rolling);
const benches = createBenches(rolling);
const collisionWorld = buildVillageColliders(
  vegetation.treeColliders,
  vegetation.rockColliders,
);
const ambiance = createAmbiance(rolling);
const easterEggs = createEasterEggs(rolling);
const atmosphere = createAtmosphere(rolling);
scene.add(
  island.group,
  vegetation.group,
  houses,
  sanctuary.group,
  critters.group,
  ambiance.group,
  atmosphere.group,
  easterEggs.group,
);
for (const bench of benches) scene.add(bench.group);

const player = createVillager(
  {
    shirt: "#e04238",
    accent: "#5a3b28",
    hair: "#5a3b28",
    shoe: "#3a2a22",
    iris: "#3a4a6a",
    styleId: "player",
  },
  rolling,
);
player.group.position.set(0, 0, 8);
// Optional spawn: ?at=sanctuary | ?at=pond | ?at=x,z
const fishingEvidence =
  new URLSearchParams(window.location.search).get("evidence") === "fishing";
const spawnAt = new URLSearchParams(window.location.search).get("at");
if (spawnAt === "sanctuary") {
  player.group.position.set(SANCTUARY.x, 0, SANCTUARY.z + 3.2);
} else if (spawnAt === "pond") {
  player.group.position.set(-11.5, 0, 11.5);
} else if (spawnAt === "dock") {
  player.group.position.set(DOCK.x, 0, DOCK.z - 1.2);
} else if (spawnAt) {
  const parts = spawnAt.split(",");
  const sx = Number(parts[0]);
  const sz = Number(parts[1]);
  if (Number.isFinite(sx) && Number.isFinite(sz)) {
    player.group.position.set(sx, 0, sz);
  }
}
scene.add(player.group);
let playerWalkPhase = 0;
let playerLift = 0;
let sitting = false;

const netTool = createNetTool(rolling);
const rodTool = createRodTool(rolling);
player.toolSlot.add(netTool, rodTool);
const worldBobber = createWorldBobber(rolling);
const fishingLine = createFishingLine();
const splashRing = createSplashRing(rolling);
const splashRing2 = createSplashRing(rolling);
const rippleRing = createSplashRing(rolling);
const rippleRing2 = createSplashRing(rolling);
const catchStars = createCatchStars(rolling);
scene.add(
  worldBobber,
  fishingLine,
  splashRing,
  splashRing2,
  rippleRing,
  rippleRing2,
  catchStars,
);
const tipWorld = new Vector3();
const bobberWorld = new Vector3();

const npcActors = NPCS.map((npc) => {
  const actor = createNpcActor(npc, rolling);
  scene.add(actor.group);
  return { npc, actor };
});

const emoteLayer = new Group();
emoteLayer.name = "emotes";
scene.add(emoteLayer);

const npcRuntimes = createNpcRuntimes(npcActors, (id) => {
  const pad = HOME_PADS[id];
  if (pad) return pad;
  const npc = NPCS.find((entry) => entry.id === id);
  return { x: npc?.position.x ?? 0, z: npc?.position.z ?? 0 };
});

const contactShadows = createContactShadows(1 + npcActors.length, rolling);
scene.add(contactShadows);

let playerBlinkT = 2.5;
/** When true, tick freezes follow-cam + NPC patrol for evidence stills. */
let evidenceCamLock = false;

const overlay = mountOverlay(app);
const input = createInput(canvas);
const raycaster = new Raycaster();
const pointer = new Vector2();
const walkTarget = new Vector3();
let hasWalkTarget = false;
let curveEnabled = true;
overlay.setCurveLabel(true);

type FishSession = {
  actor: CritterActor;
  taps: number;
  nextTap: number;
  waitingHook: boolean;
  hookWindow: number;
  bobberX: number;
  bobberZ: number;
  /** Seconds since the cast started (rod wind-up + flick + bobber flight). */
  castT: number;
  castFromX: number;
  castFromZ: number;
};
type CatchShowcase = {
  actor: CritterActor;
  t: number;
  faceYaw: number;
};
let fishSession: FishSession | null = null;
let catchShowcase: CatchShowcase | null = null;
let swingT = 0;
let celebrateT = 0;
let splashT = 0;
let splashLife = 0.55;
const CAST_DURATION = 0.95;
const CAST_RELEASE = 0.42;
let pendingBug: CritterActor | null = null;
let netSwingT = 0;
const NET_SWING = 0.72;
const NET_HIT = 0.46;
let rippleT = 0;
let rippleX = 0;
let rippleZ = 0;

const syncTools = (slot: 0 | 1 | 2) => {
  netTool.visible = slot === 1;
  rodTool.visible = slot === 2;
};
overlay.onToolChange(syncTools);
syncTools(0);

const clock = new Clock();
let fps = 60;
let fpsAccum = 0;
let fpsFrames = 0;

function nearestNpc(): NpcDefinition | null {
  let best: NpcDefinition | null = null;
  let bestDist = TALK_RADIUS;
  for (const runtime of npcRuntimes) {
    const dist = Math.hypot(
      player.group.position.x - runtime.actor.group.position.x,
      player.group.position.z - runtime.actor.group.position.z,
    );
    if (dist < bestDist) {
      best = runtime.npc;
      bestDist = dist;
    }
  }
  return best;
}

function nearestBench(): (typeof benches)[number] | null {
  let best: (typeof benches)[number] | null = null;
  let bestD = 1.6;
  for (const bench of benches) {
    const d = Math.hypot(
      player.group.position.x - bench.seatX,
      player.group.position.z - bench.seatZ,
    );
    if (d < bestD) {
      best = bench;
      bestD = d;
    }
  }
  return best;
}

function nearestFruitTree(): { x: number; z: number; fruit: string } | null {
  let best: { x: number; z: number; fruit: string } | null = null;
  let bestD = 1.8;
  for (const tree of vegetation.fruitTrees) {
    const d = Math.hypot(
      player.group.position.x - tree.x,
      player.group.position.z - tree.z,
    );
    if (d < bestD) {
      best = tree;
      bestD = d;
    }
  }
  return best;
}

function blockedByNpc(x: number, z: number): boolean {
  return npcRuntimes.some(
    (runtime) =>
      Math.hypot(
        x - runtime.actor.group.position.x,
        z - runtime.actor.group.position.z,
      ) < NPC_RADIUS,
  );
}

function tryMove(nx: number, nz: number): void {
  const walkable = clampWalkable(nx, nz);
  const slid = resolveColliders(walkable.x, walkable.z, collisionWorld);
  if (blockedByNpc(slid.x, slid.z)) {
    // Try axis-separated slides for smoother NPC avoidance.
    const onlyX = resolveColliders(
      clampWalkable(nx, player.group.position.z).x,
      player.group.position.z,
      collisionWorld,
    );
    if (!blockedByNpc(onlyX.x, onlyX.z)) {
      player.group.position.x = onlyX.x;
      return;
    }
    const onlyZ = resolveColliders(
      player.group.position.x,
      clampWalkable(player.group.position.x, nz).z,
      collisionWorld,
    );
    if (!blockedByNpc(onlyZ.x, onlyZ.z)) {
      player.group.position.z = onlyZ.z;
    }
    return;
  }
  player.group.position.x = slid.x;
  player.group.position.z = slid.z;
}

function clearFishingVisuals(): void {
  worldBobber.visible = false;
  fishingLine.visible = false;
  splashRing.visible = false;
  splashRing2.visible = false;
  rippleRing.visible = false;
  rippleRing2.visible = false;
  rippleT = 0;
}

function setRingOpacity(ring: Mesh, opacity: number): void {
  const mat = ring.material;
  if (!Array.isArray(mat) && "opacity" in mat) mat.opacity = opacity;
}

function splashAt(x: number, z: number, life: number): void {
  splashT = life;
  splashLife = life;
  splashRing.visible = true;
  splashRing.position.set(x, -0.35, z);
  splashRing2.position.set(x, -0.35, z);
}

/** Expanding concentric ripples that keep breathing around the floating bobber. */
function updateBobberRipples(time: number, x: number, z: number, strength: number): void {
  const rings = [rippleRing, rippleRing2];
  rings.forEach((ring, i) => {
    const u = (time * 0.55 + i * 0.5) % 1;
    ring.visible = true;
    ring.position.set(x, -0.36, z);
    ring.scale.setScalar(0.35 + u * 1.25);
    setRingOpacity(ring, (1 - u) * 0.5 * strength);
  });
}

const easeOut = (u: number) => 1 - (1 - u) * (1 - u);

function startCatchShowcase(actor: CritterActor): void {
  actor.caught = true;
  if (actor.shadow) actor.shadow.visible = false;
  actor.group.userData.showcase = true;
  actor.group.visible = true;
  actor.group.scale.setScalar(actor.def.kind === "fish" ? 1.45 : 1.7);
  // Face -Z so the follow-cam can swing to the character's front (ACNH pose).
  const faceYaw = Math.PI;
  player.group.rotation.y = faceYaw;
  catchShowcase = { actor, t: 5.0, faceYaw };
  catchStars.visible = true;
  celebrateT = 5.0;
  player.setWave(1);
  player.setFace("smile");
  // Card opens late so the 3D critter stays readable above it in shots.
  window.setTimeout(() => {
    if (catchShowcase?.actor === actor) {
      overlay.openCapture(actor.def);
      overlay.markCaught(actor.def.id);
    }
  }, 600);
  for (const runtime of npcRuntimes) {
    const dist = Math.hypot(
      player.group.position.x - runtime.actor.group.position.x,
      player.group.position.z - runtime.actor.group.position.z,
    );
    if (dist < 7) showEmote(runtime, "clap", emoteLayer, 2.0);
  }
}

function finishCatchShowcase(): void {
  if (!catchShowcase) return;
  const { actor } = catchShowcase;
  actor.group.userData.showcase = false;
  actor.group.visible = false;
  actor.group.scale.setScalar(1);
  catchStars.visible = false;
  player.setWave(0);
  if (!overlay.isCaptureOpen()) {
    overlay.openCapture(actor.def);
    overlay.markCaught(actor.def.id);
  }
  catchShowcase = null;
}

function catchCritter(actor: CritterActor): void {
  clearFishingVisuals();
  fishSession = null;
  startCatchShowcase(actor);
}

function onResize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener("resize", onResize);

function tick(): void {
  const dt = Math.min(clock.getDelta(), 0.05);
  const axes = readMoveAxes(input.state);

  if (input.state.toolSlot !== overlay.getTool()) {
    overlay.setTool(input.state.toolSlot);
    syncTools(input.state.toolSlot);
  }

  if (input.consumeCurve()) {
    curveEnabled = !curveEnabled;
    setRollingWorldEnabled(rolling, curveEnabled);
    overlay.setCurveLabel(curveEnabled);
  }

  if (input.consumeEmote() && !overlay.isDialogueOpen()) {
    overlay.toggleEmoteWheel();
  }

  const pickedEmote = overlay.consumePlayerEmote();
  if (pickedEmote) {
    broadcastPlayerEmote(
      npcRuntimes,
      pickedEmote as EmoteKind,
      emoteLayer,
      player.group.position,
    );
    player.setWave(1);
    window.setTimeout(() => player.setWave(0), 700);
  }

  updateCritters(critters.actors, clock.elapsedTime, {
    bobber: fishSession
      ? bobberWorld.set(fishSession.bobberX, -0.35, fishSession.bobberZ)
      : null,
  });

  const nearbyMonument = updateMonuments(
    sanctuary.actors,
    clock.elapsedTime,
    player.group.position.x,
    player.group.position.z,
  );
  const nearby = nearestNpc();
  const nearbyBench = nearestBench();
  const nearbyTree = nearestFruitTree();
  const nearbyEaster = nearestEasterInspect(
    easterEggs.inspectables,
    player.group.position.x,
    player.group.position.z,
  );
  const tool = overlay.getTool();
  const bug = nearestBug(
    critters.actors,
    player.group.position.x,
    player.group.position.z,
    1.7,
  );
  const fish = nearestFishShadow(
    critters.actors,
    player.group.position.x,
    player.group.position.z,
    3.2,
  );

  if (!overlay.isDialogueOpen()) {
    if (nearby) {
      overlay.setPrompt(`Parler à ${nearby.name}  ·  E`);
    } else if (nearbyMonument) {
      overlay.setPrompt(`Inspecter ${nearbyMonument.title}  ·  E`);
    } else if (nearbyEaster) {
      overlay.setPrompt(`Inspecter ${nearbyEaster.title}  ·  E`);
    } else if (tool === 1 && bug) {
      overlay.setPrompt(`Attraper ${bug.def.name}  ·  E`);
    } else if (tool === 2 && fish && !fishSession) {
      overlay.setPrompt(`Lancer vers ${fish.def.name}  ·  E`);
    } else if (fishSession?.waitingHook) {
      overlay.setPrompt("Ferrer !  ·  E");
    } else if (tool === 0 && nearbyTree) {
      overlay.setPrompt("Secouer l'arbre  ·  E");
    } else if (tool === 0 && nearbyBench && !sitting) {
      overlay.setPrompt("S'asseoir  ·  E");
    } else if (sitting) {
      overlay.setPrompt("Se lever  ·  E");
    } else {
      overlay.setPrompt(null);
    }
  } else {
    overlay.setPrompt(null);
  }

  const click = input.consumeClick();
  if (click && !overlay.isDialogueOpen() && !sitting) {
    pointer.set(click.x, click.y);
    raycaster.setFromCamera(pointer, camera);
    const npcHits = raycaster.intersectObjects(
      npcActors.map((entry) => entry.actor.group),
      true,
    );
    const npcHit = npcHits[0];
    if (npcHit) {
      const id = npcHit.object.userData.npcId as string | undefined;
      const npc = NPCS.find((entry) => entry.id === id);
      if (npc && nearby?.id === npc.id) {
        overlay.openDialogue(npc);
      } else if (npc) {
        const runtime = npcRuntimes.find((r) => r.npc.id === npc.id);
        walkTarget.set(
          runtime?.actor.group.position.x ?? npc.position.x,
          0,
          (runtime?.actor.group.position.z ?? npc.position.z) + 1.6,
        );
        hasWalkTarget = true;
      }
    } else {
      const groundHits = raycaster.intersectObject(island.ground, false);
      const hit = groundHits[0];
      if (hit) {
        walkTarget.copy(hit.point);
        hasWalkTarget = true;
      }
    }
  }

  if (input.consumeInteract()) {
    if (overlay.isCaptureOpen()) {
      overlay.closeCapture();
    } else if (catchShowcase) {
      // Wait for showcase to finish — E skips to card.
      finishCatchShowcase();
    } else if (overlay.isMonumentOpen()) {
      overlay.closeMonument();
    } else if (overlay.isDialogueOpen()) {
      overlay.closeDialogue();
    } else if (nearby) {
      const rt = npcRuntimes.find((r) => r.npc.id === nearby.id);
      if (rt) {
        rt.actor.triggerHop?.();
        showEmote(rt, "joy", emoteLayer, 1.4);
      }
      overlay.openDialogue(nearby);
    } else if (nearbyMonument) {
      overlay.openMonument(nearbyMonument);
    } else if (nearbyEaster) {
      overlay.openInspect(nearbyEaster.title, nearbyEaster.line);
    } else if (sitting) {
      sitting = false;
      player.group.position.y = 0;
    } else if (tool === 1 && bug && !pendingBug) {
      // Wind-up then downward swoop; the catch lands when the net hits.
      pendingBug = bug;
      netSwingT = 0;
      hasWalkTarget = false;
      const bdx = bug.group.position.x - player.group.position.x;
      const bdz = bug.group.position.z - player.group.position.z;
      if (Math.hypot(bdx, bdz) > 0.05) player.group.rotation.y = Math.atan2(bdx, bdz);
    } else if (tool === 2 && fishSession && fishSession.castT < CAST_DURATION) {
      // Bobber still flying: ignore hook presses.
    } else if (tool === 2 && fishSession?.waitingHook) {
      splashAt(fishSession.bobberX, fishSession.bobberZ, 0.6);
      catchCritter(fishSession.actor);
    } else if (tool === 2 && fish && !fishSession) {
      const shadow = fish.shadow!;
      const bx = shadow.position.x;
      const bz = shadow.position.z;
      fishSession = {
        actor: fish,
        taps: 0,
        nextTap: clock.elapsedTime + 0.55,
        waitingHook: false,
        hookWindow: 0,
        bobberX: bx,
        bobberZ: bz,
        castT: 0,
        castFromX: player.group.position.x,
        castFromZ: player.group.position.z,
      };
      worldBobber.visible = false;
      faceFish(fish);
      hasWalkTarget = false;
    } else if (tool === 0 && nearbyTree) {
      const color =
        nearbyTree.fruit === "apple"
          ? "#d94a4a"
          : nearbyTree.fruit === "peach"
            ? "#f2a6b8"
            : "#f08a2c";
      const fruit = createFallenFruit(
        rolling,
        nearbyTree.x + 0.6,
        nearbyTree.z + 0.4,
        color,
      );
      scene.add(fruit);
      rolling.uWind.value = 0.55;
      window.setTimeout(() => {
        rolling.uWind.value = 0.22;
      }, 700);
    } else if (tool === 0 && nearbyBench) {
      sitting = true;
      player.group.position.set(nearbyBench.seatX, 0.35, nearbyBench.seatZ);
      hasWalkTarget = false;
    }
  }

  let casting = false;
  if (fishSession && fishSession.castT < CAST_DURATION) {
    casting = true;
    fishSession.castT += dt;
    const yaw = player.group.rotation.y;
    const sx = fishSession.castFromX + Math.sin(yaw) * 0.45;
    const sz = fishSession.castFromZ + Math.cos(yaw) * 0.45;
    if (fishSession.castT < CAST_RELEASE) {
      worldBobber.visible = false;
    } else {
      const u = Math.min(1, (fishSession.castT - CAST_RELEASE) / (CAST_DURATION - CAST_RELEASE));
      const e = easeOut(u);
      worldBobber.visible = true;
      worldBobber.position.set(
        sx + (fishSession.bobberX - sx) * e,
        0.9 * (1 - u) - 0.32 * u + Math.sin(u * Math.PI) * 1.5,
        sz + (fishSession.bobberZ - sz) * e,
      );
      if (u >= 1) {
        worldBobber.position.set(fishSession.bobberX, -0.32, fishSession.bobberZ);
        splashAt(fishSession.bobberX, fishSession.bobberZ, 0.45);
        fishSession.nextTap = clock.elapsedTime + 0.7 + Math.random() * 0.5;
      }
    }
  } else if (fishSession && !fishSession.waitingHook) {
    // Bobber breathes on the water.
    worldBobber.position.set(
      fishSession.bobberX,
      -0.32 + Math.sin(clock.elapsedTime * 6) * 0.03,
      fishSession.bobberZ,
    );
    if (clock.elapsedTime >= fishSession.nextTap) {
      fishSession.taps += 1;
      splashAt(fishSession.bobberX, fishSession.bobberZ, 0.3);
      if (fishSession.actor.shadow) {
        fishSession.actor.shadow.rotation.y += 0.9;
      }
      if (fishSession.taps >= 1 + Math.floor(Math.random() * 3)) {
        fishSession.waitingHook = true;
        fishSession.hookWindow = 1.7;
        splashAt(fishSession.bobberX, fishSession.bobberZ, 0.55);
        for (const runtime of npcRuntimes) {
          const dist = Math.hypot(
            player.group.position.x - runtime.actor.group.position.x,
            player.group.position.z - runtime.actor.group.position.z,
          );
          if (dist < 8) showEmote(runtime, "surprise", emoteLayer, 1.2);
        }
      } else {
        fishSession.nextTap = clock.elapsedTime + 0.5 + Math.random() * 0.45;
      }
    }
  }
  if (fishSession?.waitingHook && !casting) {
    // Bite! Bobber gets yanked under and bobs frantically.
    worldBobber.position.y = -0.4 + Math.sin(clock.elapsedTime * 16) * 0.05;
    fishSession.hookWindow -= dt;
    if (fishSession.hookWindow <= 0) {
      clearFishingVisuals();
      fishSession = null;
    }
  }

  // Fishing line tip → bobber.
  if ((fishSession || fishingEvidence) && rodTool.visible) {
    const tip = rodTool.userData.tip as Mesh | undefined;
    if (tip) {
      tip.getWorldPosition(tipWorld);
      if (casting && !worldBobber.visible) {
        bobberWorld.set(
          tipWorld.x + Math.sin(player.group.rotation.y) * 0.1,
          tipWorld.y - 0.35,
          tipWorld.z + Math.cos(player.group.rotation.y) * 0.1,
        );
      } else {
        bobberWorld.set(
          worldBobber.position.x,
          worldBobber.position.y,
          worldBobber.position.z,
        );
      }
      updateFishingLine(
        fishingLine,
        tipWorld,
        bobberWorld,
        casting ? 0.12 : fishSession?.waitingHook ? 0.04 : 0.38,
      );
    }
  } else if (!fishSession && !fishingEvidence) {
    fishingLine.visible = false;
  }

  if (splashT > 0) {
    splashT -= dt;
    const u = 1 - Math.max(0, splashT) / splashLife;
    splashRing.scale.setScalar(0.45 + u * 1.6);
    setRingOpacity(splashRing, Math.max(0, (1 - u) * 0.8));
    const u2 = Math.max(0, u - 0.22) / 0.78;
    splashRing2.visible = u > 0.22 && splashT > 0;
    splashRing2.scale.setScalar(0.35 + u2 * 1.3);
    setRingOpacity(splashRing2, Math.max(0, (1 - u2) * 0.6));
    if (splashT <= 0) {
      splashRing.visible = false;
      splashRing2.visible = false;
    }
  }

  if (fishSession && !casting && !catchShowcase) {
    rippleT = 1;
    rippleX = fishSession.bobberX;
    rippleZ = fishSession.bobberZ;
    updateBobberRipples(
      clock.elapsedTime,
      rippleX,
      rippleZ,
      fishSession.waitingHook ? 1.3 : 1,
    );
  } else if (rippleT > 0 && !casting) {
    rippleT = Math.max(0, rippleT - dt * 1.5);
  } else {
    rippleRing.visible = false;
    rippleRing2.visible = false;
  }

  // Net swing: wind-up overhead, then a crisp downward swoop.
  if (pendingBug && evidence !== "net") {
    netSwingT += dt;
    if (netSwingT >= NET_HIT) {
      const target = pendingBug;
      pendingBug = null;
      const d = Math.hypot(
        target.group.position.x - player.group.position.x,
        target.group.position.z - player.group.position.z,
      );
      if (!target.caught && d < 2.4) catchCritter(target);
    }
  }

  if (catchShowcase) {
    catchShowcase.t -= dt;
    player.group.rotation.y = catchShowcase.faceYaw;
    hasWalkTarget = false;
    const held = catchShowcase.actor.group;
    // Hold clearly ABOVE the head, toward the camera — no clipping with the face.
    // Keep the critter in front of the face, large and centered in the upper half.
    const kind = catchShowcase.actor.def.id;
    held.position.set(
      player.group.position.x + Math.sin(catchShowcase.faceYaw) * 0.42,
      (kind === "windfish" ? 2.08 : 2.18) + Math.sin(clock.elapsedTime * 5) * 0.03,
      player.group.position.z + Math.cos(catchShowcase.faceYaw) * 0.42,
    );
    // Face Wind Fish head (+X) 3/4 toward the camera so eyes, striped headband & wings shine!
    held.rotation.set(
      0.12,
      catchShowcase.faceYaw - Math.PI * 0.30 + Math.sin(clock.elapsedTime * 1.1) * 0.1,
      0.04,
    );
    const fishScale = kind === "windfish" ? 1.06 : kind === "manta" ? 1.45 : 1.6;
    held.scale.setScalar(
      catchShowcase.actor.def.kind === "fish" ? fishScale : 1.9,
    );
    animateHeldCritter(catchShowcase.actor, clock.elapsedTime);
    player.rightArm.rotation.x = -2.15;
    player.leftArm.rotation.x = -0.45;
    catchStars.position.copy(held.position);
    catchStars.children.forEach((star, i) => {
      const ang = (star.userData.angle as number) + clock.elapsedTime * 2;
      const rad = 0.35 + (i % 3) * 0.12;
      star.position.set(
        Math.cos(ang) * rad,
        Math.sin(clock.elapsedTime * 4 + i) * 0.2,
        Math.sin(ang) * rad,
      );
    });
    if (catchShowcase.t <= 0) finishCatchShowcase();
  }

  void swingT;

  let moving = false;
  if (!overlay.isDialogueOpen() && !sitting && !catchShowcase) {
    if (axes.x !== 0 || axes.z !== 0) {
      hasWalkTarget = false;
      const len = Math.hypot(axes.x, axes.z) || 1;
      const dx = (axes.x / len) * PLAYER_SPEED * dt;
      const dz = (axes.z / len) * PLAYER_SPEED * dt;
      tryMove(player.group.position.x + dx, player.group.position.z + dz);
      player.group.rotation.y = Math.atan2(dx, dz);
      moving = true;
    } else if (hasWalkTarget) {
      const dx = walkTarget.x - player.group.position.x;
      const dz = walkTarget.z - player.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.12) {
        hasWalkTarget = false;
      } else {
        const step = Math.min(PLAYER_SPEED * dt, dist);
        tryMove(
          player.group.position.x + (dx / dist) * step,
          player.group.position.z + (dz / dist) * step,
        );
        player.group.rotation.y = Math.atan2(dx, dz);
        moving = true;
      }
    }
  }

  // Tool animations override the walk pose (applied after setWalk).
  if (fishSession && !catchShowcase) {
    const c = fishSession.castT;
    let armX: number;
    if (c < 0.25) {
      armX = -0.55 - (c / 0.25) * 1.55; // wind-up: rod swings back overhead
    } else if (c < CAST_RELEASE) {
      const u = (c - 0.25) / (CAST_RELEASE - 0.25);
      armX = -2.1 + easeOut(u) * 1.35; // flick forward
    } else {
      const settle = Math.min(1, (c - CAST_RELEASE) / 0.5);
      armX = -0.75 - 0.3 * settle;
    }
    if (fishSession.waitingHook && !casting) {
      armX = -1.25 + Math.sin(clock.elapsedTime * 18) * 0.06; // rod tip pulled down by the bite
    }
    player.rightArm.rotation.x = armX;
    player.rightArm.rotation.z = 0.26;
    player.leftArm.rotation.x = -0.55;
  }
  if (netSwingT < NET_SWING && (pendingBug || netSwingT > 0)) {
    if (!pendingBug) netSwingT += dt;
    const u = Math.min(1, netSwingT / NET_SWING);
    let armX: number;
    if (u < 0.4) {
      armX = -0.3 - (u / 0.4) * 2.35; // wind-up high behind the head
    } else if (u < 0.68) {
      const k = (u - 0.4) / 0.28;
      armX = -2.65 + k * k * 2.25; // fast downward swoop
    } else {
      const k = (u - 0.68) / 0.32;
      armX = -0.4 - 0.1 * (1 - k);
    }
    player.rightArm.rotation.x = armX;
    player.rightArm.rotation.z = 0.26 + (u < 0.4 ? u * 0.6 : 0.24 * (1 - u));
    player.leftArm.rotation.x = -0.35;
    if (!moving) {
      player.group.position.y = u > 0.4 && u < 0.75 ? Math.sin(((u - 0.4) / 0.35) * Math.PI) * 0.08 : 0;
    }
  }

  if (sitting) {
    playerLift = 0.35;
    player.group.position.y = 0.35;
    player.setWalk(0, false);
  } else if (moving) {
    playerWalkPhase += dt * 10.5;
    playerLift = Math.abs(Math.sin(playerWalkPhase)) * 0.14;
    player.group.position.y = playerLift;
    player.setWalk(playerWalkPhase, true);
    if (Math.sin(playerWalkPhase) > 0.92) {
      ambiance.burstDust(player.group.position.x, player.group.position.z);
    }
  } else {
    playerWalkPhase = 0;
    playerLift *= Math.exp(-dt * 14);
    if (playerLift < 0.002) playerLift = 0;
    player.group.position.y = playerLift;
    player.setWalk(0, false);
  }

  playerBlinkT -= dt;
  if (playerBlinkT <= 0) {
    player.setBlink(true);
    window.setTimeout(() => player.setBlink(false), 90);
    playerBlinkT = 2.4 + Math.random() * 2.6;
  }

  if (celebrateT > 0) celebrateT -= dt;
  for (const runtime of npcRuntimes) {
    // Freeze NPC patrol during framed evidence stills while keeping tail wag & ear twitch alive.
    if (!evidenceCamLock) {
      updateNpcBehaviors(runtime, dt, player.group.position, emoteLayer, overlay.root, {
        celebrate: celebrateT > 0,
        elapsed: clock.elapsedTime,
      });
    } else {
      runtime.actor.animateIdle?.(clock.elapsedTime, dt, 0);
    }
    // Talking face when player is in dialogue with this NPC.
    if (overlay.isDialogueOpen() && !overlay.isMonumentOpen() && !overlay.isCaptureOpen()) {
      const nearbyTalk = nearestNpc();
      if (nearbyTalk?.id === runtime.npc.id) {
        runtime.actor.setFace(Math.sin(clock.elapsedTime * 8) > 0 ? "talk" : "smile");
      } else {
        runtime.actor.setFace("neutral");
      }
    } else if (celebrateT > 0) {
      runtime.actor.setFace("smile");
    } else {
      runtime.actor.setFace("neutral");
    }
  }
  if (overlay.isDialogueOpen() || catchShowcase) {
    player.setFace(catchShowcase ? "smile" : "talk");
  } else if (!moving) {
    player.setFace("neutral");
  }

  ambiance.update(clock.elapsedTime, dt);
  atmosphere.update(clock.elapsedTime, reducedMotion ? 0 : dt);
  easterEggs.update(clock.elapsedTime);

  const wantZoom =
    catchShowcase || overlay.isCaptureOpen()
      ? CAM_CATCH_ZOOM
      : overlay.isDialogueOpen()
        ? CAM_DIALOGUE_ZOOM
        : 1;
  camZoom += (wantZoom - camZoom) * (1 - Math.exp(-dt * 3.4));
  // Catch pose: eye-level front cam — head + held critter sit above the card.
  const lookY = catchShowcase
    ? 1.55
    : overlay.isCaptureOpen()
      ? 1.5
      : overlay.isDialogueOpen()
        ? 1.25
        : 1.05;
  // Evidence stills (village / axe / helldivers) freeze the framed camera.
  if (!evidenceCamLock) {
    let camTarget: Vector3;
    if (catchShowcase) {
      const yaw = catchShowcase.faceYaw;
      const dist = 3.25;
      camTarget = new Vector3(
        player.group.position.x + Math.sin(yaw) * dist,
        2.12,
        player.group.position.z + Math.cos(yaw) * dist,
      );
      if (camera.view !== null) camera.clearViewOffset();
      // Hard-snap during catch so evidence shots never lag behind the pose.
      camera.position.copy(camTarget);
    } else {
      if (camera.view !== null) camera.clearViewOffset();
      camTarget = new Vector3(
        player.group.position.x + CAM_OFFSET.x * camZoom,
        CAM_OFFSET.y * (0.88 + camZoom * 0.12),
        player.group.position.z + CAM_OFFSET.z * camZoom,
      );
    }
    if (reducedMotion) {
      camera.position.copy(camTarget);
    } else {
      camera.position.lerp(camTarget, 1 - Math.exp(-dt * 5.2));
    }
    camera.lookAt(player.group.position.x, lookY, player.group.position.z);
  }

  sun.target.position.copy(player.group.position);
  sun.position.set(
    player.group.position.x + 16,
    24,
    player.group.position.z + 10,
  );

  updateDistanceCulling(
    vegetation.cullables,
    player.group.position.x,
    player.group.position.z,
  );
  updateContactShadows(contactShadows, [
    {
      x: player.group.position.x,
      z: player.group.position.z,
      lift: sitting ? 0 : playerLift,
    },
    ...npcRuntimes.map((runtime) => ({
      x: runtime.actor.group.position.x,
      z: runtime.actor.group.position.z,
      lift: runtime.actor.group.position.y,
    })),
  ]);

  const elapsed = clock.elapsedTime;
  rolling.uTime.value = elapsed;
  for (const u of island.timeUniforms) {
    u.value = elapsed;
  }
  updateHouseSmoke(houses, elapsed);

  renderer.render(scene, camera);

  fpsAccum += dt;
  fpsFrames += 1;
  if (fpsAccum >= 0.4) {
    fps = fpsFrames / fpsAccum;
    fpsAccum = 0;
    fpsFrames = 0;
    overlay.setPerf(renderer.info.render.calls, fps);
  }

  requestAnimationFrame(tick);
}

function faceFish(actor: CritterActor): void {
  const target = actor.shadow ?? actor.group;
  const dx = target.position.x - player.group.position.x;
  const dz = target.position.z - player.group.position.z;
  player.group.rotation.y = Math.atan2(dx, dz);
}

// Evidence / screenshot helpers: ?evidence=village|catch|dialogue|work|axe|helldivers
const evidence = new URLSearchParams(window.location.search).get("evidence");
if (evidence === "catch") {
  overlay.setTool(2);
  syncTools(2);
  const fishActor =
    critters.actors.find((a) => a.def.id === "windfish" && !a.caught) ??
    critters.actors.find((a) => a.def.kind === "fish" && !a.caught);
  if (fishActor) {
    player.group.position.set(DOCK.x, 0, DOCK.z - 0.8);
    player.group.rotation.y = Math.PI;
    camera.position.set(DOCK.x, 2.12, DOCK.z - 0.8 - 3.25);
    camera.lookAt(DOCK.x, 1.55, DOCK.z - 0.8);
    window.setTimeout(() => startCatchShowcase(fishActor), 200);
  }
} else if (evidence === "axe") {
  const axe = easterEggs.inspectables.find((e) => e.id === "leviathan");
  if (axe) {
    evidenceCamLock = true;
    player.group.position.set(axe.position.x + 2.4, 0, axe.position.z + 3.4);
    player.group.rotation.y = -2.5;
    // Clean unobstructed 3/4 close-up on the full Leviathan Axe (blade, runes, haft & pommel)
    camera.position.set(axe.position.x + 2.15, 2.02, axe.position.z + 3.15);
    camera.lookAt(axe.position.x + 0.68, 1.68, axe.position.z + 0.30);
    window.setTimeout(
      () => overlay.openInspect(axe.title, axe.line),
      350,
    );
  }
} else if (evidence === "helldivers") {
  const flag = easterEggs.inspectables.find((e) => e.id === "helldivers");
  if (flag) {
    evidenceCamLock = true;
    player.group.position.set(flag.position.x + 1.6, 0, flag.position.z + 3.2);
    player.group.rotation.y = Math.PI + 0.2;
    // Unobstructed front view framing both the waving Helldivers 2 flag AND the « Douce Liberté » sign
    camera.position.set(flag.position.x + 0.85, 2.35, flag.position.z + 4.85);
    camera.lookAt(flag.position.x + 0.65, 1.85, flag.position.z + 0.25);
    window.setTimeout(
      () => overlay.openInspect(flag.title, flag.line),
      400,
    );
  }
} else if (evidence === "dialogue" || evidence === "work") {
  const workNpc = NPCS.find((n) => n.id === "work") ?? NPCS[0]!;
  player.group.position.set(workNpc.position.x, 0, workNpc.position.z + 1.6);
  window.setTimeout(() => {
    overlay.openDialogue(workNpc);
    const suite = document.querySelector<HTMLButtonElement>(".dialogue-card .btn.leaf");
    suite?.click();
  }, 500);
} else if (evidence === "pier") {
  evidenceCamLock = true;
  player.group.position.set(DOCK.x + 0.55, 0, DOCK.z + 1.8);
  player.group.rotation.y = 0.35;
  player.setFace("smile");
  camera.position.set(DOCK.x - 5.2, 4.1, DOCK.z - 0.8);
  camera.lookAt(DOCK.x + 1.6, -0.35, DOCK.z + 8.5);
} else if (evidence === "human") {
  evidenceCamLock = true;
  player.group.position.set(1.65, 0, -2.1);
  player.group.rotation.y = 0.18;
  player.setFace("neutral");
  camera.position.set(1.98, 1.46, 0.25);
  camera.lookAt(1.65, 1.02, -2.1);
} else if (evidence === "crucifix") {
  const shrine = easterEggs.inspectables.find((e) => e.id === "crucifix");
  if (shrine) {
    evidenceCamLock = true;
    player.group.position.set(shrine.position.x - 1.75, 0, shrine.position.z + 0.45);
    player.group.rotation.y = 1.15;
    camera.position.set(shrine.position.x - 1.25, 1.65, shrine.position.z + 3.15);
    camera.lookAt(shrine.position.x + 0.08, 0.58, shrine.position.z - 0.05);
    window.setTimeout(
      () => overlay.openInspect(shrine.title, shrine.line),
      350,
    );
  }
} else if (evidence === "fishing") {
  // Pier fishing still: cast already landed, line + bobber + ripples on turquoise water beside the pier.
  evidenceCamLock = true;
  overlay.setTool(2);
  syncTools(2);
  const fishActor =
    critters.actors.find((a) => a.def.kind === "fish" && !a.caught && a.shadow) ?? null;
  const px = DOCK.x + 0.6;
  const pz = DOCK.z + 3.6;
  // Beside the pier tip (deck is |x| < 1.3), past the beach lip (radius 26.5) on open ocean.
  const bx = DOCK.x + 3.0;
  const bz = DOCK.z + 6.6;
  player.group.position.set(px, 0, pz);
  player.group.rotation.y = Math.atan2(bx - px, bz - pz);
  if (fishActor) {
    fishSession = {
      actor: fishActor,
      taps: 0,
      nextTap: 1e9,
      waitingHook: false,
      hookWindow: 0,
      bobberX: bx,
      bobberZ: bz,
      castT: CAST_DURATION,
      castFromX: px,
      castFromZ: pz,
    };
    worldBobber.visible = true;
    worldBobber.position.set(bx, -0.32, bz);
    if (fishActor.shadow) fishActor.shadow.position.set(bx + 0.5, -0.48, bz + 0.4);
  }
  worldBobber.visible = true;
  worldBobber.position.set(bx, -0.32, bz);
  {
    const fy = player.group.rotation.y;
    const rodTip = new Vector3(px + Math.sin(fy) * 0.45, 1.05, pz + Math.cos(fy) * 0.45);
    updateFishingLine(fishingLine, rodTip, new Vector3(bx, -0.28, bz), 0.4);
  }
  camera.position.set(DOCK.x + 5.6, 2.2, DOCK.z + 2.4);
  camera.lookAt(DOCK.x + 1.6, 0.5, DOCK.z + 5.2);
} else if (evidence === "net") {
  // Bug-net action still: outdoors on the east meadow, next to flowers, trees and butterflies.
  overlay.setTool(1);
  syncTools(1);
  const bx = 13.2;
  const bz = 6.4;
  player.group.position.set(bx - 0.2, 0, bz + 1.25);
  player.group.rotation.y = Math.PI;
  const bugs = critters.actors.filter((a) => a.def.kind === "bug" && !a.caught);
  const offsets = [
    [0.25, 0.1, 0.75],
    [-1.6, 0.9, 0.2],
    [1.7, 1.0, -0.9],
  ];
  bugs.slice(0, offsets.length).forEach((bug, i) => {
    const [ox, oy, oz] = offsets[i]!;
    bug.home.set(bx + ox!, oy!, bz + oz!);
    bug.group.position.copy(bug.home);
  });
  if (bugs[0]) pendingBug = bugs[0];
  netSwingT = 0.36;
  evidenceCamLock = true;
  camera.position.set(bx + 2.6, 2.4, bz + 4.4);
  camera.lookAt(bx - 0.2, 0.9, bz + 0.4);
} else if (evidence === "village") {
  // Sunny plaza showcase: sole human player surrounded by original ACNH animal villagers
  evidenceCamLock = true;
  const stage = { x: 0, z: -2.4 };
  player.group.position.set(stage.x - 1.35, 0, stage.z + 0.65);
  player.group.rotation.y = 0.22;
  player.setFace("neutral");

  const placeNpc = (id: string, x: number, z: number, rotY: number, mood: "neutral" | "smile" = "neutral") => {
    const rt = npcRuntimes.find((r) => r.npc.id === id);
    if (rt) {
      rt.actor.group.position.set(x, 0, z);
      rt.actor.group.rotation.y = rotY;
      rt.noticed = true;
      rt.called = true;
      rt.actor.setFace(mood);
    }
  };
  // Fox (Arthur Morgan hat), Owl (glasses), Red Panda, Cream Rabbit
  placeNpc("lichii", stage.x - 0.15, stage.z + 0.55, 0.06, "neutral");
  placeNpc("work", stage.x + 0.98, stage.z + 0.42, -0.14, "neutral");
  placeNpc("argent", stage.x + 2.05, stage.z + 0.68, -0.32, "neutral");
  placeNpc("vetolib", stage.x - 0.72, stage.z - 0.85, 0.12, "smile");
  placeNpc("geoprice", stage.x + 0.48, stage.z - 0.92, -0.08, "neutral");

  camera.position.set(stage.x + 0.35, 2.05, stage.z + 4.85);
  camera.lookAt(stage.x + 0.28, 1.05, stage.z + 0.15);
}

// Evidence helper — keep catch pose timing readable for screenshots.
(window as unknown as { __islandDebug?: () => unknown }).__islandDebug = () => ({
  catchT: catchShowcase?.t ?? null,
  captureOpen: overlay.isCaptureOpen(),
  calls: renderer.info.render.calls,
});

requestAnimationFrame(tick);
