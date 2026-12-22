import { Group, Sprite, SpriteMaterial, CanvasTexture, Vector3 } from "three";
import type { NpcDefinition } from "../data/npcs";
import type { ActorHandles } from "../scene/characters";


export type EmoteKind = "wave" | "joy" | "clap" | "think" | "music" | "surprise" | "call";

export type NpcRuntime = {
  npc: NpcDefinition;
  actor: ActorHandles;
  home: { x: number; z: number };
  patrolAngle: number;
  blinkT: number;
  noticed: boolean;
  called: boolean;
  emote: Sprite | null;
  emoteT: number;
  waveT: number;
  walkPhase: number;
  bubble: HTMLDivElement | null;
};

/** Smoothly rotate a group toward a yaw (shortest arc). */
function turnTowardYaw(group: Group, desired: number, dt: number, rate = 7): void {
  let diff = desired - group.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  group.rotation.y += diff * (1 - Math.exp(-dt * rate));
}

function turnToward(group: Group, target: Vector3, dt: number, rate = 7): void {
  const dx = target.x - group.position.x;
  const dz = target.z - group.position.z;
  if (Math.hypot(dx, dz) < 0.01) return;
  turnTowardYaw(group, Math.atan2(dx, dz), dt, rate);
}

const CALL_LINES = ["Hé !", "Par ici !"] as const;

function makeEmoteTexture(label: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new CanvasTexture(canvas);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "#fff6e4";
  ctx.strokeStyle = "#e2c48a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5a4632";
  ctx.font = label.length > 2 ? "bold 28px Trebuchet MS, sans-serif" : "bold 52px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 64, 66);
  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const EMOTE_LABEL: Record<EmoteKind, string> = {
  wave: "👋",
  joy: "♥",
  clap: "★",
  think: "…",
  music: "♪",
  surprise: "!",
  call: "!",
};

export function createNpcRuntimes(
  entries: Array<{ npc: NpcDefinition; actor: ActorHandles }>,
  homeOf: (id: string) => { x: number; z: number },
): NpcRuntime[] {
  return entries.map(({ npc, actor }) => ({
    npc,
    actor,
    home: homeOf(npc.id),
    patrolAngle: Math.random() * Math.PI * 2,
    blinkT: Math.random() * 3,
    noticed: false,
    called: false,
    emote: null,
    emoteT: 0,
    waveT: 0,
    walkPhase: 0,
    bubble: null,
  }));
}

export function showEmote(
  runtime: NpcRuntime,
  kind: EmoteKind,
  parent: Group,
  duration = 1.6,
): void {
  if (runtime.emote) {
    parent.remove(runtime.emote);
    runtime.emote.material.map?.dispose();
    runtime.emote.material.dispose();
  }
  const mat = new SpriteMaterial({
    map: makeEmoteTexture(EMOTE_LABEL[kind]),
    transparent: true,
    depthWrite: false,
  });
  const sprite = new Sprite(mat);
  sprite.scale.set(0.85, 0.85, 0.85);
  sprite.position.set(
    runtime.actor.group.position.x,
    2.15,
    runtime.actor.group.position.z,
  );
  parent.add(sprite);
  runtime.emote = sprite;
  runtime.emoteT = duration;
  if (kind === "wave" || kind === "call" || kind === "surprise") {
    runtime.waveT = 1.2;
  }
}

export function showCallBubble(
  runtime: NpcRuntime,
  hudRoot: HTMLElement,
): void {
  if (runtime.bubble) runtime.bubble.remove();
  const el = document.createElement("div");
  el.className = "npc-bubble";
  el.textContent = CALL_LINES[Math.floor(Math.random() * CALL_LINES.length)] ?? "Hé !";
  hudRoot.append(el);
  runtime.bubble = el;
  window.setTimeout(() => {
    el.remove();
    if (runtime.bubble === el) runtime.bubble = null;
  }, 1800);
}

export function updateNpcBehaviors(
  runtimes: NpcRuntime,
  dt: number,
  playerPos: Vector3,
  emoteParent: Group,
  hudRoot: HTMLElement,
  opts?: { celebrate?: boolean; playerEmote?: EmoteKind | null; elapsed?: number },
): void {
  const runtime = runtimes;
  runtime.blinkT -= dt;
  if (runtime.blinkT <= 0) {
    runtime.actor.setBlink(true);
    window.setTimeout(() => runtime.actor.setBlink(false), 90);
    runtime.blinkT = 2.2 + Math.random() * 2.8;
  }

  const dx = playerPos.x - runtime.actor.group.position.x;
  const dz = playerPos.z - runtime.actor.group.position.z;
  const dist = Math.hypot(dx, dz);

  let moving = false;

  // First-time call when player enters the home zone.
  const homeDist = Math.hypot(
    playerPos.x - runtime.home.x,
    playerPos.z - runtime.home.z,
  );
  if (!runtime.called && homeDist < 5.5 && dist < 8) {
    runtime.called = true;
    showEmote(runtime, "call", emoteParent, 1.4);
    showCallBubble(runtime, hudRoot);
  }

  if (dist < 3.2) {
    if (!runtime.noticed) {
      runtime.noticed = true;
      showEmote(runtime, "surprise", emoteParent, 1.2);
      runtime.actor.triggerHop?.();
    }
    turnToward(runtime.actor.group, playerPos, dt, 5.5);
    runtime.waveT = Math.max(runtime.waveT, 0.8);
  } else if (dist > 5.5) {
    runtime.noticed = false;
  }

  // Trottiner toward player on first call window.
  if (runtime.called && dist > 2.4 && dist < 7.5 && homeDist < 6.5 && !runtime.noticed) {
    const step = 2.4 * dt;
    runtime.actor.group.position.x += (dx / dist) * step;
    runtime.actor.group.position.z += (dz / dist) * step;
    turnToward(runtime.actor.group, playerPos, dt, 8);
    moving = true;
  } else if (dist >= 3.2) {
    // Gentle home patrol.
    runtime.patrolAngle += dt * 0.55;
    const radius = 1.35;
    const tx = runtime.home.x + Math.cos(runtime.patrolAngle) * radius;
    const tz = runtime.home.z + Math.sin(runtime.patrolAngle) * radius;
    const pdx = tx - runtime.actor.group.position.x;
    const pdz = tz - runtime.actor.group.position.z;
    const pd = Math.hypot(pdx, pdz) || 1;
    if (pd > 0.08) {
      runtime.actor.group.position.x += (pdx / pd) * 1.1 * dt;
      runtime.actor.group.position.z += (pdz / pd) * 1.1 * dt;
      turnTowardYaw(runtime.actor.group, Math.atan2(pdx, pdz), dt, 4.5);
      moving = true;
    }
  }

  if (opts?.celebrate && dist < 6) {
    showEmote(runtime, "clap", emoteParent, 1.8);
  }
  if (opts?.playerEmote && dist < 5) {
    const reply: EmoteKind =
      opts.playerEmote === "think"
        ? "think"
        : opts.playerEmote === "joy"
          ? "joy"
          : opts.playerEmote === "clap"
            ? "clap"
            : "wave";
    showEmote(runtime, reply, emoteParent, 1.5);
  }

  if (moving) runtime.walkPhase += dt * 9;
  runtime.actor.setWalk(runtime.walkPhase, moving);
  // Bouncy ACNH gait: two hops per stride + playful side-to-side waddle.
  runtime.actor.group.position.y = moving
    ? Math.abs(Math.sin(runtime.walkPhase)) * 0.15
    : Math.sin((opts?.elapsed ?? 0) * 2.2 + runtime.patrolAngle) * 0.012;
  runtime.actor.group.rotation.z = moving
    ? Math.sin(runtime.walkPhase) * 0.07
    : runtime.actor.group.rotation.z * Math.exp(-dt * 8);

  // Idle life: look around curiously when nobody is close.
  const t = opts?.elapsed ?? 0;
  let lookYaw = Math.sin(t * 0.55 + runtime.patrolAngle * 2.3) * 0.5;
  if (dist < 6.5) {
    const desired = Math.atan2(dx, dz);
    let diff = desired - runtime.actor.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    lookYaw = diff;
  }
  runtime.actor.animateIdle?.(opts?.elapsed ?? 0, dt, lookYaw);

  if (runtime.waveT > 0) {
    runtime.waveT -= dt;
    runtime.actor.setWave(0.5 + 0.5 * Math.sin(runtime.waveT * 14));
  } else {
    runtime.actor.setWave(0);
  }

  if (runtime.emote) {
    runtime.emoteT -= dt;
    runtime.emote.position.set(
      runtime.actor.group.position.x,
      2.15 + Math.sin(runtime.emoteT * 6) * 0.05,
      runtime.actor.group.position.z,
    );
    if (runtime.emoteT <= 0) {
      emoteParent.remove(runtime.emote);
      runtime.emote.material.map?.dispose();
      runtime.emote.material.dispose();
      runtime.emote = null;
    }
  }

  if (runtime.bubble) {
    // Screen-space-ish: keep DOM bubble near bottom-center when close; simple fade via CSS.
    runtime.bubble.style.opacity = dist < 9 ? "1" : "0";
  }
}

export function broadcastPlayerEmote(
  runtimes: NpcRuntime[],
  kind: EmoteKind,
  emoteParent: Group,
  playerPos: Vector3,
): void {
  for (const runtime of runtimes) {
    const dist = Math.hypot(
      playerPos.x - runtime.actor.group.position.x,
      playerPos.z - runtime.actor.group.position.z,
    );
    if (dist < 5.5) {
      const reply: EmoteKind =
        kind === "think" ? "think" : kind === "joy" ? "joy" : kind === "clap" ? "clap" : "wave";
      showEmote(runtime, reply, emoteParent, 1.6);
      runtime.actor.triggerHop?.();
      runtime.waveT = Math.max(runtime.waveT, 1.1);
      runtime.actor.setFace("smile");
    }
  }
}
