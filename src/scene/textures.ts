import { CanvasTexture, SRGBColorSpace } from "three";

function makeCanvas(size: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Painted roof shingles (warm clay / slate rows). */
export function createShingleTexture(base = "#c45c3e"): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  const rowH = 10;
  for (let y = 0; y < 128; y += rowH) {
    const offset = (y / rowH) % 2 === 0 ? 0 : 8;
    for (let x = -16; x < 144; x += 16) {
      ctx.fillStyle = `rgba(40, 20, 10, ${0.08 + ((x + y) % 7) * 0.015})`;
      ctx.beginPath();
      ctx.moveTo(x + offset, y);
      ctx.lineTo(x + offset + 14, y);
      ctx.lineTo(x + offset + 12, y + rowH - 1);
      ctx.lineTo(x + offset + 2, y + rowH - 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 230, 180, 0.12)";
      ctx.stroke();
    }
  }
  return toTexture(canvas);
}

/** Soft wood grain planks. */
export function createWoodTexture(base = "#b88955"): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 18; i += 1) {
    const y = 4 + i * 7;
    ctx.strokeStyle = `rgba(60, 35, 15, ${0.08 + (i % 3) * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin(i) * 2);
    for (let x = 0; x < 128; x += 8) {
      ctx.lineTo(x, y + Math.sin(x * 0.08 + i) * 2.5);
    }
    ctx.stroke();
  }
  for (let x = 0; x < 128; x += 32) {
    ctx.fillStyle = "rgba(40, 25, 10, 0.12)";
    ctx.fillRect(x, 0, 2, 128);
  }
  return toTexture(canvas);
}

/** Speckled stone / chimney brick. */
export function createStoneTexture(base = "#b8a890"): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 47) % 128;
    const y = (i * 29) % 128;
    const w = 10 + (i % 5) * 3;
    const h = 6 + (i % 3) * 2;
    ctx.fillStyle = `rgba(${90 + (i % 40)}, ${80 + (i % 30)}, ${70 + (i % 25)}, 0.35)`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(255, 245, 220, 0.15)";
    ctx.strokeRect(x, y, w, h);
  }
  return toTexture(canvas);
}

/** Bark rings for trunks. */
export function createBarkTexture(base = "#8a5a32"): CanvasTexture {
  const { canvas, ctx } = makeCanvas(64);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 24; i += 1) {
    ctx.strokeStyle = `rgba(40, 22, 10, ${0.15 + (i % 4) * 0.05})`;
    ctx.beginPath();
    ctx.moveTo(0, i * 3);
    ctx.bezierCurveTo(16, i * 3 + 2, 40, i * 3 - 2, 64, i * 3 + 1);
    ctx.stroke();
  }
  return toTexture(canvas);
}
