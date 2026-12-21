import {
  BoxGeometry,
  ConeGeometry,
  Group,
  Mesh,
  SphereGeometry,
  Vector3,
} from "three";
import { CRITTERS, type CritterDef, type CritterId } from "../data/critters";
import { POND } from "./layout";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";
import { mulberry32 } from "./rng";

export type CritterActor = {
  def: CritterDef;
  group: Group;
  caught: boolean;
  phase: number;
  home: Vector3;
  shadow?: Mesh;
};

function bugMesh(def: CritterDef, uniforms: RollingUniforms): Group {
  const g = new Group();
  const bodyMat = createToonStandard(def.color, uniforms, { flatShading: false });
  const body = new Mesh(new SphereGeometry(0.12, 8, 6), bodyMat.material);
  body.customDepthMaterial = bodyMat.depth;
  g.add(body);

  if (def.id === "morpho" || def.id === "dragonfly") {
    const wing = createToonStandard(def.color, uniforms, { flatShading: false });
    wing.material.transparent = true;
    wing.material.opacity = 0.75;
    const left = new Mesh(new BoxGeometry(0.28, 0.02, 0.16), wing.material);
    left.position.set(-0.16, 0.02, 0);
    const right = left.clone();
    right.position.x = 0.16;
    g.add(left, right);
    g.userData.wings = [left, right];
  }
  if (def.id === "scarab") {
    const shell = new Mesh(new SphereGeometry(0.14, 8, 6), bodyMat.material);
    shell.scale.set(1, 0.7, 1.2);
    g.add(shell);
  }
  if (def.id === "ladybug") {
    const spot = createToonStandard("#2a2a2a", uniforms);
    for (let i = 0; i < 3; i += 1) {
      const s = new Mesh(new SphereGeometry(0.03, 5, 4), spot.material);
      s.position.set(-0.05 + i * 0.05, 0.08, 0.08);
      g.add(s);
    }
  }
  if (def.id === "firefly") {
    const glow = createToonStandard("#fff4a8", uniforms, { flatShading: false });
    glow.material.transparent = true;
    glow.material.opacity = 0.7;
    const bulb = new Mesh(new SphereGeometry(0.08, 6, 5), glow.material);
    bulb.position.z = -0.1;
    g.add(bulb);
    g.userData.glow = bulb;
  }
  return g;
}

function fishMesh(def: CritterDef, uniforms: RollingUniforms): Group {
  const g = new Group();
  const bodyMat = createToonStandard(def.color, uniforms, { flatShading: false });
  const body = new Mesh(new SphereGeometry(0.18, 8, 6), bodyMat.material);
  body.scale.set(1.4, 0.7, 0.8);
  body.customDepthMaterial = bodyMat.depth;
  const tail = new Mesh(new ConeGeometry(0.12, 0.22, 5), bodyMat.material);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -0.28;
  g.add(body, tail);
  if (def.id === "manta") {
    const wing = new Mesh(new BoxGeometry(0.7, 0.04, 0.28), bodyMat.material);
    wing.position.y = 0.02;
    g.add(wing);
  }
  return g;
}

export function createCritterWorld(uniforms: RollingUniforms): {
  group: Group;
  actors: CritterActor[];
} {
  const group = new Group();
  group.name = "critters";
  const rand = mulberry32(0xc71f7e);
  const actors: CritterActor[] = [];

  for (const def of CRITTERS) {
    const actorGroup = def.kind === "bug" ? bugMesh(def, uniforms) : fishMesh(def, uniforms);
    const home = new Vector3();
    if (def.id === "morpho") home.set(4 + rand() * 2, 0.9, 6 + rand());
    else if (def.id === "scarab") home.set(10, 1.1, 4);
    else if (def.id === "dragonfly") home.set(POND.x, 1.2, POND.z);
    else if (def.id === "ladybug") home.set(-5, 0.4, 8);
    else if (def.id === "firefly") home.set(2, 0.7, -4);
    else if (def.kind === "fish") {
      if (def.id === "bass" || def.id === "manta") {
        home.set(16 + rand() * 3, -0.35, rand() * 8 - 4);
      } else {
        home.set(
          POND.x + (rand() - 0.5) * POND.radius * 1.2,
          -0.05,
          POND.z + (rand() - 0.5) * POND.radius * 1.2,
        );
      }
    }
    actorGroup.position.copy(home);

    let shadow: Mesh | undefined;
    if (def.kind === "fish") {
      const shadowMat = createToonStandard("#2a3a40", uniforms);
      shadowMat.material.transparent = true;
      shadowMat.material.opacity = 0.35;
      shadowMat.material.depthWrite = false;
      shadow = new Mesh(new SphereGeometry(0.22, 8, 6), shadowMat.material);
      shadow.scale.set(1.6, 0.08, 0.9);
      shadow.position.copy(home);
      shadow.position.y = def.id === "bass" || def.id === "manta" ? -0.5 : -0.08;
      group.add(shadow);
    }

    group.add(actorGroup);
    const actor: CritterActor = {
      def,
      group: actorGroup,
      caught: false,
      phase: rand() * Math.PI * 2,
      home: home.clone(),
    };
    if (shadow) actor.shadow = shadow;
    actors.push(actor);
  }

  return { group, actors };
}

export function updateCritters(actors: CritterActor[], time: number): void {
  for (const actor of actors) {
    if (actor.caught) {
      actor.group.visible = false;
      if (actor.shadow) actor.shadow.visible = false;
      continue;
    }
    actor.phase += 0.016;
    const t = time + actor.phase;
    if (actor.def.kind === "bug") {
      actor.group.position.x = actor.home.x + Math.sin(t * 1.3) * 0.8;
      actor.group.position.z = actor.home.z + Math.cos(t * 1.1) * 0.8;
      actor.group.position.y = actor.home.y + Math.sin(t * 2.2) * 0.15;
      const wings = actor.group.userData.wings as Mesh[] | undefined;
      if (wings) {
        const flap = Math.sin(t * 18) * 0.6;
        wings[0]!.rotation.z = flap;
        wings[1]!.rotation.z = -flap;
      }
      const glow = actor.group.userData.glow as Mesh | undefined;
      if (glow) {
        const mat = glow.material;
        if (!Array.isArray(mat) && "opacity" in mat) {
          mat.opacity = 0.45 + 0.4 * Math.abs(Math.sin(t * 4));
        }
      }
    } else {
      actor.group.position.x = actor.home.x + Math.sin(t * 0.9) * 0.9;
      actor.group.position.z = actor.home.z + Math.cos(t * 0.7) * 0.9;
      actor.group.rotation.y = Math.atan2(
        Math.cos(t * 0.9),
        -Math.sin(t * 0.7),
      );
      if (actor.shadow) {
        actor.shadow.position.x = actor.group.position.x;
        actor.shadow.position.z = actor.group.position.z;
      }
    }
  }
}

export function nearestBug(
  actors: CritterActor[],
  x: number,
  z: number,
  radius: number,
): CritterActor | null {
  let best: CritterActor | null = null;
  let bestD = radius;
  for (const actor of actors) {
    if (actor.caught || actor.def.kind !== "bug") continue;
    const d = Math.hypot(actor.group.position.x - x, actor.group.position.z - z);
    if (d < bestD) {
      best = actor;
      bestD = d;
    }
  }
  return best;
}

export function nearestFishShadow(
  actors: CritterActor[],
  x: number,
  z: number,
  radius: number,
): CritterActor | null {
  let best: CritterActor | null = null;
  let bestD = radius;
  for (const actor of actors) {
    if (actor.caught || actor.def.kind !== "fish") continue;
    const d = Math.hypot(actor.group.position.x - x, actor.group.position.z - z);
    if (d < bestD) {
      best = actor;
      bestD = d;
    }
  }
  return best;
}

export type CatchResult = { id: CritterId; def: CritterDef };
