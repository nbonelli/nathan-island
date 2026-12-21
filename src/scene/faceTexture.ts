import { CanvasTexture, SRGBColorSpace } from "three";

export type FaceMood = "neutral" | "smile" | "surprise" | "talk";

export type FacePalette = {
  skin: string;
  blush: string;
  lip: string;
  brow: string;
  iris: string;
  style?: "human" | "animal";
  lashes?: boolean;
  hideMouth?: boolean;
  cheekColor?: string;
};

const DEFAULT_PALETTE: FacePalette = {
  skin: "#f6cfa8",
  blush: "#f4989c",
  lip: "#9e4b44",
  brow: "#5c3b28",
  iris: "#2e4d7a",
  style: "human",
  lashes: false,
  hideMouth: false,
};

function paintHumanEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  closed: boolean,
  iris: string,
  brow: string,
  mood: FaceMood,
): void {
  // Subtle thin hair-tinted brow well above the eye (never heavy black bars)
  ctx.strokeStyle = brow;
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  const browY = mood === "surprise" ? cy - 64 : cy - 54;
  ctx.moveTo(cx - 22, browY + 3);
  ctx.quadraticCurveTo(cx, browY - 7, cx + 22, browY + 3);
  ctx.stroke();

  if (closed || mood === "smile") {
    // Cheerful ACNH happy/blink curved arc
    ctx.strokeStyle = "#3a251c";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (mood === "smile" && !closed) {
      ctx.moveTo(cx - 24, cy + 6);
      ctx.quadraticCurveTo(cx, cy - 16, cx + 24, cy + 6);
    } else {
      ctx.moveTo(cx - 24, cy + 2);
      ctx.quadraticCurveTo(cx, cy + 16, cx + 24, cy + 2);
    }
    ctx.stroke();
    return;
  }

  // Authentic ACNH vertical-oval human eye (like the 2nd reference screenshot)
  const rx = mood === "surprise" ? 28 : 26;
  const ry = mood === "surprise" ? 40 : 35;

  // Clean bright white sclera
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Very subtle soft upper edge (no cursed thick black ring)
  ctx.strokeStyle = "rgba(58, 37, 28, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  // Crisp iris + pupil slightly centered
  const irx = rx * 0.68;
  const iry = ry * 0.72;
  const ix = cx - side * 1.5;
  const iy = cy + 2;

  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1c1820";
  ctx.beginPath();
  ctx.ellipse(ix, iy - 1, irx * 0.74, iry * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();

  // Single crisp ACNH white specular highlight
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(ix - 6, iy - 11, 6.5, 8, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

function paintAnimalEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  closed: boolean,
  iris: string,
  lashes: boolean,
  mood: FaceMood,
): void {
  if (closed || mood === "smile") {
    ctx.strokeStyle = "#2b1d17";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (mood === "smile" && !closed) {
      ctx.moveTo(cx - 28, cy + 8);
      ctx.quadraticCurveTo(cx, cy - 18, cx + 28, cy + 8);
    } else {
      ctx.moveTo(cx - 28, cy + 2);
      ctx.quadraticCurveTo(cx, cy + 16, cx + 28, cy + 2);
    }
    ctx.stroke();
    return;
  }

  // Expressive glossy ACNH animal eye (big vertical oval, cute high contrast)
  const rx = mood === "surprise" ? 34 : 31;
  const ry = mood === "surprise" ? 44 : 40;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft upper lid + optional cute side eyelashes
  ctx.strokeStyle = "#251a15";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  if (lashes) {
    const lx = cx + side * (rx - 2);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lx, cy - 12);
    ctx.lineTo(lx + side * 14, cy - 22);
    ctx.moveTo(lx + side * 2, cy - 2);
    ctx.lineTo(lx + side * 15, cy - 7);
    ctx.stroke();
  }

  const irx = rx * 0.72;
  const iry = ry * 0.76;
  const ix = cx - side * 2;
  const iy = cy + 2;

  ctx.fillStyle = "#18141a";
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(ix, iy + 10, irx * 0.68, iry * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#100e14";
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx * 0.46, iry * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glossy catchlights
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(ix - 8, iy - 13, 8.5, 10, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix + 9, iy + 11, 4.2, 0, Math.PI * 2);
  ctx.fill();
}

function paintMouth(
  ctx: CanvasRenderingContext2D,
  mood: FaceMood,
  lip: string,
): void {
  const cx = 256;
  const cy = 382;
  ctx.strokeStyle = lip;
  ctx.fillStyle = lip;
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (mood === "smile") {
    ctx.fillStyle = "#df6e6e";
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy - 5);
    ctx.quadraticCurveTo(cx, cy + 34, cx + 28, cy - 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8a3a36";
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.fillStyle = "#f7a3a3";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 9, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === "surprise") {
    ctx.fillStyle = "#d46464";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a3030";
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (mood === "talk") {
    ctx.fillStyle = "#df6e6e";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a3030";
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    // Dainty cheerful ACNH smile
    ctx.strokeStyle = lip;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 2);
    ctx.quadraticCurveTo(cx, cy + 16, cx + 22, cy - 2);
    ctx.stroke();
  }
}

function renderFace(
  ctx: CanvasRenderingContext2D,
  mood: FaceMood,
  closed: boolean,
  palette: Partial<FacePalette>,
): void {
  const p = { ...DEFAULT_PALETTE, ...palette };
  ctx.clearRect(0, 0, 512, 512);

  // Soft warm ACNH rosy cheek ovals
  const blushColor = p.cheekColor ?? p.blush;
  for (const x of [118, 394]) {
    const g = ctx.createRadialGradient(x, 318, 6, x, 318, 52);
    g.addColorStop(0, blushColor);
    g.addColorStop(1, "rgba(244, 152, 156, 0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.ellipse(x, 318, 52, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (p.style === "animal") {
    paintAnimalEye(ctx, 164, 240, -1, closed, p.iris, Boolean(p.lashes), mood);
    paintAnimalEye(ctx, 348, 240, 1, closed, p.iris, Boolean(p.lashes), mood);
  } else {
    paintHumanEye(ctx, 168, 244, -1, closed, p.iris, p.brow, mood);
    paintHumanEye(ctx, 344, 244, 1, closed, p.iris, p.brow, mood);
  }

  if (!p.hideMouth) {
    paintMouth(ctx, mood, p.lip);
  }
}

/** 512×512 clean ACNH face texture mapped onto the front spherical face patch. */
export function createFaceTexture(
  mood: FaceMood = "neutral",
  closed = false,
  palette: Partial<FacePalette> = {},
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  renderFace(ctx, mood, closed, palette);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function redrawFaceTexture(
  texture: CanvasTexture,
  mood: FaceMood,
  closed: boolean,
  palette: Partial<FacePalette> = {},
): void {
  const canvas = texture.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  renderFace(ctx, mood, closed, palette);
  texture.needsUpdate = true;
}
