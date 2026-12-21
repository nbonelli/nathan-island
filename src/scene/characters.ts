import {
  BoxGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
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
  leftLeg: Group;
  rightLeg: Group;
  leftEye: Mesh;
  rightEye: Mesh;
  toolSlot: Group;
  setBlink: (closed: boolean) => void;
  setWave: (amount: number) => void;
  setWalk: (phase: number, moving: boolean) => void;
  setFace: (mood: FaceMood) => void;
  animateIdle?: (time: number, dt: number, lookYaw?: number) => void;
  triggerHop?: () => void;
};

export type HatKind =
  | "cap"
  | "bow"
  | "band"
  | "leaf"
  | "hardhat"
  | "cowboy"
  | "none";

/** Svelte ACNH human torso silhouette (matches 2nd reference screenshot). */
function humanTorsoLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.01, 0.0),
    new Vector2(0.20, 0.01),
    new Vector2(0.215, 0.10),
    new Vector2(0.205, 0.24),
    new Vector2(0.185, 0.36),
    new Vector2(0.145, 0.44),
    new Vector2(0.095, 0.47),
    new Vector2(0.01, 0.48),
  ];
  return new LatheGeometry(pts, 20);
}

/** Rounded ACNH sneaker profile. */
export function shoeLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.01, 0.0),
    new Vector2(0.078, 0.0),
    new Vector2(0.088, 0.035),
    new Vector2(0.076, 0.075),
    new Vector2(0.056, 0.098),
    new Vector2(0.01, 0.102),
  ];
  return new LatheGeometry(pts, 14);
}

/** Crisp graphic tee texture for the sole human player. */
function makePlayerShirtTexture(baseColor: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle crisp horizontal chest stripe & clean leaf/star emblem on front (+Z = u ~ 0.25/0.75)
    ctx.fillStyle = "rgba(255, 250, 238, 0.92)";
    ctx.fillRect(0, 175, 512, 18);

    // Front emblem (LatheGeometry seam is at +X, front +Z maps near u = 0.25)
    const drawEmblem = (cx: number) => {
      ctx.fillStyle = "#fff9ec";
      ctx.beginPath();
      ctx.arc(cx, 118, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(cx, 118, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff9ec";
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 15 : 6.5;
        const px = cx + Math.cos(ang) * r;
        const py = 118 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };
    drawEmblem(128);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean, dynamic ACNH human hairstyle (serrated bangs well ABOVE eyebrows, smooth back cap).
 */
function addHumanHair(
  head: Group,
  hairMat: { material: MeshStandardMaterial; depth: MeshDepthMaterial },
): void {
  // Smooth upper crown dome
  const cap = new Mesh(
    new SphereGeometry(0.368, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat.material,
  );
  cap.position.set(0, 0.025, -0.015);
  cap.scale.set(1.045, 1.03, 1.02);
  cap.castShadow = true;
  cap.customDepthMaterial = hairMat.depth;
  head.add(cap);

  // Full rounded back hair shell so the nape looks clean from behind
  const backShell = new Mesh(
    new SphereGeometry(0.366, 20, 14, Math.PI * 0.95, Math.PI * 1.1, Math.PI * 0.34, Math.PI * 0.44),
    hairMat.material,
  );
  backShell.position.set(0, 0.01, -0.01);
  backShell.scale.set(1.04, 1.02, 1.02);
  head.add(backShell);

  // Crisp serrated ACNH bangs framing forehead well above eyes (y >= +0.165)
  const bangLocks: Array<[number, number, number, number, number, number]> = [
    [-0.19, 0.21, 0.295, 0.058, 0.13, 0.24],
    [-0.11, 0.225, 0.33, 0.062, 0.14, 0.12],
    [-0.03, 0.23, 0.345, 0.066, 0.145, 0.03],
    [0.05, 0.23, 0.342, 0.064, 0.14, -0.06],
    [0.13, 0.22, 0.322, 0.060, 0.135, -0.15],
    [0.20, 0.205, 0.285, 0.055, 0.125, -0.25],
  ];
  for (const [bx, by, bz, r, h, rz] of bangLocks) {
    const lock = new Mesh(new ConeGeometry(r, h, 10), hairMat.material);
    lock.position.set(bx, by, bz);
    lock.rotation.set(Math.PI + 0.18, 0, rz);
    lock.scale.set(1.05, 1.0, 0.62);
    head.add(lock);
  }

  // Neat sideburn locks framing the ears
  for (const s of [-1, 1] as const) {
    const sideLock = new Mesh(new ConeGeometry(0.052, 0.17, 8), hairMat.material);
    sideLock.position.set(s * 0.335, 0.06, 0.10);
    sideLock.rotation.set(Math.PI + 0.08, 0, s * 0.16);
    sideLock.scale.set(0.75, 1.0, 0.85);
    head.add(sideLock);
  }

  // Cute subtle ahoge / crown volume tuft on top
  const tuft = new Mesh(new SphereGeometry(0.09, 10, 8), hairMat.material);
  tuft.position.set(0.04, 0.375, 0.04);
  tuft.scale.set(1.2, 0.55, 1.1);
  head.add(tuft);
}

/**
 * Faithful Arthur Morgan Gambler cowboy hat (RDR2):
 * - Warm weathered dark-brown leather crown with center Gambler crease & subtle front pinch
 * - Wide curved brim swept UP on the sides, dipped front & back
 * - Prominent braided tan/ochre leather cord wrapping the crown base + brass clasp + two hanging cord tassels
 */
export function createArthurMorganHat(uniforms: RollingUniforms): Group {
  const hat = new Group();
  hat.name = "arthur-morgan-hat";
  hat.position.set(0, 0.29, -0.01);

  const leather = createToonStandard("#3f3126", uniforms, {
    flatShading: false,
    roughness: 0.76,
    rim: true,
    rimColor: "#dec09a",
    rimStrength: 0.16,
    cacheKey: "arthur-leather",
  });
  const leatherDark = createToonStandard("#2b2119", uniforms, {
    flatShading: false,
    roughness: 0.84,
    rim: true,
    rimColor: "#c49e74",
    rimStrength: 0.1,
    cacheKey: "arthur-leather-dark",
  });
  const cordMat = createToonStandard("#c48848", uniforms, {
    flatShading: false,
    roughness: 0.64,
    rim: true,
    rimColor: "#ffe4b5",
    rimStrength: 0.14,
    cacheKey: "arthur-cord",
  });
  const cordHighlight = createToonStandard("#dba260", uniforms, {
    flatShading: false,
    roughness: 0.6,
    cacheKey: "arthur-cord-hi",
  });
  const brass = createToonStandard("#e0b85c", uniforms, {
    flatShading: false,
    roughness: 0.34,
    metalness: 0.38,
    cacheKey: "arthur-brass",
  });

  // 1. Sculpted Gambler Crown (tapered cylinder with top crease & front pinch)
  const crownGeo = new CylinderGeometry(0.225, 0.275, 0.25, 28, 6, false);
  const cPos = crownGeo.attributes.position;
  if (cPos) {
    for (let i = 0; i < cPos.count; i += 1) {
      let x = cPos.getX(i);
      let y = cPos.getY(i);
      let z = cPos.getZ(i);
      const t = (y + 0.125) / 0.25;
      z *= 1.08;
      x *= 0.96;
      if (t > 0.72) {
        const centerDist = Math.abs(x) / 0.23;
        const dip = Math.max(0, 1 - centerDist * 1.45) * 0.048 * ((t - 0.72) / 0.28);
        y -= dip;
      }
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
  crown.position.y = 0.125;
  crown.castShadow = true;
  crown.customDepthMaterial = leather.depth;
  hat.add(crown);

  const crease = new Mesh(new BoxGeometry(0.06, 0.015, 0.32), leatherDark.material);
  crease.position.set(0, 0.228, 0);
  hat.add(crease);

  // 2. Wide Curved Cowboy Brim — swept UP on left & right sides, gentle dip front & back
  const brimGeo = new RingGeometry(0.245, 0.56, 36, 4);
  brimGeo.rotateX(-Math.PI / 2);
  const bPos = brimGeo.attributes.position;
  if (bPos) {
    for (let i = 0; i < bPos.count; i += 1) {
      let x = bPos.getX(i);
      let z = bPos.getZ(i);
      z *= 1.12;
      const r = Math.hypot(x, z);
      const outer = Math.max(0, Math.min(1, (r - 0.245) / 0.32));
      const sideCurl = Math.pow(Math.abs(x) / Math.max(0.001, r), 2.1) * 0.135 * outer * outer;
      const frontBackDip = Math.pow(Math.abs(z) / Math.max(0.001, r), 1.8) * -0.055 * outer;
      bPos.setXYZ(i, x, sideCurl + frontBackDip, z);
    }
    bPos.needsUpdate = true;
    brimGeo.computeVertexNormals();
  }
  const brimMat = leather.material.clone();
  brimMat.side = DoubleSide;
  const brim = new Mesh(brimGeo, brimMat);
  brim.position.y = 0.022;
  brim.castShadow = true;
  hat.add(brim);

  // 3. Signature Braided Tan Leather Rope around crown base
  const cordGroup = new Group();
  cordGroup.position.y = 0.056;
  const cordBand = new Mesh(new TorusGeometry(0.282, 0.026, 10, 32), cordMat.material);
  cordBand.rotation.x = Math.PI / 2;
  cordBand.scale.set(0.96, 1.08, 1);
  cordGroup.add(cordBand);

  const braidCount = 28;
  for (let i = 0; i < braidCount; i += 1) {
    const ang = (i / braidCount) * Math.PI * 2;
    const bx = Math.cos(ang) * 0.274;
    const bz = Math.sin(ang) * 0.304;
    const bead = new Mesh(
      new SphereGeometry(0.023, 8, 6),
      i % 2 === 0 ? cordHighlight.material : cordMat.material,
    );
    bead.position.set(bx, (i % 2 === 0 ? 0.009 : -0.007), bz);
    bead.scale.set(1.2, 0.85, 1.2);
    cordGroup.add(bead);
  }

  // Brass knot clasp + two hanging braided cord tails on the front-left side
  const knot = new Mesh(new CylinderGeometry(0.032, 0.032, 0.056, 10), brass.material);
  knot.position.set(-0.26, 0.005, 0.14);
  knot.rotation.set(0.2, 0.3, Math.PI / 2);
  cordGroup.add(knot);

  for (const offset of [-0.026, 0.026]) {
    const tail = new Mesh(new CylinderGeometry(0.013, 0.010, 0.14, 8), cordHighlight.material);
    tail.position.set(-0.295, -0.048, 0.165 + offset);
    tail.rotation.set(0.25, 0, 0.42);
    cordGroup.add(tail);
  }
  hat.add(cordGroup);

  hat.rotation.x = -0.06;
  return hat;
}

/**
 * Sole human villager on the island (player), faithful to the 2nd ACNH reference image:
 * - Luminous peach head, clean well-spaced vertical-oval ACNH eyes, small 3D triangular nose
 * - Crisp serrated bangs well above the eyebrows + round ears
 * - Svelte t-shirt + distinct dark navy shorts + slender legs with white socks & bicolore sneakers
 */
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
  const skinTone = options.skin ?? "#f6cfa8";
  const hairColor = options.hair ?? "#5b3722";
  const shirtColor = options.shirt ?? "#dc4a3d";
  const shoeColor = options.shoe ?? "#2f64c8";
  const styleId = options.styleId ?? "player";

  const skin = createToonStandard(skinTone, uniforms, {
    flatShading: false,
    roughness: 0.66,
    rimStrength: 0.06,
  });
  const noseMat = createToonStandard("#eda07e", uniforms, {
    flatShading: false,
    roughness: 0.6,
    rim: false,
  });
  const shirtMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.78,
    cacheKey: `human-shirt-${styleId}`,
  });
  shirtMat.material.map = makePlayerShirtTexture(shirtColor);
  shirtMat.material.needsUpdate = true;

  const shirtPlain = createToonStandard(shirtColor, uniforms, {
    flatShading: false,
    roughness: 0.78,
  });
  const shortsMat = createToonStandard("#2a374f", uniforms, {
    flatShading: false,
    roughness: 0.84,
  });
  const whiteMat = createToonStandard("#fbf8f0", uniforms, {
    flatShading: false,
    roughness: 0.86,
    rim: false,
  });
  const hairMat = createToonStandard(hairColor, uniforms, {
    flatShading: false,
    roughness: 0.8,
    rimStrength: 0.08,
  });
  const pack = createToonStandard(options.backpack ?? "#6e462c", uniforms, {
    flatShading: false,
  });
  const packTrim = createToonStandard("#e8c37c", uniforms, {
    flatShading: false,
  });
  const shoeMat = createToonStandard(shoeColor, uniforms, {
    flatShading: false,
    roughness: 0.78,
  });

  // 1. Svelte ACNH human torso (y = 0.50 .. 0.98)
  const body = new Mesh(humanTorsoLathe(), shirtMat.material);
  body.position.y = 0.50;
  body.castShadow = true;
  body.customDepthMaterial = shirtMat.depth;

  // Clean white crew-neck collar
  const collar = new Mesh(new TorusGeometry(0.118, 0.024, 8, 18), whiteMat.material);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.96, 0.005);

  // Distinct dark navy shorts below the t-shirt hem
  const shortsWaist = new Mesh(new CylinderGeometry(0.198, 0.205, 0.14, 18), shortsMat.material);
  shortsWaist.position.y = 0.48;
  shortsWaist.castShadow = true;
  const shortCuffL = new Mesh(new CylinderGeometry(0.086, 0.082, 0.11, 12), shortsMat.material);
  shortCuffL.position.set(-0.088, 0.39, 0);
  const shortCuffR = shortCuffL.clone();
  shortCuffR.position.x = 0.088;

  // 2. Smooth ACNH Human Head (y = 1.28)
  const head = new Group();
  head.position.y = 1.28;

  const headMesh = new Mesh(new SphereGeometry(0.35, 24, 18), skin.material);
  headMesh.scale.set(1.04, 1.00, 0.96);
  headMesh.castShadow = true;
  headMesh.customDepthMaterial = skin.depth;

  // Clean front-facing spherical face patch (tight & proportional — ZERO cursed wrap!)
  const faceTex = createFaceTexture("neutral", false, {
    style: "human",
    iris: options.iris ?? "#2d5385",
    brow: hairColor,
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
      0.356,
      24,
      18,
      Math.PI * 0.5 - 0.62,
      1.24,
      Math.PI * 0.5 - 0.48,
      1.02,
    ),
    faceMat.material,
  );
  facePlane.scale.set(1.04, 1.00, 0.96);

  // Iconic ACNH cute small 3D triangular/rounded coral-peach nose
  const nose = new Mesh(new ConeGeometry(0.036, 0.056, 3), noseMat.material);
  nose.position.set(0, -0.032, 0.342);
  nose.rotation.set(Math.PI * 0.44, 0, 0);
  nose.scale.set(1.05, 0.9, 0.72);

  // Neat small round ears
  const earL = new Mesh(new SphereGeometry(0.068, 10, 8), skin.material);
  earL.position.set(-0.352, -0.015, -0.01);
  earL.scale.set(0.55, 0.85, 0.72);
  const earR = earL.clone();
  earR.position.x = 0.352;

  head.add(headMesh, facePlane, nose, earL, earR);
  addHumanHair(head, hairMat);

  // 3. Slender ACNH arms with short sleeves & cute rounded hands
  const buildArm = (side: -1 | 1): Group => {
    const arm = new Group();
    arm.position.set(side * 0.21, 0.90, 0);
    arm.rotation.z = side * 0.26;

    const shoulder = new Mesh(new SphereGeometry(0.064, 10, 8), shirtPlain.material);
    arm.add(shoulder);

    const sleeveMesh = new Mesh(new CylinderGeometry(0.058, 0.054, 0.14, 10), shirtPlain.material);
    sleeveMesh.position.y = -0.07;
    sleeveMesh.castShadow = true;
    arm.add(sleeveMesh);

    const forearm = new Mesh(new CylinderGeometry(0.044, 0.040, 0.21, 10), skin.material);
    forearm.position.y = -0.22;
    forearm.castShadow = true;
    arm.add(forearm);

    const hand = new Mesh(new SphereGeometry(0.052, 10, 8), skin.material);
    hand.position.y = -0.34;
    hand.scale.set(1, 0.95, 1.05);
    arm.add(hand);

    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const toolSlot = new Group();
  toolSlot.position.set(0, -0.35, 0.05);
  rightArm.add(toolSlot);

  // 4. Slender legs + crisp white socks + bicolore ACNH sneakers (grouped so shoes swing with legs!)
  const buildLeg = (side: -1 | 1): Group => {
    const leg = new Group();
    leg.position.set(side * 0.09, 0.36, 0);

    const shin = new Mesh(new CylinderGeometry(0.052, 0.048, 0.23, 10), skin.material);
    shin.position.y = -0.115;
    shin.castShadow = true;
    shin.customDepthMaterial = skin.depth;
    leg.add(shin);

    const sock = new Mesh(new CylinderGeometry(0.054, 0.052, 0.075, 10), whiteMat.material);
    sock.position.y = -0.245;
    leg.add(sock);

    const shoe = new Mesh(shoeLathe(), shoeMat.material);
    shoe.position.set(0, -0.355, 0.028);
    shoe.scale.set(0.95, 0.95, 1.32);
    shoe.rotation.y = side * -0.08;
    shoe.castShadow = true;
    leg.add(shoe);

    const sole = new Mesh(new CylinderGeometry(0.082, 0.086, 0.026, 12), whiteMat.material);
    sole.position.set(0, -0.348, 0.032);
    sole.scale.set(0.95, 1, 1.28);
    leg.add(sole);

    const toeCap = new Mesh(new SphereGeometry(0.052, 8, 6), whiteMat.material);
    toeCap.position.set(0, -0.32, 0.098);
    toeCap.scale.set(1.0, 0.65, 0.9);
    leg.add(toeCap);

    return leg;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Compact adventure backpack
  const backpack = new Mesh(new BoxGeometry(0.24, 0.26, 0.12), pack.material);
  backpack.position.set(0, 0.74, -0.22);
  backpack.customDepthMaterial = pack.depth;
  const packFlap = new Mesh(new BoxGeometry(0.25, 0.07, 0.13), packTrim.material);
  packFlap.position.set(0, 0.85, -0.22);

  group.add(
    body,
    collar,
    shortsWaist,
    shortCuffL,
    shortCuffR,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backpack,
    packFlap,
  );

  let mood: FaceMood = "neutral";
  let blinking = false;
  const palette = {
    style: "human" as const,
    iris: options.iris ?? "#2d5385",
    brow: hairColor,
  };

  const refreshFace = () => {
    redrawFaceTexture(faceTex, mood, blinking, palette);
  };

  const setBlink = (closed: boolean) => {
    blinking = closed;
    refreshFace();
  };

  const setWave = (amount: number) => {
    rightArm.rotation.z = 0.26 + amount * 1.2;
    rightArm.rotation.x = -amount * 0.45;
  };

  const setWalk = (phase: number, moving: boolean) => {
    if (!moving) {
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftArm.rotation.x = 0;
      if (rightArm.rotation.z < 0.35) rightArm.rotation.x = 0;
      return;
    }
    leftLeg.rotation.x = Math.sin(phase) * 0.62;
    rightLeg.rotation.x = Math.sin(phase + Math.PI) * 0.62;
    leftArm.rotation.x = Math.sin(phase + Math.PI) * 0.48;
    if (rightArm.rotation.z < 0.35) {
      rightArm.rotation.x = Math.sin(phase) * 0.48;
    }
  };

  const setFace = (next: FaceMood) => {
    mood = next;
    refreshFace();
  };

  return {
    group,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEye: facePlane,
    rightEye: facePlane,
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
  const actor = createVillager(
    {
      shirt: npc.shirt,
      accent: npc.accent,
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
