import {
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  type ColorRepresentation,
} from "three";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";

export type ToonExtras = {
  roughness?: number;
  metalness?: number;
  flatShading?: boolean;
  rim?: boolean;
  rimColor?: string;
  rimStrength?: number;
  wind?: boolean;
  cacheKey?: string;
};

/** Convert sRGB hex into linear RGB vec3 string so shaders never blow out highlights. */
function hexToLinearVec3(hex: string): string {
  const n = hex.replace("#", "");
  const toLin = (c: number) => Math.pow(c, 2.2);
  const r = toLin(Number.parseInt(n.slice(0, 2), 16) / 255);
  const g = toLin(Number.parseInt(n.slice(2, 4), 16) / 255);
  const b = toLin(Number.parseInt(n.slice(4, 6), 16) / 255);
  return `${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)}`;
}

/**
 * Single-pass ACNH toon-standard material.
 * Rim uses linear-converted sRGB and gentle strength so colors stay lush and saturated.
 */
export function createToonStandard(
  color: ColorRepresentation,
  uniforms: RollingUniforms,
  extras?: ToonExtras,
): { material: MeshStandardMaterial; depth: MeshDepthMaterial } {
  const material = new MeshStandardMaterial({
    color,
    roughness: extras?.roughness ?? 0.84,
    metalness: extras?.metalness ?? 0.02,
    flatShading: extras?.flatShading ?? true,
  });

  const wantRim = extras?.rim !== false;
  const rimColor = extras?.rimColor ?? "#fff0d4";
  const rimStrength = extras?.rimStrength ?? 0.075;
  const salt = extras?.cacheKey ?? `c-${String(color)}`;

  if (wantRim) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
vec3 uRimColor = vec3(${hexToLinearVec3(rimColor)});
float uRimStrength = ${rimStrength.toFixed(3)};`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
float rim = pow(1.0 - max(0.0, dot(normalize(normal), normalize(-vViewPosition))), 2.8);
totalEmissiveRadiance += uRimColor * rim * uRimStrength;`,
        );
    };
  }

  applyRollingWorld(material, uniforms, {
    wind: extras?.wind === true,
    cacheKey: `${salt}${wantRim ? `-rim-${rimColor}-${rimStrength.toFixed(2)}` : ""}`,
  });

  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  applyRollingWorld(depth, uniforms, {
    wind: extras?.wind === true,
    cacheKey: `${salt}-depth`,
  });

  return { material, depth };
}

/** @deprecated Use createToonStandard — kept for call-site compatibility. */
export function applyRimLighting(
  material: MeshStandardMaterial,
  _rimColor = "#ffe8c8",
  _strength = 0.08,
): void {
  void material;
}
