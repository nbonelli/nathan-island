import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { createToonStandard } from "./materials";
import { applyRollingWorld } from "./rollingWorld";
import type { RollingUniforms } from "./rollingWorld";
import { mulberry32 } from "./rng";

export type AtmosphereHandles = {
  group: Group;
  update: (time: number, dt: number) => void;
  balloonCount: () => number;
};

const LEAF_COUNT = 40;
const WIND_DIR = { x: 0.86, z: 0.5 };

type Leaf = {
  x: number;
  y: number;
  z: number;
  phase: number;
  speed: number;
  spin: number;
  scale: number;
};

type Balloon = {
  group: Group;
  gift: Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  speed: number;
  phase: number;
};

const BALLOON_COLORS = ["#e8483f", "#f6c93a", "#5fb8f0", "#62c25a"] as const;
const GIFT_COLORS = [
  ["#fff3d0", "#e8483f"],
  ["#f28fb0", "#ffffff"],
  ["#ffe08a", "#3f7fd6"],
  ["#f7b267", "#c93a5a"],
] as const;
const LIMIT = 50;

function createBalloonPresent(
  uniforms: RollingUniforms,
  balloonColor: string,
  giftColor: string,
  ribbonColor: string,
): { group: Group; gift: Group } {
  const group = new Group();
  const balloonMat = createToonStandard(balloonColor, uniforms, {
    flatShading: false,
    roughness: 0.28,
  });
  const balloon = new Mesh(new SphereGeometry(0.62, 20, 16), balloonMat.material);
  balloon.scale.set(1, 1.18, 1);
  balloon.castShadow = true;
  const knot = new Mesh(new ConeGeometry(0.1, 0.16, 8), balloonMat.material);
  knot.rotation.x = Math.PI;
  knot.position.y = -0.76;
  group.add(balloon, knot);

  const stringMat = createToonStandard("#f4efe2", uniforms, { rim: false });
  const string = new Mesh(new CylinderGeometry(0.012, 0.012, 1.7, 4), stringMat.material);
  string.position.y = -0.84 - 0.85;
  group.add(string);

  const gift = new Group();
  gift.position.y = -0.84 - 1.7 - 0.24;
  const boxMat = createToonStandard(giftColor, uniforms, { flatShading: false });
  const ribbonMat = createToonStandard(ribbonColor, uniforms, { flatShading: false });
  const box = new Mesh(new BoxGeometry(0.52, 0.46, 0.52), boxMat.material);
  box.castShadow = true;
  const ribA = new Mesh(new BoxGeometry(0.1, 0.475, 0.535), ribbonMat.material);
  const ribB = new Mesh(new BoxGeometry(0.535, 0.475, 0.1), ribbonMat.material);
  const bowL = new Mesh(new TorusGeometry(0.09, 0.035, 6, 12), ribbonMat.material);
  bowL.position.set(-0.1, 0.29, 0);
  bowL.rotation.y = 0.3;
  const bowR = bowL.clone();
  bowR.position.x = 0.1;
  bowR.rotation.y = -0.3;
  const bowKnot = new Mesh(new SphereGeometry(0.05, 8, 6), ribbonMat.material);
  bowKnot.position.y = 0.26;
  gift.add(box, ribA, ribB, bowL, bowR, bowKnot);
  group.add(gift);
  return { group, gift };
}

/** Drifting leaves & blossom petals + floating ACNH balloon presents (visual Easter egg). */
export function createAtmosphere(uniforms: RollingUniforms): AtmosphereHandles {
  const group = new Group();
  group.name = "atmosphere";
  const rand = mulberry32(0xb100f);

  // --- Drifting leaves & petals (single instanced draw) ---
  const leafMat = new MeshBasicMaterial({ color: "#ffffff", side: DoubleSide });
  const leaves = new InstancedMesh(new PlaneGeometry(0.3, 0.2), leafMat, LEAF_COUNT);
  applyRollingWorld(leafMat, uniforms, { cacheKey: "drift-leaf" });
  leaves.castShadow = false;
  leaves.frustumCulled = false;
  const palette = ["#7cc24a", "#a4d95e", "#f6a8c0", "#ffd3df", "#fff1d6", "#e8c35a"];
  const leafData: Leaf[] = [];
  for (let i = 0; i < LEAF_COUNT; i += 1) {
    leafData.push({
      x: (rand() - 0.5) * 50,
      y: 0.6 + rand() * 4.2,
      z: (rand() - 0.5) * 50,
      phase: rand() * Math.PI * 2,
      speed: 0.9 + rand() * 0.8,
      spin: 1.2 + rand() * 2.2,
      scale: 0.75 + rand() * 0.6,
    });
    leaves.setColorAt(i, new Color(palette[i % palette.length]!));
  }
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  group.add(leaves);
  // Per-instance colors

  // --- Balloon presents ---
  const balloons: Balloon[] = [];
  for (let i = 0; i < 4; i += 1) {
    const giftPair = GIFT_COLORS[i]!;
    const built = createBalloonPresent(uniforms, BALLOON_COLORS[i]!, giftPair[0], giftPair[1]);
    built.group.visible = false;
    group.add(built.group);
    balloons.push({
      group: built.group,
      gift: built.gift,
      active: false,
      x: 0,
      y: 0,
      z: 0,
      dx: 1,
      dz: 0,
      speed: 1.6,
      phase: rand() * 6,
    });
  }

  const launch = (b: Balloon, startAlong: number) => {
    const dir = rand() < 0.5 ? 1 : -1;
    const tilt = (rand() - 0.5) * 0.5;
    b.dx = dir;
    b.dz = tilt;
    const len = Math.hypot(b.dx, b.dz);
    b.dx /= len;
    b.dz /= len;
    b.x = -dir * LIMIT;
    b.z = -34 + rand() * 26;
    void startAlong;
    b.y = 6.8 + rand() * 2.2;
    b.speed = 1.5 + rand() * 0.9;
    b.active = true;
    b.group.visible = true;
  };
  // Two balloons already crossing the sky right after load, above the village.
  launch(balloons[0]!, LIMIT - 4);
  balloons[0]!.x = -7;
  balloons[0]!.z = -24;
  balloons[0]!.y = 7.4;
  launch(balloons[1]!, LIMIT + 3);
  balloons[1]!.x = 10;
  balloons[1]!.z = -30;
  balloons[1]!.y = 8.6;
  let nextSpawn = 7;

  const dummy = new Object3D();

  return {
    group,
    balloonCount: () => balloons.filter((b) => b.active && b.group.visible).length,
    update: (time, dt) => {
      for (let i = 0; i < LEAF_COUNT; i += 1) {
        const l = leafData[i]!;
        l.x += (WIND_DIR.x * l.speed + Math.sin(time * 1.3 + l.phase) * 0.45) * dt;
        l.z += (WIND_DIR.z * l.speed + Math.cos(time * 1.1 + l.phase) * 0.45) * dt;
        l.y += (-0.22 + Math.sin(time * 2.1 + l.phase) * 0.28) * dt;
        if (l.x > 27 || l.z > 27 || l.y < 0.12) {
          // Re-enter from the upwind side (or drop back in from the canopy height).
          if (rand() < 0.5) {
            l.x = -27;
            l.z = (rand() - 0.5) * 52;
          } else {
            l.z = -27;
            l.x = (rand() - 0.5) * 52;
          }
          l.y = 1.6 + rand() * 3.6;
        }
        dummy.position.set(l.x, l.y + Math.sin(time * 1.7 + l.phase) * 0.08, l.z);
        dummy.rotation.set(
          time * l.spin + l.phase,
          time * l.spin * 0.7 + l.phase,
          Math.sin(time * l.spin + l.phase) * 0.8,
        );
        dummy.scale.setScalar(l.scale);
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);
      }
      leaves.instanceMatrix.needsUpdate = true;

      nextSpawn -= dt;
      if (nextSpawn <= 0) {
        const idle = balloons.find((b) => !b.active);
        if (idle) launch(idle, 0);
        nextSpawn = 6 + rand() * 6;
      }
      for (const b of balloons) {
        if (!b.active) continue;
        b.x += b.dx * b.speed * dt;
        b.z += b.dz * b.speed * dt;
        if (Math.hypot(b.x, b.z) > LIMIT + 6 && (b.x * b.dx + b.z * b.dz) > 0) {
          b.active = false;
          b.group.visible = false;
          continue;
        }
        b.group.position.set(b.x, b.y + Math.sin(time * 0.9 + b.phase) * 0.25, b.z);
        b.group.rotation.z = Math.sin(time * 0.8 + b.phase) * 0.06;
        b.gift.rotation.z = Math.sin(time * 1.9 + b.phase) * 0.22;
        b.gift.rotation.x = Math.cos(time * 1.5 + b.phase) * 0.12;
        b.gift.rotation.y = time * 0.4 + b.phase;
      }
    },
  };
}
