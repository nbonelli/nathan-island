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
  createCritterWorld,
  nearestBug,
  nearestFishShadow,
  updateCritters,
  type CritterActor,
} from "./scene/critters";
import { createVillageHouses, updateHouseSmoke } from "./scene/houses";
import { createIsland } from "./scene/island";
import { HOME_PADS, SANCTUARY } from "./scene/layout";
import { createSanctuary, updateMonuments } from "./scene/monuments";
import { createBenches, createFallenFruit } from "./scene/props";
import {
  createRollingUniforms,
  setRollingWorldEnabled,
} from "./scene/rollingWorld";
import { createNetTool, createRodTool } from "./scene/tools";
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
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;

const scene = new Scene();
scene.background = new Color("#6eb6f0");
scene.fog = new Fog("#b8e0ff", 52, 118);

const camera = new PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(CAM_OFFSET.x, CAM_OFFSET.y, CAM_OFFSET.z);
let camZoom = 1;

const hemi = new HemisphereLight("#c8e8ff", "#6f9a4a", 1.18);
const sun = new DirectionalLight("#fff4d4", 1.68);
sun.position.set(18, 26, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 70;
sun.shadow.camera.left = -SHADOW_EXTENT;
sun.shadow.camera.right = SHADOW_EXTENT;
sun.shadow.camera.top = SHADOW_EXTENT;
sun.shadow.camera.bottom = -SHADOW_EXTENT;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target, new AmbientLight("#fff1d6", 0.22));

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
scene.add(island.group, vegetation.group, houses, sanctuary.group, critters.group);
for (const bench of benches) scene.add(bench.group);

const player = createVillager({ shirt: "#d9844a", accent: "#5a3b28" }, rolling);
player.group.position.set(0, 0, 8);
// Optional spawn: ?at=sanctuary | ?at=pond | ?at=x,z
const spawnAt = new URLSearchParams(window.location.search).get("at");
if (spawnAt === "sanctuary") {
  player.group.position.set(SANCTUARY.x, 0, SANCTUARY.z + 3.2);
} else if (spawnAt === "pond") {
  player.group.position.set(-11.5, 0, 11.5);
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
};
let fishSession: FishSession | null = null;
let swingT = 0;
let celebrateT = 0;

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

function catchCritter(actor: CritterActor): void {
  actor.caught = true;
  actor.group.visible = false;
  if (actor.shadow) actor.shadow.visible = false;
  overlay.openCapture(actor.def);
  overlay.markCaught(actor.def.id);
  celebrateT = 2.2;
  player.setWave(1);
  window.setTimeout(() => player.setWave(0), 900);
  for (const runtime of npcRuntimes) {
    const dist = Math.hypot(
      player.group.position.x - runtime.actor.group.position.x,
      player.group.position.z - runtime.actor.group.position.z,
    );
    if (dist < 6) showEmote(runtime, "clap", emoteLayer, 1.8);
  }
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

  updateCritters(critters.actors, clock.elapsedTime);

  const nearbyMonument = updateMonuments(
    sanctuary.actors,
    clock.elapsedTime,
    player.group.position.x,
    player.group.position.z,
  );
  const nearby = nearestNpc();
  const nearbyBench = nearestBench();
  const nearbyTree = nearestFruitTree();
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
    } else if (overlay.isMonumentOpen()) {
      overlay.closeMonument();
    } else if (overlay.isDialogueOpen()) {
      overlay.closeDialogue();
    } else if (nearby) {
      overlay.openDialogue(nearby);
    } else if (nearbyMonument) {
      overlay.openMonument(nearbyMonument);
    } else if (sitting) {
      sitting = false;
      player.group.position.y = 0;
    } else if (tool === 1 && bug) {
      swingT = 0.35;
      catchCritter(bug);
    } else if (tool === 2 && fishSession?.waitingHook) {
      catchCritter(fishSession.actor);
      fishSession = null;
    } else if (tool === 2 && fish && !fishSession) {
      fishSession = {
        actor: fish,
        taps: 0,
        nextTap: clock.elapsedTime + 0.6,
        waitingHook: false,
        hookWindow: 0,
      };
      faceFish(fish);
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

  if (fishSession && !fishSession.waitingHook) {
    if (clock.elapsedTime >= fishSession.nextTap) {
      fishSession.taps += 1;
      fishSession.actor.group.rotation.y += 0.8;
      if (fishSession.taps >= 1 + Math.floor(Math.random() * 3)) {
        fishSession.waitingHook = true;
        fishSession.hookWindow = 1.6;
        for (const runtime of npcRuntimes) {
          const dist = Math.hypot(
            player.group.position.x - runtime.actor.group.position.x,
            player.group.position.z - runtime.actor.group.position.z,
          );
          if (dist < 8) showEmote(runtime, "surprise", emoteLayer, 1.2);
        }
      } else {
        fishSession.nextTap = clock.elapsedTime + 0.55 + Math.random() * 0.4;
      }
    }
  }
  if (fishSession?.waitingHook) {
    fishSession.hookWindow -= dt;
    if (fishSession.hookWindow <= 0) {
      fishSession = null;
    }
  }

  if (swingT > 0) {
    swingT -= dt;
    player.rightArm.rotation.x = -1.2 * (swingT / 0.35);
  }

  let moving = false;
  if (!overlay.isDialogueOpen() && !sitting) {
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

  if (sitting) {
    playerLift = 0.35;
    player.group.position.y = 0.35;
    player.setWalk(0, false);
  } else if (moving) {
    playerWalkPhase += dt * 10.5;
    playerLift = Math.abs(Math.sin(playerWalkPhase)) * 0.14;
    player.group.position.y = playerLift;
    player.setWalk(playerWalkPhase, true);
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
    updateNpcBehaviors(runtime, dt, player.group.position, emoteLayer, overlay.root, {
      celebrate: celebrateT > 0,
    });
  }

  const wantZoom = overlay.isCaptureOpen()
    ? CAM_CATCH_ZOOM
    : overlay.isDialogueOpen()
      ? CAM_DIALOGUE_ZOOM
      : 1;
  camZoom += (wantZoom - camZoom) * (1 - Math.exp(-dt * 3.4));
  const lookY = overlay.isCaptureOpen() ? 1.45 : overlay.isDialogueOpen() ? 1.25 : 1.05;
  const camTarget = new Vector3(
    player.group.position.x + CAM_OFFSET.x * camZoom,
    CAM_OFFSET.y * (0.88 + camZoom * 0.12),
    player.group.position.z + CAM_OFFSET.z * camZoom,
  );
  if (reducedMotion) {
    camera.position.copy(camTarget);
  } else {
    camera.position.lerp(camTarget, 1 - Math.exp(-dt * 4.6));
  }
  camera.lookAt(player.group.position.x, lookY, player.group.position.z);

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
  const dx = actor.group.position.x - player.group.position.x;
  const dz = actor.group.position.z - player.group.position.z;
  player.group.rotation.y = Math.atan2(dx, dz);
}

requestAnimationFrame(tick);
