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
  skin: "#f4cca6",
  blush: "#f28e98",
  lip: "#b84e4e",
  brow: "#3b2820",
  iris: "#2a2028",
};

function paintEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  closed: boolean,
  iris: string,
  brow: string,
  mood: FaceMood,
): void {
  const surprise = mood === "surprise";
  const happySmile = mood === "smile";

  // Expressive eyebrow well above the eye
  ctx.strokeStyle = brow;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  const browY = surprise ? cy - 86 : cy - 72;
  ctx.moveTo(cx - 34, browY + 6);
  ctx.quadraticCurveTo(cx, browY - 12, cx + 34, browY + 4);
  ctx.stroke();

  if (closed) {
    ctx.strokeStyle = "#2b1d17";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 4);
    ctx.quadraticCurveTo(cx, cy + 20, cx + 38, cy + 4);
    ctx.stroke();
    return;
  }

  // Big glossy ACNH vertical-oval eyes
  const rx = surprise ? 40 : 38;
  const ry = surprise ? 54 : 48;

  // Clean white sclera
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle upper eyelid outline
  ctx.strokeStyle = "#2b1d17";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // Large dark ACNH iris filling most of the eye
  const irx = rx * 0.74;
  const iry = ry * 0.78;
  ctx.fillStyle = "#19151a";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Colored lower crescent inside iris (gives rich anime/ACNH warmth)
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 14, irx * 0.72, iry * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep pupil center
  ctx.fillStyle = "#0e0c10";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, irx * 0.46, iry * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature twin bright white specular catchlights
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(cx - 11, cy - 16, 11, 13, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 12, cy + 14, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Happy lower cheek squint curve when smiling
  if (happySmile) {
    ctx.strokeStyle = "rgba(180, 100, 80, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy + ry + 6, rx * 0.7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function paintMouth(
  ctx: CanvasRenderingContext2D,
  mood: FaceMood,
  lip: string,
): void {
  const cx = 256;
  const cy = 392;
  ctx.strokeStyle = lip;
  ctx.fillStyle = lip;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (mood === "smile") {
    // Open joyful ACNH D-smile
    ctx.fillStyle = "#d46a6a";
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 6);
    ctx.quadraticCurveTo(cx, cy + 44, cx + 34, cy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8a3636";
    ctx.lineWidth = 6;
    ctx.stroke();
    // Cute pink tongue hint
    ctx.fillStyle = "#f29a9a";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === "surprise") {
    ctx.fillStyle = "#c95e5e";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a3030";
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (mood === "talk") {
    ctx.fillStyle = "#d46a6a";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a3030";
    ctx.lineWidth = 5;
    ctx.stroke();
  } else {
    // Friendly cat/ACNH smile curve
    ctx.strokeStyle = "#964242";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 2);
    ctx.quadraticCurveTo(cx, cy + 20, cx + 26, cy - 2);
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

  // Warm rosy ACNH cheek blush ovals
  for (const x of [112, 400]) {
    const g = ctx.createRadialGradient(x, 326, 6, x, 326, 56);
    g.addColorStop(0, p.blush);
    g.addColorStop(1, "rgba(242, 142, 152, 0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.ellipse(x, 326, 56, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  paintEye(ctx, 162, 232, closed, p.iris, p.brow, mood);
  paintEye(ctx, 350, 232, closed, p.iris, p.brow, mood);
  paintMouth(ctx, mood, p.lip);
}

/** 512×512 high-contrast ACNH face texture mapped onto the front spherical face patch. */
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
