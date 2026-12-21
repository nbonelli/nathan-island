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
 * Peaceful flower-lined hillside crucifix shrine (inspectable with E):
 * - Two-tier beveled natural stone plinth with white lilies & sky-blue wildflowers
 * - Small wooden contemplation bench + warm stone vigil lanterns
 * - Chamfered dark walnut cross, golden INRI plaque, and dignified matte-bronze corpus
 */
function createCrucifixShrine(
  uniforms: RollingUniforms,
): { group: Group; inspect: EasterInspect } {
  const g = new Group();
  g.name = "easter-crucifix";
  const x = -13.6;
  const z = -2.8;
  g.position.set(x, 0, z);

  const stoneLight = createToonStandard("#dbd4c6", uniforms, {
    flatShading: false,
    roughness: 0.9,
  });
  const stoneMid = createToonStandard("#bfb7a6", uniforms, {
    flatShading: false,
    roughness: 0.92,
  });
  const walnut = createToonStandard("#4b301d", uniforms, {
    flatShading: false,
    roughness: 0.78,
    rimColor: "#c8a078",
    rimStrength: 0.12,
  });
  const walnutBevel = createToonStandard("#382214", uniforms, {
    flatShading: false,
    roughness: 0.84,
  });
  const bronze = createToonStandard("#c99d4a", uniforms, {
    flatShading: false,
    roughness: 0.34,
    metalness: 0.44,
    rimColor: "#fff0c2",
    rimStrength: 0.18,
  });
  const clothGold = createToonStandard("#e8d4a2", uniforms, {
    flatShading: false,
    roughness: 0.65,
  });
  const benchWood = createToonStandard("#8a5d36", uniforms, {
    flatShading: false,
    roughness: 0.85,
  });
  const stemMat = createToonStandard("#3a8a42", uniforms, {
    flatShading: false,
    roughness: 0.85,
  });
  const whitePetal = createToonStandard("#fffdf8", uniforms, {
    flatShading: false,
    roughness: 0.72,
    rim: false,
  });
  const bluePetal = createToonStandard("#a8d4f8", uniforms, {
    flatShading: false,
    roughness: 0.72,
    rim: false,
  });
  const pollenMat = createToonStandard("#f5cc4c", uniforms, {
    flatShading: false,
    roughness: 0.6,
    rim: false,
  });
  const candleGlow = createToonStandard("#ffdf8e", uniforms, {
    flatShading: false,
    roughness: 0.2,
    rim: false,
    cacheKey: "crucifix-candle-glow",
  });
  candleGlow.material.emissive.set("#ffb84d");
  candleGlow.material.emissiveIntensity = 1.25;

  // 1. Circular stone terrace & stepped plinth
  const terrace = new Mesh(new CylinderGeometry(1.75, 1.85, 0.1, 24), stoneMid.material);
  terrace.position.y = 0.05;
  terrace.receiveShadow = true;

  const baseTier = new Mesh(new BoxGeometry(1.18, 0.28, 1.02), stoneLight.material);
  baseTier.position.y = 0.24;
  baseTier.castShadow = true;
  baseTier.receiveShadow = true;

  const upperTier = new Mesh(new BoxGeometry(0.84, 0.34, 0.72), stoneMid.material);
  upperTier.position.y = 0.55;
  upperTier.castShadow = true;
  upperTier.receiveShadow = true;

  const capSlab = new Mesh(new BoxGeometry(0.92, 0.08, 0.8), stoneLight.material);
  capSlab.position.y = 0.74;
  capSlab.castShadow = true;

  g.add(terrace, baseTier, upperTier, capSlab);

  // 2. Chamfered dark walnut wooden cross (y = 0.78 .. 3.12)
  const crossGroup = new Group();
  crossGroup.position.set(0, 0.78, 0);

  const verticalCore = new Mesh(new BoxGeometry(0.22, 2.34, 0.16), walnut.material);
  verticalCore.position.y = 1.17;
  verticalCore.castShadow = true;
  const verticalTrim = new Mesh(new BoxGeometry(0.25, 2.28, 0.11), walnutBevel.material);
  verticalTrim.position.y = 1.17;

  const horizontalCore = new Mesh(new BoxGeometry(1.38, 0.21, 0.155), walnut.material);
  horizontalCore.position.y = 1.72;
  horizontalCore.castShadow = true;
  const horizontalTrim = new Mesh(new BoxGeometry(1.32, 0.24, 0.105), walnutBevel.material);
  horizontalTrim.position.y = 1.72;

  // Small footrest (suppedaneum)
  const footrest = new Mesh(new BoxGeometry(0.26, 0.07, 0.16), walnut.material);
  footrest.position.set(0, 0.74, 0.09);

  // Golden INRI scroll plaque above crossbar
  const inriCanvas = document.createElement("canvas");
  inriCanvas.width = 256;
  inriCanvas.height = 96;
  const ictx = inriCanvas.getContext("2d");
  if (ictx) {
    ictx.fillStyle = "#e6c36c";
    ictx.fillRect(0, 0, 256, 96);
    ictx.strokeStyle = "#8a6220";
    ictx.lineWidth = 8;
    ictx.strokeRect(6, 6, 244, 84);
    ictx.fillStyle = "#3a2410";
    ictx.font = "bold 52px Georgia, serif";
    ictx.textAlign = "center";
    ictx.textBaseline = "middle";
    ictx.fillText("INRI", 128, 50);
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
  inriMat.material.emissive = new Color("#ffe8b0");
  inriMat.material.emissiveMap = inriTex;
  inriMat.material.emissiveIntensity = 0.16;
  inriMat.material.needsUpdate = true;

  const inriBack = new Mesh(new BoxGeometry(0.32, 0.13, 0.03), bronze.material);
  inriBack.position.set(0, 2.02, 0.095);
  const inriFace = new Mesh(new PlaneGeometry(0.3, 0.115), inriMat.material);
  inriFace.position.set(0, 2.02, 0.112);

  // 3. Dignified sculpted matte-bronze/gold corpus
  const corpus = new Group();
  corpus.position.set(0, 0, 0.11);

  // Gently tilted head + subtle crown
  const cHead = new Mesh(new SphereGeometry(0.088, 14, 12), bronze.material);
  cHead.position.set(0.025, 1.80, 0.02);
  cHead.rotation.z = -0.26;
  const crown = new Mesh(new TorusGeometry(0.084, 0.014, 8, 16), bronze.material);
  crown.position.set(0.035, 1.84, 0.015);
  crown.rotation.set(Math.PI / 2 - 0.18, 0, -0.26);

  // Torso & shoulders
  const cTorso = new Mesh(new CylinderGeometry(0.092, 0.068, 0.44, 12), bronze.material);
  cTorso.position.set(0, 1.50, 0);
  cTorso.scale.set(1.15, 1, 0.72);

  // Outstretched arms along the crossbar
  for (const s of [-1, 1] as const) {
    const upperArm = new Mesh(new CylinderGeometry(0.036, 0.032, 0.56, 10), bronze.material);
    upperArm.position.set(s * 0.30, 1.70, 0);
    upperArm.rotation.z = Math.PI / 2 - s * 0.12;
    const hand = new Mesh(new SphereGeometry(0.036, 8, 6), bronze.material);
    hand.position.set(s * 0.56, 1.73, 0);
    corpus.add(upperArm, hand);
  }

  // Draped cloth (perizonium)
  const cloth = new Mesh(new CylinderGeometry(0.082, 0.096, 0.22, 12), clothGold.material);
  cloth.position.set(0, 1.24, 0.008);
  cloth.scale.set(1.1, 1, 0.85);

  // Legs resting cleanly on the footrest
  for (const s of [-1, 1] as const) {
    const leg = new Mesh(new CylinderGeometry(0.038, 0.028, 0.48, 10), bronze.material);
    leg.position.set(s * 0.032, 0.98, 0.005);
    leg.rotation.z = -s * 0.06;
    corpus.add(leg);
  }
  corpus.add(cHead, crown, cTorso, cloth);

  crossGroup.add(
    verticalCore,
    verticalTrim,
    horizontalCore,
    horizontalTrim,
    footrest,
    inriBack,
    inriFace,
    corpus,
  );
  g.add(crossGroup);

  // 4. Two warm stone vigil lanterns flanking the plinth
  for (const s of [-1, 1] as const) {
    const lantern = new Group();
    lantern.position.set(s * 0.78, 0.1, 0.62);
    const lBase = new Mesh(new CylinderGeometry(0.11, 0.13, 0.22, 8), stoneLight.material);
    lBase.position.y = 0.11;
    const flame = new Mesh(new SphereGeometry(0.065, 10, 8), candleGlow.material);
    flame.position.y = 0.27;
    const lCap = new Mesh(new ConeGeometry(0.14, 0.12, 8), stoneMid.material);
    lCap.position.y = 0.38;
    lantern.add(lBase, flame, lCap);
    g.add(lantern);
  }

  // 5. Peaceful ring of white lilies & sky-blue wildflowers around the shrine
  const flowerCount = 14;
  for (let i = 0; i < flowerCount; i += 1) {
    const ang = (i / flowerCount) * Math.PI * 2 + 0.2;
    // Leave a small clear entrance right in front (+Z)
    if (Math.sin(ang) > 0.75 && Math.abs(Math.cos(ang)) < 0.45) continue;
    const r = 1.38 + (i % 2) * 0.24;
    const fx = Math.cos(ang) * r;
    const fz = Math.sin(ang) * r;
    const flower = new Group();
    flower.position.set(fx, 0.1, fz);

    const stem = new Mesh(new CylinderGeometry(0.014, 0.018, 0.26, 6), stemMat.material);
    stem.position.y = 0.13;
    flower.add(stem);

    const petalMat = i % 3 === 0 ? bluePetal.material : whitePetal.material;
    for (let p = 0; p < 5; p += 1) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new Mesh(new SphereGeometry(0.048, 8, 6), petalMat);
      petal.position.set(Math.cos(pa) * 0.055, 0.26, Math.sin(pa) * 0.055);
      petal.scale.set(1.15, 0.45, 0.85);
      flower.add(petal);
    }
    const center = new Mesh(new SphereGeometry(0.036, 8, 6), pollenMat.material);
    center.position.y = 0.27;
    flower.add(center);
    g.add(flower);
  }

  // 6. Small wooden contemplation bench to the right side
  const bench = new Group();
  bench.position.set(1.95, 0, 1.05);
  bench.rotation.y = -0.62;
  const seat = new Mesh(new BoxGeometry(1.18, 0.08, 0.42), benchWood.material);
  seat.position.y = 0.44;
  seat.castShadow = true;
  const backrest = new Mesh(new BoxGeometry(1.18, 0.28, 0.06), benchWood.material);
  backrest.position.set(0, 0.68, -0.18);
  backrest.rotation.x = -0.12;
  backrest.castShadow = true;
  for (const bx of [-0.46, 0.46]) {
    const legF = new Mesh(new BoxGeometry(0.08, 0.44, 0.08), walnutBevel.material);
    legF.position.set(bx, 0.22, 0.14);
    const legB = new Mesh(new BoxGeometry(0.08, 0.72, 0.08), walnutBevel.material);
    legB.position.set(bx, 0.36, -0.16);
    bench.add(legF, legB);
  }
  bench.add(seat, backrest);
  g.add(bench);

  return {
    group: g,
    inspect: {
      id: "crucifix",
      title: "Calvaire de l’île",
      line: "Un coin calme et fleuri pour souffler un instant. Foi, paix et gratitude au cœur du village.",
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
