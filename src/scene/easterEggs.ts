import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type IUniform,
} from "three";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type EasterInspect = {
  id: "helldivers" | "leviathan" | "crucifix";
  title: string;
  line: string;
  position: { x: number; z: number };
};

export type EasterEggHandles = {
  group: Group;
  inspectables: EasterInspect[];
  flag: Mesh;
  timeUniform: IUniform<number>;
  update: (time: number) => void;
};

/** Official Helldivers 2 Super Earth flag texture loaded in sRGB. */
function loadOfficialHelldiversFlagTexture() {
  const loader = new TextureLoader();
  const base = import.meta.env.BASE_URL || "/";
  const tex = loader.load(`${base}textures/helldivers-super-earth-flag.png`);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createHelldiversCorner(
  uniforms: RollingUniforms,
): {
  group: Group;
  flag: Mesh;
  flagBasePos: Float32Array;
  inspect: EasterInspect;
} {
  const g = new Group();
  g.name = "easter-helldivers";
  const x = -11.5;
  const z = -17.2;
  g.position.set(x, 0, z);

  const rock = createToonStandard("#8d8476", uniforms, { roughness: 0.92 });
  const metal = createToonStandard("#9aa6b4", uniforms, {
    flatShading: false,
    roughness: 0.35,
    metalness: 0.35,
  });
  const gold = createToonStandard("#f5c518", uniforms, {
    flatShading: false,
    roughness: 0.3,
    metalness: 0.4,
  });
  const wood = createToonStandard("#7d5632", uniforms, { roughness: 0.88 });

  // Rocky overlook mound
  const boulder = new Mesh(new SphereGeometry(0.9, 12, 10), rock.material);
  boulder.scale.set(1.45, 0.52, 1.15);
  boulder.position.y = 0.32;
  boulder.castShadow = true;

  // Metallic flag mast + golden finial orb
  const pole = new Mesh(new CylinderGeometry(0.045, 0.055, 3.4, 10), metal.material);
  pole.position.set(-0.2, 1.85, 0);
  pole.castShadow = true;
  const finial = new Mesh(new SphereGeometry(0.1, 10, 8), gold.material);
  finial.position.set(-0.2, 3.6, 0);

  // Flag cloth — WHITE base color so the texture is NEVER darkened, plus subtle emissive for vivid legibility!
  const flagTex = loadOfficialHelldiversFlagTexture();
  const flagMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.65,
    rim: false,
    cacheKey: "helldivers-flag-official",
  });
  flagMat.material.map = flagTex;
  flagMat.material.emissive = new Color("#ffffff");
  flagMat.material.emissiveMap = flagTex;
  flagMat.material.emissiveIntensity = 0.32;
  flagMat.material.side = DoubleSide;
  flagMat.material.needsUpdate = true;

  const flagGeo = new PlaneGeometry(1.95, 1.3, 18, 8);
  // Shift geometry so x=0 is attached right to the pole
  flagGeo.translate(0.975, 0, 0);
  const flagBasePos = new Float32Array(flagGeo.attributes.position ? flagGeo.attributes.position.array : []);
  const flag = new Mesh(flagGeo, flagMat.material);
  flag.position.set(-0.16, 2.95, 0);
  flag.castShadow = true;
  flag.name = "helldivers-flag";

  // Wooden sign post right at the foot of the mast reading « Douce Liberté »
  const signGroup = new Group();
  signGroup.position.set(1.05, 0, 0.85);
  signGroup.rotation.y = 0.22;

  const postL = new Mesh(new CylinderGeometry(0.05, 0.06, 1.05, 8), wood.material);
  postL.position.set(-0.48, 0.52, 0);
  const postR = postL.clone();
  postR.position.x = 0.48;
  const board = new Mesh(new BoxGeometry(1.5, 0.58, 0.08), wood.material);
  board.position.set(0, 1.18, 0);
  board.castShadow = true;

  const signCanvas = document.createElement("canvas");
  signCanvas.width = 512;
  signCanvas.height = 192;
  const sctx = signCanvas.getContext("2d");
  if (sctx) {
    sctx.fillStyle = "#142a52";
    sctx.fillRect(0, 0, 512, 192);
    sctx.strokeStyle = "#f5c518";
    sctx.lineWidth = 12;
    sctx.strokeRect(10, 10, 492, 172);
    sctx.fillStyle = "#f5c518";
    sctx.font = "900 54px 'Trebuchet MS', sans-serif";
    sctx.textAlign = "center";
    sctx.fillText("Douce Liberté", 256, 114);
    sctx.fillStyle = "#dce8ff";
    sctx.font = "bold 24px 'Trebuchet MS', sans-serif";
    sctx.fillText("★ SUPER-TERRE ★", 256, 156);
  }
  const signTex = new CanvasTexture(signCanvas);
  signTex.colorSpace = SRGBColorSpace;
  signTex.needsUpdate = true;

  const plate = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.6,
    rim: false,
    cacheKey: "helldivers-sign-v2",
  });
  plate.material.map = signTex;
  plate.material.emissive = new Color("#ffffff");
  plate.material.emissiveMap = signTex;
  plate.material.emissiveIntensity = 0.22;
  plate.material.needsUpdate = true;

  const signFace = new Mesh(new PlaneGeometry(1.38, 0.48), plate.material);
  signFace.position.set(0, 1.18, 0.045);
  signGroup.add(postL, postR, board, signFace);

  g.add(boulder, pole, finial, flag, signGroup);

  return {
    group: g,
    flag,
    flagBasePos,
    inspect: {
      id: "helldivers",
      title: "Douce Liberté",
      line: "Un drapeau Super-Terre battant au vent. Pour la démocratie gérée — et pour les merges sans conflit.",
      position: { x, z },
    },
  };
}

/**
 * Iconic Leviathan Axe (God of War):
 * - Tall unobstructed tree trunk (canopy raised well above the axe!)
 * - Sculpted asymmetric bearded Norse blade (ExtrudeGeometry) in forged blue-grey steel
 * - Glowing glacier-blue Nordic runes (#4deeff, bright emissive) on both blade faces
 * - Golden-bronze collar & cheek plates, curved dark-wood haft with leather wraps & pommel
 * - Wood splinters & frost crystals around the cut in the trunk
 */
function createLeviathanAxe(
  uniforms: RollingUniforms,
): { group: Group; inspect: EasterInspect } {
  const g = new Group();
  g.name = "easter-leviathan";
  const x = 12.5;
  const z = -3.5;
  g.position.set(x, 0, z);

  const bark = createToonStandard("#6a4628", uniforms, { roughness: 0.92 });
  const woodLight = createToonStandard("#d4a872", uniforms, { roughness: 0.85 });
  const haftWood = createToonStandard("#3c2618", uniforms, {
    flatShading: false,
    roughness: 0.82,
  });
  const leatherWrap = createToonStandard("#6c4426", uniforms, {
    flatShading: false,
    roughness: 0.86,
  });
  const bronze = createToonStandard("#c8963e", uniforms, {
    flatShading: false,
    roughness: 0.34,
    metalness: 0.42,
    rimColor: "#ffe8a8",
    rimStrength: 0.14,
  });
  const steel = createToonStandard("#9db6cc", uniforms, {
    flatShading: false,
    roughness: 0.28,
    metalness: 0.38,
    rimColor: "#d8f2ff",
    rimStrength: 0.18,
  });
  const frostEdge = createToonStandard("#b8ecff", uniforms, {
    flatShading: false,
    roughness: 0.22,
    rim: false,
  });
  frostEdge.material.emissive.set("#4deeff");
  frostEdge.material.emissiveIntensity = 0.65;

  const runeMat = createToonStandard("#4deeff", uniforms, {
    flatShading: false,
    roughness: 0.15,
    rim: false,
    cacheKey: "leviathan-runes",
  });
  runeMat.material.emissive.set("#28e4ff");
  runeMat.material.emissiveIntensity = 1.65;

  // Tall sturdy trunk so the axe at y=1.50 sits completely clear below the canopy!
  const trunk = new Mesh(new CylinderGeometry(0.54, 0.72, 3.9, 14), bark.material);
  trunk.position.y = 1.95;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  trunk.customDepthMaterial = bark.depth;

  // Root flares at base
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const root = new Mesh(new CylinderGeometry(0.14, 0.26, 0.75, 8), bark.material);
    root.position.set(Math.cos(a) * 0.52, 0.26, Math.sin(a) * 0.52);
    root.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    g.add(root);
  }

  // Lush foliage canopy placed HIGH (bottom > y = 3.6) so it NEVER blocks the camera!
  const foliageMat = createToonStandard("#2e7a3a", uniforms, {
    wind: true,
    cacheKey: "egg-leviathan-canopy",
  });
  const canopyMain = new Mesh(new SphereGeometry(1.45, 14, 10), foliageMat.material);
  canopyMain.position.set(0, 4.7, 0);
  canopyMain.scale.set(1.15, 0.95, 1.15);
  const canopyTop = new Mesh(new SphereGeometry(1.05, 12, 8), foliageMat.material);
  canopyTop.position.set(0.3, 5.5, -0.2);
  g.add(trunk, canopyMain, canopyTop);

  // Axe group planted diagonally into the right side of the trunk:
  // Cutting edge (-X) bites firmly into the bark, curved haft + pommel jut cleanly out to +X/+Z!
  const axe = new Group();
  axe.position.set(1.06, 1.76, 0.42);
  axe.rotation.set(0.06, -0.28, 0.30);

  // 1. Ergonomic curved dark-wood haft (TubeGeometry along a CatmullRomCurve3)
  const haftCurve = new CatmullRomCurve3([
    new Vector3(0.02, -0.92, 0),
    new Vector3(-0.04, -0.45, 0),
    new Vector3(0.01, 0.05, 0),
    new Vector3(-0.01, 0.48, 0),
    new Vector3(0.0, 0.72, 0),
  ]);
  const haft = new Mesh(new TubeGeometry(haftCurve, 24, 0.042, 10, false), haftWood.material);
  haft.castShadow = true;
  axe.add(haft);

  // Leather grip wraps along lower haft
  for (let i = 0; i < 6; i += 1) {
    const wrap = new Mesh(new TorusGeometry(0.046, 0.011, 6, 12), leatherWrap.material);
    wrap.rotation.x = Math.PI / 2 + 0.14;
    wrap.position.set(-0.025, -0.72 + i * 0.095, 0);
    axe.add(wrap);
  }

  // Ornate bronze pommel at bottom of haft
  const pommelCollar = new Mesh(new CylinderGeometry(0.052, 0.06, 0.08, 10), bronze.material);
  pommelCollar.position.set(0.02, -0.92, 0);
  const pommelCap = new Mesh(new SphereGeometry(0.068, 10, 8), bronze.material);
  pommelCap.scale.set(1, 0.85, 1);
  pommelCap.position.set(0.02, -0.98, 0);
  axe.add(pommelCollar, pommelCap);

  // Golden-bronze collar & cheek plates around the axe head eye
  const collar = new Mesh(new CylinderGeometry(0.072, 0.065, 0.24, 10), bronze.material);
  collar.position.set(0.0, 0.56, 0);
  const topCap = new Mesh(new SphereGeometry(0.072, 10, 8), bronze.material);
  topCap.scale.set(1, 0.65, 1);
  topCap.position.set(0.0, 0.70, 0);
  const cheekPlate = new Mesh(new BoxGeometry(0.18, 0.18, 0.13), bronze.material);
  cheekPlate.position.set(-0.04, 0.56, 0);
  axe.add(collar, topCap, cheekPlate);

  // 2. Sculpted asymmetric bearded Norse Leviathan blade (ExtrudeGeometry!)
  // Oriented with cutting edge toward -X (biting into the trunk!) and poll toward +X
  const bladeShape = new Shape();
  bladeShape.moveTo(0.05, 0.66); // top spine near collar
  bladeShape.quadraticCurveTo(-0.18, 0.68, -0.46, 0.84); // sweeping upper horn
  bladeShape.quadraticCurveTo(-0.62, 0.52, -0.52, 0.14); // wide curved cutting edge
  bladeShape.quadraticCurveTo(-0.34, 0.22, -0.22, 0.36); // iconic deep Norse beard cutout!
  bladeShape.quadraticCurveTo(-0.10, 0.44, 0.05, 0.46); // lower collar junction
  bladeShape.lineTo(0.16, 0.49); // blunt back poll bottom
  bladeShape.lineTo(0.18, 0.63); // blunt back poll top
  bladeShape.closePath();

  const bladeGeo = new ExtrudeGeometry(bladeShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  bladeGeo.translate(0, 0, -0.028);
  const blade = new Mesh(bladeGeo, steel.material);
  blade.castShadow = true;
  axe.add(blade);

  // Glowing glacier-blue Nordic runes engraved on BOTH faces of the blade!
  const runeStrokes: Array<[number, number, number, number, number]> = [
    // [x, y, len, thickness, rotZ]
    [-0.26, 0.58, 0.22, 0.022, 0.15], // central vertical stave
    [-0.21, 0.63, 0.11, 0.018, -0.65], // upper branch
    [-0.21, 0.53, 0.11, 0.018, 0.65], // lower branch
    [-0.38, 0.54, 0.26, 0.022, -0.18], // outer stave
    [-0.33, 0.60, 0.12, 0.018, 0.55], // rune cross
    [-0.35, 0.44, 0.14, 0.018, -0.55], // beard rune
    [-0.46, 0.50, 0.32, 0.016, -0.12], // glowing frost arc near edge
  ];
  for (const side of [-1, 1]) {
    for (const [rx, ry, len, thick, rotZ] of runeStrokes) {
      const stroke = new Mesh(new BoxGeometry(thick, len, 0.014), runeMat.material);
      stroke.position.set(rx, ry, side * 0.048);
      stroke.rotation.z = rotZ;
      axe.add(stroke);
    }
  }

  g.add(axe);

  // Wood splinters & icy frost crystals right where the blade bites into the bark (x ~ 0.48, y ~ 1.72, z ~ 0.38)
  for (let i = 0; i < 6; i += 1) {
    const splinter = new Mesh(new BoxGeometry(0.03, 0.14, 0.025), woodLight.material);
    splinter.position.set(
      0.48 + (i % 2 === 0 ? -0.05 : 0.07),
      1.52 + i * 0.08,
      0.36 + (i % 3) * 0.04,
    );
    splinter.rotation.set(0.4 * i, 0.3 * i, 0.6 - i * 0.25);
    g.add(splinter);
  }
  for (let i = 0; i < 7; i += 1) {
    const crystal = new Mesh(new ConeGeometry(0.038, 0.14, 5), frostEdge.material);
    crystal.position.set(
      0.44 + (i % 3) * 0.07,
      1.55 + (i % 4) * 0.10,
      0.38 + (i % 2) * 0.07,
    );
    crystal.rotation.set(0.5 + i * 0.2, 0.4 * i, -0.4 + i * 0.18);
    g.add(crystal);
  }

  return {
    group: g,
    inspect: {
      id: "leviathan",
      title: "Hache Léviathan",
      line: "Plantée dans le tronc — acier givré et runes bleu glacier. Un clin d’œil à Kratos, sans quitter le village.",
      position: { x, z },
    },
  };
}


/**
 * Small, discreet ~1.0m garden crucifix tucked into a quiet secluded flower garden (east-southeast edge):
 * - Low mossy garden stone pedestal (~0.34m) + delicate chamfered walnut crucifix (~0.70m, total ~1.04m)
 * - Surrounded by a cozy secluded patch of varied flowers, stepping stones, a shade tree, lanterns & small bench
 */
function createCrucifixShrine(
  uniforms: RollingUniforms,
): { group: Group; inspect: EasterInspect } {
  const g = new Group();
  g.name = "easter-crucifix";
  // Quiet, secluded corner tucked away from the central village plaza & main sightlines
  const x = 16.4;
  const z = 9.6;
  g.position.set(x, 0, z);
  g.rotation.y = -0.58;

  const stoneLight = createToonStandard("#d8d1c2", uniforms, { flatShading: false, roughness: 0.92 });
  const stoneMid = createToonStandard("#b5ad9c", uniforms, { flatShading: false, roughness: 0.94 });
  const mossMat = createToonStandard("#5c9844", uniforms, { flatShading: false, roughness: 0.9 });
  const walnut = createToonStandard("#4b301d", uniforms, {
    flatShading: false,
    roughness: 0.78,
    rimColor: "#c8a078",
    rimStrength: 0.12,
  });
  const walnutBevel = createToonStandard("#382214", uniforms, { flatShading: false, roughness: 0.84 });
  const bronze = createToonStandard("#c99d4a", uniforms, {
    flatShading: false,
    roughness: 0.34,
    metalness: 0.44,
    rimColor: "#fff0c2",
    rimStrength: 0.16,
  });
  const clothGold = createToonStandard("#e8d4a2", uniforms, { flatShading: false, roughness: 0.65 });
  const benchWood = createToonStandard("#8a5d36", uniforms, { flatShading: false, roughness: 0.85 });
  const barkMat = createToonStandard("#6a4628", uniforms, { roughness: 0.92 });
  const canopyMat = createToonStandard("#3c8c42", uniforms, {
    flatShading: false,
    roughness: 0.78,
    wind: true,
    cacheKey: "secluded-garden-tree",
  });
  const stemMat = createToonStandard("#3a8a42", uniforms, { flatShading: false, roughness: 0.85 });
  const petalMats = [
    createToonStandard("#fffdf8", uniforms, { flatShading: false, roughness: 0.72, rim: false }).material,
    createToonStandard("#a8d4f8", uniforms, { flatShading: false, roughness: 0.72, rim: false }).material,
    createToonStandard("#f7d87c", uniforms, { flatShading: false, roughness: 0.72, rim: false }).material,
    createToonStandard("#d6b8f0", uniforms, { flatShading: false, roughness: 0.72, rim: false }).material,
  ];
  const pollenMat = createToonStandard("#f5cc4c", uniforms, { flatShading: false, roughness: 0.6, rim: false });
  const candleGlow = createToonStandard("#ffdf8e", uniforms, {
    flatShading: false,
    roughness: 0.2,
    rim: false,
    cacheKey: "crucifix-candle-glow",
  });
  candleGlow.material.emissive.set("#ffb84d");
  candleGlow.material.emissiveIntensity = 1.15;

  // 1. Cozy circular mossy garden stone bed & small stepped stone base (~0.34m tall)
  const gardenSoil = new Mesh(new CylinderGeometry(2.15, 2.25, 0.06, 24), mossMat.material);
  gardenSoil.position.y = 0.03;
  gardenSoil.receiveShadow = true;
  g.add(gardenSoil);

  // Low rounded garden border stones around the flower patch
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.sin(a) > 0.78 && Math.abs(Math.cos(a)) < 0.42) continue; // little entrance path
    const st = new Mesh(new SphereGeometry(0.16 + (i % 3) * 0.03, 8, 6), i % 2 === 0 ? stoneLight.material : stoneMid.material);
    st.position.set(Math.cos(a) * 2.08, 0.07, Math.sin(a) * 2.08);
    st.scale.set(1.2, 0.55, 1.0);
    st.receiveShadow = true;
    g.add(st);
  }

  // Three stepping stones leading into the little garden
  for (let i = 0; i < 3; i += 1) {
    const step = new Mesh(new CylinderGeometry(0.24, 0.26, 0.05, 10), stoneLight.material);
    step.position.set((i % 2 === 0 ? -0.1 : 0.1), 0.03, 1.35 + i * 0.56);
    step.receiveShadow = true;
    g.add(step);
  }

  const baseTier = new Mesh(new BoxGeometry(0.56, 0.16, 0.48), stoneLight.material);
  baseTier.position.y = 0.11;
  baseTier.castShadow = true;
  baseTier.receiveShadow = true;

  const upperTier = new Mesh(new BoxGeometry(0.42, 0.16, 0.36), stoneMid.material);
  upperTier.position.y = 0.26;
  upperTier.castShadow = true;
  upperTier.receiveShadow = true;
  g.add(baseTier, upperTier);

  // 2. Small, discreet chamfered dark-walnut crucifix (~0.70m tall above stone -> total ~1.04m)
  const crossGroup = new Group();
  crossGroup.position.set(0, 0.34, 0);

  const verticalCore = new Mesh(new BoxGeometry(0.085, 0.72, 0.062), walnut.material);
  verticalCore.position.y = 0.36;
  verticalCore.castShadow = true;
  const verticalTrim = new Mesh(new BoxGeometry(0.098, 0.70, 0.042), walnutBevel.material);
  verticalTrim.position.y = 0.36;

  const horizontalCore = new Mesh(new BoxGeometry(0.44, 0.08, 0.06), walnut.material);
  horizontalCore.position.y = 0.52;
  horizontalCore.castShadow = true;
  const horizontalTrim = new Mesh(new BoxGeometry(0.42, 0.092, 0.04), walnutBevel.material);
  horizontalTrim.position.y = 0.52;

  // Small golden INRI plaque
  const inriCanvas = document.createElement("canvas");
  inriCanvas.width = 128;
  inriCanvas.height = 48;
  const ictx = inriCanvas.getContext("2d");
  if (ictx) {
    ictx.fillStyle = "#e6c36c";
    ictx.fillRect(0, 0, 128, 48);
    ictx.strokeStyle = "#8a6220";
    ictx.lineWidth = 4;
    ictx.strokeRect(3, 3, 122, 42);
    ictx.fillStyle = "#3a2410";
    ictx.font = "bold 26px Georgia, serif";
    ictx.textAlign = "center";
    ictx.textBaseline = "middle";
    ictx.fillText("INRI", 64, 25);
  }
  const inriTex = new CanvasTexture(inriCanvas);
  inriTex.colorSpace = SRGBColorSpace;
  inriTex.needsUpdate = true;
  const inriMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.45,
    rim: false,
    cacheKey: "crucifix-inri-plaque",
  });
  inriMat.material.map = inriTex;
  inriMat.material.needsUpdate = true;
  const inriFace = new Mesh(new PlaneGeometry(0.11, 0.045), inriMat.material);
  inriFace.position.set(0, 0.625, 0.036);

  // Subtle matte-bronze corpus scaled harmoniously to the small cross
  const corpus = new Group();
  corpus.position.set(0, 0, 0.042);

  const cHead = new Mesh(new SphereGeometry(0.032, 10, 8), bronze.material);
  cHead.position.set(0.008, 0.555, 0.008);
  const cTorso = new Mesh(new CylinderGeometry(0.032, 0.024, 0.16, 10), bronze.material);
  cTorso.position.set(0, 0.445, 0);
  for (const s of [-1, 1] as const) {
    const arm = new Mesh(new CylinderGeometry(0.013, 0.011, 0.18, 8), bronze.material);
    arm.position.set(s * 0.095, 0.515, 0);
    arm.rotation.z = Math.PI / 2 - s * 0.12;
    corpus.add(arm);
  }
  const cloth = new Mesh(new CylinderGeometry(0.028, 0.034, 0.075, 10), clothGold.material);
  cloth.position.set(0, 0.35, 0.004);
  for (const s of [-1, 1] as const) {
    const leg = new Mesh(new CylinderGeometry(0.014, 0.01, 0.16, 8), bronze.material);
    leg.position.set(s * 0.012, 0.255, 0.002);
    corpus.add(leg);
  }
  corpus.add(cHead, cTorso, cloth);

  crossGroup.add(verticalCore, verticalTrim, horizontalCore, horizontalTrim, inriFace, corpus);
  g.add(crossGroup);

  // 3. Two tiny warm garden vigil lanterns beside the stone base
  for (const s of [-1, 1] as const) {
    const lantern = new Group();
    lantern.position.set(s * 0.46, 0.06, 0.28);
    const lBase = new Mesh(new CylinderGeometry(0.065, 0.078, 0.14, 8), stoneLight.material);
    lBase.position.y = 0.07;
    const flame = new Mesh(new SphereGeometry(0.038, 8, 6), candleGlow.material);
    flame.position.y = 0.17;
    const lCap = new Mesh(new ConeGeometry(0.085, 0.07, 8), stoneMid.material);
    lCap.position.y = 0.23;
    lantern.add(lBase, flame, lCap);
    g.add(lantern);
  }

  // 4. Lush, varied little secluded flower garden (24 blossoms around the sanctuary)
  for (let i = 0; i < 24; i += 1) {
    const ang = (i / 24) * Math.PI * 2 + 0.15;
    if (Math.sin(ang) > 0.72 && Math.abs(Math.cos(ang)) < 0.42) continue;
    const ring = i % 2 === 0 ? 1.05 : 1.55;
    const fx = Math.cos(ang) * ring;
    const fz = Math.sin(ang) * ring;
    const flower = new Group();
    flower.position.set(fx, 0.06, fz);

    const h = 0.16 + (i % 3) * 0.04;
    const stem = new Mesh(new CylinderGeometry(0.012, 0.015, h, 6), stemMat.material);
    stem.position.y = h * 0.5;
    flower.add(stem);

    const pMat = petalMats[i % petalMats.length]!;
    for (let p = 0; p < 5; p += 1) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new Mesh(new SphereGeometry(0.044, 7, 5), pMat);
      petal.position.set(Math.cos(pa) * 0.048, h, Math.sin(pa) * 0.048);
      petal.scale.set(1.15, 0.45, 0.85);
      flower.add(petal);
    }
    const center = new Mesh(new SphereGeometry(0.03, 7, 5), pollenMat.material);
    center.position.y = h + 0.01;
    flower.add(center);
    g.add(flower);
  }

  // 5. Cozy shade tree framing the back-left of the secluded garden
  const tree = new Group();
  tree.position.set(-1.55, 0, -1.45);
  const tTrunk = new Mesh(new CylinderGeometry(0.16, 0.24, 1.8, 10), barkMat.material);
  tTrunk.position.y = 0.9;
  tTrunk.castShadow = true;
  const c1 = new Mesh(new SphereGeometry(0.95, 14, 10), canopyMat.material);
  c1.position.set(0, 2.25, 0);
  c1.castShadow = true;
  const c2 = new Mesh(new SphereGeometry(0.72, 12, 8), canopyMat.material);
  c2.position.set(0.55, 2.0, 0.25);
  const c3 = new Mesh(new SphereGeometry(0.68, 12, 8), canopyMat.material);
  c3.position.set(-0.48, 1.98, -0.18);
  tree.add(tTrunk, c1, c2, c3);
  g.add(tree);

  // 6. Small rustic wooden garden bench tucked neatly to the right
  const bench = new Group();
  bench.position.set(1.42, 0, 0.62);
  bench.rotation.y = -0.68;
  const seat = new Mesh(new BoxGeometry(0.98, 0.07, 0.36), benchWood.material);
  seat.position.y = 0.38;
  seat.castShadow = true;
  const backrest = new Mesh(new BoxGeometry(0.98, 0.24, 0.055), benchWood.material);
  backrest.position.set(0, 0.58, -0.15);
  backrest.rotation.x = -0.12;
  backrest.castShadow = true;
  for (const bx of [-0.38, 0.38]) {
    const legF = new Mesh(new BoxGeometry(0.065, 0.38, 0.065), walnutBevel.material);
    legF.position.set(bx, 0.19, 0.12);
    const legB = new Mesh(new BoxGeometry(0.065, 0.62, 0.065), walnutBevel.material);
    legB.position.set(bx, 0.31, -0.14);
    bench.add(legF, legB);
  }
  bench.add(seat, backrest);
  g.add(bench);

  return {
    group: g,
    inspect: {
      id: "crucifix",
      title: "Petit jardin à l’écart",
      line: "Un discret crucifix niché au cœur d’un petit jardin fleuri, loin du passage. Un coin paisible pour souffler.",
      position: { x, z },
    },
  };
}

export function createEasterEggs(uniforms: RollingUniforms): EasterEggHandles {
  const group = new Group();
  group.name = "easter-eggs";
  const hell = createHelldiversCorner(uniforms);
  const axe = createLeviathanAxe(uniforms);
  const crucifix = createCrucifixShrine(uniforms);
  group.add(hell.group, axe.group, crucifix.group);

  const timeUniform = { value: 0 };
  const flag = hell.flag;
  const basePos = hell.flagBasePos;

  return {
    group,
    inspectables: [hell.inspect, axe.inspect, crucifix.inspect],
    flag,
    timeUniform,
    update: (time: number) => {
      timeUniform.value = time;
      // Smooth animated wind ripple along the flag cloth (pinned at x=0 on the mast)
      const posAttr = flag.geometry.attributes.position;
      if (posAttr) {
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          const bx = basePos[i] ?? 0;
          const by = basePos[i + 1] ?? 0;
          const factor = Math.min(1, bx / 1.85);
          arr[i + 2] =
            Math.sin(bx * 3.4 - time * 3.8) * 0.095 * factor +
            Math.sin(by * 2.2 - time * 2.4) * 0.03 * factor;
        }
        posAttr.needsUpdate = true;
        flag.geometry.computeVertexNormals();
      }
    },
  };
}

export function nearestEasterInspect(
  eggs: EasterInspect[],
  x: number,
  z: number,
  radius = 2.4,
): EasterInspect | null {
  let best: EasterInspect | null = null;
  let bestD = radius;
  for (const egg of eggs) {
    const d = Math.hypot(egg.position.x - x, egg.position.z - z);
    if (d < bestD) {
      bestD = d;
      best = egg;
    }
  }
  return best;
}
