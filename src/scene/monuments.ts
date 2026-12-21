import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { MONUMENTS, type MonumentDef, type MonumentId } from "../data/monuments";
import { SANCTUARY } from "./layout";
import { mergeMeshesByMaterial } from "./mergeStaticMeshes";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type MonumentActor = {
  def: MonumentDef;
  group: Group;
  emblem: Group;
  halo: Mesh;
};

function stoneStack(uniforms: RollingUniforms): Mesh {
  const rock = createToonStandard("#b8a890", uniforms, { roughness: 0.92 });
  const steps = [
    { y: 0.12, s: [1.6, 0.24, 1.6] as const },
    { y: 0.36, s: [1.25, 0.24, 1.25] as const },
    { y: 0.58, s: [0.95, 0.2, 0.95] as const },
  ];
  const parts: Mesh[] = [];
  for (const step of steps) {
    const mesh = new Mesh(new BoxGeometry(...step.s), rock.material);
    mesh.position.y = step.y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parts.push(mesh);
  }
  return (
    mergeMeshesByMaterial(parts, rock.material, rock.depth) ??
    parts[0] ??
    new Mesh(new BoxGeometry(1, 1, 1), rock.material)
  );
}

function emblemFor(id: MonumentId, accent: string, uniforms: RollingUniforms): Group {
  const g = new Group();
  g.position.y = 1.35;
  const mat = createToonStandard(accent, uniforms, { flatShading: false, roughness: 0.45 });
  const gold = createToonStandard("#e8c86a", uniforms, { flatShading: false, roughness: 0.4 });
  const cool = createToonStandard("#8ec8ea", uniforms, { flatShading: false, roughness: 0.4 });

  if (id === "argent") {
    const col = new Mesh(new CylinderGeometry(0.08, 0.1, 1.1, 8), gold.material);
    col.customDepthMaterial = gold.depth;
    const beam = new Mesh(new BoxGeometry(0.9, 0.08, 0.12), gold.material);
    beam.position.y = 0.15;
    const panL = new Mesh(new CylinderGeometry(0.22, 0.22, 0.05, 10), mat.material);
    panL.position.set(-0.4, 0.05, 0);
    const panR = panL.clone();
    panR.position.x = 0.4;
    g.add(col, beam, panL, panR);
  } else if (id === "geoprice") {
    const globe = new Mesh(new SphereGeometry(0.42, 14, 12), cool.material);
    globe.customDepthMaterial = cool.depth;
    const ring = new Mesh(new TorusGeometry(0.55, 0.04, 8, 24), mat.material);
    ring.rotation.x = Math.PI / 2.6;
    ring.customDepthMaterial = mat.depth;
    g.add(globe, ring);
  } else if (id === "git-thing") {
    const crystal = new Mesh(new OctahedronGeometry(0.45, 0), mat.material);
    crystal.customDepthMaterial = mat.depth;
    const trunk = new Mesh(new CylinderGeometry(0.05, 0.08, 0.7, 6), gold.material);
    trunk.position.y = -0.55;
    g.add(crystal, trunk);
  } else if (id === "vetolib") {
    const body = new Mesh(new SphereGeometry(0.32, 10, 8), mat.material);
    body.scale.set(1, 0.85, 1.1);
    const head = new Mesh(new SphereGeometry(0.2, 10, 8), mat.material);
    head.position.set(0.28, 0.15, 0.1);
    const heart = new Mesh(new SphereGeometry(0.12, 8, 6), gold.material);
    heart.position.set(-0.15, 0.05, 0.28);
    g.add(body, head, heart);
  } else {
    const prism = new Mesh(new OctahedronGeometry(0.48, 0), cool.material);
    prism.scale.set(0.7, 1.2, 0.7);
    prism.customDepthMaterial = cool.depth;
    const core = new Mesh(new SphereGeometry(0.16, 8, 6), mat.material);
    g.add(prism, core);
  }
  return g;
}

export function createSanctuary(uniforms: RollingUniforms): {
  group: Group;
  actors: MonumentActor[];
} {
  const group = new Group();
  group.name = "sanctuary";
  group.position.set(SANCTUARY.x, 0, SANCTUARY.z);

  const plaza = createToonStandard("#d5c4a0", uniforms, { roughness: 0.9 });
  const floor = new Mesh(new CylinderGeometry(5.2, 5.2, 0.12, 24), plaza.material);
  floor.position.y = 0.04;
  floor.receiveShadow = true;
  floor.customDepthMaterial = plaza.depth;
  group.add(floor);

  const actors: MonumentActor[] = [];
  MONUMENTS.forEach((def, i) => {
    const angle = (i / MONUMENTS.length) * Math.PI * 2 - Math.PI / 2;
    const r = 3.2;
    const stele = new Group();
    stele.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    stele.userData.monumentId = def.id;

    const base = stoneStack(uniforms);
    const emblem = emblemFor(def.id, def.accent, uniforms);
    const haloMat = createToonStandard(def.accent, uniforms, { flatShading: false });
    haloMat.material.transparent = true;
    haloMat.material.opacity = 0.0;
    haloMat.material.depthWrite = false;
    const halo = new Mesh(new SphereGeometry(0.9, 12, 10), haloMat.material);
    halo.position.y = 1.35;
    halo.scale.set(1, 1.2, 1);

    stele.add(base, emblem, halo);
    group.add(stele);
    actors.push({ def, group: stele, emblem, halo });
  });

  return { group, actors };
}

export function updateMonuments(
  actors: MonumentActor[],
  time: number,
  playerX: number,
  playerZ: number,
): MonumentDef | null {
  let nearest: MonumentDef | null = null;
  let best = 2.4;
  for (const actor of actors) {
    actor.emblem.rotation.y = time * 0.7;
    actor.emblem.position.y = 1.35 + Math.sin(time * 1.6 + actor.group.position.x) * 0.08;
    const worldX = SANCTUARY.x + actor.group.position.x;
    const worldZ = SANCTUARY.z + actor.group.position.z;
    const dist = Math.hypot(playerX - worldX, playerZ - worldZ);
    const mat = actor.halo.material;
    if (!Array.isArray(mat) && "opacity" in mat) {
      mat.opacity = dist < 3.2 ? 0.18 + (1 - dist / 3.2) * 0.25 : 0;
    }
    actor.halo.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
    if (dist < best) {
      best = dist;
      nearest = actor.def;
    }
  }
  return nearest;
}
