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
  rim?: boolean;
  rimColor?: string;
  wind?: boolean;
  cacheKey?: string;
};

function hexToVec3(hex: string): string {
  const n = hex.replace("#", "");
  const r = Number.parseInt(n.slice(0, 2), 16) / 255;
  const g = Number.parseInt(n.slice(2, 4), 16) / 255;
  const b = Number.parseInt(n.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}`;
}

/**
 * Single-pass toon material. Rim uses the post-normal `normal` vector (works
 * with FLAT_SHADED — `vNormal` is not declared in that mode on Three r187).
 * Rolling-world is applied LAST so the project_vertex hook always sticks.
 */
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

  const wantRim = extras?.rim !== false;
  const rimColor = extras?.rimColor ?? "#ffe8c8";
  const rimStrength = 0.22;
  const salt = extras?.cacheKey ?? `c-${String(color)}`;

  if (wantRim) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
vec3 uRimColor = vec3(${hexToVec3(rimColor)});
float uRimStrength = ${rimStrength.toFixed(3)};`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
float rim = pow(1.0 - max(0.0, dot(normalize(normal), normalize(-vViewPosition))), 2.4);
totalEmissiveRadiance += uRimColor * rim * uRimStrength;`,
        );
    };
  }

  applyRollingWorld(material, uniforms, {
    wind: extras?.wind === true,
    cacheKey: `${salt}${wantRim ? `-rim-${rimColor}` : ""}`,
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
  _strength = 0.22,
): void {
  void material;
}
