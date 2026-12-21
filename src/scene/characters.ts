import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import type { NpcDefinition, NpcId } from "../data/npcs";
import {
  createFaceTexture,
  redrawFaceTexture,
  type FaceMood,
} from "./faceTexture";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type ActorHandles = {
  group: Group;
  body: Mesh;
  head: Group;
  leftArm: Group;
  rightArm: Group;
  leftLeg: Mesh;
  rightLeg: Mesh;
  leftEye: Mesh;
  rightEye: Mesh;
  toolSlot: Group;
  setBlink: (closed: boolean) => void;
  setWave: (amount: number) => void;
  setWalk: (phase: number, moving: boolean) => void;
  setFace: (mood: FaceMood) => void;
};

export type HatKind =
  | "cap"
  | "bow"
  | "band"
  | "leaf"
  | "hardhat"
  | "cowboy"
  | "none";

type Look = {
  hat: HatKind;
  backpack: string;
  hair: string;
  iris?: string;
  sleeve?: "short" | "long";
  shoe: string;
  outfitAccent: string;
};

const NPC_LOOK: Record<NpcId, Look> = {
  nathan: {
    hat: "none",
    backpack: "#6e462c",
    hair: "#5c3a24",
    iris: "#3b5f8f",
    sleeve: "short",
    shoe: "#3e2b20",
    outfitAccent: "#fff8eb",
  },
  argent: {
    hat: "bow",
    backpack: "#c44d34",
    hair: "#d46a34",
    iris: "#6a4228",
    sleeve: "short",
    shoe: "#7e3b28",
    outfitAccent: "#fff5e4",
  },
  "git-thing": {
    hat: "leaf",
    backpack: "#3e6e32",
    hair: "#2b4d26",
    iris: "#2e7048",
    sleeve: "short",
    shoe: "#354a28",
    outfitAccent: "#eaf4d8",
  },
  geoprice: {
    hat: "cap",
    backpack: "#246e9e",
    hair: "#2e3448",
    iris: "#2b5c94",
    sleeve: "long",
    shoe: "#283648",
    outfitAccent: "#f4d158",
  },
  vetolib: {
    hat: "band",
    backpack: "#b84a6e",
    hair: "#e884a0",
    iris: "#7a3b5c",
    sleeve: "short",
    shoe: "#823850",
    outfitAccent: "#fff2f6",
  },
  lichii: {
    hat: "cowboy",
    backpack: "#6a3c28",
    hair: "#2e201a",
    iris: "#523526",
    sleeve: "long",
    shoe: "#36251c",
    outfitAccent: "#f0dcc0",
  },
  work: {
    hat: "cap",
    backpack: "#2f5282",
    hair: "#d4a442",
    iris: "#365c8a",
    sleeve: "long",
    shoe: "#2b2f3d",
    outfitAccent: "#ffffff",
  },
};

/** Smooth ACNH pear/bell torso silhouette. */
function bodyLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.02, 0),
    new Vector2(0.24, 0.03),
    new Vector2(0.31, 0.14),
    new Vector2(0.315, 0.34),
    new Vector2(0.275, 0.52),
    new Vector2(0.215, 0.66),
    new Vector2(0.145, 0.72),
  ];
  return new LatheGeometry(pts, 20);
}

function shoeLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.02, 0),
    new Vector2(0.09, 0.01),
    new Vector2(0.115, 0.055),
    new Vector2(0.10, 0.095),
    new Vector2(0.06, 0.115),
  ];
  return new LatheGeometry(pts, 12);
}

/**
 * Sculpted ACNH hairstyles — NEVER cover the eyes or brows!
 * Uses an open-front spherical back/side cap + top crown dome strictly above y = +0.18
 * so the face window on +Z stays 100% clear.
 */
function addSculptedHair(
  head: Group,
  hairMat: { material: MeshStandardMaterial; depth: MeshDepthMaterial },
  style: NpcId | "player",
  hasCowboyHat: boolean,
): void {
  // Back & sides hair shell with a wide open window on +Z (face side)
  // In Three.js SphereGeometry, +Z is phi = PI/2. Leave phi in [PI/2 - 0.88, PI/2 + 0.88] open!
  const backShell = new Mesh(
    new SphereGeometry(
      0.386,
      22,
      16,
      Math.PI * 0.5 + 1.08,
      Math.PI * 2 - 2.16,
      0.06,
      Math.PI * 0.66,
    ),
    hairMat.material,
  );
  backShell.scale.set(1.04, 1.07, 1.04);
  backShell.position.set(0, 0.02, -0.04);
  backShell.material.side = DoubleSide;
  backShell.castShadow = true;
  backShell.customDepthMaterial = hairMat.depth;
  head.add(backShell);

  // Top crown cap — strictly stops at theta = 0.86 rad (y >= +0.25, well above eyebrows!)
  const crownCap = new Mesh(
    new SphereGeometry(0.392, 22, 12, 0, Math.PI * 2, 0, 0.86),
    hairMat.material,
  );
  crownCap.scale.set(1.05, 1.08, 1.03);
  crownCap.position.set(0, 0.02, -0.01);
  crownCap.castShadow = true;
  crownCap.customDepthMaterial = hairMat.depth;
  head.add(crownCap);

  // Side temple locks behind cheeks (never in front of eyes)
  for (const side of [-1, 1]) {
    const temple = new Mesh(new SphereGeometry(0.11, 10, 8), hairMat.material);
    temple.scale.set(0.65, 1.15, 0.85);
    temple.position.set(side * 0.34, 0.06, 0.06);
    head.add(temple);
  }

  if (hasCowboyHat) {
    // Neat nape hair tucked under Arthur's hat, zero forehead bangs blocking eyes
    const nape = new Mesh(new SphereGeometry(0.18, 10, 8), hairMat.material);
    nape.scale.set(1.2, 0.9, 0.85);
    nape.position.set(0, -0.06, -0.26);
    head.add(nape);
    return;
  }

  if (style === "nathan" || style === "player") {
    // Neat side-swept ACNH fringe sitting high on the forehead (y = +0.27, above brows!)
    const sweptL = new Mesh(new SphereGeometry(0.13, 12, 10), hairMat.material);
    sweptL.scale.set(1.35, 0.52, 0.68);
    sweptL.position.set(-0.1, 0.28, 0.25);
    sweptL.rotation.z = 0.22;
    const sweptR = new Mesh(new SphereGeometry(0.11, 12, 10), hairMat.material);
    sweptR.scale.set(1.15, 0.48, 0.62);
    sweptR.position.set(0.15, 0.29, 0.23);
    sweptR.rotation.z = -0.26;
    // Cute ahoge / cowlick tuft on top
    const tuft = new Mesh(new SphereGeometry(0.085, 10, 8), hairMat.material);
    tuft.scale.set(0.65, 1.35, 0.75);
    tuft.position.set(0.04, 0.44, 0.02);
    tuft.rotation.z = -0.35;
    head.add(sweptL, sweptR, tuft);
  } else if (style === "argent") {
    // High side bun + high sculpted swept bang
    const bun = new Mesh(new SphereGeometry(0.15, 12, 10), hairMat.material);
    bun.position.set(0.24, 0.34, -0.08);
    const bang = new Mesh(new SphereGeometry(0.12, 10, 8), hairMat.material);
    bang.scale.set(1.4, 0.48, 0.65);
    bang.position.set(-0.08, 0.29, 0.24);
    bang.rotation.z = 0.25;
    head.add(bun, bang);
  } else if (style === "git-thing") {
    // Spiky energetic ACNH tufts on the crown
    for (let i = 0; i < 5; i += 1) {
      const spike = new Mesh(new SphereGeometry(0.095, 8, 6), hairMat.material);
      const a = -0.7 + i * 0.35;
      spike.position.set(
        Math.sin(a) * 0.16,
        0.38 + (i % 2) * 0.05,
        Math.cos(a) * 0.12 - 0.04,
      );
      spike.scale.set(0.65, 1.35, 0.65);
      spike.rotation.z = -Math.sin(a) * 0.35;
      head.add(spike);
    }
  } else if (style === "geoprice") {
    // Sleek parted hair peeking cleanly at the sides
    for (const side of [-1, 1]) {
      const bob = new Mesh(new SphereGeometry(0.15, 10, 8), hairMat.material);
      bob.scale.set(0.62, 1.15, 0.9);
      bob.position.set(side * 0.34, -0.04, -0.06);
      head.add(bob);
    }
  } else if (style === "vetolib") {
    // Cute twin side puffs
    for (const side of [-1, 1]) {
      const puff = new Mesh(new SphereGeometry(0.16, 12, 10), hairMat.material);
      puff.position.set(side * 0.36, 0.2, -0.06);
      head.add(puff);
    }
    const highFringe = new Mesh(new SphereGeometry(0.11, 10, 8), hairMat.material);
    highFringe.scale.set(1.5, 0.44, 0.6);
    highFringe.position.set(0, 0.29, 0.24);
    head.add(highFringe);
  } else if (style === "work") {
    // Neat golden side-part above brows
    const part = new Mesh(new SphereGeometry(0.12, 10, 8), hairMat.material);
    part.scale.set(1.45, 0.46, 0.62);
    part.position.set(0.06, 0.29, 0.23);
    part.rotation.z = -0.18;
    head.add(part);
  }
}

/**
 * Faithful 3D Gambler Cowboy Hat inspired by Arthur Morgan (RDR2):
 * - Weathered charcoal-brown leather (#362c25, never flat black)
 * - Pinched Gambler crown with top crease
 * - Wide curved brim swept UP on left and right sides, dipping gently front/back
 * - Thick braided light-brown leather cord (#a6723e) with side knot & twin hanging ends
 */
function createArthurMorganHat(uniforms: RollingUniforms): Group {
  const hat = new Group();
  hat.name = "arthur-morgan-hat";
  hat.position.set(0, 0.31, -0.01);

  const leather = createToonStandard("#3b3028", uniforms, {
    flatShading: false,
    roughness: 0.78,
    rim: true,
    rimColor: "#d8b48a",
    rimStrength: 0.14,
    cacheKey: "arthur-leather",
  });
  const leatherDark = createToonStandard("#2a221c", uniforms, {
    flatShading: false,
    roughness: 0.84,
    rim: true,
    rimColor: "#c49e74",
    rimStrength: 0.1,
    cacheKey: "arthur-leather-dark",
  });
  const cordMat = createToonStandard("#b57c42", uniforms, {
    flatShading: false,
    roughness: 0.68,
    rim: true,
    rimColor: "#ffe4b5",
    rimStrength: 0.12,
    cacheKey: "arthur-cord",
  });
  const cordHighlight = createToonStandard("#cc9354", uniforms, {
    flatShading: false,
    roughness: 0.62,
    cacheKey: "arthur-cord-hi",
  });
  const brass = createToonStandard("#d8b058", uniforms, {
    flatShading: false,
    roughness: 0.35,
    metalness: 0.35,
    cacheKey: "arthur-brass",
  });

  // 1. Sculpted Gambler Crown (tapered cylinder with top crease & subtle front pinch)
  const crownGeo = new CylinderGeometry(0.225, 0.275, 0.26, 28, 6, false);
  const cPos = crownGeo.attributes.position;
  if (cPos) {
    for (let i = 0; i < cPos.count; i += 1) {
      let x = cPos.getX(i);
      let y = cPos.getY(i);
      let z = cPos.getZ(i);
      const t = (y + 0.13) / 0.26; // 0 bottom -> 1 top
      // Slight oval elongation front-to-back
      z *= 1.08;
      x *= 0.96;
      // Gambler crown top center crease/dent
      if (t > 0.72) {
        const centerDist = Math.abs(x) / 0.23;
        const dip = Math.max(0, 1 - centerDist * 1.45) * 0.048 * ((t - 0.72) / 0.28);
        y -= dip;
      }
      // Subtle front pinch on upper sides
      if (z > 0.06 && t > 0.35) {
        const pinch = Math.sin(((t - 0.35) / 0.65) * Math.PI) * Math.min(1, z / 0.24) * 0.032;
        x *= 1 - pinch;
      }
      cPos.setXYZ(i, x, y, z);
    }
    cPos.needsUpdate = true;
    crownGeo.computeVertexNormals();
  }
  const crown = new Mesh(crownGeo, leather.material);
  crown.position.y = 0.13;
  crown.castShadow = true;
  crown.customDepthMaterial = leather.depth;
  hat.add(crown);

  // Subtle dark inner crease shadow strip along crown top
  const crease = new Mesh(new BoxGeometry(0.06, 0.015, 0.32), leatherDark.material);
  crease.position.set(0, 0.235, 0);
  hat.add(crease);

  // 2. Wide Curved Cowboy Brim — swept UP on left & right sides, gentle dip front & back
  const brimGeo = new RingGeometry(0.245, 0.58, 40, 8);
  brimGeo.rotateX(-Math.PI / 2);
  const bPos = brimGeo.attributes.position;
  if (bPos) {
    for (let i = 0; i < bPos.count; i += 1) {
      const x = bPos.getX(i);
      const z = bPos.getZ(i) * 1.06;
      const r = Math.hypot(x, z);
      const u = Math.max(0, Math.min(1, (r - 0.245) / (0.58 - 0.245)));
      const sideFactor = Math.abs(x) / Math.max(0.001, r);
      const frontBackFactor = Math.abs(z) / Math.max(0.001, r);
      // Iconic Arthur Morgan upturned left/right sides + slight front/back dip
      const y =
        0.105 * Math.pow(u, 1.45) * Math.pow(sideFactor, 1.55) -
        0.036 * Math.pow(u, 1.35) * Math.pow(frontBackFactor, 1.7);
      bPos.setXYZ(i, x, y, z);
    }
    bPos.needsUpdate = true;
    brimGeo.computeVertexNormals();
  }
  const brimMat = leather.material.clone();
  brimMat.side = DoubleSide;
  const brim = new Mesh(brimGeo, brimMat);
  brim.position.y = 0.008;
  brim.castShadow = true;
  hat.add(brim);

  // 3. Thick Braided Light-Brown Leather Cord (#b57c42 / #cc9354) clearly visible above the brim!
  const braidCount = 28;
  for (let i = 0; i < braidCount; i += 1) {
    const a = (i / braidCount) * Math.PI * 2;
    const rx = 0.282;
    const rz = 0.304;
    const seg = new Mesh(
      new SphereGeometry(0.038, 8, 6),
      i % 2 === 0 ? cordMat.material : cordHighlight.material,
    );
    seg.scale.set(1.28, 0.9, 0.9);
    seg.position.set(Math.cos(a) * rx, 0.058, Math.sin(a) * rz);
    seg.rotation.y = -a;
    seg.rotation.z = i % 2 === 0 ? 0.4 : -0.4;
    hat.add(seg);
  }

  // Braided front-right knot + two distinct hanging cord tails draping over the brim
  const knot = new Mesh(new SphereGeometry(0.052, 10, 8), cordHighlight.material);
  knot.scale.set(1.15, 0.95, 1.2);
  knot.position.set(0.23, 0.062, 0.21);
  hat.add(knot);

  const tailConfigs = [
    { x: 0.28, y: -0.02, z: 0.27, rz: 0.38, rx: 0.32, len: 0.22 },
    { x: 0.33, y: -0.03, z: 0.20, rz: 0.54, rx: 0.14, len: 0.20 },
  ];
  for (const tc of tailConfigs) {
    const tail = new Mesh(
      new CylinderGeometry(0.016, 0.018, tc.len, 8),
      cordMat.material,
    );
    tail.position.set(tc.x, tc.y, tc.z);
    tail.rotation.set(tc.rx, 0, tc.rz);
    hat.add(tail);

    const tip = new Mesh(new CylinderGeometry(0.017, 0.014, 0.035, 8), brass.material);
    tip.position.set(
      tc.x + Math.sin(tc.rz) * (tc.len * 0.52),
      tc.y - Math.cos(tc.rz) * (tc.len * 0.52),
      tc.z + Math.sin(tc.rx) * 0.04,
    );
    tip.rotation.set(tc.rx, 0, tc.rz);
    hat.add(tip);
  }

  return hat;
}

function addHat(
  head: Group,
  kind: HatKind,
  accent: { material: MeshStandardMaterial; depth: MeshDepthMaterial },
  uniforms: RollingUniforms,
): void {
  if (kind === "none") return;

  if (kind === "cowboy") {
    head.add(createArthurMorganHat(uniforms));
    return;
  }

  if (kind === "cap") {
    const dome = new Mesh(
      new SphereGeometry(0.35, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      accent.material,
    );
    dome.position.set(0, 0.28, -0.01);
    dome.scale.set(1.06, 0.72, 1.08);
    const bill = new Mesh(new CylinderGeometry(0.28, 0.3, 0.035, 14), accent.material);
    bill.scale.set(1.05, 1, 0.72);
    bill.position.set(0, 0.29, 0.32);
    bill.rotation.x = 0.08;
    const button = new Mesh(new SphereGeometry(0.035, 8, 6), accent.material);
    button.position.set(0, 0.54, -0.01);
    head.add(dome, bill, button);
  } else if (kind === "bow") {
    const loopL = new Mesh(new SphereGeometry(0.11, 10, 8), accent.material);
    loopL.scale.set(1.2, 0.72, 0.45);
    loopL.position.set(0.14, 0.38, 0.08);
    loopL.rotation.z = 0.25;
    const loopR = loopL.clone();
    loopR.position.set(0.32, 0.34, 0.08);
    loopR.rotation.z = -0.25;
    const knot = new Mesh(new SphereGeometry(0.055, 8, 6), accent.material);
    knot.position.set(0.23, 0.36, 0.1);
    head.add(loopL, loopR, knot);
  } else if (kind === "band") {
    const band = new Mesh(new TorusGeometry(0.37, 0.032, 8, 22, Math.PI), accent.material);
    band.position.set(0, 0.14, 0.02);
    band.rotation.z = 0;
    head.add(band);
  } else if (kind === "leaf") {
    const stem = new Mesh(new CylinderGeometry(0.012, 0.016, 0.14, 6), accent.material);
    stem.position.set(0.04, 0.46, 0.02);
    stem.rotation.z = -0.2;
    const leaf = new Mesh(new SphereGeometry(0.11, 10, 8), accent.material);
    leaf.position.set(0.11, 0.52, 0.02);
    leaf.scale.set(0.65, 1.2, 0.35);
    leaf.rotation.z = -0.55;
    head.add(stem, leaf);
  } else if (kind === "hardhat") {
    const helm = new Mesh(new SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), accent.material);
    helm.position.y = 0.26;
    helm.scale.set(1.08, 0.72, 1.08);
    const brim = new Mesh(new CylinderGeometry(0.44, 0.44, 0.035, 18), accent.material);
    brim.position.y = 0.27;
    head.add(helm, brim);
  }
}

export function createVillager(
  options: {
    shirt: string;
    accent: string;
    skin?: string;
    hat?: HatKind;
    backpack?: string;
    hair?: string;
    shoe?: string;
    sleeve?: "short" | "long";
    iris?: string;
    outfitAccent?: string;
    styleId?: NpcId | "player";
  },
  uniforms: RollingUniforms,
): ActorHandles {
  const group = new Group();
  const skinTone = options.skin ?? "#f4cca6";
  const hairColor = options.hair ?? options.accent;
  const shoeColor = options.shoe ?? "#3e2b20";
  const sleeve = options.sleeve ?? "short";
  const styleId = options.styleId ?? "player";
  const outfitAccentColor = options.outfitAccent ?? "#fff8eb";

  const skin = createToonStandard(skinTone, uniforms, {
    flatShading: false,
    roughness: 0.68,
    rimStrength: 0.06,
  });
  const noseMat = createToonStandard("#ebaa88", uniforms, {
    flatShading: false,
    roughness: 0.62,
    rim: false,
  });
  const shirt = createToonStandard(options.shirt, uniforms, {
    flatShading: false,
    roughness: 0.78,
  });
  const trimMat = createToonStandard(outfitAccentColor, uniforms, {
    flatShading: false,
    roughness: 0.75,
  });
  const accent = createToonStandard(options.accent, uniforms, {
    flatShading: false,
  });
  const hairMat = createToonStandard(hairColor, uniforms, {
    flatShading: false,
    roughness: 0.82,
    rimStrength: 0.08,
  });
  const pack = createToonStandard(options.backpack ?? "#6e462c", uniforms, {
    flatShading: false,
  });
  const shoeMat = createToonStandard(shoeColor, uniforms, {
    flatShading: false,
    roughness: 0.82,
  });
  const soleMat = createToonStandard("#fbf6ec", uniforms, {
    flatShading: false,
    roughness: 0.9,
    rim: false,
  });

  // Total height ~1.60 — head ~46% (authentic ACNH chibi ratio)
  const body = new Mesh(bodyLathe(), shirt.material);
  body.position.y = 0.36;
  body.castShadow = true;
  body.customDepthMaterial = shirt.depth;

  // Crisp contrasting Peter-Pan / polo collar + front buttons + waist trim
  const collarRing = new Mesh(new TorusGeometry(0.165, 0.036, 8, 18), trimMat.material);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 1.04, 0.01);

  const belt = new Mesh(new CylinderGeometry(0.308, 0.314, 0.055, 20), accent.material);
  belt.position.y = 0.56;

  const hem = new Mesh(new CylinderGeometry(0.285, 0.31, 0.045, 20), trimMat.material);
  hem.position.y = 0.39;

  // 3 cute front buttons
  for (let i = 0; i < 3; i += 1) {
    const btn = new Mesh(new SphereGeometry(0.024, 8, 6), trimMat.material);
    btn.position.set(0, 0.91 - i * 0.12, 0.255 + i * 0.022);
    group.add(btn);
  }

  // Head group
  const head = new Group();
  head.position.y = 1.25;

  const headMesh = new Mesh(new SphereGeometry(0.36, 24, 18), skin.material);
  headMesh.scale.set(1.04, 1.06, 0.98);
  headMesh.castShadow = true;
  headMesh.customDepthMaterial = skin.depth;

  // Front-facing spherical face patch centered DEAD-ON +Z (phi = PI/2)
  const faceTex = createFaceTexture("neutral", false, {
    iris: options.iris ?? "#3b4f6e",
  });
  const faceMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.55,
    rim: false,
    cacheKey: `face-${styleId}`,
  });
  faceMat.material.map = faceTex;
  faceMat.material.transparent = true;
  faceMat.material.alphaTest = 0.02;
  faceMat.material.depthWrite = false;
  faceMat.material.polygonOffset = true;
  faceMat.material.polygonOffsetFactor = -2;
  faceMat.material.needsUpdate = true;

  const facePlane = new Mesh(
    new SphereGeometry(
      0.366,
      24,
      18,
      Math.PI * 0.5 - 0.72,
      1.44,
      Math.PI * 0.5 - 0.56,
      1.18,
    ),
    faceMat.material,
  );
  facePlane.scale.set(1.04, 1.06, 0.98);

  // Cute rosy ACNH 3D button nose
  const nose = new Mesh(new SphereGeometry(0.044, 10, 8), noseMat.material);
  nose.scale.set(0.95, 0.78, 1.12);
  nose.position.set(0, -0.04, 0.355);

  // Round ears
  const earL = new Mesh(new SphereGeometry(0.082, 10, 8), skin.material);
  earL.position.set(-0.36, -0.01, 0.0);
  earL.scale.set(0.55, 0.85, 0.72);
  const earR = earL.clone();
  earR.position.x = 0.36;

  head.add(headMesh, facePlane, nose, earL, earR);
  addSculptedHair(head, hairMat, styleId, options.hat === "cowboy");
  addHat(head, options.hat ?? "none", accent, uniforms);

  // Seamless shoulders + tapered ACNH arms tucked cleanly into the torso
  const buildArm = (side: -1 | 1): Group => {
    const arm = new Group();
    arm.position.set(side * 0.255, 0.95, 0);
    arm.rotation.z = side * 0.14;

    const shoulder = new Mesh(new SphereGeometry(0.082, 10, 8), shirt.material);
    arm.add(shoulder);

    const upper = new Mesh(
      new CylinderGeometry(0.072, 0.066, sleeve === "long" ? 0.26 : 0.15, 10),
      shirt.material,
    );
    upper.position.y = sleeve === "long" ? -0.13 : -0.075;
    arm.add(upper);

    const cuff = new Mesh(new TorusGeometry(0.068, 0.014, 6, 12), trimMat.material);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = sleeve === "long" ? -0.26 : -0.15;
    arm.add(cuff);

    const fore = new Mesh(
      new CylinderGeometry(0.058, 0.052, sleeve === "long" ? 0.16 : 0.25, 10),
      skin.material,
    );
    fore.position.y = sleeve === "long" ? -0.33 : -0.27;
    arm.add(fore);

    const hand = new Mesh(new SphereGeometry(0.068, 10, 8), skin.material);
    hand.position.y = -0.43;
    arm.add(hand);

    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const toolSlot = new Group();
  toolSlot.position.set(0, -0.45, 0.05);
  rightArm.add(toolSlot);

  // Short sturdy legs + bicolore ACNH shoes
  const leftLeg = new Mesh(
    new CylinderGeometry(0.076, 0.082, 0.28, 10),
    skin.material,
  );
  leftLeg.position.set(-0.115, 0.23, 0);
  leftLeg.castShadow = true;
  leftLeg.customDepthMaterial = skin.depth;
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.115;

  const leftShoe = new Mesh(shoeLathe(), shoeMat.material);
  leftShoe.position.set(-0.115, 0.025, 0.035);
  leftShoe.scale.set(1.12, 1.0, 1.35);
  leftShoe.rotation.y = 0.12;
  const leftSole = new Mesh(
    new CylinderGeometry(0.105, 0.112, 0.03, 12),
    soleMat.material,
  );
  leftSole.position.set(-0.115, 0.015, 0.045);
  leftSole.scale.set(1.1, 1, 1.3);

  const rightShoe = leftShoe.clone();
  rightShoe.position.x = 0.115;
  rightShoe.rotation.y = -0.12;
  const rightSole = leftSole.clone();
  rightSole.position.x = 0.115;

  // Rounded backpack on the back
  const backpack = new Mesh(new BoxGeometry(0.3, 0.32, 0.15), pack.material);
  backpack.position.set(0, 0.78, -0.25);
  backpack.customDepthMaterial = pack.depth;
  const packFlap = new Mesh(new BoxGeometry(0.31, 0.08, 0.16), accent.material);
  packFlap.position.set(0, 0.92, -0.25);

  group.add(
    body,
    collarRing,
    belt,
    hem,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftShoe,
    rightShoe,
    leftSole,
    rightSole,
    backpack,
    packFlap,
  );

  let mood: FaceMood = "neutral";
  let blinking = false;
  const palette = { iris: options.iris ?? "#3b4f6e" };

  const refreshFace = () => {
    redrawFaceTexture(faceTex, mood, blinking, palette);
  };

  const setBlink = (closed: boolean) => {
    blinking = closed;
    refreshFace();
  };

  const setWave = (amount: number) => {
    rightArm.rotation.z = 0.14 + amount * 1.15;
    rightArm.rotation.x = -amount * 0.45;
  };

  const setWalk = (phase: number, moving: boolean) => {
    if (!moving) {
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftArm.rotation.x = 0;
      if (rightArm.rotation.z < 0.25) rightArm.rotation.x = 0;
      return;
    }
    leftLeg.rotation.x = Math.sin(phase) * 0.55;
    rightLeg.rotation.x = Math.sin(phase + Math.PI) * 0.55;
    leftArm.rotation.x = Math.sin(phase + Math.PI) * 0.42;
    if (rightArm.rotation.z < 0.25) {
      rightArm.rotation.x = Math.sin(phase) * 0.42;
    }
  };

  const setFace = (next: FaceMood) => {
    mood = next;
    refreshFace();
  };

  const leftEye = facePlane;
  const rightEye = facePlane;

  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEye,
    rightEye,
    toolSlot,
    setBlink,
    setWave,
    setWalk,
    setFace,
  };
}

export function createNpcActor(
  npc: NpcDefinition,
  uniforms: RollingUniforms,
): ActorHandles {
  const look = NPC_LOOK[npc.id];
  const actor = createVillager(
    {
      shirt: npc.shirt,
      accent: npc.accent,
      hat: look.hat,
      backpack: look.backpack,
      hair: look.hair,
      shoe: look.shoe,
      sleeve: look.sleeve ?? "short",
      iris: look.iris ?? "#3b4f6e",
      outfitAccent: look.outfitAccent,
      styleId: npc.id,
    },
    uniforms,
  );
  actor.group.position.set(npc.position.x, 0, npc.position.z);
  actor.group.userData.npcId = npc.id;
  actor.group.traverse((child) => {
    child.userData.npcId = npc.id;
  });
  return actor;
}

export function faceToward(group: Group, target: Vector3): void {
  const dx = target.x - group.position.x;
  const dz = target.z - group.position.z;
  if (Math.hypot(dx, dz) < 0.01) return;
  group.rotation.y = Math.atan2(dx, dz);
}
