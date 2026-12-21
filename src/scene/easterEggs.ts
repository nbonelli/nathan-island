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
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type IUniform,
} from "three";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type EasterInspect = {
  id: "helldivers" | "leviathan";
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

/** High-resolution 1024×640 Super-Earth / Helldivers 2 banner in sRGB. */
function helldiversFlagTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  // Deep Super-Earth night blue field with subtle diagonal sheen
  const bg = ctx.createLinearGradient(0, 0, 1024, 640);
  bg.addColorStop(0, "#10244a");
  bg.addColorStop(0.5, "#1a386e");
  bg.addColorStop(1, "#122954");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle diagonal heraldic bands
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, 180);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  // Bold bright gold double border (#f5c518)
  ctx.strokeStyle = "#f5c518";
  ctx.lineWidth = 24;
  ctx.strokeRect(20, 20, 984, 600);
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 928, 544);

  // Corner stars
  const drawStar = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = "#f5c518";
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.36;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawStar(98, 98, 22);
  drawStar(926, 98, 22);
  drawStar(98, 542, 22);
  drawStar(926, 542, 22);

  // Sweeping Super-Earth golden wings behind skull
  ctx.fillStyle = "#f5c518";
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(512, 275);
    ctx.scale(dir, 1);
    // 3 sharp stylized wing feathers
    for (let f = 0; f < 3; f += 1) {
      ctx.beginPath();
      ctx.moveTo(76, -15 + f * 32);
      ctx.lineTo(295 - f * 36, -78 + f * 44);
      ctx.lineTo(265 - f * 32, -42 + f * 42);
      ctx.lineTo(84, 10 + f * 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Central Super-Earth emblem ring
  ctx.strokeStyle = "#f5c518";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(512, 270, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#0e1f40";
  ctx.beginPath();
  ctx.arc(512, 270, 110, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Helldivers 2 stylized angular golden skull
  ctx.fillStyle = "#f5c518";
  // Cranium dome
  ctx.beginPath();
  ctx.arc(512, 246, 74, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(584, 272);
  ctx.lineTo(562, 314);
  ctx.lineTo(552, 356);
  ctx.lineTo(472, 356);
  ctx.lineTo(462, 314);
  ctx.lineTo(440, 272);
  ctx.closePath();
  ctx.fill();

  // Dark angular eye sockets (classic Helldivers visor-brow look)
  ctx.fillStyle = "#0e1f40";
  ctx.beginPath();
  ctx.moveTo(458, 250);
  ctx.lineTo(502, 264);
  ctx.lineTo(494, 294);
  ctx.lineTo(462, 286);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(566, 250);
  ctx.lineTo(522, 264);
  ctx.lineTo(530, 294);
  ctx.lineTo(562, 286);
  ctx.closePath();
  ctx.fill();

  // Nasal triangle
  ctx.beginPath();
  ctx.moveTo(512, 286);
  ctx.lineTo(500, 314);
  ctx.lineTo(524, 314);
  ctx.closePath();
  ctx.fill();

  // Segmented teeth slits
  for (let t = -2; t <= 2; t += 1) {
    ctx.fillRect(512 + t * 15 - 3, 330, 6, 28);
  }

  // Top center star above emblem
  drawStar(512, 114, 28);

  // Crisp gold typography
  ctx.fillStyle = "#f5c518";
  ctx.font = "900 58px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SUPER-TERRE", 512, 472);

  ctx.fillStyle = "#ffe580";
  ctx.font = "bold 36px 'Trebuchet MS', sans-serif";
  ctx.fillText("DOUCE LIBERTÉ", 512, 530);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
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
  const flagTex = helldiversFlagTexture();
  const flagMat = createToonStandard("#ffffff", uniforms, {
    flatShading: false,
    roughness: 0.65,
    rim: false,
    cacheKey: "helldivers-flag-v2",
  });
  flagMat.material.map = flagTex;
  flagMat.material.emissive = new Color("#ffffff");
  flagMat.material.emissiveMap = flagTex;
  flagMat.material.emissiveIntensity = 0.32;
  flagMat.material.side = DoubleSide;
  flagMat.material.needsUpdate = true;

  const flagGeo = new PlaneGeometry(1.85, 1.15, 18, 8);
  // Shift geometry so x=0 is attached right to the pole
  flagGeo.translate(0.925, 0, 0);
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

export function createEasterEggs(uniforms: RollingUniforms): EasterEggHandles {
  const group = new Group();
  group.name = "easter-eggs";
  const hell = createHelldiversCorner(uniforms);
  const axe = createLeviathanAxe(uniforms);
  group.add(hell.group, axe.group);

  const timeUniform = { value: 0 };
  const flag = hell.flag;
  const basePos = hell.flagBasePos;

  return {
    group,
    inspectables: [hell.inspect, axe.inspect],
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
