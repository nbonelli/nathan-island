import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
  Shape,
  SphereGeometry,
  Vector2,
} from "three";
import type { NpcDefinition } from "../data/npcs";
import { HOME_PADS } from "./layout";
import { mergeMeshesByMaterial } from "./mergeStaticMeshes";
import { createToonStandard } from "./materials";
import {
  createShingleTexture,
  createStoneTexture,
  createWoodTexture,
} from "./textures";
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
  work: {
    wall: "#eef2f6",
    roof: "#3a5f8a",
    trim: "#c9a24a",
    accent: "#5a8f3a",
    garden: "#6aaa3a",
  },
};

function smokePuff(uniforms: RollingUniforms, y: number): Mesh {
  const smoke = createToonStandard("#f5f0e6", uniforms, {
    flatShading: false,
    roughness: 1,
    rim: false,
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

function roofProfile(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-1.55, 0);
  shape.lineTo(0, 1.05);
  shape.lineTo(1.55, 0);
  shape.lineTo(1.35, 0);
  shape.lineTo(0, 0.82);
  shape.lineTo(-1.35, 0);
  shape.closePath();
  const geo = new ExtrudeGeometry(shape, {
    depth: 2.5,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -1.25);
  return geo;
}

function archedDoorGeo(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-0.28, 0);
  shape.lineTo(-0.28, 0.55);
  shape.absarc(0, 0.55, 0.28, Math.PI, 0, true);
  shape.lineTo(0.28, 0);
  shape.closePath();
  const geo = new ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  return geo;
}

function potLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.02, 0),
    new Vector2(0.14, 0.02),
    new Vector2(0.16, 0.12),
    new Vector2(0.12, 0.2),
    new Vector2(0.1, 0.22),
  ];
  return new LatheGeometry(pts, 10);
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
  const roof = createToonStandard(theme.roof, uniforms, { roughness: 0.78 });
  roof.material.map = createShingleTexture(theme.roof);
  roof.material.needsUpdate = true;
  const trim = createToonStandard(theme.trim, uniforms);
  const accent = createToonStandard(theme.accent, uniforms);
  const wood = createToonStandard("#8a6238", uniforms);
  wood.material.map = createWoodTexture("#8a6238");
  wood.material.needsUpdate = true;
  const glass = createToonStandard("#ffe9a8", uniforms, {
    flatShading: false,
    roughness: 0.32,
  });
  const garden = createToonStandard(theme.garden, uniforms);
  const stone = createToonStandard("#b0a090", uniforms, { roughness: 0.92 });
  stone.material.map = createStoneTexture("#b0a090");
  stone.material.needsUpdate = true;

  const wallParts: Mesh[] = [];
  const roofParts: Mesh[] = [];
  const trimParts: Mesh[] = [];
  const accentParts: Mesh[] = [];
  const woodParts: Mesh[] = [];
  const glassParts: Mesh[] = [];
  const gardenParts: Mesh[] = [];
  const stoneParts: Mesh[] = [];

  // Main body with slight bevel feel via layered boxes.
  const base = new Mesh(new BoxGeometry(2.7, 1.65, 2.35), wall.material);
  base.position.y = 0.82;
  base.castShadow = true;
  base.receiveShadow = true;
  wallParts.push(base);

  // Exposed beams.
  const beamL = new Mesh(new BoxGeometry(0.12, 1.55, 0.12), wood.material);
  beamL.position.set(-1.28, 0.82, 1.12);
  woodParts.push(beamL);
  const beamR = beamL.clone();
  beamR.position.x = 1.28;
  woodParts.push(beamR);
  const lintel = new Mesh(new BoxGeometry(2.6, 0.1, 0.12), wood.material);
  lintel.position.set(0, 1.55, 1.12);
  woodParts.push(lintel);

  // Overhanging shingled roof.
  const roofMesh = new Mesh(roofProfile(), roof.material);
  roofMesh.position.y = 1.72;
  roofMesh.castShadow = true;
  roofParts.push(roofMesh);

  // Stone chimney + smoke.
  const chimney = new Mesh(new BoxGeometry(0.38, 0.85, 0.38), stone.material);
  chimney.position.set(0.85, 2.45, -0.45);
  chimney.castShadow = true;
  stoneParts.push(chimney);
  const chimneyCap = new Mesh(new BoxGeometry(0.46, 0.08, 0.46), stone.material);
  chimneyCap.position.set(0.85, 2.9, -0.45);
  stoneParts.push(chimneyCap);

  const smokeA = smokePuff(uniforms, 2.85);
  smokeA.position.set(0.85, 3.05, -0.45);
  const smokeB = smokePuff(uniforms, 3.15);
  smokeB.position.set(1.0, 3.35, -0.35);
  smokeB.scale.setScalar(0.75);

  // Arched door + knob + wreath.
  const door = new Mesh(archedDoorGeo(), wood.material);
  door.position.set(0, 0.12, 1.18);
  woodParts.push(door);
  const knob = new Mesh(new SphereGeometry(0.04, 6, 5), trim.material);
  knob.position.set(0.16, 0.48, 1.28);
  trimParts.push(knob);
  const wreath = new Mesh(new SphereGeometry(0.14, 10, 8), accent.material);
  wreath.position.set(0, 0.95, 1.26);
  wreath.scale.set(1.1, 1.1, 0.28);
  accentParts.push(wreath);

  // Muntin windows + flower boxes.
  for (const side of [-1, 1]) {
    const pane = new Mesh(new BoxGeometry(0.48, 0.48, 0.06), glass.material);
    pane.position.set(side * 0.85, 1.0, 1.16);
    glassParts.push(pane);
    const muntinV = new Mesh(new BoxGeometry(0.04, 0.48, 0.07), wood.material);
    muntinV.position.copy(pane.position);
    muntinV.position.z += 0.02;
    woodParts.push(muntinV);
    const muntinH = new Mesh(new BoxGeometry(0.48, 0.04, 0.07), wood.material);
    muntinH.position.copy(pane.position);
    muntinH.position.z += 0.02;
    woodParts.push(muntinH);
    const box = new Mesh(new BoxGeometry(0.55, 0.14, 0.22), wood.material);
    box.position.set(side * 0.85, 0.68, 1.28);
    woodParts.push(box);
    const bloom = new Mesh(new SphereGeometry(0.12, 6, 5), accent.material);
    bloom.position.set(side * 0.85, 0.82, 1.28);
    accentParts.push(bloom);
    const bloom2 = bloom.clone();
    bloom2.position.x += side * 0.12;
    bloom2.scale.setScalar(0.75);
    accentParts.push(bloom2);
  }

  // Detailed porch.
  const porch = new Mesh(new BoxGeometry(1.7, 0.12, 0.85), wood.material);
  porch.position.set(0, 0.08, 1.55);
  porch.receiveShadow = true;
  woodParts.push(porch);
  for (const side of [-1, 1]) {
    const post = new Mesh(
      new CylinderGeometry(0.06, 0.07, 0.85, 8),
      wood.material,
    );
    post.position.set(side * 0.7, 0.5, 1.85);
    woodParts.push(post);
  }
  const porchRail = new Mesh(new BoxGeometry(1.5, 0.06, 0.06), wood.material);
  porchRail.position.set(0, 0.72, 1.85);
  woodParts.push(porchRail);

  // Mailbox + lantern.
  const mailPost = new Mesh(
    new CylinderGeometry(0.04, 0.05, 0.7, 6),
    wood.material,
  );
  mailPost.position.set(1.55, 0.35, 1.7);
  woodParts.push(mailPost);
  const mailbox = new Mesh(new BoxGeometry(0.32, 0.2, 0.18), trim.material);
  mailbox.position.set(1.55, 0.75, 1.7);
  trimParts.push(mailbox);
  const lantern = new Mesh(new BoxGeometry(0.16, 0.22, 0.16), trim.material);
  lantern.position.set(-1.55, 1.35, 1.2);
  trimParts.push(lantern);
  const lanternGlow = new Mesh(new SphereGeometry(0.08, 6, 5), glass.material);
  lanternGlow.position.set(-1.55, 1.35, 1.2);
  glassParts.push(lanternGlow);

  // Garden props.
  const bushA = new Mesh(new SphereGeometry(0.32, 8, 6), garden.material);
  bushA.position.set(-1.45, 0.3, 0.85);
  gardenParts.push(bushA);
  const bushB = bushA.clone();
  bushB.position.set(1.45, 0.3, 0.65);
  gardenParts.push(bushB);

  const pot = new Mesh(potLathe(), trim.material);
  pot.position.set(-0.95, 0.02, 1.75);
  trimParts.push(pot);
  const bloom = new Mesh(new SphereGeometry(0.14, 6, 5), accent.material);
  bloom.position.set(-0.95, 0.32, 1.75);
  accentParts.push(bloom);

  // Low garden fence.
  for (let i = 0; i < 5; i += 1) {
    const stake = new Mesh(new BoxGeometry(0.08, 0.48, 0.08), wood.material);
    stake.position.set(-1.15 + i * 0.58, 0.24, 2.15);
    woodParts.push(stake);
  }

  pushMerged(group, wallParts, wall.material, wall.depth);
  pushMerged(group, roofParts, roof.material, roof.depth);
  pushMerged(group, trimParts, trim.material, trim.depth);
  pushMerged(group, accentParts, accent.material, accent.depth);
  pushMerged(group, woodParts, wood.material, wood.depth);
  pushMerged(group, glassParts, glass.material, glass.depth);
  pushMerged(group, gardenParts, garden.material, garden.depth);
  pushMerged(group, stoneParts, stone.material, stone.depth);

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
      smoke.position.y = 3.05 + i * 0.3 + Math.sin(time * 1.4 + i) * 0.08;
      smoke.position.x = 0.85 + Math.sin(time * 0.9 + i * 2) * 0.08;
      const mat = smoke.material;
      if (!Array.isArray(mat) && "opacity" in mat) {
        mat.opacity = 0.35 + 0.12 * Math.sin(time * 2 + i);
      }
    });
  });
}
