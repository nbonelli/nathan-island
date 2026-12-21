import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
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

function helldiversFlagTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  // Night blue / steel field — keep contrast high for SwiftShader
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, "#243658");
  g.addColorStop(1, "#3a4a68");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Gold border
  ctx.strokeStyle = "#d4b44a";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 300);

  // Super-Earth style crest — stylized skull + wings
  ctx.fillStyle = "#e8c86a";
  ctx.beginPath();
  ctx.arc(256, 140, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a2740";
  ctx.beginPath();
  ctx.ellipse(238, 135, 10, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(274, 135, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a2740";
  ctx.fillRect(246, 155, 20, 8);
  // Jaw
  ctx.fillStyle = "#e8c86a";
  ctx.beginPath();
  ctx.moveTo(230, 175);
  ctx.lineTo(282, 175);
  ctx.lineTo(270, 195);
  ctx.lineTo(242, 195);
  ctx.closePath();
  ctx.fill();
  // Wings
  ctx.beginPath();
  ctx.moveTo(200, 140);
  ctx.quadraticCurveTo(140, 100, 120, 160);
  ctx.quadraticCurveTo(170, 150, 200, 155);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(312, 140);
  ctx.quadraticCurveTo(372, 100, 392, 160);
  ctx.quadraticCurveTo(342, 150, 312, 155);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#d4b44a";
  ctx.font = "bold 28px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SUPER-TERRE", 256, 250);
  ctx.font = "22px Trebuchet MS, sans-serif";
  ctx.fillText("Managed Democracy", 256, 280);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHelldiversCorner(
  uniforms: RollingUniforms,
): { group: Group; flag: Mesh; inspect: EasterInspect } {
  const g = new Group();
  g.name = "easter-helldivers";
  // Rocky overlook behind firs — west of sanctuary
  const x = -11.5;
  const z = -17.2;
  g.position.set(x, 0, z);

  const rock = createToonStandard("#9a9080", uniforms, { roughness: 0.94 });
  const metal = createToonStandard("#7a8490", uniforms, {
    flatShading: false,
    roughness: 0.45,
  });
  const wood = createToonStandard("#8a6238", uniforms);

  const boulder = new Mesh(new SphereGeometry(0.85, 10, 8), rock.material);
  boulder.scale.set(1.4, 0.55, 1.1);
  boulder.position.y = 0.35;
  boulder.castShadow = true;

  const pole = new Mesh(new CylinderGeometry(0.04, 0.05, 3.2, 8), metal.material);
  pole.position.set(0.2, 1.7, 0);
  pole.castShadow = true;

  const flagMat = createToonStandard("#1a2740", uniforms, {
    flatShading: false,
    rim: false,
  });
  flagMat.material.map = helldiversFlagTexture();
  flagMat.material.side = DoubleSide;
  flagMat.material.needsUpdate = true;
  const flag = new Mesh(new BoxGeometry(1.4, 0.88, 0.02), flagMat.material);
  flag.position.set(0.95, 2.7, 0);
  flag.castShadow = true;
  flag.name = "helldivers-flag";

  // Sign post
  const post = new Mesh(new CylinderGeometry(0.05, 0.06, 1.1, 6), wood.material);
  post.position.set(-0.85, 0.55, 0.35);
  const board = new Mesh(new BoxGeometry(1.15, 0.42, 0.06), wood.material);
  board.position.set(-0.85, 1.15, 0.35);
  const plate = createToonStandard("#f5efe0", uniforms, {
    flatShading: false,
    rim: false,
  });
  // Bake readable "Douce Liberté" into a small canvas on the plate
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 256;
  signCanvas.height = 96;
  const sctx = signCanvas.getContext("2d");
  if (sctx) {
    sctx.fillStyle = "#f5efe0";
    sctx.fillRect(0, 0, 256, 96);
    sctx.strokeStyle = "#d4b44a";
    sctx.lineWidth = 6;
    sctx.strokeRect(4, 4, 248, 88);
    sctx.fillStyle = "#3a2a22";
    sctx.font = "bold 28px Trebuchet MS, sans-serif";
    sctx.textAlign = "center";
    sctx.fillText("Douce Liberté", 128, 58);
  }
  const signTex = new CanvasTexture(signCanvas);
  signTex.colorSpace = SRGBColorSpace;
  plate.material.map = signTex;
  plate.material.needsUpdate = true;
  const signFace = new Mesh(new BoxGeometry(1.05, 0.36, 0.02), plate.material);
  signFace.position.set(-0.85, 1.15, 0.39);

  g.add(boulder, pole, flag, post, board, signFace);

  return {
    group: g,
    flag,
    inspect: {
      id: "helldivers",
      title: "Douce Liberté",
      line: "Un drapeau Super-Terre battant au vent. Pour la démocratie gérée — et pour les merges sans conflit.",
      position: { x, z },
    },
  };
}

function createLeviathanAxe(
  uniforms: RollingUniforms,
): { group: Group; inspect: EasterInspect } {
  const g = new Group();
  g.name = "easter-leviathan";
  // Big tree stump clearing east of plaza
  const x = 12.5;
  const z = -3.5;
  g.position.set(x, 0, z);

  const bark = createToonStandard("#6a4a2a", uniforms, { roughness: 0.92 });
  const wood = createToonStandard("#3a2a1a", uniforms, { roughness: 0.88 });
  const bronze = createToonStandard("#c4a06a", uniforms, {
    flatShading: false,
    roughness: 0.4,
  });
  const steel = createToonStandard("#b8c4d0", uniforms, {
    flatShading: false,
    roughness: 0.35,
  });
  const frost = createToonStandard("#7ec8f0", uniforms, {
    flatShading: false,
    roughness: 0.25,
    rimColor: "#a8e0ff",
  });
  frost.material.emissive.set("#3a8ab0");
  frost.material.emissiveIntensity = 0.35;

  // Thick trunk
  const trunk = new Mesh(
    new CylinderGeometry(0.55, 0.7, 2.4, 10),
    bark.material,
  );
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  const crown = new Mesh(new SphereGeometry(1.4, 10, 8), createToonStandard("#2f6e3a", uniforms, { wind: true, cacheKey: "egg-fir" }).material);
  crown.position.y = 2.8;
  crown.scale.set(1, 1.2, 1);

  // Axe planted at an angle into the trunk — facing +Z so evidence cams see it.
  const axe = new Group();
  axe.position.set(0.2, 1.4, 0.62);
  axe.rotation.set(0.15, -0.2, -1.05);

  const handle = new Mesh(
    new CylinderGeometry(0.035, 0.045, 1.35, 8),
    wood.material,
  );
  handle.position.y = -0.2;
  // Leather wraps
  for (let i = 0; i < 5; i += 1) {
    const wrap = new Mesh(
      new TorusGeometry(0.048, 0.012, 6, 10),
      bronze.material,
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = -0.55 + i * 0.1;
    axe.add(wrap);
  }
  const pommel = new Mesh(new SphereGeometry(0.07, 8, 6), bronze.material);
  pommel.position.y = -0.9;

  const collar = new Mesh(
    new CylinderGeometry(0.06, 0.08, 0.12, 8),
    bronze.material,
  );
  collar.position.y = 0.45;

  // Asymmetric curved blade via lathe-ish boxes
  const blade = new Mesh(
    new LatheGeometry(
      [
        new Vector2(0.02, 0),
        new Vector2(0.18, 0.05),
        new Vector2(0.35, 0.2),
        new Vector2(0.42, 0.45),
        new Vector2(0.28, 0.7),
        new Vector2(0.1, 0.85),
        new Vector2(0.02, 0.9),
      ],
      12,
      0,
      Math.PI * 1.15,
    ),
    steel.material,
  );
  blade.position.set(0.05, 0.55, 0);
  blade.rotation.z = -0.4;
  blade.scale.set(1, 1, 0.35);

  // Frost runes strip
  const rune = new Mesh(new BoxGeometry(0.04, 0.55, 0.02), frost.material);
  rune.position.set(0.12, 0.65, 0.08);
  rune.rotation.z = -0.35;

  const halo = new Mesh(new SphereGeometry(0.35, 10, 8), frost.material);
  halo.material = frost.material.clone();
  (halo.material as { transparent: boolean; opacity: number; depthWrite: boolean }).transparent = true;
  (halo.material as { opacity: number }).opacity = 0.18;
  (halo.material as { depthWrite: boolean }).depthWrite = false;
  halo.position.set(0.15, 0.65, 0);

  axe.add(handle, pommel, collar, blade, rune, halo);
  g.add(trunk, crown, axe);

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

  return {
    group,
    inspectables: [hell.inspect, axe.inspect],
    flag,
    timeUniform,
    update: (time: number) => {
      timeUniform.value = time;
      // Soft wind sway on the flag
      flag.rotation.y = Math.sin(time * 1.7) * 0.12;
      flag.rotation.z = Math.sin(time * 2.1) * 0.06;
      flag.scale.x = 1 + Math.sin(time * 2.4) * 0.03;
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
