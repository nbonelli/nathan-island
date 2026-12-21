import {
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  type ColorRepresentation,
} from "three";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";

export type ToonExtras = {
  roughness?: number;
  flatShading?: boolean;
  /** Soft Fresnel rim (ACNH daylight edge light). Default on. */
  rim?: boolean;
  rimColor?: string;
  cacheKey?: string;
};

function hexToVec3(hex: string): string {
  const n = hex.replace("#", "");
  const r = Number.parseInt(n.slice(0, 2), 16) / 255;
  const g = Number.parseInt(n.slice(2, 4), 16) / 255;
  const b = Number.parseInt(n.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}`;
}

/** Soft view-space Fresnel rim on characters / props. */
export function applyRimLighting(
  material: MeshStandardMaterial,
  rimColor = "#ffe8c8",
  strength = 0.28,
): void {
  const prev = material.onBeforeCompile;
  const rimKey = material.customProgramCacheKey?.() ?? "mat";
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
vec3 uRimColor = vec3(${hexToVec3(rimColor)});
float uRimStrength = ${strength.toFixed(3)};`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
float rim = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(-vViewPosition))), 2.4);
totalEmissiveRadiance += uRimColor * rim * uRimStrength;`,
      );
  };
  material.customProgramCacheKey = () => `${rimKey}-rim-${rimColor}-${strength}`;
  material.needsUpdate = true;
}

export function createToonStandard(
  color: ColorRepresentation,
  uniforms: RollingUniforms,
  extras?: ToonExtras,
): { material: MeshStandardMaterial; depth: MeshDepthMaterial } {
  const material = new MeshStandardMaterial({
    color,
    roughness: extras?.roughness ?? 0.86,
    metalness: 0.02,
    flatShading: extras?.flatShading ?? true,
  });
  applyRollingWorld(
    material,
    uniforms,
    extras?.cacheKey ? { cacheKey: extras.cacheKey } : undefined,
  );

  if (extras?.rim !== false) {
    applyRimLighting(material, extras?.rimColor ?? "#ffe8c8", 0.22);
  }

  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  applyRollingWorld(
    depth,
    uniforms,
    extras?.cacheKey ? { cacheKey: `${extras.cacheKey}-depth` } : undefined,
  );

  return { material, depth };
}
