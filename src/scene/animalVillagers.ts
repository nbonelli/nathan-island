import {
  BoxGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from "three";
import type { NpcDefinition, NpcId } from "../data/npcs";
import {
  createArthurMorganHat,
  shoeLathe,
  type ActorHandles,
} from "./characters";
import {
  createFaceTexture,
  redrawFaceTexture,
  type FaceMood,
} from "./faceTexture";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type AnimalSpecies =
  | "shiba"
  | "redpanda"
  | "cat"
  | "duck"
  | "rabbit"
  | "fox"
  | "owl";

type OutfitPattern =
  | "leaf"
  | "stripes"
  | "star"
  | "polka"
  | "plaid"
  | "adventurer"
  | "cardigan";

type AnimalSpec = {
  species: AnimalSpecies;
  fur: string;
  secondary: string;
  innerEar: string;
  nose: string;
  iris: string;
  lashes?: boolean;
  hideMouth?: boolean;
  pattern: OutfitPattern;
  outfitPrimary: string;
  outfitSecondary: string;
  hat?: "arthur";
  glasses?: boolean;
};

const ANIMAL_SPECS: Record<NpcId, AnimalSpec> = {
  nathan: {
    species: "shiba",
    fur: "#e39b48",
    secondary: "#fff4e0",
    innerEar: "#f2a6a6",
    nose: "#2c1e18",
    iris: "#3a5a8a",
    pattern: "leaf",
    outfitPrimary: "#3494d4",
    outfitSecondary: "#e6f8ff",
  },
  argent: {
    species: "redpanda",
    fur: "#c9522c",
    secondary: "#fff5e8",
    innerEar: "#3b2318",
    nose: "#281a14",
    iris: "#6a3c22",
    lashes: true,
    pattern: "stripes",
    outfitPrimary: "#e2684c",
    outfitSecondary: "#fff7ea",
  },
  "git-thing": {
    species: "cat",
    fur: "#6c7fd8",
    secondary: "#eef1ff",
    innerEar: "#f4a2b8",
    nose: "#eb7e9a",
    iris: "#2e7a52",
    pattern: "star",
    outfitPrimary: "#4a9c52",
    outfitSecondary: "#ffe056",
  },
  geoprice: {
    species: "duck",
    fur: "#f2bc42",
    secondary: "#ffe699",
    innerEar: "#f2bc42",
    nose: "#f07c24",
    iris: "#2c689c",
    lashes: true,
    hideMouth: true,
    pattern: "polka",
    outfitPrimary: "#3e9ad6",
    outfitSecondary: "#ffffff",
  },
  vetolib: {
    species: "rabbit",
    fur: "#f7eadc",
    secondary: "#ffffff",
    innerEar: "#f4a6b8",
    nose: "#eb7e9a",
    iris: "#8c4a6e",
    lashes: true,
    pattern: "plaid",
    outfitPrimary: "#e66e94",
    outfitSecondary: "#ffdbe7",
  },
  lichii: {
    species: "fox",
    fur: "#df6b28",
    secondary: "#fff1dc",
    innerEar: "#ffe8cc",
    nose: "#231a16",
    iris: "#5a3c22",
    pattern: "adventurer",
    outfitPrimary: "#9e3a3a",
    outfitSecondary: "#f2d8b2",
    hat: "arthur",
  },
  work: {
    species: "owl",
    fur: "#c49a6c",
    secondary: "#faf0dc",
    innerEar: "#7a5230",
    nose: "#e8a82e",
    iris: "#3a5678",
    lashes: true,
    hideMouth: true,
    pattern: "cardigan",
    outfitPrimary: "#365684",
    outfitSecondary: "#fff7ea",
    glasses: true,
  },
};

/** Plump, cuddly ACNH animal villager torso (classic pear-shaped ACNH silhouette). */
function animalBodyLathe(): LatheGeometry {
  const pts = [
    new Vector2(0.01, 0.0),
    new Vector2(0.22, 0.02),
    new Vector2(0.275, 0.14),
    new Vector2(0.265, 0.30),
    new Vector2(0.225, 0.44),
    new Vector2(0.165, 0.54),
    new Vector2(0.11, 0.59),
    new Vector2(0.01, 0.60),
  ];
  return new LatheGeometry(pts, 20);
}

/** Colorful ACNH patterned clothing textures (leaf print, polka dots, stripes, star, plaid, cardigan). */
function makeOutfitTexture(
  pattern: OutfitPattern,
  primary: string,
  secondary: string,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 256);

    if (pattern === "leaf") {
      ctx.fillStyle = secondary;
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 8; col += 1) {
          const x = col * 64 + (row % 2) * 32 + 16;
          const y = row * 64 + 32;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((row + col) * 0.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (pattern === "stripes") {
      ctx.fillStyle = secondary;
      for (let y = 18; y < 256; y += 38) {
        ctx.fillRect(0, y, 512, 16);
      }
    } else if (pattern === "polka") {
      ctx.fillStyle = secondary;
      for (let row = 0; row < 5; row += 1) {
        for (let col = 0; col < 10; col += 1) {
          const x = col * 52 + (row % 2) * 26 + 14;
          const y = row * 52 + 24;
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === "plaid") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      for (let x = 0; x < 512; x += 48) ctx.fillRect(x, 0, 18, 256);
      for (let y = 0; y < 256; y += 48) ctx.fillRect(0, y, 512, 18);
      ctx.fillStyle = secondary;
      for (let x = 22; x < 512; x += 48) ctx.fillRect(x, 0, 5, 256);
      for (let y = 22; y < 256; y += 48) ctx.fillRect(0, y, 512, 5);
    } else if (pattern === "star") {
      // Big bright star on front (+Z = u ~ 128)
      ctx.fillStyle = secondary;
      const cx = 128;
      const cy = 132;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 44 : 18;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (pattern === "cardigan") {
      // Cream blouse center panel + buttons on front (+Z = u ~ 128)
      ctx.fillStyle = secondary;
      ctx.fillRect(92, 0, 72, 256);
      ctx.fillStyle = "#e6be64";
      for (let y = 76; y <= 200; y += 42) {
        ctx.beginPath();
        ctx.arc(128, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern === "adventurer") {
      // Frontier vest center strip + gold buttons + leather belt band
      ctx.fillStyle = secondary;
      ctx.fillRect(102, 0, 52, 256);
      ctx.fillStyle = "#5c3b24";
      ctx.fillRect(0, 178, 512, 26);
      ctx.fillStyle = "#e2b858";
      ctx.fillRect(114, 174, 28, 34);
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an original, cute ACNH-style animal villager with animated tail, twitching ears,
 * expressive eyes, sculpted muzzle/beak, and vibrant patterned outfit.
 */
export function createAnimalNpcActor(
  npc: NpcDefinition,
  uniforms: RollingUniforms,
): ActorHandles {
  const spec = ANIMAL_SPECS[npc.id];
  const group = new Group();

  const furMat = createToonStandard(spec.fur, uniforms, {
    flatShading: false,
    roughness: 0.72,
    rimStrength: 0.1,
  });
  const secMat = createToonStandard(spec.secondary, uniforms, {
    flatShading: false,
    roughness: 0.76,
    rimStrength: 0.06,
  });
  const innerEarMat = createToonStandard(spec.innerEar, uniforms, {
    flatShading: false,
    roughness: 0.78,
    rim: false,
  });
  const noseMat = createToonStandard(spec.nose, uniforms, {
    flatShading: false,
    roughness: 0.42,
    rim: false,
  });
  const darkMat = createToonStandard("#3a241a", uniforms, {
    flatShading: false,
    roughness: 0.8,
  });
  const whiteMat = createToonStandard("#fffaf0", uniforms, {
    flatShading: false,
    roughness: 0.84,
    rim: false,
  });
  const outfitMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.8,
    cacheKey: `animal-outfit-${npc.id}`,
  });
  outfitMat.material.map = makeOutfitTexture(
    spec.pattern,
    spec.outfitPrimary,
    spec.outfitSecondary,
  );
  outfitMat.material.needsUpdate = true;

  const sleeveMat = createToonStandard(spec.outfitPrimary, uniforms, {
    flatShading: false,
    roughness: 0.8,
  });

  // 1. Plump ACNH animal torso (y = 0.34 .. 0.94)
  const body = new Mesh(animalBodyLathe(), outfitMat.material);
  body.position.y = 0.34;
  body.castShadow = true;
  body.customDepthMaterial = outfitMat.depth;

  const collar = new Mesh(new TorusGeometry(0.145, 0.03, 8, 18), whiteMat.material);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.92, 0.01);

  // 2. Expressive Animal Head (y = 1.24)
  const head = new Group();
  head.position.y = 1.24;

  const headMesh = new Mesh(new SphereGeometry(0.365, 24, 18), furMat.material);
  headMesh.scale.set(1.06, 0.98, 0.98);
  headMesh.castShadow = true;
  headMesh.customDepthMaterial = furMat.depth;
  head.add(headMesh);

  // Expressive ACNH animal face texture
  const faceTex = createFaceTexture("neutral", false, {
    style: "animal",
    iris: spec.iris,
    lashes: Boolean(spec.lashes),
    hideMouth: Boolean(spec.hideMouth),
  });
  const faceMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.52,
    rim: false,
    cacheKey: `animal-face-${npc.id}`,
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
      0.372,
      24,
      18,
      Math.PI * 0.5 - 0.66,
      1.32,
      Math.PI * 0.5 - 0.50,
      1.04,
    ),
    faceMat.material,
  );
  facePlane.scale.set(1.06, 0.98, 0.98);
  head.add(facePlane);

  // Ear pivot groups for subtle live twitch animations
  const earLPivot = new Group();
  const earRPivot = new Group();
  head.add(earLPivot, earRPivot);

  // Species-specific muzzle/beak, markings & ears
  if (spec.species === "fox") {
    // Cream fox cheek tufts + pointed fox muzzle + glossy dark nose
    const muzzle = new Mesh(new ConeGeometry(0.145, 0.28, 14), secMat.material);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.075, 0.36);
    muzzle.scale.set(1.12, 1.0, 0.82);
    head.add(muzzle);

    for (const s of [-1, 1] as const) {
      const cheek = new Mesh(new SphereGeometry(0.155, 12, 10), secMat.material);
      cheek.position.set(s * 0.21, -0.11, 0.20);
      cheek.scale.set(1.15, 0.72, 0.82);
      head.add(cheek);
    }

    const nose = new Mesh(new SphereGeometry(0.044, 10, 8), noseMat.material);
    nose.position.set(0, -0.055, 0.49);
    nose.scale.set(1.15, 0.85, 0.9);
    head.add(nose);

    // Big pointed fox ears angled cleanly out to the sides so they peek beneath Arthur Morgan's hat!
    for (const [side, pivot] of [
      [-1, earLPivot],
      [1, earRPivot],
    ] as const) {
      pivot.position.set(side * 0.27, 0.21, -0.01);
      pivot.rotation.z = -side * 0.52;
      const outer = new Mesh(new ConeGeometry(0.125, 0.34, 12), furMat.material);
      outer.position.y = 0.14;
      outer.scale.set(1.0, 1.0, 0.55);
      const inner = new Mesh(new ConeGeometry(0.075, 0.23, 10), innerEarMat.material);
      inner.position.set(0, 0.12, 0.036);
      inner.scale.set(1.0, 1.0, 0.45);
      const earTip = new Mesh(new ConeGeometry(0.055, 0.10, 10), darkMat.material);
      earTip.position.y = 0.28;
      earTip.scale.set(1.0, 1.0, 0.55);
      pivot.add(outer, inner, earTip);
    }
  } else if (spec.species === "shiba") {
    // Plump cream Shiba muzzle + cream cheek puffs + cute eyebrow dots
    const muzzle = new Mesh(new SphereGeometry(0.145, 14, 12), secMat.material);
    muzzle.position.set(0, -0.085, 0.32);
    muzzle.scale.set(1.22, 0.86, 1.0);
    head.add(muzzle);

    for (const s of [-1, 1] as const) {
      const browDot = new Mesh(new SphereGeometry(0.032, 8, 6), secMat.material);
      browDot.position.set(s * 0.115, 0.13, 0.335);
      browDot.scale.set(1.1, 0.8, 0.5);
      head.add(browDot);
    }

    const nose = new Mesh(new SphereGeometry(0.046, 10, 8), noseMat.material);
    nose.position.set(0, -0.045, 0.45);
    nose.scale.set(1.2, 0.85, 0.9);
    head.add(nose);

    for (const [side, pivot] of [
      [-1, earLPivot],
      [1, earRPivot],
    ] as const) {
      pivot.position.set(side * 0.23, 0.27, 0.01);
      pivot.rotation.z = -side * 0.28;
      const outer = new Mesh(new ConeGeometry(0.11, 0.26, 12), furMat.material);
      outer.position.y = 0.11;
      outer.scale.set(1.0, 1.0, 0.62);
      const inner = new Mesh(new ConeGeometry(0.065, 0.17, 10), innerEarMat.material);
      inner.position.set(0, 0.095, 0.036);
      inner.scale.set(1.0, 1.0, 0.45);
      pivot.add(outer, inner);
    }
  } else if (spec.species === "redpanda") {
    // Cream muzzle + white cheek stripes + white-rimmed rounded bear/panda ears
    const muzzle = new Mesh(new SphereGeometry(0.14, 14, 12), secMat.material);
    muzzle.position.set(0, -0.08, 0.32);
    muzzle.scale.set(1.2, 0.84, 0.95);
    head.add(muzzle);

    for (const s of [-1, 1] as const) {
      const cheekPatch = new Mesh(new SphereGeometry(0.11, 10, 8), secMat.material);
      cheekPatch.position.set(s * 0.21, -0.08, 0.24);
      cheekPatch.scale.set(1.1, 0.85, 0.6);
      head.add(cheekPatch);
    }

    const nose = new Mesh(new SphereGeometry(0.042, 10, 8), noseMat.material);
    nose.position.set(0, -0.048, 0.44);
    nose.scale.set(1.15, 0.85, 0.9);
    head.add(nose);

    for (const [side, pivot] of [
      [-1, earLPivot],
      [1, earRPivot],
    ] as const) {
      pivot.position.set(side * 0.26, 0.28, -0.01);
      pivot.rotation.z = -side * 0.32;
      const rim = new Mesh(new SphereGeometry(0.115, 12, 10), secMat.material);
      rim.scale.set(1.0, 1.08, 0.48);
      const inner = new Mesh(new SphereGeometry(0.082, 10, 8), innerEarMat.material);
      inner.position.set(0, -0.005, 0.024);
      inner.scale.set(1.0, 1.0, 0.42);
      pivot.add(rim, inner);
    }
  } else if (spec.species === "cat") {
    // Soft cat muzzle + dainty pink nose + pointed periwinkle cat ears
    const muzzle = new Mesh(new SphereGeometry(0.115, 12, 10), secMat.material);
    muzzle.position.set(0, -0.075, 0.32);
    muzzle.scale.set(1.3, 0.78, 0.75);
    head.add(muzzle);

    const nose = new Mesh(new ConeGeometry(0.032, 0.038, 3), noseMat.material);
    nose.position.set(0, -0.045, 0.405);
    nose.rotation.set(Math.PI * 0.5, 0, Math.PI);
    head.add(nose);

    // Cute tiny cat whiskers
    for (const s of [-1, 1] as const) {
      for (const wy of [-0.055, -0.09]) {
        const w = new Mesh(new CylinderGeometry(0.006, 0.006, 0.14, 6), darkMat.material);
        w.position.set(s * 0.26, wy, 0.26);
        w.rotation.z = Math.PI / 2 + s * (wy < -0.07 ? 0.14 : -0.08);
        head.add(w);
      }
    }

    for (const [side, pivot] of [
      [-1, earLPivot],
      [1, earRPivot],
    ] as const) {
      pivot.position.set(side * 0.24, 0.27, 0.0);
      pivot.rotation.z = -side * 0.25;
      const outer = new Mesh(new ConeGeometry(0.115, 0.27, 12), furMat.material);
      outer.position.y = 0.11;
      outer.scale.set(1.0, 1.0, 0.52);
      const inner = new Mesh(new ConeGeometry(0.068, 0.18, 10), innerEarMat.material);
      inner.position.set(0, 0.095, 0.032);
      inner.scale.set(1.0, 1.0, 0.42);
      pivot.add(outer, inner);
    }
  } else if (spec.species === "duck") {
    // Cute rounded flat orange duck bill + adorable golden head feather tuft
    const billTop = new Mesh(new SphereGeometry(0.125, 14, 10), noseMat.material);
    billTop.position.set(0, -0.075, 0.375);
    billTop.scale.set(1.22, 0.48, 1.15);
    const billBot = new Mesh(new SphereGeometry(0.095, 12, 8), noseMat.material);
    billBot.position.set(0, -0.115, 0.355);
    billBot.scale.set(1.02, 0.38, 0.95);
    head.add(billTop, billBot);

    // Cute top feather tuft (mounted in earLPivot so it bobs playfully)
    earLPivot.position.set(0, 0.355, 0.03);
    const tuft1 = new Mesh(new SphereGeometry(0.068, 10, 8), furMat.material);
    tuft1.position.set(-0.02, 0.04, 0);
    tuft1.scale.set(0.7, 1.3, 0.7);
    tuft1.rotation.z = 0.28;
    const tuft2 = new Mesh(new SphereGeometry(0.055, 10, 8), furMat.material);
    tuft2.position.set(0.04, 0.03, -0.01);
    tuft2.scale.set(0.7, 1.15, 0.7);
    tuft2.rotation.z = -0.35;
    earLPivot.add(tuft1, tuft2);
  } else if (spec.species === "rabbit") {
    // Plump white bunny muzzle + pink nose + tall bicolore articulated rabbit ears!
    const muzzle = new Mesh(new SphereGeometry(0.115, 12, 10), secMat.material);
    muzzle.position.set(0, -0.075, 0.325);
    muzzle.scale.set(1.28, 0.82, 0.82);
    head.add(muzzle);

    const nose = new Mesh(new SphereGeometry(0.034, 10, 8), noseMat.material);
    nose.position.set(0, -0.045, 0.415);
    nose.scale.set(1.2, 0.85, 0.85);
    head.add(nose);

    for (const [side, pivot] of [
      [-1, earLPivot],
      [1, earRPivot],
    ] as const) {
      pivot.position.set(side * 0.16, 0.32, -0.01);
      pivot.rotation.z = -side * 0.16;
      const outer = new Mesh(new SphereGeometry(0.095, 12, 12), furMat.material);
      outer.position.y = 0.23;
      outer.scale.set(0.85, 2.55, 0.48);
      const inner = new Mesh(new SphereGeometry(0.062, 10, 10), innerEarMat.material);
      inner.position.set(0, 0.22, 0.028);
      inner.scale.set(0.76, 2.25, 0.35);
      pivot.add(outer, inner);
    }
  } else if (spec.species === "owl") {
    // Cream facial disc + cute golden triangular owl beak + tufted owl ear-brows
    const disc = new Mesh(new SphereGeometry(0.285, 18, 14), secMat.material);
    disc.position.set(0, -0.03, 0.045);
    disc.scale.set(1.0, 0.92, 0.86);
    head.add(disc);

    const beak = new Mesh(new ConeGeometry(0.056, 0.115, 4), noseMat.material);
    beak.position.set(0, -0.065, 0.385);
    beak.rotation.set(Math.PI * 0.56, Math.PI * 0.25, 0);
    head.add(beak);

    for (const [side, pivot] of [
      [-1, earLPivot],
      [1, earRPivot],
    ] as const) {
      pivot.position.set(side * 0.23, 0.26, 0.08);
      pivot.rotation.z = -side * 0.45;
      const tuft = new Mesh(new ConeGeometry(0.085, 0.24, 10), innerEarMat.material);
      tuft.position.y = 0.1;
      tuft.scale.set(1.0, 1.0, 0.48);
      pivot.add(tuft);
    }
  }

  // Optional accessories: Arthur Morgan cowboy hat (Litchi) & round glasses (Clara)
  if (spec.hat === "arthur") {
    const hat = createArthurMorganHat(uniforms);
    hat.position.set(0, 0.27, -0.01);
    hat.scale.setScalar(1.04);
    head.add(hat);
  }

  if (spec.glasses) {
    const frameMat = createToonStandard("#4e3a2c", uniforms, {
      flatShading: false,
      roughness: 0.38,
      metalness: 0.35,
    });
    const lensL = new Mesh(new TorusGeometry(0.095, 0.014, 8, 20), frameMat.material);
    lensL.position.set(-0.125, 0.015, 0.378);
    const lensR = lensL.clone();
    lensR.position.x = 0.125;
    const bridge = new Mesh(new BoxGeometry(0.07, 0.015, 0.015), frameMat.material);
    bridge.position.set(0, 0.02, 0.38);
    head.add(lensL, lensR, bridge);
  }

  // 3. Animated 3D Species Tail (mounted in tailPivot at lower back)
  const tailPivot = new Group();
  tailPivot.position.set(0, 0.46, -0.24);
  if (spec.species === "fox") {
    const mainTail = new Mesh(new SphereGeometry(0.145, 14, 12), furMat.material);
    mainTail.position.set(0, 0.06, -0.18);
    mainTail.scale.set(0.88, 0.92, 1.85);
    mainTail.rotation.x = 0.32;
    const whiteTip = new Mesh(new ConeGeometry(0.115, 0.22, 12), secMat.material);
    whiteTip.position.set(0, 0.14, -0.40);
    whiteTip.rotation.x = -Math.PI / 2 + 0.32;
    tailPivot.add(mainTail, whiteTip);
  } else if (spec.species === "redpanda") {
    const segments = 5;
    for (let i = 0; i < segments; i += 1) {
      const seg = new Mesh(
        new SphereGeometry(0.118 - i * 0.01, 12, 10),
        i % 2 === 0 ? furMat.material : darkMat.material,
      );
      seg.position.set(0, 0.02 + i * 0.032, -0.09 - i * 0.09);
      seg.scale.set(0.95, 0.92, 1.15);
      tailPivot.add(seg);
    }
  } else if (spec.species === "shiba") {
    const curl = new Mesh(new TorusGeometry(0.115, 0.056, 10, 18, Math.PI * 1.45), furMat.material);
    curl.position.set(0, 0.14, -0.10);
    curl.rotation.y = Math.PI / 2;
    curl.rotation.z = 0.4;
    tailPivot.add(curl);
  } else if (spec.species === "cat") {
    const seg1 = new Mesh(new CylinderGeometry(0.038, 0.044, 0.26, 10), furMat.material);
    seg1.position.set(0, 0.06, -0.12);
    seg1.rotation.x = -1.05;
    const seg2 = new Mesh(new CylinderGeometry(0.034, 0.038, 0.22, 10), furMat.material);
    seg2.position.set(0, 0.20, -0.25);
    seg2.rotation.x = -0.35;
    const tip = new Mesh(new SphereGeometry(0.04, 8, 6), secMat.material);
    tip.position.set(0, 0.30, -0.28);
    tailPivot.add(seg1, seg2, tip);
  } else if (spec.species === "rabbit") {
    const pom = new Mesh(new SphereGeometry(0.11, 12, 10), secMat.material);
    pom.position.set(0, 0.03, -0.09);
    tailPivot.add(pom);
  } else if (spec.species === "duck" || spec.species === "owl") {
    const tailFeather = new Mesh(new ConeGeometry(0.11, 0.22, 10), furMat.material);
    tailFeather.position.set(0, 0.02, -0.12);
    tailFeather.rotation.x = -Math.PI * 0.62;
    tailFeather.scale.set(1.15, 1.0, 0.52);
    tailPivot.add(tailFeather);
  }

  // 4. Cute stubby ACNH animal arms (wings for owl/duck, paws for mammals)
  const buildArm = (side: -1 | 1): Group => {
    const arm = new Group();
    arm.position.set(side * 0.245, 0.84, 0);
    arm.rotation.z = side * 0.28;

    const sleeve = new Mesh(new SphereGeometry(0.088, 10, 8), sleeveMat.material);
    sleeve.scale.set(0.95, 1.15, 0.95);
    arm.add(sleeve);

    const pawMat = spec.species === "redpanda" ? darkMat.material : furMat.material;
    const limb = new Mesh(new CylinderGeometry(0.062, 0.056, 0.22, 10), pawMat);
    limb.position.y = -0.15;
    limb.castShadow = true;
    arm.add(limb);

    const paw = new Mesh(new SphereGeometry(0.065, 10, 8), pawMat);
    paw.position.y = -0.27;
    arm.add(paw);

    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const toolSlot = new Group();
  toolSlot.position.set(0, -0.28, 0.05);
  rightArm.add(toolSlot);

  // 5. Cute stubby ACNH animal legs & paws (grouped so they swing cleanly when walking)
  const buildLeg = (side: -1 | 1): Group => {
    const leg = new Group();
    leg.position.set(side * 0.11, 0.34, 0);

    const pawMat =
      spec.species === "duck" || spec.species === "owl"
        ? noseMat.material
        : spec.species === "redpanda"
          ? darkMat.material
          : furMat.material;

    const thigh = new Mesh(new CylinderGeometry(0.072, 0.068, 0.24, 10), pawMat);
    thigh.position.y = -0.12;
    thigh.castShadow = true;
    leg.add(thigh);

    const foot = new Mesh(shoeLathe(), pawMat);
    foot.position.set(0, -0.33, 0.03);
    foot.scale.set(1.05, 0.95, 1.3);
    foot.castShadow = true;
    leg.add(foot);

    return leg;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  group.add(body, collar, head, tailPivot, leftArm, rightArm, leftLeg, rightLeg);

  let mood: FaceMood = "neutral";
  let blinking = false;
  let hopT = 0;
  const seed = npc.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 0.37;

  const facePalette = {
    style: "animal" as const,
    iris: spec.iris,
    lashes: Boolean(spec.lashes),
    hideMouth: Boolean(spec.hideMouth),
  };

  const refreshFace = () => {
    redrawFaceTexture(faceTex, mood, blinking, facePalette);
  };

  const setBlink = (closed: boolean) => {
    blinking = closed;
    refreshFace();
  };

  const setWave = (amount: number) => {
    rightArm.rotation.z = 0.28 + amount * 1.25;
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
    leftLeg.rotation.x = Math.sin(phase) * 0.58;
    rightLeg.rotation.x = Math.sin(phase + Math.PI) * 0.58;
    leftArm.rotation.x = Math.sin(phase + Math.PI) * 0.44;
    if (rightArm.rotation.z < 0.35) {
      rightArm.rotation.x = Math.sin(phase) * 0.44;
    }
  };

  const setFace = (next: FaceMood) => {
    if (next === mood) return;
    mood = next;
    refreshFace();
  };

  const triggerHop = () => {
    hopT = 0.52;
  };

  const animateIdle = (time: number, dt: number, lookYaw = 0) => {
    // 1. Continuous lively tail wag / sway
    const wagSpeed = spec.species === "shiba" || spec.species === "fox" ? 6.4 : 4.2;
    const wagAmp = spec.species === "rabbit" ? 0.16 : 0.34;
    tailPivot.rotation.y = Math.sin(time * wagSpeed + seed) * wagAmp;
    if (spec.species === "rabbit" || spec.species === "duck") {
      tailPivot.rotation.x = Math.sin(time * 7.5 + seed) * 0.14;
    }

    // 2. Subtle periodic ear twitch
    const twitchCycle = (time * 0.9 + seed) % 4.5;
    const twitch =
      twitchCycle < 0.25 ? Math.sin((twitchCycle / 0.25) * Math.PI) * 0.18 : 0;
    const baseEarZ =
      spec.species === "fox"
        ? 0.52
        : spec.species === "owl"
          ? 0.45
          : spec.species === "rabbit"
            ? 0.16
            : 0.28;
    if (spec.species === "duck") {
      earLPivot.rotation.z = Math.sin(time * 3.8 + seed) * 0.12;
    } else {
      earLPivot.rotation.z = baseEarZ + twitch;
      earRPivot.rotation.z = -baseEarZ - twitch * 0.6;
    }

    // 3. Smooth head look toward player when nearby + gentle breathing bob
    const clampedYaw = Math.max(-0.55, Math.min(0.55, lookYaw));
    head.rotation.y += (clampedYaw - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.z = Math.sin(time * 2.1 + seed) * 0.035;

    // 4. Joyful hop animation when interacting or mirroring emotes
    if (hopT > 0) {
      hopT = Math.max(0, hopT - dt);
      const u = 1 - hopT / 0.52;
      const bounce = Math.sin(u * Math.PI) * 0.34;
      group.position.y = Math.max(group.position.y, bounce);
    }
  };

  group.position.set(npc.position.x, 0, npc.position.z);
  group.userData.npcId = npc.id;
  group.traverse((child) => {
    child.userData.npcId = npc.id;
  });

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
    animateIdle,
    triggerHop,
  };
}
