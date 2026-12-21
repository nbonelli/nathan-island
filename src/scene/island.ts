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
  const painted = createToonStandard("#6fad3f", uniforms, { roughness: 0.92 });
  const prev = painted.material.onBeforeCompile;
  painted.material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
varying vec2 vGrassXZ;`,
    ).replace(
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
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec2 cell = floor(vGrassXZ * 2.4);
float h = grassHash(cell);
float blade = step(0.72, grassHash(vGrassXZ * 7.3));
float clover = step(0.93, h);
vec3 warm = vec3(0.55, 0.78, 0.32);
vec3 cool = vec3(0.32, 0.58, 0.28);
diffuseColor.rgb = mix(cool, warm, h * 0.55 + 0.2);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.72, 0.28), blade * 0.25);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.72, 0.38), clover * 0.35);
`,
      );
  };
  painted.material.customProgramCacheKey = () => "rolling-grass-v1";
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
  const dirt = createToonStandard("#c4a06a", uniforms, { roughness: 0.94 });
  const stone = createToonStandard("#d2c2a0", uniforms, { roughness: 0.9 });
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
  const wood = createToonStandard("#b88955", uniforms, { roughness: 0.88 });
  const dark = createToonStandard("#8a6238", uniforms, { roughness: 0.9 });

  const plank = new Mesh(new BoxGeometry(2.4, 0.12, 4.2), wood.material);
  plank.position.y = 0.08;
  plank.receiveShadow = true;
  plank.castShadow = true;
  plank.customDepthMaterial = wood.depth;

  const darkParts: Mesh[] = [];
  for (let i = 0; i < 3; i += 1) {
    const post = new Mesh(new CylinderGeometry(0.08, 0.1, 0.7, 6), dark.material);
    post.position.set(-0.9 + i * 0.9, -0.15, 1.7);
    post.castShadow = true;
    darkParts.push(post);
  }

  const rail = new Mesh(new BoxGeometry(2.2, 0.08, 0.08), dark.material);
  rail.position.set(0, 0.42, 1.9);
  darkParts.push(rail);

  const darkMerged = mergeMeshesByMaterial(darkParts, dark.material, dark.depth);
  group.add(plank);
  if (darkMerged) group.add(darkMerged);
  return group;
}

export function createIsland(uniforms: RollingUniforms): IslandHandles {
  const group = new Group();
  group.name = "island";

  const grass = createGrassMaterial(uniforms);
  const dirt = createToonStandard("#c4a06a", uniforms, { roughness: 0.95 });
  const sand = createToonStandard("#e6d3a3", uniforms, { roughness: 0.9 });
  const wetSand = createToonStandard("#d4c08a", uniforms, { roughness: 0.78 });
  const plaza = createToonStandard("#d9c39a", uniforms, { roughness: 0.88 });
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
        Math.sin(x * 0.18) * Math.cos(z * 0.15) * 0.38 +
        Math.sin((x + z) * 0.11) * 0.22;
      const flatten = Math.min(1, r / 6);
      // Flatten pond bowl.
      const pondDist = Math.hypot(x - POND.x, z - POND.z);
      const bowl = pondDist < POND.radius + 1.2 ? -0.18 * (1 - pondDist / (POND.radius + 1.2)) : 0;
      pos.setY(i, hill * flatten * (1 - r / ISLAND_RADIUS) + bowl);
    }
    pos.needsUpdate = true;
    groundGeo.computeVertexNormals();
  }

  const ground = new Mesh(groundGeo, grass.material);
  paintRolling(ground, grass.material, grass.depth);
  ground.receiveShadow = true;
  ground.castShadow = false;
  ground.name = "ground";

  const cliff = new Mesh(
    new CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.6, 1.6, 48, 1, true),
    dirt.material,
  );
  paintRolling(cliff, dirt.material, dirt.depth);
  cliff.position.y = -0.8;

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
