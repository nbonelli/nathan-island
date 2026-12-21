import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
  Vector3,
} from "three";
import { BEACH_RADIUS, ISLAND_RADIUS, WATER_RADIUS } from "./constants";
import {
  DOCK,
  PATH_EDGES,
  PATH_NODES,
  POND,
  PLAZA,
} from "./layout";
import { mergeMeshesByMaterial } from "./mergeStaticMeshes";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";
import { createSkyDome, type SkyHandles } from "./sky";
import { createPathTexture, createSandTexture, createWoodTexture } from "./textures";
import { createOcean, createPond, type WaterHandles } from "./water";

export type IslandHandles = {
  group: Group;
  ground: Mesh;
  water: Mesh;
  pond: Mesh;
  sky: SkyHandles;
  oceanWater: WaterHandles;
  pondWater: WaterHandles;
  timeUniforms: Array<{ value: number }>;
};

function paintRolling(
  mesh: Mesh,
  material: MeshStandardMaterial,
  depth: Mesh["customDepthMaterial"],
): void {
  mesh.material = material;
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
}

function createGrassMaterial(
  uniforms: RollingUniforms,
): ReturnType<typeof createToonStandard> {
  const painted = createToonStandard("#6bc848", uniforms, {
    roughness: 0.92,
    rim: false,
    cacheKey: "grass-base",
  });
  const prev = painted.material.onBeforeCompile.bind(painted.material);
  const prevKey = painted.material.customProgramCacheKey?.bind(painted.material);
  painted.material.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    if (shader.fragmentShader.includes("grassFbm")) return;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vGrassXZ;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vGrassXZ = position.xz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vGrassXZ;
float grassHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
float grassNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = grassHash(i);
  float b = grassHash(i + vec2(1.0, 0.0));
  float c = grassHash(i + vec2(0.0, 1.0));
  float d = grassHash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}
float grassFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * grassNoise(p);
    p = p * 2.07 + vec2(1.7, 3.1);
    a *= 0.5;
  }
  return v;
}
// Soft ACNH rounded-triangle grass motif
float acnhTrianglePattern(vec2 p) {
  vec2 cell = fract(p * 0.65) - 0.5;
  float d = max(abs(cell.x) * 1.12 + cell.y * 0.65, -cell.y);
  return 1.0 - smoothstep(0.13, 0.24, d);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
// Linear RGB values for authentic ACNH spring emerald grass (#5ab83c -> #6bc848 -> #7ad654)
float n = grassFbm(vGrassXZ * 0.45);
float micro = grassFbm(vGrassXZ * 2.2 + 5.0);
float tri = acnhTrianglePattern(vGrassXZ);
vec3 deepEmerald = vec3(0.095, 0.460, 0.042);
vec3 midEmerald  = vec3(0.148, 0.590, 0.064);
vec3 sunlitLeaf  = vec3(0.210, 0.690, 0.090);
vec3 triTint     = vec3(0.115, 0.510, 0.050);
diffuseColor.rgb = mix(deepEmerald, midEmerald, smoothstep(0.22, 0.78, n));
diffuseColor.rgb = mix(diffuseColor.rgb, sunlitLeaf, micro * 0.26);
diffuseColor.rgb = mix(diffuseColor.rgb, triTint, tri * 0.24);
`,
      );
  };
  painted.material.customProgramCacheKey = () =>
    `${prevKey?.() ?? ""}|grass-acnh-emerald-v4`;
  painted.material.needsUpdate = true;
  return painted;
}

function pathRibbonPart(
  a: { x: number; z: number },
  b: { x: number; z: number },
  width: number,
): Mesh | null {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return null;
  const mesh = new Mesh(new BoxGeometry(width, 0.05, len));
  mesh.position.set((a.x + b.x) / 2, 0.028, (a.z + b.z) / 2);
  mesh.rotation.y = Math.atan2(dx, dz);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

function addMergedPathRibbons(
  group: Group,
  uniforms: RollingUniforms,
  width: number,
): void {
  const dirt = createToonStandard("#e6d1a0", uniforms, { roughness: 0.92, rim: false });
  const stone = createToonStandard("#ead8ab", uniforms, { roughness: 0.88, rim: false });
  const dirtParts: Mesh[] = [];
  const stoneParts: Mesh[] = [];

  for (const [ia, ib] of PATH_EDGES) {
    const a = PATH_NODES[ia];
    const b = PATH_NODES[ib];
    if (!a || !b) continue;
    const part = pathRibbonPart(a, b, width);
    if (!part) continue;
    if (Math.hypot(a.x, a.z) < 6) {
      stoneParts.push(part);
    } else {
      dirtParts.push(part);
    }
  }

  const dirtMerged = mergeMeshesByMaterial(dirtParts, dirt.material, dirt.depth);
  if (dirtMerged) group.add(dirtMerged);
  const stoneMerged = mergeMeshesByMaterial(
    stoneParts,
    stone.material,
    stone.depth,
  );
  if (stoneMerged) group.add(stoneMerged);
}

function createDock(uniforms: RollingUniforms): Group {
  const group = new Group();
  group.position.set(DOCK.x, 0, DOCK.z);
  group.name = "marine-dock";
  const wood = createToonStandard("#ffffff", uniforms, { roughness: 0.84, cacheKey: "dock-wood-tex" });
  wood.material.map = createWoodTexture("#b88852", 2, 1);
  wood.material.needsUpdate = true;
  const dark = createToonStandard("#ffffff", uniforms, { roughness: 0.88, cacheKey: "dock-dark-tex" });
  dark.material.map = createWoodTexture("#7c5632", 1, 2);
  dark.material.needsUpdate = true;
  const rope = createToonStandard("#d8c49a", uniforms, { roughness: 0.92 });

  const woodParts: Mesh[] = [];
  // Deck planks running out over the sea.
  for (let i = 0; i < 8; i += 1) {
    const plank = new Mesh(new BoxGeometry(2.55, 0.1, 0.48), wood.material);
    plank.position.set(0, 0.1, 0.2 + i * 0.52);
    plank.receiveShadow = true;
    plank.castShadow = true;
    woodParts.push(plank);
  }
  // Side stringers.
  const leftBeam = new Mesh(new BoxGeometry(0.14, 0.18, 4.4), dark.material);
  leftBeam.position.set(-1.2, 0.02, 2.0);
  const rightBeam = leftBeam.clone();
  rightBeam.position.x = 1.2;
  woodParts.push(leftBeam, rightBeam);

  const darkParts: Mesh[] = [];
  for (let i = 0; i < 4; i += 1) {
    const post = new Mesh(
      new CylinderGeometry(0.09, 0.12, 1.05, 8),
      dark.material,
    );
    post.position.set(-1.05 + (i % 2) * 2.1, -0.28, 0.6 + Math.floor(i / 2) * 2.6);
    post.castShadow = true;
    darkParts.push(post);
  }
  const railL = new Mesh(new BoxGeometry(0.08, 0.08, 3.6), dark.material);
  railL.position.set(-1.05, 0.48, 2.0);
  const railR = railL.clone();
  railR.position.x = 1.05;
  darkParts.push(railL, railR);

  // Cleats + rope accents.
  for (let i = 0; i < 2; i += 1) {
    const cleat = new Mesh(new BoxGeometry(0.28, 0.1, 0.1), dark.material);
    cleat.position.set(-0.7 + i * 1.4, 0.18, 3.85);
    darkParts.push(cleat);
    const coil = new Mesh(new CylinderGeometry(0.1, 0.1, 0.08, 8), rope.material);
    coil.position.set(-0.7 + i * 1.4, 0.22, 3.55);
    woodParts.push(coil);
  }

  const woodMerged = mergeMeshesByMaterial(woodParts, wood.material, wood.depth);
  const darkMerged = mergeMeshesByMaterial(darkParts, dark.material, dark.depth);
  if (woodMerged) group.add(woodMerged);
  if (darkMerged) group.add(darkMerged);
  return group;
}

export function createIsland(uniforms: RollingUniforms): IslandHandles {
  const group = new Group();
  group.name = "island";

  const grass = createGrassMaterial(uniforms);
  const dirt = createToonStandard("#c4a06a", uniforms, { roughness: 0.95 });
  const sand = createToonStandard("#ffffff", uniforms, {
    roughness: 0.88,
    rim: false,
  });
  const wetSand = createToonStandard("#dec480", uniforms, {
    roughness: 0.76,
    rim: false,
  });
  const plaza = createToonStandard("#ffffff", uniforms, { roughness: 0.9, rim: false, cacheKey: "plaza-path-tex" });
  plaza.material.map = createPathTexture("#e9d5a3", 4, 4);
  plaza.material.needsUpdate = true;
  sand.material.map = createSandTexture("#f4e0a0", 12, 12);
  sand.material.needsUpdate = true;
  const pondRing = createToonStandard("#cbb48a", uniforms, { roughness: 0.9 });

  const groundGeo = new CircleGeometry(ISLAND_RADIUS, 72);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const hill =
        (Math.sin(x * 0.16) * Math.cos(z * 0.14) * 0.5 + 0.5) * 0.24 +
        (Math.sin((x + z) * 0.10) * 0.5 + 0.5) * 0.12;
      const flatten = Math.min(1, Math.max(0, (r - 5.0) / 6.0));
      const pondDist = Math.hypot(x - POND.x, z - POND.z);
      const bowl = pondDist < POND.radius + 1.2 ? -0.22 * (1 - pondDist / (POND.radius + 1.2)) : 0;
      pos.setY(i, 0.015 + hill * flatten * (1 - r / ISLAND_RADIUS) + bowl);
    }
    pos.needsUpdate = true;
    groundGeo.computeVertexNormals();
  }

  const ground = new Mesh(groundGeo, grass.material);
  paintRolling(ground, grass.material, grass.depth);
  ground.receiveShadow = true;
  ground.castShadow = false;
  ground.name = "ground";

  // Closed low skirt — open tall cylinders caused vertical horizon bands.
  const cliff = new Mesh(
    new CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.35, 0.85, 48, 1, true),
    dirt.material,
  );
  paintRolling(cliff, dirt.material, dirt.depth);
  cliff.position.y = -0.44;
  cliff.castShadow = false;

  const beachGeo = new RingGeometry(ISLAND_RADIUS - 0.15, BEACH_RADIUS, 72);
  beachGeo.rotateX(-Math.PI / 2);
  const beach = new Mesh(beachGeo, sand.material);
  paintRolling(beach, sand.material, sand.depth);
  beach.position.y = -0.04;
  beach.receiveShadow = true;
  beach.castShadow = false;
  beach.name = "beach";

  const wetGeo = new RingGeometry(ISLAND_RADIUS - 0.05, ISLAND_RADIUS + 1.1, 64);
  wetGeo.rotateX(-Math.PI / 2);
  const wet = new Mesh(wetGeo, wetSand.material);
  paintRolling(wet, wetSand.material, wetSand.depth);
  wet.position.y = -0.035;
  wet.receiveShadow = true;
  wet.castShadow = false;

  const oceanWater = createOcean(uniforms, WATER_RADIUS);
  const pondWater = createPond(uniforms, POND.x, POND.z, POND.radius);

  const pondBank = new Mesh(
    new RingGeometry(POND.radius - 0.05, POND.radius + 0.85, 40),
    pondRing.material,
  );
  pondBank.rotation.x = -Math.PI / 2;
  pondBank.position.set(POND.x, 0.02, POND.z);
  pondBank.receiveShadow = true;
  pondBank.customDepthMaterial = pondRing.depth;

  const plazaMesh = new Mesh(new CircleGeometry(4.2, 32), plaza.material);
  plazaMesh.rotation.x = -Math.PI / 2;
  plazaMesh.position.set(PLAZA.x, 0.03, PLAZA.z);
  plazaMesh.receiveShadow = true;
  plazaMesh.customDepthMaterial = plaza.depth;

  const sky = createSkyDome();

  addMergedPathRibbons(group, uniforms, 1.15);

  const stone = createToonStandard("#d8c9a6", uniforms, { roughness: 0.86 });
  const plazaStones: Mesh[] = [];
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const s = new Mesh(new CylinderGeometry(0.28, 0.32, 0.08, 6), stone.material);
    s.position.set(Math.cos(a) * 4.6, 0.04, Math.sin(a) * 4.6);
    s.receiveShadow = true;
    plazaStones.push(s);
  }
  const stonesMerged = mergeMeshesByMaterial(
    plazaStones,
    stone.material,
    stone.depth,
  );
  if (stonesMerged) group.add(stonesMerged);

  const dock = createDock(uniforms);

  group.add(
    oceanWater.mesh,
    cliff,
    beach,
    wet,
    ground,
    pondBank,
    pondWater.mesh,
    plazaMesh,
    dock,
    sky.mesh,
  );

  return {
    group,
    ground,
    water: oceanWater.mesh,
    pond: pondWater.mesh,
    sky,
    oceanWater,
    pondWater,
    timeUniforms: [
      sky.uniforms.uTime,
      oceanWater.uniforms.uTime,
      pondWater.uniforms.uTime,
    ],
  };
}

export function sampleGroundY(_x: number, _z: number): number {
  return 0;
}

export function nearestPathPoint(x: number, z: number): Vector3 {
  let best = new Vector3(x, 0, z);
  let bestD = Infinity;
  for (const node of PATH_NODES) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d < bestD) {
      bestD = d;
      best.set(node.x, 0, node.z);
    }
  }
  return best;
}
