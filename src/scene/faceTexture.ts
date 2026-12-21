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

function paintCartoonEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  closed: boolean,
  iris: string,
  lashes: boolean,
  mood: FaceMood,
  rx: number,
  ry: number,
): void {
  if (closed || mood === "smile") {
    // Big happy ^ ^ arcs scaled to the big cartoon eye
    ctx.strokeStyle = "#2a1a14";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (mood === "smile" && !closed) {
      ctx.moveTo(cx - rx, cy + 14);
      ctx.quadraticCurveTo(cx, cy - ry * 0.9, cx + rx, cy + 14);
    } else {
      ctx.moveTo(cx - rx, cy);
      ctx.quadraticCurveTo(cx, cy + ry * 0.55, cx + rx, cy);
    }
    ctx.stroke();
    return;
  }
  const sy = mood === "surprise" ? 1.1 : 1;
  // Big glossy dark cartoon bean eye (no sclera ring)
  ctx.fillStyle = "#1e1418";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warm iris glow at the bottom
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry * sy, 0, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createRadialGradient(cx, cy + ry * 0.6, 4, cx, cy + ry * 0.6, ry * 0.9);
  g.addColorStop(0, iris);
  g.addColorStop(1, "rgba(30,20,24,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - rx, cy - ry * sy, rx * 2, ry * 2 * sy);
  ctx.restore();
  // Big white top highlight + small lower sparkle
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx - side * rx * 0.05 - rx * 0.3, cy - ry * 0.38, rx * 0.36, ry * 0.3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + rx * 0.35, cy + ry * 0.42, rx * 0.15, 0, Math.PI * 2);
  ctx.fill();
  if (lashes) {
    ctx.strokeStyle = "#1e1418";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    const lx = cx + side * rx * 0.85;
    ctx.beginPath();
    ctx.moveTo(lx, cy - ry * 0.5);
    ctx.lineTo(lx + side * 26, cy - ry * 0.78);
    ctx.moveTo(lx + side * 6, cy - ry * 0.15);
    ctx.lineTo(lx + side * 32, cy - ry * 0.32);
    ctx.stroke();
  }
}

function paintMouth(
  ctx: CanvasRenderingContext2D,
  mood: FaceMood,
  lip: string,
): void {
  const cx = 256;
  const cy = 388;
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
  for (const x of [104, 408]) {
    const g = ctx.createRadialGradient(x, 340, 6, x, 340, 52);
    g.addColorStop(0, blushColor);
    g.addColorStop(1, "rgba(244, 152, 156, 0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.ellipse(x, 340, 52, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (p.style === "animal") {
    paintCartoonEye(ctx, 150, 250, -1, closed, p.iris, Boolean(p.lashes), mood, 66, 88);
    paintCartoonEye(ctx, 362, 250, 1, closed, p.iris, Boolean(p.lashes), mood, 66, 88);
  } else {
    paintCartoonEye(ctx, 168, 262, -1, closed, p.iris, false, mood, 62, 82);
    paintCartoonEye(ctx, 344, 262, 1, closed, p.iris, false, mood, 62, 82);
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
