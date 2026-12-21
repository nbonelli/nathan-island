import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
  Vector3,
} from "three";
import type { NpcDefinition, NpcId } from "../data/npcs";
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
  /** smile | surprise | talk | neutral */
  setFace: (mood: "neutral" | "smile" | "surprise" | "talk") => void;
};

const NPC_LOOK: Record<
  NpcId,
  { hat?: "cap" | "bow" | "band" | "leaf" | "hardhat" | "none"; backpack: string }
> = {
  nathan: { hat: "none", backpack: "#5a3b28" },
  argent: { hat: "bow", backpack: "#c45c3e" },
  "git-thing": { hat: "leaf", backpack: "#4f7a3a" },
  geoprice: { hat: "cap", backpack: "#2f7eae" },
  vetolib: { hat: "band", backpack: "#b85a78" },
  lichii: { hat: "hardhat", backpack: "#8e3a3a" },
  work: { hat: "cap", backpack: "#3a5f8a" },
};

export function createVillager(
  options: {
    shirt: string;
    accent: string;
    skin?: string;
    hat?: "cap" | "bow" | "band" | "leaf" | "hardhat" | "none";
    backpack?: string;
  },
  uniforms: RollingUniforms,
): ActorHandles {
  const group = new Group();
  const skinTone = options.skin ?? "#f0c7a0";
  const skin = createToonStandard(skinTone, uniforms, {
    flatShading: false,
    roughness: 0.68,
  });
  const shirt = createToonStandard(options.shirt, uniforms, { flatShading: false });
  const accent = createToonStandard(options.accent, uniforms, { flatShading: false });
  const blush = createToonStandard("#f2a0a8", uniforms, { flatShading: false });
  const eyeWhite = createToonStandard("#fff8f0", uniforms, { flatShading: false });
  const pupil = createToonStandard("#3a2a22", uniforms, { flatShading: false });
  const pack = createToonStandard(options.backpack ?? "#6a4a32", uniforms, {
    flatShading: false,
  });

  const body = new Mesh(new CylinderGeometry(0.28, 0.34, 0.58, 10), shirt.material);
  body.position.y = 0.62;
  body.castShadow = true;
  body.customDepthMaterial = shirt.depth;

  const head = new Group();
  head.position.y = 1.12;
  const headMesh = new Mesh(new SphereGeometry(0.38, 14, 12), skin.material);
  headMesh.castShadow = true;
  headMesh.customDepthMaterial = skin.depth;

  const hair = new Mesh(new SphereGeometry(0.4, 12, 10), accent.material);
  hair.position.set(0, 0.12, -0.04);
  hair.scale.set(1.02, 0.72, 1.05);
  hair.customDepthMaterial = accent.depth;

  const cheekL = new Mesh(new SphereGeometry(0.07, 6, 5), blush.material);
  cheekL.position.set(-0.22, -0.06, 0.28);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.22;

  const mouthMat = createToonStandard("#c45c5c", uniforms, { flatShading: false });
  const mouth = new Mesh(new SphereGeometry(0.05, 6, 5), mouthMat.material);
  mouth.position.set(0, -0.14, 0.34);
  mouth.scale.set(0.9, 0.35, 0.45);

  const eyeL = new Group();
  eyeL.position.set(-0.13, 0.02, 0.32);
  const whiteL = new Mesh(new SphereGeometry(0.09, 8, 6), eyeWhite.material);
  whiteL.scale.set(1, 1.15, 0.7);
  const pupilL = new Mesh(new SphereGeometry(0.045, 6, 5), pupil.material);
  pupilL.position.set(0.01, 0.01, 0.05);
  eyeL.add(whiteL, pupilL);

  const eyeR = eyeL.clone();
  eyeR.position.x = 0.13;

  const leftEye = whiteL;
  const rightEye = eyeR.children[0] as Mesh;

  head.add(headMesh, hair, cheekL, cheekR, mouth, eyeL, eyeR);

  const hatKind = options.hat ?? "none";
  if (hatKind === "cap") {
    const brim = new Mesh(new CylinderGeometry(0.42, 0.42, 0.06, 12), accent.material);
    brim.position.y = 0.28;
    const dome = new Mesh(new SphereGeometry(0.28, 10, 8), accent.material);
    dome.position.set(0, 0.4, -0.05);
    dome.scale.set(1, 0.7, 1.1);
    head.add(brim, dome);
  } else if (hatKind === "bow") {
    const bow = new Mesh(new BoxGeometry(0.28, 0.14, 0.08), accent.material);
    bow.position.set(0.22, 0.32, 0.05);
    head.add(bow);
  } else if (hatKind === "band") {
    const band = new Mesh(new CylinderGeometry(0.39, 0.39, 0.08, 12), accent.material);
    band.position.y = 0.18;
    head.add(band);
  } else if (hatKind === "leaf") {
    const leaf = new Mesh(new SphereGeometry(0.16, 8, 6), accent.material);
    leaf.position.set(0.2, 0.38, 0);
    leaf.scale.set(0.6, 1.2, 0.3);
    head.add(leaf);
  } else if (hatKind === "hardhat") {
    const helm = new Mesh(new SphereGeometry(0.34, 10, 8), accent.material);
    helm.position.y = 0.28;
    helm.scale.set(1.05, 0.65, 1.05);
    head.add(helm);
  }

  const leftArm = new Group();
  leftArm.position.set(-0.38, 0.78, 0);
  const leftArmMesh = new Mesh(
    new CylinderGeometry(0.07, 0.08, 0.42, 6),
    skin.material,
  );
  leftArmMesh.position.y = -0.18;
  leftArmMesh.castShadow = true;
  leftArmMesh.customDepthMaterial = skin.depth;
  leftArm.add(leftArmMesh);

  const rightArm = new Group();
  rightArm.position.set(0.38, 0.78, 0);
  const rightArmMesh = leftArmMesh.clone();
  rightArm.add(rightArmMesh);

  const toolSlot = new Group();
  toolSlot.position.set(0, -0.35, 0.05);
  rightArm.add(toolSlot);

  const leftLeg = new Mesh(
    new CylinderGeometry(0.09, 0.1, 0.36, 6),
    accent.material,
  );
  leftLeg.position.set(-0.12, 0.2, 0);
  leftLeg.castShadow = true;
  leftLeg.customDepthMaterial = accent.depth;
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.12;

  const backpack = new Mesh(new BoxGeometry(0.34, 0.36, 0.18), pack.material);
  backpack.position.set(0, 0.72, -0.28);
  backpack.customDepthMaterial = pack.depth;

  group.add(body, head, leftArm, rightArm, leftLeg, rightLeg, backpack);

  const setBlink = (closed: boolean) => {
    leftEye.scale.y = closed ? 0.12 : 1.15;
    rightEye.scale.y = closed ? 0.12 : 1.15;
  };

  const setWave = (amount: number) => {
    rightArm.rotation.z = -amount * 1.1;
    rightArm.rotation.x = amount * 0.35;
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

  const setFace = (mood: "neutral" | "smile" | "surprise" | "talk") => {
    if (mood === "smile") {
      mouth.scale.set(1.15, 0.45, 0.5);
      mouth.position.y = -0.13;
      cheekL.scale.setScalar(1.15);
      cheekR.scale.setScalar(1.15);
    } else if (mood === "surprise") {
      mouth.scale.set(0.55, 0.7, 0.55);
      mouth.position.y = -0.15;
      leftEye.scale.set(1.15, 1.35, 0.7);
      rightEye.scale.set(1.15, 1.35, 0.7);
    } else if (mood === "talk") {
      mouth.scale.set(0.85, 0.55 + Math.random() * 0.25, 0.5);
      mouth.position.y = -0.14;
      cheekL.scale.setScalar(1);
      cheekR.scale.setScalar(1);
    } else {
      mouth.scale.set(0.9, 0.35, 0.45);
      mouth.position.y = -0.14;
      cheekL.scale.setScalar(1);
      cheekR.scale.setScalar(1);
      leftEye.scale.set(1, 1.15, 0.7);
      rightEye.scale.set(1, 1.15, 0.7);
    }
  };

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
      hat: look.hat ?? "none",
      backpack: look.backpack,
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
