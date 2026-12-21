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
  updateNpcBehaviors,
  type EmoteKind,
} from "./game/npcBehaviors";
import { createNpcActor, createVillager } from "./scene/characters";
import {
  CAM_OFFSET,
  CURVATURE,
  NPC_RADIUS,
  PLAYER_SPEED,
  SHADOW_EXTENT,
  TALK_RADIUS,
  WALK_RADIUS,
} from "./scene/constants";
import {
  createContactShadows,
  updateContactShadows,
} from "./scene/contactShadows";
import { createVillageHouses, updateHouseSmoke } from "./scene/houses";
import { createIsland } from "./scene/island";
import { HOME_PADS } from "./scene/layout";
import { createSanctuary, updateMonuments } from "./scene/monuments";
import {
  createRollingUniforms,
  setRollingWorldEnabled,
} from "./scene/rollingWorld";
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
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;

const scene = new Scene();
scene.background = new Color("#8ec8ea");
scene.fog = new Fog("#f0d2a4", 48, 105);

const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(CAM_OFFSET.x, CAM_OFFSET.y, CAM_OFFSET.z);

const hemi = new HemisphereLight("#ffe2b0", "#6f9a4a", 1.12);
const sun = new DirectionalLight("#fff0c8", 1.62);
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
scene.add(island.group, vegetation.group, houses, sanctuary.group);

const player = createVillager({ shirt: "#d9844a", accent: "#5a3b28" }, rolling);
player.group.position.set(0, 0, 8);
scene.add(player.group);
let playerWalkPhase = 0;
let playerLift = 0;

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

function clampToIsland(x: number, z: number): { x: number; z: number } {
  const r = Math.hypot(x, z);
  if (r <= WALK_RADIUS) return { x, z };
  const s = WALK_RADIUS / r;
  return { x: x * s, z: z * s };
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
  const clamped = clampToIsland(nx, nz);
  if (blockedByNpc(clamped.x, clamped.z)) return;
  player.group.position.x = clamped.x;
  player.group.position.z = clamped.z;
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

  const nearbyMonument = updateMonuments(
    sanctuary.actors,
    clock.elapsedTime,
    player.group.position.x,
    player.group.position.z,
  );
  const nearby = nearestNpc();
  if (!overlay.isDialogueOpen()) {
    if (nearby) {
      overlay.setPrompt(`Parler à ${nearby.name}  ·  E`);
    } else if (nearbyMonument) {
      overlay.setPrompt(`Inspecter ${nearbyMonument.title}  ·  E`);
    } else {
      overlay.setPrompt(null);
    }
  } else {
    overlay.setPrompt(null);
  }

  const click = input.consumeClick();
  if (click && !overlay.isDialogueOpen()) {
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
        walkTarget.set(npc.position.x, 0, npc.position.z + 1.6);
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
    if (overlay.isMonumentOpen()) {
      overlay.closeMonument();
    } else if (overlay.isDialogueOpen()) {
      overlay.closeDialogue();
    } else if (nearby) {
      overlay.openDialogue(nearby);
    } else if (nearbyMonument) {
      overlay.openMonument(nearbyMonument);
    }
  }

  let moving = false;
  if (!overlay.isDialogueOpen()) {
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

  if (moving) {
    playerWalkPhase += dt * 10.5;
    playerLift = Math.abs(Math.sin(playerWalkPhase)) * 0.14;
  } else {
    playerWalkPhase = 0;
    playerLift *= Math.exp(-dt * 14);
    if (playerLift < 0.002) playerLift = 0;
  }
  player.group.position.y = playerLift;
  player.setWalk(playerWalkPhase, moving);

  playerBlinkT -= dt;
  if (playerBlinkT <= 0) {
    player.setBlink(true);
    window.setTimeout(() => player.setBlink(false), 90);
    playerBlinkT = 2.4 + Math.random() * 2.6;
  }

  for (const runtime of npcRuntimes) {
    updateNpcBehaviors(runtime, dt, player.group.position, emoteLayer, overlay.root);
  }

  const camTarget = new Vector3(
    player.group.position.x + CAM_OFFSET.x,
    CAM_OFFSET.y,
    player.group.position.z + CAM_OFFSET.z,
  );
  if (reducedMotion) {
    camera.position.copy(camTarget);
  } else {
    camera.position.lerp(camTarget, 1 - Math.exp(-dt * 4.2));
  }
  camera.lookAt(
    player.group.position.x,
    1.1,
    player.group.position.z,
  );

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
      lift: playerLift,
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

requestAnimationFrame(tick);
