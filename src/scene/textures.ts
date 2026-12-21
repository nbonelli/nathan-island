import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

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

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 256×256 overlapping scalloped ACNH roof shingles with warm highlights & shadows. */
export function createShingleTexture(
  base = "#c45c3e",
  repeatX = 3,
  repeatY = 2,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  const tileW = 32;
  for (let row = 0; row < 256 / rowH; row += 1) {
    const y = row * rowH;
    const offset = row % 2 === 0 ? 0 : tileW / 2;

    // Soft cast shadow under each shingle row
    const sh = ctx.createLinearGradient(0, y, 0, y + 8);
    sh.addColorStop(0, "rgba(25, 14, 8, 0.24)");
    sh.addColorStop(1, "rgba(25, 14, 8, 0)");
    ctx.fillStyle = sh;
    ctx.fillRect(0, y, 256, 8);

    for (let x = -tileW; x < 256 + tileW; x += tileW) {
      const tx = x + offset;
      const hash = Math.abs(Math.sin(row * 12.7 + x * 0.31));
      ctx.fillStyle =
        hash > 0.5
          ? `rgba(255, 240, 210, ${0.04 + (hash - 0.5) * 0.16})`
          : `rgba(30, 18, 10, ${0.04 + (0.5 - hash) * 0.18})`;
      ctx.beginPath();
      ctx.moveTo(tx + 2, y + 2);
      ctx.lineTo(tx + tileW - 2, y + 2);
      ctx.lineTo(tx + tileW - 2, y + rowH - 8);
      ctx.quadraticCurveTo(tx + tileW / 2, y + rowH + 2, tx + 2, y + rowH - 8);
      ctx.closePath();
      ctx.fill();

      // Sunlit lower edge highlight
      ctx.strokeStyle = "rgba(255, 242, 210, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx + 3, y + rowH - 9);
      ctx.quadraticCurveTo(tx + tileW / 2, y + rowH, tx + tileW - 3, y + rowH - 9);
      ctx.stroke();

      // Crisp seam line
      ctx.strokeStyle = "rgba(28, 16, 10, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, y);
      ctx.lineTo(tx, y + rowH - 6);
      ctx.stroke();
    }
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** Warm handcrafted stucco / plaster wall texture with soft sponge grain. */
export function createStuccoTexture(
  base = "#f5e9d4",
  repeatX = 2,
  repeatY = 2,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Soft organic hand-troweled plaster mottling (PRNG hash -> zero stripes)
  const rnd = (n: number) => {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < 260; i += 1) {
    const x = rnd(i * 2.1 + 1) * 256;
    const y = rnd(i * 2.1 + 2) * 256;
    const r = 8 + rnd(i * 3.7) * 22;
    ctx.fillStyle =
      i % 2 === 0
        ? "rgba(255, 250, 238, 0.045)"
        : "rgba(120, 95, 65, 0.032)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral grain speckles
  for (let i = 0; i < 320; i += 1) {
    const x = (i * 97 + 19) % 256;
    const y = (i * 53 + 11) % 256;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255, 255, 255, 0.14)" : "rgba(90, 70, 50, 0.07)";
    ctx.fillRect(x, y, 2, 2);
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** Tactile wood-plank grain texture with plank seams, organic fibers & subtle nail heads. */
export function createWoodTexture(
  base = "#b07f4c",
  repeatX = 1,
  repeatY = 1,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const planks = 4;
  const plankW = 256 / planks;
  for (let p = 0; p < planks; p += 1) {
    const px = p * plankW;
    // Slight tonal warmth variation per plank
    ctx.fillStyle =
      p % 2 === 0 ? "rgba(255, 235, 200, 0.07)" : "rgba(55, 32, 14, 0.07)";
    ctx.fillRect(px, 0, plankW, 256);

    // Organic wood-grain fibers along each plank
    for (let g = 0; g < 9; g += 1) {
      const gx = px + 5 + g * 6.5;
      ctx.strokeStyle = `rgba(58, 32, 14, ${0.09 + (g % 3) * 0.04})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      for (let y = 0; y <= 256; y += 16) {
        ctx.lineTo(gx + Math.sin(y * 0.04 + p * 2.1 + g) * 2.6, y);
      }
      ctx.stroke();
    }

    // Crisp recessed plank seam + warm sunlit bevel
    ctx.fillStyle = "rgba(38, 22, 10, 0.32)";
    ctx.fillRect(px, 0, 3, 256);
    ctx.fillStyle = "rgba(255, 238, 210, 0.14)";
    ctx.fillRect(px + 3, 0, 2, 256);

    // Subtle nail dots near ends
    ctx.fillStyle = "rgba(42, 26, 16, 0.4)";
    for (const ny of [18, 238]) {
      ctx.beginPath();
      ctx.arc(px + 14, ny, 2.5, 0, Math.PI * 2);
      ctx.arc(px + plankW - 14, ny, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** Handcrafted sandy-gravel & stepping-pebble village path texture. */
export function createPathTexture(
  base = "#e7d29f",
  repeatX = 5,
  repeatY = 5,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Soft warm earth patches
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 83) % 256;
    const y = (i * 149) % 256;
    const r = 12 + (i % 6) * 5;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255, 245, 215, 0.18)" : "rgba(165, 130, 82, 0.12)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handcrafted rounded pebbles & grit
  for (let i = 0; i < 180; i += 1) {
    const x = (i * 61 + 17) % 256;
    const y = (i * 107 + 29) % 256;
    const rx = 2.2 + (i % 4) * 1.4;
    const ry = 1.6 + (i % 3) * 1.1;
    ctx.fillStyle =
      i % 3 === 0
        ? "rgba(255, 248, 232, 0.36)"
        : i % 3 === 1
          ? "rgba(148, 118, 78, 0.28)"
          : "rgba(182, 152, 108, 0.25)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** Sunlit beach sand texture with gentle wind-blown ripple lines and shell flecks. */
export function createSandTexture(
  base = "#f5e2a4",
  repeatX = 10,
  repeatY = 10,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Soft wind-rippled sand bands
  for (let y = 8; y < 256; y += 22) {
    ctx.strokeStyle = "rgba(205, 174, 112, 0.22)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, y + Math.sin(x * 0.049 + y * 0.1) * 3.5);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 250, 232, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y - 3);
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, y - 3 + Math.sin(x * 0.049 + y * 0.1) * 3.5);
    }
    ctx.stroke();
  }

  // Tiny warm sand grains & shell glints
  for (let i = 0; i < 220; i += 1) {
    const x = (i * 89) % 256;
    const y = (i * 131) % 256;
    ctx.fillStyle = i % 4 === 0 ? "rgba(255, 255, 245, 0.45)" : "rgba(180, 148, 92, 0.22)";
    ctx.fillRect(x, y, 2, 2);
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** Painterly dappled ACNH foliage leaf-cluster texture for lush canopies & bushes. */
export function createFoliageTexture(
  base = "#4ca844",
  repeatX = 2,
  repeatY = 2,
): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Soft shaded lower leaf clusters
  for (let i = 0; i < 65; i += 1) {
    const x = (i * 67 + 13) % 256;
    const y = (i * 103 + 21) % 256;
    const r = 14 + (i % 5) * 4;
    ctx.fillStyle = "rgba(18, 62, 20, 0.16)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit painterly leaf ovals
  for (let i = 0; i < 95; i += 1) {
    const x = (i * 53 + 7) % 256;
    const y = (i * 97 + 19) % 256;
    const rx = 9 + (i % 4) * 3;
    const ry = 6 + (i % 3) * 2.5;
    ctx.fillStyle =
      i % 3 === 0 ? "rgba(195, 245, 130, 0.24)" : "rgba(235, 255, 170, 0.14)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 6) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** Speckled stone / chimney masonry texture. */
export function createStoneTexture(base = "#b8a890"): CanvasTexture {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row += 1) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 24;
    for (let x = -32; x < 288; x += 48) {
      const shade = 95 + ((row * 17 + x) % 45);
      ctx.fillStyle = `rgba(${shade}, ${shade - 8}, ${shade - 18}, 0.28)`;
      ctx.fillRect(x + offset + 2, y + 2, 44, 28);
      ctx.strokeStyle = "rgba(255, 248, 232, 0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + offset + 2, y + 2, 44, 28);
    }
  }
  return toTexture(canvas, 2, 2);
}

/** Rich vertical tree bark ridges. */
export function createBarkTexture(base = "#7c502c"): CanvasTexture {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 24; i += 1) {
    const x = i * 5.5;
    ctx.strokeStyle =
      i % 2 === 0 ? "rgba(38, 20, 8, 0.26)" : "rgba(185, 138, 92, 0.16)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 3, 42, x - 3, 86, x + 1, 128);
    ctx.stroke();
  }
  return toTexture(canvas, 2, 2);
}
