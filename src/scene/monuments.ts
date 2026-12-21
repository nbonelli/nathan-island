import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { MONUMENTS, type MonumentDef, type MonumentId } from "../data/monuments";
import { SANCTUARY } from "./layout";
import { mergeMeshesByMaterial } from "./mergeStaticMeshes";
import { createToonStandard } from "./materials";
import { createStoneTexture } from "./textures";
import type { RollingUniforms } from "./rollingWorld";

export type MonumentActor = {
  def: MonumentDef;
  group: Group;
  emblem: Group;
  halo: Mesh;
  particles: Mesh[];
};

function octagonStep(
  y: number,
  radius: number,
  height: number,
  material: ReturnType<typeof createToonStandard>,
): Mesh {
  const mesh = new Mesh(
    new CylinderGeometry(radius, radius * 1.05, height, 8),
    material.material,
  );
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.customDepthMaterial = material.depth;
  return mesh;
}

function stoneStack(uniforms: RollingUniforms): Group {
  const rock = createToonStandard("#b8a890", uniforms, { roughness: 0.92 });
  rock.material.map = createStoneTexture("#b8a890");
  rock.material.needsUpdate = true;
  const g = new Group();
  const rockParts = [
    octagonStep(0.1, 1.05, 0.2, rock),
    octagonStep(0.32, 0.85, 0.2, rock),
    octagonStep(0.52, 0.65, 0.18, rock),
  ];
  const rockMerged = mergeMeshesByMaterial(rockParts, rock.material, rock.depth);
  if (rockMerged) g.add(rockMerged);

  // Side columns / arches.
  const colMat = createToonStandard("#d0c2a4", uniforms, { roughness: 0.88 });
  const colParts: Mesh[] = [];
  for (const side of [-1, 1]) {
    const col = new Mesh(
      new CylinderGeometry(0.08, 0.1, 1.1, 8),
      colMat.material,
    );
    col.position.set(side * 0.55, 1.05, 0);
    col.castShadow = true;
    colParts.push(col);
  }
  const arch = new Mesh(
    new TorusGeometry(0.55, 0.06, 8, 16, Math.PI),
    colMat.material,
  );
  arch.position.set(0, 1.55, 0);
  arch.rotation.z = Math.PI;
  colParts.push(arch);
  const colMerged = mergeMeshesByMaterial(colParts, colMat.material, colMat.depth);
  if (colMerged) g.add(colMerged);

  // Engraved glowing stele plate.
  const plate = createToonStandard("#e8d9b0", uniforms, {
    flatShading: false,
    roughness: 0.55,
  });
  const stele = new Mesh(new BoxGeometry(0.55, 0.7, 0.1), plate.material);
  stele.position.set(0, 1.05, 0.35);
  stele.customDepthMaterial = plate.depth;
  g.add(stele);
  return g;
}

function balanceEmblem(accent: string, uniforms: RollingUniforms): Group {
  const g = new Group();
  const gold = createToonStandard("#e8c86a", uniforms, {
    flatShading: false,
    roughness: 0.4,
  });
  const mat = createToonStandard(accent, uniforms, {
    flatShading: false,
    roughness: 0.45,
  });
  // Republican columns (not a cross).
  for (const side of [-1, 1]) {
    const col = new Mesh(
      new CylinderGeometry(0.07, 0.09, 0.95, 10),
      gold.material,
    );
    col.position.set(side * 0.32, 0.1, 0);
    col.customDepthMaterial = gold.depth;
    g.add(col);
    const cap = new Mesh(new BoxGeometry(0.22, 0.06, 0.22), gold.material);
    cap.position.set(side * 0.32, 0.6, 0);
    g.add(cap);
  }
  const beam = new Mesh(new BoxGeometry(0.95, 0.07, 0.1), gold.material);
  beam.position.y = 0.22;
  g.add(beam);
  const panL = new Mesh(new CylinderGeometry(0.2, 0.22, 0.05, 12), mat.material);
  panL.position.set(-0.38, 0.05, 0);
  const panR = panL.clone();
  panR.position.x = 0.38;
  g.add(panL, panR);
  // Pediment triangle.
  const ped = new Mesh(new OctahedronGeometry(0.18, 0), gold.material);
  ped.position.y = 0.78;
  ped.scale.set(1.6, 0.55, 0.4);
  g.add(ped);
  return g;
}

function emblemFor(id: MonumentId, accent: string, uniforms: RollingUniforms): Group {
  const g = new Group();
  g.position.y = 1.85;
  const mat = createToonStandard(accent, uniforms, {
    flatShading: false,
    roughness: 0.42,
  });
  const gold = createToonStandard("#e8c86a", uniforms, {
    flatShading: false,
    roughness: 0.38,
  });
  const cool = createToonStandard("#8ec8ea", uniforms, {
    flatShading: false,
    roughness: 0.4,
  });

  if (id === "argent") {
    const bal = balanceEmblem(accent, uniforms);
    g.add(bal);
  } else if (id === "geoprice") {
    const globe = new Mesh(new SphereGeometry(0.38, 16, 14), cool.material);
    globe.customDepthMaterial = cool.depth;
    const ring = new Mesh(new TorusGeometry(0.52, 0.045, 8, 28), mat.material);
    ring.rotation.x = Math.PI / 2.5;
    const pin = new Mesh(new SphereGeometry(0.08, 8, 6), gold.material);
    pin.position.set(0.2, 0.25, 0.25);
    g.add(globe, ring, pin);
  } else if (id === "git-thing") {
    const crystal = new Mesh(new OctahedronGeometry(0.42, 0), mat.material);
    crystal.customDepthMaterial = mat.depth;
    const trunk = new Mesh(new CylinderGeometry(0.05, 0.08, 0.55, 6), gold.material);
    trunk.position.y = -0.55;
    const leaf = new Mesh(new SphereGeometry(0.16, 8, 6), mat.material);
    leaf.position.set(0.25, -0.2, 0);
    g.add(crystal, trunk, leaf);
  } else if (id === "vetolib") {
    const body = new Mesh(new SphereGeometry(0.3, 12, 10), mat.material);
    body.scale.set(1, 0.85, 1.15);
    const head = new Mesh(new SphereGeometry(0.18, 10, 8), mat.material);
    head.position.set(0.3, 0.12, 0.08);
    const heart = new Mesh(new SphereGeometry(0.11, 8, 6), gold.material);
    heart.position.set(-0.12, 0.05, 0.28);
    const bowl = new Mesh(
      new LatheGeometry(
        [new Vector2(0.02, 0), new Vector2(0.18, 0.05), new Vector2(0.16, 0.18)],
        10,
      ),
      gold.material,
    );
    bowl.position.set(-0.25, -0.25, 0.1);
    g.add(body, head, heart, bowl);
  } else if (id === "work") {
    // Fintech desk / mobile card stack.
    const desk = new Mesh(new BoxGeometry(0.7, 0.08, 0.4), gold.material);
    const phone = new Mesh(new BoxGeometry(0.22, 0.4, 0.05), cool.material);
    phone.position.set(0.15, 0.28, 0);
    const stamp = new Mesh(new CylinderGeometry(0.12, 0.12, 0.06, 12), mat.material);
    stamp.position.set(-0.18, 0.1, 0.05);
    const check = new Mesh(new BoxGeometry(0.28, 0.04, 0.18), mat.material);
    check.position.set(-0.15, 0.06, -0.05);
    g.add(desk, phone, stamp, check);
  } else {
    // Lichii — Vulkan prism.
    const prism = new Mesh(new OctahedronGeometry(0.45, 0), cool.material);
    prism.scale.set(0.7, 1.25, 0.7);
    prism.customDepthMaterial = cool.depth;
    const core = new Mesh(new SphereGeometry(0.14, 10, 8), mat.material);
    const ring = new Mesh(new TorusGeometry(0.4, 0.03, 6, 20), gold.material);
    ring.rotation.x = Math.PI / 2;
    g.add(prism, core, ring);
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
  const floor = new Mesh(
    new CylinderGeometry(5.6, 5.6, 0.14, 24),
    plaza.material,
  );
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  floor.customDepthMaterial = plaza.depth;
  group.add(floor);

  const actors: MonumentActor[] = [];
  MONUMENTS.forEach((def, i) => {
    const angle = (i / MONUMENTS.length) * Math.PI * 2 - Math.PI / 2;
    const r = 3.4;
    const stele = new Group();
    stele.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    stele.userData.monumentId = def.id;

    const base = stoneStack(uniforms);
    const emblem = emblemFor(def.id, def.accent, uniforms);
    const haloMat = createToonStandard(def.accent, uniforms, {
      flatShading: false,
      rim: false,
    });
    haloMat.material.transparent = true;
    haloMat.material.opacity = 0.0;
    haloMat.material.depthWrite = false;
    const halo = new Mesh(new SphereGeometry(1.05, 14, 12), haloMat.material);
    halo.position.y = 1.85;
    halo.scale.set(1, 1.2, 1);

    // Single soft spark per stele — keeps draw calls inside budget.
    const particles: Mesh[] = [];
    const sparkMat = createToonStandard(def.accent, uniforms, {
      flatShading: false,
      rim: false,
    });
    sparkMat.material.transparent = true;
    sparkMat.material.opacity = 0.65;
    sparkMat.material.depthWrite = false;
    const spark = new Mesh(new SphereGeometry(0.05, 5, 4), sparkMat.material);
    spark.position.set(0.4, 2.0, 0.2);
    particles.push(spark);
    stele.add(spark);

    stele.add(base, emblem, halo);
    group.add(stele);
    actors.push({ def, group: stele, emblem, halo, particles });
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
  let best = 2.5;
  for (const actor of actors) {
    actor.emblem.rotation.y = time * 0.65;
    actor.emblem.position.y =
      1.85 + Math.sin(time * 1.55 + actor.group.position.x) * 0.1;
    actor.particles.forEach((spark, i) => {
      spark.position.y =
        1.9 + Math.sin(time * 2.2 + i) * 0.25 + (i % 3) * 0.08;
      spark.position.x = Math.cos(time * 1.1 + i * 1.3) * 0.55;
      spark.position.z = Math.sin(time * 1.1 + i * 1.3) * 0.55;
    });
    const worldX = SANCTUARY.x + actor.group.position.x;
    const worldZ = SANCTUARY.z + actor.group.position.z;
    const dist = Math.hypot(playerX - worldX, playerZ - worldZ);
    const mat = actor.halo.material;
    if (!Array.isArray(mat) && "opacity" in mat) {
      mat.opacity = dist < 3.4 ? 0.16 + (1 - dist / 3.4) * 0.28 : 0;
    }
    actor.halo.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
    if (dist < best) {
      best = dist;
      nearest = actor.def;
    }
  }
  return nearest;
}
