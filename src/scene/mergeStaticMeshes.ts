import {
  type BufferGeometry,
  Matrix4,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function mergeMeshesByMaterial(
  parts: Mesh[],
  material: MeshStandardMaterial,
  depth: MeshDepthMaterial,
): Mesh | null {
  if (parts.length === 0) return null;
  if (parts.length === 1) {
    const sole = parts[0]!;
    sole.material = material;
    sole.customDepthMaterial = depth;
    return sole;
  }

  const matrix = new Matrix4();
  const geometries: BufferGeometry[] = [];
  let castShadow = false;
  let receiveShadow = false;

  for (const part of parts) {
    castShadow ||= part.castShadow;
    receiveShadow ||= part.receiveShadow;
    const geo = part.geometry.clone();
    matrix.compose(part.position, part.quaternion, part.scale);
    geo.applyMatrix4(matrix);
    geometries.push(geo);
  }

  const merged = mergeGeometries(geometries, false);
  if (!merged) return null;

  const mesh = new Mesh(merged, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.customDepthMaterial = depth;
  return mesh;
}