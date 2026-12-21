import { CanvasTexture, SRGBColorSpace } from "three";

export type FaceMood = "neutral" | "smile" | "surprise" | "talk";

export type FacePalette = {
  skin: string;
  blush: string;
  lip: string;
  brow: string;
  iris: string;
};

const DEFAULT_PALETTE: FacePalette = {
  skin: "#f0c7a0",
  blush: "#f2a0a8",
  lip: "#c45c5c",
  brow: "#3a2a22",
  iris: "#3a2a22",
};

function paintEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  closed: boolean,
  iris: string,
  brow: string,
  surprise: boolean,
): void {
  const eyeW = surprise ? 52 : 46;
  const eyeH = closed ? 6 : surprise ? 58 : 50;

  // Soft lid shadow
  ctx.fillStyle = "rgba(80, 50, 40, 0.12)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, eyeW * 0.55, eyeH * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  if (closed) {
    ctx.strokeStyle = brow;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - eyeW * 0.45, cy);
    ctx.quadraticCurveTo(cx, cy + 4, cx + eyeW * 0.45, cy);
    ctx.stroke();
    return;
  }

  // Sclera
  ctx.fillStyle = "#fffdf8";
  ctx.beginPath();
  ctx.ellipse(cx, cy, eyeW * 0.5, eyeH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(60, 40, 30, 0.18)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Iris + pupil
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 1, 16, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a120e";
  ctx.beginPath();
  ctx.arc(cx + 3, cy + 2, 8, 0, Math.PI * 2);
  ctx.fill();

  // Twin ACNH highlights
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - 4, cy - 8, 5.5, 0, Math.PI * 2);
  ctx.arc(cx + 8, cy + 4, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Upper lash
  ctx.strokeStyle = brow;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - eyeW * 0.48, cy - 4);
  ctx.quadraticCurveTo(cx, cy - eyeH * 0.52, cx + eyeW * 0.48, cy - 2);
  ctx.stroke();

  // Brow
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy - 34);
  ctx.quadraticCurveTo(cx, cy - 40, cx + 22, cy - 32);
  ctx.stroke();
}

function paintMouth(
  ctx: CanvasRenderingContext2D,
  mood: FaceMood,
  lip: string,
): void {
  const cx = 256;
  const cy = 340;
  ctx.strokeStyle = lip;
  ctx.fillStyle = lip;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (mood === "smile") {
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 28, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (mood === "surprise") {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === "talk") {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy);
    ctx.quadraticCurveTo(cx, cy + 6, cx + 16, cy);
    ctx.stroke();
  }
}

/** 512×512 ACNH-style face atlas used as a CanvasTexture on the head. */
export function createFaceTexture(
  mood: FaceMood = "neutral",
  closed = false,
  palette: Partial<FacePalette> = {},
): CanvasTexture {
  const p = { ...DEFAULT_PALETTE, ...palette };
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  // Transparent — head mesh provides skin color; we only paint features.
  ctx.clearRect(0, 0, 512, 512);

  // Soft blush
  const blush = (x: number) => {
    const g = ctx.createRadialGradient(x, 300, 4, x, 300, 48);
    g.addColorStop(0, p.blush);
    g.addColorStop(1, "rgba(242, 160, 168, 0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x, 300, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  blush(150);
  blush(362);

  paintEye(ctx, 175, 230, closed, p.iris, p.brow, mood === "surprise");
  paintEye(ctx, 337, 230, closed, p.iris, p.brow, mood === "surprise");
  paintMouth(ctx, mood, p.lip);

  // Tiny nose tip hint
  ctx.fillStyle = "rgba(180, 110, 90, 0.35)";
  ctx.beginPath();
  ctx.ellipse(256, 290, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();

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
  const p = { ...DEFAULT_PALETTE, ...palette };
  ctx.clearRect(0, 0, 512, 512);
  const blush = (x: number) => {
    const g = ctx.createRadialGradient(x, 300, 4, x, 300, 48);
    g.addColorStop(0, p.blush);
    g.addColorStop(1, "rgba(242, 160, 168, 0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x, 300, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  blush(150);
  blush(362);
  paintEye(ctx, 175, 230, closed, p.iris, p.brow, mood === "surprise");
  paintEye(ctx, 337, 230, closed, p.iris, p.brow, mood === "surprise");
  paintMouth(ctx, mood, p.lip);
  ctx.fillStyle = "rgba(180, 110, 90, 0.35)";
  ctx.beginPath();
  ctx.ellipse(256, 290, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  texture.needsUpdate = true;
}
