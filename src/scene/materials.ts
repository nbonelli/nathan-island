import {
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  type ColorRepresentation,
} from "three";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";

export function createToonStandard(
  color: ColorRepresentation,
  uniforms: RollingUniforms,
  extras?: { roughness?: number; flatShading?: boolean },
): { material: MeshStandardMaterial; depth: MeshDepthMaterial } {
  const material = new MeshStandardMaterial({
    color,
    roughness: extras?.roughness ?? 0.86,
    metalness: 0.02,
    flatShading: extras?.flatShading ?? true,
  });
  applyRollingWorld(material, uniforms);

  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  applyRollingWorld(depth, uniforms);

  return { material, depth };
}
