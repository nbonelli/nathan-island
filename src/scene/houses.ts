import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
  SphereGeometry,
} from "three";
import type { NpcDefinition } from "../data/npcs";
import { HOME_PADS } from "./layout";
import { mergeMeshesByMaterial } from "./mergeStaticMeshes";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

const THEME: Record<
  string,
  { wall: string; roof: string; trim: string; accent: string; garden: string }
> = {
  nathan: {
    wall: "#f0e2c4",
    roof: "#3d7ea6",
    trim: "#e8b86d",
    accent: "#5a8f3a",
    garden: "#6aaa3a",
  },
  argent: {
    wall: "#f7e8d4",
    roof: "#c45c3e",
    trim: "#d9784a",
    accent: "#d4a84a",
    garden: "#c4a06a",
  },
  "git-thing": {
    wall: "#e8f0d8",
    roof: "#4f7a3a",
    trim: "#6b8f3c",
    accent: "#8a5a32",
    garden: "#57a83e",
  },
  geoprice: {
    wall: "#e4f2f8",
    roof: "#2f7eae",
    trim: "#3d9ad1",
    accent: "#f2c14e",
    garden: "#7cb342",
  },
  vetolib: {
    wall: "#f8e8ee",
    roof: "#b85a78",
    trim: "#d46a8a",
    accent: "#f0a0b0",
    garden: "#f08aa0",
  },
  lichii: {
    wall: "#f0e0d8",
    roof: "#8e3a3a",
    trim: "#c94b4b",
    accent: "#5a3b28",
    garden: "#8a5a32",
  },
};

function smokePuff(uniforms: RollingUniforms, y: number): Mesh {
  const smoke = createToonStandard("#f5f0e6", uniforms, {
    flatShading: false,
    roughness: 1,
  });
  smoke.material.transparent = true;
  smoke.material.opacity = 0.45;
  smoke.material.depthWrite = false;
  const mesh = new Mesh(new SphereGeometry(0.16, 6, 5), smoke.material);
  mesh.position.set(0.15, y, 0);
  mesh.castShadow = false;
  return mesh;
}

function pushMerged(
  group: Group,
  parts: Mesh[],
  material: MeshStandardMaterial,
  depth: MeshDepthMaterial,
): void {
  if (parts.length === 0) return;
  const merged = mergeMeshesByMaterial(parts, material, depth);
  if (merged) group.add(merged);
}

export function createHouse(
  npc: NpcDefinition,
  uniforms: RollingUniforms,
): Group {
  const theme = THEME[npc.id] ?? THEME.nathan!;
  const pad = HOME_PADS[npc.id] ?? npc.position;
  const group = new Group();
  group.position.set(pad.x, 0, pad.z);
  group.name = `house-${npc.id}`;

  const wall = createToonStandard(theme.wall, uniforms);
  const roof = createToonStandard(theme.roof, uniforms);
  const trim = createToonStandard(theme.trim, uniforms);
  const accent = createToonStandard(theme.accent, uniforms);
  const wood = createToonStandard("#8a6238", uniforms);
  const glass = createToonStandard("#ffe9a8", uniforms, {
    flatShading: false,
    roughness: 0.35,
  });
  const garden = createToonStandard(theme.garden, uniforms);

  const wallParts: Mesh[] = [];
  const roofParts: Mesh[] = [];
  const trimParts: Mesh[] = [];
  const accentParts: Mesh[] = [];
  const woodParts: Mesh[] = [];
  const glassParts: Mesh[] = [];
  const gardenParts: Mesh[] = [];

  const base = new Mesh(new BoxGeometry(2.6, 1.55, 2.2), wall.material);
  base.position.y = 0.78;
  base.castShadow = true;
  base.receiveShadow = true;
  wallParts.push(base);

  const roofMesh = new Mesh(new ConeGeometry(2.05, 1.15, 4), roof.material);
  roofMesh.position.y = 2.15;
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.castShadow = true;
  roofParts.push(roofMesh);

  const chimney = new Mesh(new BoxGeometry(0.32, 0.7, 0.32), trim.material);
  chimney.position.set(0.7, 2.35, -0.35);
  chimney.castShadow = true;
  trimParts.push(chimney);

  const smokeA = smokePuff(uniforms, 2.85);
  smokeA.position.set(0.7, 2.85, -0.35);
  const smokeB = smokePuff(uniforms, 3.15);
  smokeB.position.set(0.85, 3.15, -0.25);
  smokeB.scale.setScalar(0.75);

  const door = new Mesh(new BoxGeometry(0.55, 0.85, 0.08), wood.material);
  door.position.set(0, 0.55, 1.14);
  woodParts.push(door);

  const wreath = new Mesh(new SphereGeometry(0.12, 8, 6), accent.material);
  wreath.position.set(0, 0.85, 1.2);
  wreath.scale.set(1, 1, 0.35);
  accentParts.push(wreath);

  const windowL = new Mesh(new BoxGeometry(0.42, 0.42, 0.06), glass.material);
  windowL.position.set(-0.75, 0.95, 1.12);
  glassParts.push(windowL);
  const windowR = windowL.clone();
  windowR.position.x = 0.75;
  glassParts.push(windowR);

  const porch = new Mesh(new BoxGeometry(1.4, 0.12, 0.7), wood.material);
  porch.position.set(0, 0.08, 1.4);
  porch.receiveShadow = true;
  woodParts.push(porch);

  const post = new Mesh(new CylinderGeometry(0.05, 0.05, 0.7, 6), wood.material);
  post.position.set(1.35, 0.35, 1.5);
  woodParts.push(post);
  const box = new Mesh(new BoxGeometry(0.28, 0.18, 0.18), trim.material);
  box.position.set(1.35, 0.72, 1.5);
  trimParts.push(box);

  for (let i = 0; i < 5; i += 1) {
    const stake = new Mesh(new BoxGeometry(0.08, 0.45, 0.08), wood.material);
    stake.position.set(-1.1 + i * 0.55, 0.22, 1.95);
    woodParts.push(stake);
  }

  const bushA = new Mesh(new SphereGeometry(0.28, 7, 6), garden.material);
  bushA.position.set(-1.35, 0.28, 0.9);
  gardenParts.push(bushA);
  const bushB = bushA.clone();
  bushB.position.set(1.35, 0.28, 0.7);
  gardenParts.push(bushB);

  const pot = new Mesh(new CylinderGeometry(0.14, 0.18, 0.22, 8), trim.material);
  pot.position.set(-0.9, 0.12, 1.55);
  trimParts.push(pot);

  const bloom = new Mesh(new SphereGeometry(0.14, 6, 5), accent.material);
  bloom.position.set(-0.9, 0.32, 1.55);
  accentParts.push(bloom);

  pushMerged(group, wallParts, wall.material, wall.depth);
  pushMerged(group, roofParts, roof.material, roof.depth);
  pushMerged(group, trimParts, trim.material, trim.depth);
  pushMerged(group, accentParts, accent.material, accent.depth);
  pushMerged(group, woodParts, wood.material, wood.depth);
  pushMerged(group, glassParts, glass.material, glass.depth);
  pushMerged(group, gardenParts, garden.material, garden.depth);

  group.add(smokeA, smokeB);

  group.userData.smoke = [smokeA, smokeB];
  return group;
}

export function createVillageHouses(
  npcs: NpcDefinition[],
  uniforms: RollingUniforms,
): Group {
  const root = new Group();
  root.name = "houses";
  for (const npc of npcs) {
    root.add(createHouse(npc, uniforms));
  }
  return root;
}

export function updateHouseSmoke(houses: Group, time: number): void {
  houses.traverse((obj) => {
    const smokes = obj.userData.smoke as Mesh[] | undefined;
    if (!smokes) return;
    smokes.forEach((smoke, i) => {
      smoke.position.y = 2.85 + i * 0.3 + Math.sin(time * 1.4 + i) * 0.08;
      smoke.position.x = 0.7 + Math.sin(time * 0.9 + i * 2) * 0.08;
      const mat = smoke.material;
      if (!Array.isArray(mat) && "opacity" in mat) {
        mat.opacity = 0.35 + 0.12 * Math.sin(time * 2 + i);
      }
    });
  });
}