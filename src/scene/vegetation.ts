import {
  BoxGeometry,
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
import { CULL_DISTANCE, ISLAND_RADIUS } from "./constants";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";
import { mulberry32 } from "./rng";

const dummy = new Object3D();

function occupy(x: number, z: number): boolean {
  if (Math.hypot(x, z) < 5.4) return true;
  return NPCS.some((npc) => Math.hypot(npc.position.x - x, npc.position.z - z) < 2.2);
}

type CullRecord = {
  matrices: Matrix4[];
  positions: Vector3[];
};

function fillInstances(
  mesh: InstancedMesh,
  spots: Array<{ x: number; y: number; z: number; s: number; ry: number }>,
): void {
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
  const record: CullRecord = { matrices, positions };
  mesh.userData.cull = record;
}

export type VegetationHandles = {
  group: Group;
  cullables: InstancedMesh[];
};

export function createVegetation(uniforms: RollingUniforms): VegetationHandles {
  const group = new Group();
  group.name = "vegetation";
  const rand = mulberry32(0x51a7c0de);

  const trunk = createToonStandard("#8a5a32", uniforms);
  const leaf = createToonStandard("#4f9a3c", uniforms);
  const flowerA = createToonStandard("#f2c14e", uniforms);
  const flowerB = createToonStandard("#f08aa0", uniforms);
  const grass = createToonStandard("#6aaa3a", uniforms);
  const fence = createToonStandard("#c9a36a", uniforms);

  const treeSpots: Array<{ x: number; y: number; z: number; s: number; ry: number }> = [];
  for (let i = 0; i < 46; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 7 + rand() * (ISLAND_RADIUS - 9);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (occupy(x, z)) continue;
    treeSpots.push({ x, y: 0, z, s: 0.85 + rand() * 0.45, ry: rand() * Math.PI });
  }

  const trunks = new InstancedMesh(
    new CylinderGeometry(0.16, 0.22, 1.15, 6),
    trunk.material,
    treeSpots.length,
  );
  trunks.customDepthMaterial = trunk.depth;
  fillInstances(
    trunks,
    treeSpots.map((s) => ({ ...s, y: 0.58 * s.s })),
  );

  const crowns = new InstancedMesh(
    new SphereGeometry(0.95, 7, 6),
    leaf.material,
    treeSpots.length,
  );
  crowns.customDepthMaterial = leaf.depth;
  fillInstances(
    crowns,
    treeSpots.map((s) => ({ ...s, y: 1.55 * s.s })),
  );

  const flowerSpots: typeof treeSpots = [];
  for (let i = 0; i < 70; i += 1) {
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
    Math.ceil(flowerSpots.length / 2),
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
    Math.floor(flowerSpots.length / 2),
  );
  flowersPink.customDepthMaterial = flowerB.depth;
  flowersPink.userData.castShadow = false;
  fillInstances(
    flowersPink,
    flowerSpots.filter((_, i) => i % 2 === 1),
  );

  const grassSpots: typeof treeSpots = [];
  for (let i = 0; i < 90; i += 1) {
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
    grassSpots.length,
  );
  grassMesh.customDepthMaterial = grass.depth;
  grassMesh.userData.castShadow = false;
  fillInstances(grassMesh, grassSpots);

  const fenceSpots: typeof treeSpots = [];
  const posts = 28;
  for (let i = 0; i < posts; i += 1) {
    const a = (i / posts) * Math.PI * 2;
    fenceSpots.push({
      x: Math.cos(a) * 5.35,
      y: 0.38,
      z: Math.sin(a) * 5.35,
      s: 1,
      ry: a,
    });
  }
  const fenceMesh = new InstancedMesh(
    new BoxGeometry(0.12, 0.76, 0.12),
    fence.material,
    fenceSpots.length,
  );
  fenceMesh.customDepthMaterial = fence.depth;
  fenceMesh.userData.castShadow = false;
  fillInstances(fenceMesh, fenceSpots);

  const cullables = [
    trunks,
    crowns,
    flowersYellow,
    flowersPink,
    grassMesh,
    fenceMesh,
  ];
  group.add(...cullables);
  return { group, cullables };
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
