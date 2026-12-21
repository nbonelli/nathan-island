import {
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Object3D,
  SphereGeometry,
  Vector3,
} from "three";
import { NPCS } from "../data/npcs";
import { BEACH_RADIUS, CULL_DISTANCE, ISLAND_RADIUS } from "./constants";
import { DOCK, HOME_PADS, POND, SANCTUARY } from "./layout";
import { createToonStandard } from "./materials";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";
import { mulberry32 } from "./rng";
import { createBarkTexture } from "./textures";

const dummy = new Object3D();

function occupy(x: number, z: number): boolean {
  if (Math.hypot(x, z) < 5.2) return true;
  if (Math.hypot(x - POND.x, z - POND.z) < POND.radius + 1.6) return true;
  if (Math.hypot(x - SANCTUARY.x, z - SANCTUARY.z) < 4.5) return true;
  if (Math.hypot(x - DOCK.x, z - DOCK.z) < 3.2) return true;
  for (const pad of Object.values(HOME_PADS)) {
    if (Math.hypot(pad.x - x, pad.z - z) < 2.8) return true;
  }
  return NPCS.some((npc) => Math.hypot(npc.position.x - x, npc.position.z - z) < 2.2);
}

type CullRecord = {
  matrices: Matrix4[];
  positions: Vector3[];
};

type Spot = { x: number; y: number; z: number; s: number; ry: number };

function fillInstances(mesh: InstancedMesh, spots: Spot[]): void {
  const matrices: Matrix4[] = [];
  const positions: Vector3[] = [];
  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, spot.y, spot.z);
    dummy.rotation.set(0, spot.ry, 0);
    dummy.scale.setScalar(spot.s);
    dummy.updateMatrix();
    const matrix = dummy.matrix.clone();
    mesh.setMatrixAt(i, matrix);
    matrices.push(matrix);
    positions.push(new Vector3(spot.x, spot.y, spot.z));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = mesh.userData.castShadow !== false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  mesh.userData.cull = { matrices, positions } satisfies CullRecord;
}

function softLeafMaterial(
  color: string,
  uniforms: RollingUniforms,
  underside: string,
): ReturnType<typeof createToonStandard> {
  const painted = createToonStandard(color, uniforms, {
    flatShading: false,
    roughness: 0.78,
  });
  // Re-apply with wind after createToonStandard's rolling pass.
  applyRollingWorld(painted.material, uniforms, {
    wind: true,
    cacheKey: `leaf-wind-${color}`,
  });
  applyRollingWorld(painted.depth, uniforms, {
    wind: true,
    cacheKey: `leaf-wind-depth-${color}`,
  });

  const prev = painted.material.onBeforeCompile;
  painted.material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
vec3 uLeafCool = vec3(${hexToVec3(underside)});`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
normal = normalize(mix(normal, vec3(0.0, 1.0, 0.0), 0.35));`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float top = clamp(dot(normalize(vNormal), vec3(0.0, 1.0, 0.0)) * 0.5 + 0.5, 0.0, 1.0);
diffuseColor.rgb = mix(uLeafCool, diffuseColor.rgb, 0.45 + top * 0.55);
`,
      );
  };
  painted.material.customProgramCacheKey = () => `leaf-paint-${color}`;
  painted.material.needsUpdate = true;
  return painted;
}

function hexToVec3(hex: string): string {
  const n = hex.replace("#", "");
  const r = Number.parseInt(n.slice(0, 2), 16) / 255;
  const g = Number.parseInt(n.slice(2, 4), 16) / 255;
  const b = Number.parseInt(n.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}`;
}

export type VegetationHandles = {
  group: Group;
  cullables: InstancedMesh[];
  fruitTrees: Array<{ x: number; z: number; fruit: "orange" | "apple" | "peach" }>;
  /** Trunk centers for solid collisions. */
  treeColliders: Array<{ x: number; z: number }>;
  rockColliders: Array<{ x: number; z: number; r: number }>;
};

export function createVegetation(uniforms: RollingUniforms): VegetationHandles {
  const group = new Group();
  group.name = "vegetation";
  const rand = mulberry32(0x51a7c0de);

  const trunkMat = createToonStandard("#8a5a32", uniforms);
  trunkMat.material.map = createBarkTexture("#8a5a32");
  trunkMat.material.needsUpdate = true;
  const forkMat = createToonStandard("#7a4e2c", uniforms);
  const palmTrunkMat = createToonStandard("#a87848", uniforms);
  palmTrunkMat.material.map = createBarkTexture("#a87848");
  palmTrunkMat.material.needsUpdate = true;
  const palmLeaf = softLeafMaterial("#4f9a3c", uniforms, "#2d6232");
  const rockMat = createToonStandard("#9a9080", uniforms, { roughness: 0.94 });
  const leafWarm = softLeafMaterial("#57a83e", uniforms, "#2f6e3a");
  const leafBright = softLeafMaterial("#6fbf45", uniforms, "#3a7a3c");
  const firLeaf = softLeafMaterial("#2f6e3a", uniforms, "#1f4a2c");
  const flowerA = createToonStandard("#f2c14e", uniforms);
  applyRollingWorld(flowerA.material, uniforms, { wind: true, cacheKey: "flower-a" });
  applyRollingWorld(flowerA.depth, uniforms, { wind: true, cacheKey: "flower-a-d" });
  const flowerB = createToonStandard("#f08aa0", uniforms);
  applyRollingWorld(flowerB.material, uniforms, { wind: true, cacheKey: "flower-b" });
  applyRollingWorld(flowerB.depth, uniforms, { wind: true, cacheKey: "flower-b-d" });
  const bush = softLeafMaterial("#4f9a3c", uniforms, "#2d6232");
  const grass = createToonStandard("#6aaa3a", uniforms);
  applyRollingWorld(grass.material, uniforms, { wind: true, cacheKey: "grass-w" });
  applyRollingWorld(grass.depth, uniforms, { wind: true, cacheKey: "grass-w-d" });
  const orange = createToonStandard("#f08a2c", uniforms, { flatShading: false });
  const apple = createToonStandard("#d94a4a", uniforms, { flatShading: false });
  const peach = createToonStandard("#f2a6b8", uniforms, { flatShading: false });

  type TreeSpec = {
    x: number;
    z: number;
    s: number;
    ry: number;
    kind: "broad" | "fir" | "palm";
    fruit?: "orange" | "apple" | "peach";
  };

  const trees: TreeSpec[] = [];
  const treeColliders: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 38; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 7 + rand() * (ISLAND_RADIUS - 9.5);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (occupy(x, z)) continue;
    const kind: "broad" | "fir" = rand() > 0.78 ? "fir" : "broad";
    const tree: TreeSpec = {
      x,
      z,
      s: 0.85 + rand() * 0.4,
      ry: rand() * Math.PI,
      kind,
    };
    if (kind === "broad" && rand() > 0.62) {
      const fruits = ["orange", "apple", "peach"] as const;
      tree.fruit = fruits[Math.floor(rand() * fruits.length)] ?? "orange";
    }
    trees.push(tree);
    treeColliders.push({ x, z });
  }

  // Curved beach palms / cocotiers along the sand ring.
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const r = ISLAND_RADIUS - 0.8 + rand() * 1.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - DOCK.x, z - DOCK.z) < 4) continue;
    if (r > BEACH_RADIUS - 0.5) continue;
    trees.push({
      x,
      z,
      s: 0.95 + rand() * 0.35,
      ry: a + Math.PI,
      kind: "palm",
    });
    treeColliders.push({ x, z });
  }

  const trunkSpots: Spot[] = [];
  const forkSpots: Spot[] = [];
  const crownSpots: Spot[] = [];
  const firSpots: Spot[] = [];
  const palmTrunkSpots: Spot[] = [];
  const palmLeafSpots: Spot[] = [];
  const fruitSpots: Array<Spot & { kind: "orange" | "apple" | "peach" }> = [];
  const fruitTrees: VegetationHandles["fruitTrees"] = [];

  const crownOffsets = [
    { x: 0, y: 1.7, z: 0, s: 1 },
    { x: 0.55, y: 1.45, z: 0.2, s: 0.72 },
    { x: -0.5, y: 1.5, z: -0.15, s: 0.7 },
    { x: 0.15, y: 1.55, z: -0.55, s: 0.68 },
    { x: -0.1, y: 2.05, z: 0.15, s: 0.62 },
    { x: 0.35, y: 1.85, z: 0.4, s: 0.55 },
  ];

  for (const tree of trees) {
    if (tree.kind === "palm") {
      // Curved trunk lean toward the sea.
      palmTrunkSpots.push({
        x: tree.x,
        y: 1.1 * tree.s,
        z: tree.z,
        s: tree.s,
        ry: tree.ry,
      });
      for (let L = 0; L < 6; L += 1) {
        const ang = tree.ry + (L / 6) * Math.PI * 2;
        palmLeafSpots.push({
          x: tree.x + Math.cos(ang) * 0.35 * tree.s,
          y: 2.15 * tree.s,
          z: tree.z + Math.sin(ang) * 0.35 * tree.s,
          s: tree.s * (0.85 + (L % 2) * 0.15),
          ry: ang,
        });
      }
      continue;
    }

    // Flared root trunk.
    trunkSpots.push({
      x: tree.x,
      y: 0.7 * tree.s,
      z: tree.z,
      s: tree.s,
      ry: tree.ry,
    });
    forkSpots.push({
      x: tree.x + Math.cos(tree.ry) * 0.12 * tree.s,
      y: 1.25 * tree.s,
      z: tree.z + Math.sin(tree.ry) * 0.12 * tree.s,
      s: tree.s * 0.72,
      ry: tree.ry + 0.4,
    });

    if (tree.kind === "fir") {
      for (let t = 0; t < 4; t += 1) {
        firSpots.push({
          x: tree.x,
          y: (1.05 + t * 0.5) * tree.s,
          z: tree.z,
          s: (1.2 - t * 0.2) * tree.s,
          ry: tree.ry,
        });
      }
    } else {
      for (const off of crownOffsets) {
        crownSpots.push({
          x: tree.x + off.x * tree.s,
          y: off.y * tree.s,
          z: tree.z + off.z * tree.s,
          s: off.s * tree.s,
          ry: tree.ry,
        });
      }
    }

    if (tree.fruit) {
      fruitTrees.push({ x: tree.x, z: tree.z, fruit: tree.fruit });
      for (let f = 0; f < 4; f += 1) {
        const ang = tree.ry + f * 1.7;
        fruitSpots.push({
          x: tree.x + Math.cos(ang) * 0.55 * tree.s,
          y: (1.45 + (f % 2) * 0.25) * tree.s,
          z: tree.z + Math.sin(ang) * 0.55 * tree.s,
          s: 0.55 * tree.s,
          ry: ang,
          kind: tree.fruit,
        });
      }
    }
  }

  const trunks = new InstancedMesh(
    new CylinderGeometry(0.11, 0.28, 1.35, 8),
    trunkMat.material,
    Math.max(trunkSpots.length, 1),
  );
  trunks.customDepthMaterial = trunkMat.depth;
  fillInstances(trunks, trunkSpots);

  const forks = new InstancedMesh(
    new CylinderGeometry(0.07, 0.12, 0.7, 6),
    forkMat.material,
    Math.max(forkSpots.length, 1),
  );
  forks.customDepthMaterial = forkMat.depth;
  fillInstances(forks, forkSpots);

  const crowns = new InstancedMesh(
    new SphereGeometry(0.78, 8, 7),
    leafWarm.material,
    Math.max(crownSpots.length, 1),
  );
  crowns.customDepthMaterial = leafWarm.depth;
  fillInstances(crowns, crownSpots);

  const crownsHi = new InstancedMesh(
    new SphereGeometry(0.62, 8, 7),
    leafBright.material,
    Math.max(Math.ceil(crownSpots.length * 0.35), 1),
  );
  crownsHi.customDepthMaterial = leafBright.depth;
  fillInstances(
    crownsHi,
    crownSpots.filter((_, i) => i % 3 === 0).map((s) => ({ ...s, y: s.y + 0.15 })),
  );

  const firs = new InstancedMesh(
    new ConeGeometry(0.85, 1.15, 7),
    firLeaf.material,
    Math.max(firSpots.length, 1),
  );
  firs.customDepthMaterial = firLeaf.depth;
  fillInstances(firs, firSpots);

  const orangeMesh = new InstancedMesh(
    new SphereGeometry(0.14, 6, 5),
    orange.material,
    Math.max(fruitSpots.filter((f) => f.kind === "orange").length, 1),
  );
  orangeMesh.customDepthMaterial = orange.depth;
  orangeMesh.userData.castShadow = false;
  fillInstances(
    orangeMesh,
    fruitSpots.filter((f) => f.kind === "orange"),
  );

  const appleMesh = new InstancedMesh(
    new SphereGeometry(0.14, 6, 5),
    apple.material,
    Math.max(fruitSpots.filter((f) => f.kind === "apple").length, 1),
  );
  appleMesh.customDepthMaterial = apple.depth;
  appleMesh.userData.castShadow = false;
  fillInstances(
    appleMesh,
    fruitSpots.filter((f) => f.kind === "apple"),
  );

  const peachMesh = new InstancedMesh(
    new SphereGeometry(0.14, 6, 5),
    peach.material,
    Math.max(fruitSpots.filter((f) => f.kind === "peach").length, 1),
  );
  peachMesh.customDepthMaterial = peach.depth;
  peachMesh.userData.castShadow = false;
  fillInstances(
    peachMesh,
    fruitSpots.filter((f) => f.kind === "peach"),
  );

  const flowerSpots: Spot[] = [];
  for (let i = 0; i < 48; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 5.6 + rand() * 14;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (occupy(x, z)) continue;
    flowerSpots.push({ x, y: 0.16, z, s: 0.7 + rand() * 0.5, ry: rand() * 6 });
  }

  const flowersYellow = new InstancedMesh(
    new SphereGeometry(0.12, 6, 5),
    flowerA.material,
    Math.max(Math.ceil(flowerSpots.length / 2), 1),
  );
  flowersYellow.customDepthMaterial = flowerA.depth;
  flowersYellow.userData.castShadow = false;
  fillInstances(
    flowersYellow,
    flowerSpots.filter((_, i) => i % 2 === 0),
  );

  const flowersPink = new InstancedMesh(
    new SphereGeometry(0.12, 6, 5),
    flowerB.material,
    Math.max(Math.floor(flowerSpots.length / 2), 1),
  );
  flowersPink.customDepthMaterial = flowerB.depth;
  flowersPink.userData.castShadow = false;
  fillInstances(
    flowersPink,
    flowerSpots.filter((_, i) => i % 2 === 1),
  );

  const bushSpots: Spot[] = [];
  for (let i = 0; i < 28; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 6 + rand() * 13;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (occupy(x, z)) continue;
    bushSpots.push({ x, y: 0.35, z, s: 0.7 + rand() * 0.5, ry: rand() * 6 });
  }
  const bushes = new InstancedMesh(
    new SphereGeometry(0.55, 7, 6),
    bush.material,
    Math.max(bushSpots.length, 1),
  );
  bushes.customDepthMaterial = bush.depth;
  fillInstances(bushes, bushSpots);

  const grassSpots: Spot[] = [];
  for (let i = 0; i < 50; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 5.2 + rand() * 15.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x, z) < 4.6) continue;
    grassSpots.push({ x, y: 0.12, z, s: 0.7 + rand() * 0.6, ry: rand() * 6 });
  }
  const grassMesh = new InstancedMesh(
    new ConeGeometry(0.08, 0.28, 4),
    grass.material,
    Math.max(grassSpots.length, 1),
  );
  grassMesh.customDepthMaterial = grass.depth;
  grassMesh.userData.castShadow = false;
  fillInstances(grassMesh, grassSpots);

  const palmTrunks = new InstancedMesh(
    new CylinderGeometry(0.09, 0.16, 2.2, 7),
    palmTrunkMat.material,
    Math.max(palmTrunkSpots.length, 1),
  );
  palmTrunks.customDepthMaterial = palmTrunkMat.depth;
  fillInstances(palmTrunks, palmTrunkSpots);

  const palmLeaves = new InstancedMesh(
    new ConeGeometry(0.55, 1.1, 5),
    palmLeaf.material,
    Math.max(palmLeafSpots.length, 1),
  );
  palmLeaves.customDepthMaterial = palmLeaf.depth;
  // Tip leaves outward: rotate cones roughly horizontal via instance ry only.
  fillInstances(
    palmLeaves,
    palmLeafSpots.map((s) => ({ ...s, y: s.y - 0.15 })),
  );

  const rockColliders: Array<{ x: number; z: number; r: number }> = [];
  const rockSpots: Spot[] = [];
  for (let i = 0; i < 16; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = ISLAND_RADIUS - 1.2 + rand() * 2.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - DOCK.x, z - DOCK.z) < 3.5) continue;
    const s = 0.55 + rand() * 0.55;
    rockSpots.push({ x, y: 0.22 * s, z, s, ry: rand() * 6 });
    rockColliders.push({ x, z, r: 0.45 * s });
  }
  const rocks = new InstancedMesh(
    new SphereGeometry(0.45, 7, 6),
    rockMat.material,
    Math.max(rockSpots.length, 1),
  );
  rocks.customDepthMaterial = rockMat.depth;
  fillInstances(rocks, rockSpots);

  const cullables = [
    trunks,
    forks,
    crowns,
    crownsHi,
    firs,
    palmTrunks,
    palmLeaves,
    rocks,
    orangeMesh,
    appleMesh,
    peachMesh,
    flowersYellow,
    flowersPink,
    bushes,
    grassMesh,
  ];
  group.add(...cullables);
  return { group, cullables, fruitTrees, treeColliders, rockColliders };
}

const hidden = new Matrix4().makeScale(0, 0, 0);

export function updateDistanceCulling(
  meshes: InstancedMesh[],
  playerX: number,
  playerZ: number,
): void {
  for (const mesh of meshes) {
    const record = mesh.userData.cull as CullRecord | undefined;
    if (!record) continue;
    let visibleCount = 0;
    for (let i = 0; i < record.positions.length; i += 1) {
      const pos = record.positions[i];
      const matrix = record.matrices[i];
      if (!pos || !matrix) continue;
      const dist = Math.hypot(pos.x - playerX, pos.z - playerZ);
      if (dist > CULL_DISTANCE) {
        mesh.setMatrixAt(i, hidden);
      } else {
        mesh.setMatrixAt(i, matrix);
        visibleCount += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = visibleCount > 0;
  }
}
