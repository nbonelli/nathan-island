import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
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
  createStuccoTexture,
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

function roofProfile(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-1.55, 0);
  shape.lineTo(0, 1.05);
  shape.lineTo(1.55, 0);
  shape.lineTo(1.35, 0);
  shape.lineTo(0, 0.82);
  shape.lineTo(-1.35, 0);
  shape.closePath();
  // Triangle in XY (peak up), extrude along Z = house depth. Do NOT rotateX —
  // that mapped extrusion into world Y and produced tall vertical slabs.
  const geo = new ExtrudeGeometry(shape, {
    depth: 2.5,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -1.25);
  return geo;
}

function gableFillGeo(): ExtrudeGeometry {
  // Solid triangular gable block filling the space between wall top and roof.
  const shape = new Shape();
  shape.moveTo(-1.36, 0);
  shape.lineTo(1.36, 0);
  shape.lineTo(0, 0.92);
  shape.closePath();
  const geo = new ExtrudeGeometry(shape, { depth: 2.35, bevelEnabled: false });
  geo.translate(0, 0, -1.175);
  return geo;
}

function archedDoorGeo(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-0.28, 0);
  shape.lineTo(-0.28, 0.55);
  shape.absarc(0, 0.55, 0.28, Math.PI, 0, true);
  shape.lineTo(0.28, 0);
  shape.closePath();
  return new ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: false,
  });
}

function potLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.02, 0),
    new Vector2(0.14, 0.02),
    new Vector2(0.16, 0.12),
    new Vector2(0.12, 0.2),
    new Vector2(0.1, 0.22),
  ];
  return new LatheGeometry(pts, 8);
}

function smokePuff(uniforms: RollingUniforms): Mesh {
  const smoke = createToonStandard("#f5f0e6", uniforms, {
    flatShading: false,
    roughness: 1,
    rim: false,
  });
  smoke.material.transparent = true;
  smoke.material.opacity = 0.4;
  smoke.material.depthWrite = false;
  const mesh = new Mesh(new SphereGeometry(0.14, 5, 4), smoke.material);
  mesh.castShadow = false;
  return mesh;
}

/**
 * Build all village houses with shared materials and aggressive merges
 * so themed cottages stay inside the draw-call budget.
 */
export function createVillageHouses(
  npcs: NpcDefinition[],
  uniforms: RollingUniforms,
): Group {
  const root = new Group();
  root.name = "houses";

  const wood = createToonStandard("#8a6238", uniforms);
  wood.material.color.set("#ffffff");
  wood.material.map = createWoodTexture("#92683d", 2, 2);
  wood.material.needsUpdate = true;
  const stone = createToonStandard("#b0a090", uniforms, { roughness: 0.92 });
  stone.material.map = createStoneTexture("#b0a090");
  stone.material.needsUpdate = true;
  const glass = createToonStandard("#ffe9a8", uniforms, {
    flatShading: false,
    roughness: 0.32,
  });

  const woodParts: Mesh[] = [];
  const stoneParts: Mesh[] = [];
  const glassParts: Mesh[] = [];
  const smokes: Mesh[] = [];

  // Per-theme buckets so each roof/wall colour merges into one mesh.
  const wallBuckets = new Map<string, Mesh[]>();
  const roofBuckets = new Map<string, Mesh[]>();
  const trimBuckets = new Map<string, Mesh[]>();
  const accentBuckets = new Map<string, Mesh[]>();
  const gardenBuckets = new Map<string, Mesh[]>();

  const bump = (map: Map<string, Mesh[]>, key: string, mesh: Mesh) => {
    const list = map.get(key) ?? [];
    list.push(mesh);
    map.set(key, list);
  };

  for (const npc of npcs) {
    const theme = THEME[npc.id] ?? THEME.nathan!;
    const pad = HOME_PADS[npc.id] ?? npc.position;
    const ox = pad.x;
    const oz = pad.z;

    const base = new Mesh(new BoxGeometry(2.7, 1.65, 2.35));
    base.position.set(ox, 0.82, oz);
    base.castShadow = true;
    base.receiveShadow = true;
    bump(wallBuckets, theme.wall, base);

    const gable = new Mesh(gableFillGeo());
    gable.position.set(ox, 1.62, oz);
    gable.castShadow = true;
    gable.receiveShadow = true;
    bump(wallBuckets, theme.wall, gable);

    const roofMesh = new Mesh(roofProfile());
    roofMesh.position.set(ox, 1.72, oz);
    roofMesh.castShadow = true;
    bump(roofBuckets, theme.roof, roofMesh);

    const beamL = new Mesh(new BoxGeometry(0.12, 1.55, 0.12));
    beamL.position.set(ox - 1.28, 0.82, oz + 1.12);
    woodParts.push(beamL);
    const beamR = new Mesh(new BoxGeometry(0.12, 1.55, 0.12));
    beamR.position.set(ox + 1.28, 0.82, oz + 1.12);
    woodParts.push(beamR);

    const chimney = new Mesh(new BoxGeometry(0.38, 0.85, 0.38));
    chimney.position.set(ox + 0.85, 2.45, oz - 0.45);
    chimney.castShadow = true;
    stoneParts.push(chimney);

    const door = new Mesh(archedDoorGeo());
    door.position.set(ox, 0.12, oz + 1.18);
    woodParts.push(door);

    const knob = new Mesh(new SphereGeometry(0.04, 5, 4));
    knob.position.set(ox + 0.16, 0.48, oz + 1.28);
    bump(trimBuckets, theme.trim, knob);

    const wreath = new Mesh(new SphereGeometry(0.14, 8, 6));
    wreath.position.set(ox, 0.95, oz + 1.26);
    wreath.scale.set(1.1, 1.1, 0.28);
    bump(accentBuckets, theme.accent, wreath);

    for (const side of [-1, 1] as const) {
      const pane = new Mesh(new BoxGeometry(0.48, 0.48, 0.06));
      pane.position.set(ox + side * 0.85, 1.0, oz + 1.16);
      glassParts.push(pane);
      const box = new Mesh(new BoxGeometry(0.55, 0.14, 0.22));
      box.position.set(ox + side * 0.85, 0.68, oz + 1.28);
      woodParts.push(box);
      const bloom = new Mesh(new SphereGeometry(0.12, 5, 4));
      bloom.position.set(ox + side * 0.85, 0.82, oz + 1.28);
      bump(accentBuckets, theme.accent, bloom);
    }

    const porch = new Mesh(new BoxGeometry(1.7, 0.12, 0.85));
    porch.position.set(ox, 0.08, oz + 1.55);
    porch.receiveShadow = true;
    woodParts.push(porch);

    const mailPost = new Mesh(new CylinderGeometry(0.04, 0.05, 0.7, 5));
    mailPost.position.set(ox + 1.55, 0.35, oz + 1.7);
    woodParts.push(mailPost);
    const mailbox = new Mesh(new BoxGeometry(0.32, 0.2, 0.18));
    mailbox.position.set(ox + 1.55, 0.75, oz + 1.7);
    bump(trimBuckets, theme.trim, mailbox);

    const bushA = new Mesh(new SphereGeometry(0.32, 6, 5));
    bushA.position.set(ox - 1.45, 0.3, oz + 0.85);
    bump(gardenBuckets, theme.garden, bushA);
    const bushB = new Mesh(new SphereGeometry(0.32, 6, 5));
    bushB.position.set(ox + 1.45, 0.3, oz + 0.65);
    bump(gardenBuckets, theme.garden, bushB);

    const pot = new Mesh(potLathe());
    pot.position.set(ox - 0.95, 0.02, oz + 1.75);
    bump(trimBuckets, theme.trim, pot);

    const smoke = smokePuff(uniforms);
    smoke.position.set(ox + 0.85, 3.05, oz - 0.45);
    smokes.push(smoke);
    root.add(smoke);
  }

  const flush = (
    buckets: Map<string, Mesh[]>,
    makeMat: (color: string) => ReturnType<typeof createToonStandard>,
    shingle = false,
  ) => {
    for (const [color, parts] of buckets) {
      const painted = makeMat(color);
      if (shingle) {
        painted.material.color.set('#ffffff');
        painted.material.map = createShingleTexture(color, 3, 2);
        painted.material.needsUpdate = true;
      }
      const merged = mergeMeshesByMaterial(
        parts,
        painted.material,
        painted.depth,
      );
      if (merged) root.add(merged);
    }
  };

  flush(wallBuckets, (c) => {
    const m = createToonStandard("#ffffff", uniforms, { roughness: 0.86, cacheKey: `wall-stucco-${c}` });
    m.material.map = createStuccoTexture(c, 2, 2);
    m.material.needsUpdate = true;
    return m;
  });
  flush(roofBuckets, (c) => createToonStandard(c, uniforms, { roughness: 0.78 }), true);
  flush(trimBuckets, (c) => createToonStandard(c, uniforms));
  flush(accentBuckets, (c) => createToonStandard(c, uniforms));
  flush(gardenBuckets, (c) => createToonStandard(c, uniforms));

  const woodMerged = mergeMeshesByMaterial(woodParts, wood.material, wood.depth);
  if (woodMerged) root.add(woodMerged);
  const stoneMerged = mergeMeshesByMaterial(
    stoneParts,
    stone.material,
    stone.depth,
  );
  if (stoneMerged) root.add(stoneMerged);
  const glassMerged = mergeMeshesByMaterial(
    glassParts,
    glass.material,
    glass.depth,
  );
  if (glassMerged) root.add(glassMerged);

  root.userData.smoke = smokes;
  return root;
}

/** @deprecated individual house — kept for typed imports; use createVillageHouses. */
export function createHouse(
  npc: NpcDefinition,
  uniforms: RollingUniforms,
): Group {
  return createVillageHouses([npc], uniforms);
}

export function updateHouseSmoke(houses: Group, time: number): void {
  const smokes = houses.userData.smoke as Mesh[] | undefined;
  if (!smokes) return;
  smokes.forEach((smoke, i) => {
    smoke.position.y = 3.05 + Math.sin(time * 1.4 + i) * 0.1;
    smoke.position.x += Math.sin(time * 0.9 + i) * 0.0005;
    const mat = smoke.material;
    if (!Array.isArray(mat) && "opacity" in mat) {
      mat.opacity = 0.3 + 0.12 * Math.sin(time * 2 + i);
    }
  });
}
