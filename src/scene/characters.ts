import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
  SphereGeometry,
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
};

const NPC_LOOK: Record<NpcId, Look> = {
  nathan: {
    hat: "none",
    backpack: "#5a3b28",
    hair: "#5a3b28",
    iris: "#3a4a6a",
    sleeve: "short",
    shoe: "#3a2a22",
  },
  argent: {
    hat: "bow",
    backpack: "#c45c3e",
    hair: "#d9784a",
    iris: "#5a3a28",
    sleeve: "short",
    shoe: "#8a4a32",
  },
  "git-thing": {
    hat: "leaf",
    backpack: "#4f7a3a",
    hair: "#2f4a28",
    iris: "#2a5a3a",
    sleeve: "short",
    shoe: "#3a4a28",
  },
  geoprice: {
    hat: "cap",
    backpack: "#2f7eae",
    hair: "#3a3a48",
    iris: "#2a5080",
    sleeve: "long",
    shoe: "#2a3a4a",
  },
  vetolib: {
    hat: "band",
    backpack: "#b85a78",
    hair: "#f0a0b0",
    iris: "#6a3a50",
    sleeve: "short",
    shoe: "#8a4a5a",
  },
  lichii: {
    hat: "hardhat",
    backpack: "#8e3a3a",
    hair: "#2a1a18",
    iris: "#4a2a22",
    sleeve: "long",
    shoe: "#1a1210",
  },
  work: {
    hat: "cap",
    backpack: "#3a5f8a",
    hair: "#c9a24a",
    iris: "#3a4a6a",
    sleeve: "long",
    shoe: "#2a2a32",
  },
};

/** Pear / bell torso — ACNH silhouette. */
function bodyLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.02, 0),
    new Vector2(0.22, 0.04),
    new Vector2(0.3, 0.18),
    new Vector2(0.32, 0.38),
    new Vector2(0.28, 0.55),
    new Vector2(0.22, 0.68),
    new Vector2(0.16, 0.74),
  ];
  return new LatheGeometry(pts, 16);
}

function collarLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.14, 0),
    new Vector2(0.2, 0.02),
    new Vector2(0.18, 0.06),
    new Vector2(0.12, 0.08),
  ];
  return new LatheGeometry(pts, 12);
}

function shoeLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.02, 0),
    new Vector2(0.09, 0.01),
    new Vector2(0.11, 0.05),
    new Vector2(0.1, 0.09),
    new Vector2(0.06, 0.11),
  ];
  return new LatheGeometry(pts, 10);
}

function addSculptedHair(
  head: Group,
  hairMat: { material: MeshStandardMaterial; depth: MeshDepthMaterial },
  style: NpcId | "player",
): void {
  // Thick skullcap hugging the head
  const cap = new Mesh(new SphereGeometry(0.4, 16, 12), hairMat.material);
  cap.scale.set(1.05, 0.78, 1.08);
  cap.position.set(0, 0.14, -0.02);
  cap.customDepthMaterial = hairMat.depth;
  head.add(cap);

  if (style === "nathan" || style === "player") {
    const fringe = new Mesh(new SphereGeometry(0.16, 10, 8), hairMat.material);
    fringe.scale.set(1.4, 0.55, 0.7);
    fringe.position.set(0, 0.22, 0.28);
    head.add(fringe);
    for (const side of [-1, 1]) {
      const lock = new Mesh(new SphereGeometry(0.12, 8, 6), hairMat.material);
      lock.position.set(side * 0.28, 0.08, 0.1);
      lock.scale.set(0.7, 1.1, 0.8);
      head.add(lock);
    }
  } else if (style === "argent") {
    const bun = new Mesh(new SphereGeometry(0.14, 10, 8), hairMat.material);
    bun.position.set(0.22, 0.28, -0.05);
    head.add(bun);
    const bang = new Mesh(new SphereGeometry(0.11, 8, 6), hairMat.material);
    bang.position.set(-0.12, 0.2, 0.3);
    bang.scale.set(1.2, 0.6, 0.7);
    head.add(bang);
  } else if (style === "git-thing") {
    for (let i = 0; i < 5; i += 1) {
      const spike = new Mesh(new SphereGeometry(0.1, 7, 5), hairMat.material);
      const a = -0.6 + i * 0.3;
      spike.position.set(Math.sin(a) * 0.15, 0.32 + (i % 2) * 0.04, Math.cos(a) * 0.1 - 0.05);
      spike.scale.set(0.7, 1.3, 0.7);
      head.add(spike);
    }
  } else if (style === "geoprice") {
    const side = new Mesh(new SphereGeometry(0.18, 10, 8), hairMat.material);
    side.scale.set(0.55, 1.15, 0.9);
    side.position.set(0.3, 0.05, 0);
    head.add(side);
  } else if (style === "vetolib") {
    const puffL = new Mesh(new SphereGeometry(0.15, 10, 8), hairMat.material);
    puffL.position.set(-0.28, 0.18, 0.05);
    const puffR = puffL.clone();
    puffR.position.x = 0.28;
    head.add(puffL, puffR);
  } else if (style === "lichii") {
    const mullet = new Mesh(new SphereGeometry(0.2, 10, 8), hairMat.material);
    mullet.scale.set(0.9, 1.1, 1.2);
    mullet.position.set(0, 0.02, -0.22);
    head.add(mullet);
  } else if (style === "work") {
    const part = new Mesh(new SphereGeometry(0.12, 8, 6), hairMat.material);
    part.scale.set(1.6, 0.45, 0.7);
    part.position.set(0.05, 0.28, 0.22);
    head.add(part);
  }
}

function addHat(
  head: Group,
  kind: HatKind,
  accent: { material: MeshStandardMaterial; depth: MeshDepthMaterial },
  uniforms: RollingUniforms,
): void {
  if (kind === "none") return;

  if (kind === "cowboy") {
    // Faithful Gambler-style hat — curved brim, pinched crown, braided cord.
    const leather = createToonStandard("#1a1410", uniforms, {
      flatShading: false,
      roughness: 0.92,
      rim: false,
    });
    const cord = createToonStandard("#6a4a2a", uniforms, {
      flatShading: false,
      roughness: 0.88,
    });
    const crown = new Mesh(
      new CylinderGeometry(0.2, 0.24, 0.28, 14),
      leather.material,
    );
    crown.position.y = 0.42;
    crown.scale.set(1, 1, 0.92);
    // Pinch the front of the crown
    const pinch = new Mesh(
      new BoxGeometry(0.08, 0.22, 0.22),
      leather.material,
    );
    pinch.position.set(0, 0.44, 0.16);
    // Wide brim — Lathe for real 3D curve, raised sides
    const brimPts = [
      new Vector2(0.22, 0),
      new Vector2(0.38, 0.01),
      new Vector2(0.48, 0.04),
      new Vector2(0.52, 0.1),
      new Vector2(0.5, 0.14),
    ];
    const brim = new Mesh(new LatheGeometry(brimPts, 24), leather.material);
    brim.position.y = 0.3;
    // Lift left/right sides of the brim
    brim.scale.set(1.05, 1, 0.95);
    const band = new Mesh(
      new CylinderGeometry(0.25, 0.25, 0.04, 14),
      cord.material,
    );
    band.position.y = 0.32;
    const knot = new Mesh(new SphereGeometry(0.04, 6, 5), cord.material);
    knot.position.set(0.22, 0.3, 0.05);
    const endA = new Mesh(
      new CylinderGeometry(0.012, 0.018, 0.22, 5),
      cord.material,
    );
    endA.position.set(0.26, 0.2, 0.08);
    endA.rotation.z = 0.4;
    const endB = endA.clone();
    endB.position.set(0.3, 0.18, 0.02);
    endB.rotation.z = 0.55;
    head.add(crown, pinch, brim, band, knot, endA, endB);
    return;
  }

  if (kind === "cap") {
    const brim = new Mesh(
      new CylinderGeometry(0.42, 0.42, 0.05, 14),
      accent.material,
    );
    brim.position.y = 0.3;
    const dome = new Mesh(new SphereGeometry(0.3, 12, 10), accent.material);
    dome.position.set(0, 0.42, -0.04);
    dome.scale.set(1, 0.72, 1.08);
    const bill = new Mesh(new BoxGeometry(0.28, 0.04, 0.22), accent.material);
    bill.position.set(0, 0.28, 0.32);
    head.add(brim, dome, bill);
  } else if (kind === "bow") {
    const bow = new Mesh(new BoxGeometry(0.3, 0.14, 0.08), accent.material);
    bow.position.set(0.24, 0.34, 0.05);
    const knot = new Mesh(new SphereGeometry(0.05, 6, 5), accent.material);
    knot.position.set(0.24, 0.34, 0.1);
    head.add(bow, knot);
  } else if (kind === "band") {
    const band = new Mesh(
      new CylinderGeometry(0.4, 0.4, 0.07, 14),
      accent.material,
    );
    band.position.y = 0.2;
    head.add(band);
  } else if (kind === "leaf") {
    const leaf = new Mesh(new SphereGeometry(0.15, 8, 6), accent.material);
    leaf.position.set(0.22, 0.4, 0.05);
    leaf.scale.set(0.55, 1.25, 0.35);
    head.add(leaf);
  } else if (kind === "hardhat") {
    const helm = new Mesh(new SphereGeometry(0.36, 12, 10), accent.material);
    helm.position.y = 0.32;
    helm.scale.set(1.08, 0.62, 1.08);
    const brim = new Mesh(
      new CylinderGeometry(0.44, 0.44, 0.04, 14),
      accent.material,
    );
    brim.position.y = 0.26;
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
    styleId?: NpcId | "player";
  },
  uniforms: RollingUniforms,
): ActorHandles {
  const group = new Group();
  const skinTone = options.skin ?? "#f0c7a0";
  const hairColor = options.hair ?? options.accent;
  const shoeColor = options.shoe ?? "#3a2a22";
  const sleeve = options.sleeve ?? "short";
  const styleId = options.styleId ?? "player";

  const skin = createToonStandard(skinTone, uniforms, {
    flatShading: false,
    roughness: 0.62,
  });
  const shirt = createToonStandard(options.shirt, uniforms, {
    flatShading: false,
    roughness: 0.78,
  });
  const accent = createToonStandard(options.accent, uniforms, {
    flatShading: false,
  });
  const hairMat = createToonStandard(hairColor, uniforms, {
    flatShading: false,
    roughness: 0.85,
  });
  const pack = createToonStandard(options.backpack ?? "#6a4a32", uniforms, {
    flatShading: false,
  });
  const shoeMat = createToonStandard(shoeColor, uniforms, {
    flatShading: false,
    roughness: 0.9,
  });
  const soleMat = createToonStandard("#f5f0e6", uniforms, {
    flatShading: false,
    roughness: 0.95,
    rim: false,
  });

  // Total height ~1.55 — head ~48%
  const body = new Mesh(bodyLathe(), shirt.material);
  body.position.y = 0.38;
  body.castShadow = true;
  body.customDepthMaterial = shirt.depth;

  const collar = new Mesh(collarLathe(), shirt.material);
  collar.position.y = 1.08;
  collar.customDepthMaterial = shirt.depth;

  const hem = new Mesh(
    new CylinderGeometry(0.3, 0.32, 0.05, 14),
    shirt.material,
  );
  hem.position.y = 0.4;
  hem.customDepthMaterial = shirt.depth;

  const head = new Group();
  head.position.y = 1.28;
  // Soft oval chibi head
  const headMesh = new Mesh(new SphereGeometry(0.36, 18, 14), skin.material);
  headMesh.scale.set(1.02, 1.12, 1.0);
  headMesh.castShadow = true;
  headMesh.customDepthMaterial = skin.depth;

  const faceTex = createFaceTexture("neutral", false, {
    iris: options.iris ?? "#3a2a22",
  });
  const faceMat = createToonStandard("#fff6e4", uniforms, {
    flatShading: false,
    roughness: 0.55,
    rim: false,
  });
  faceMat.material.map = faceTex;
  faceMat.material.transparent = true;
  faceMat.material.needsUpdate = true;
  // Face plane on front of head (UV sphere slice via scaled sphere)
  const facePlane = new Mesh(new SphereGeometry(0.362, 18, 14), faceMat.material);
  facePlane.scale.set(1.02, 1.12, 1.0);
  // Bias slightly forward so features sit on the skin
  facePlane.position.z = 0.001;

  // Tiny 3D nose
  const nose = new Mesh(new SphereGeometry(0.045, 8, 6), skin.material);
  nose.scale.set(0.85, 0.7, 1.1);
  nose.position.set(0, -0.02, 0.34);

  // Round ears
  const earL = new Mesh(new SphereGeometry(0.08, 8, 6), skin.material);
  earL.position.set(-0.34, 0.02, 0);
  earL.scale.set(0.55, 0.85, 0.7);
  const earR = earL.clone();
  earR.position.x = 0.34;

  head.add(headMesh, facePlane, nose, earL, earR);
  addSculptedHair(head, hairMat, styleId);
  addHat(head, options.hat ?? "none", accent, uniforms);

  const armRadius = sleeve === "long" ? 0.075 : 0.07;
  const leftArm = new Group();
  leftArm.position.set(-0.34, 1.0, 0);
  const leftUpper = new Mesh(
    new CylinderGeometry(armRadius, armRadius * 1.05, sleeve === "long" ? 0.28 : 0.18, 8),
    sleeve === "long" ? shirt.material : skin.material,
  );
  leftUpper.position.y = -0.12;
  const leftFore = new Mesh(
    new CylinderGeometry(armRadius * 0.95, armRadius, 0.22, 8),
    skin.material,
  );
  leftFore.position.y = -0.34;
  const leftHand = new Mesh(new SphereGeometry(0.075, 8, 6), skin.material);
  leftHand.position.y = -0.48;
  leftArm.add(leftUpper, leftFore, leftHand);

  const rightArm = new Group();
  rightArm.position.set(0.34, 1.0, 0);
  const rightUpper = leftUpper.clone();
  const rightFore = leftFore.clone();
  const rightHand = leftHand.clone();
  rightArm.add(rightUpper, rightFore, rightHand);

  const toolSlot = new Group();
  toolSlot.position.set(0, -0.5, 0.05);
  rightArm.add(toolSlot);

  // Short legs + rounded shoes
  const leftLeg = new Mesh(
    new CylinderGeometry(0.08, 0.09, 0.28, 8),
    skin.material,
  );
  leftLeg.position.set(-0.12, 0.22, 0);
  leftLeg.castShadow = true;
  leftLeg.customDepthMaterial = skin.depth;
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.12;

  const leftShoe = new Mesh(shoeLathe(), shoeMat.material);
  leftShoe.position.set(-0.12, 0.02, 0.04);
  leftShoe.scale.set(1.15, 1, 1.35);
  leftShoe.rotation.y = 0.15;
  const leftSole = new Mesh(
    new CylinderGeometry(0.1, 0.11, 0.03, 10),
    soleMat.material,
  );
  leftSole.position.set(-0.12, 0.01, 0.05);
  leftSole.scale.set(1.1, 1, 1.3);
  const rightShoe = leftShoe.clone();
  rightShoe.position.x = 0.12;
  rightShoe.rotation.y = -0.15;
  const rightSole = leftSole.clone();
  rightSole.position.x = 0.12;

  const backpack = new Mesh(new BoxGeometry(0.32, 0.34, 0.16), pack.material);
  backpack.position.set(0, 0.85, -0.26);
  backpack.customDepthMaterial = pack.depth;

  group.add(
    body,
    collar,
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
  );

  let mood: FaceMood = "neutral";
  let blinking = false;
  const palette = { iris: options.iris ?? "#3a2a22" };

  const refreshFace = () => {
    redrawFaceTexture(faceTex, mood, blinking, palette);
  };

  const setBlink = (closed: boolean) => {
    blinking = closed;
    refreshFace();
  };

  const setWave = (amount: number) => {
    rightArm.rotation.z = -amount * 1.15;
    rightArm.rotation.x = amount * 0.4;
  };

  const setWalk = (phase: number, moving: boolean) => {
    if (!moving) {
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftArm.rotation.x = 0;
      if (rightArm.rotation.z > -0.05) rightArm.rotation.x = 0;
      return;
    }
    leftLeg.rotation.x = Math.sin(phase) * 0.55;
    rightLeg.rotation.x = Math.sin(phase + Math.PI) * 0.55;
    leftArm.rotation.x = Math.sin(phase + Math.PI) * 0.4;
    if (rightArm.rotation.z > -0.05) {
      rightArm.rotation.x = Math.sin(phase) * 0.4;
    }
  };

  const setFace = (next: FaceMood) => {
    mood = next;
    refreshFace();
  };

  // Dummy eye meshes kept for ActorHandles compatibility (blink via texture).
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
      iris: look.iris ?? "#3a2a22",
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
