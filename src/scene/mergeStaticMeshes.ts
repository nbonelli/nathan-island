import {
  BufferAttribute,
  type BufferGeometry,
  Matrix4,
  Mesh,
  type MeshDepthMaterial,
  type MeshStandardMaterial,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Keep only attributes every primitive shares, and force a consistent
 * indexed/non-indexed policy so BufferGeometryUtils.mergeGeometries
 * never returns null for mixed house parts (Box + Lathe + Extrude).
 */
function sanitizeAttributes(geo: BufferGeometry): void {
  for (const name of Object.keys(geo.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") {
      geo.deleteAttribute(name);
    }
  }
  if (!geo.getAttribute("normal")) {
    geo.computeVertexNormals();
  }
  if (!geo.getAttribute("uv")) {
    const count = geo.getAttribute("position")?.count ?? 0;
    geo.setAttribute("uv", new BufferAttribute(new Float32Array(count * 2), 2));
  }
}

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
    part.updateMatrix();
    const geo = part.geometry.clone();
    matrix.copy(part.matrix);
    geo.applyMatrix4(matrix);
    sanitizeAttributes(geo);
    geometries.push(geo);
  }

  const allIndexed = geometries.every((g) => g.index !== null);
  const normalized = allIndexed
    ? geometries
    : geometries.map((g) => {
        if (!g.index) return g;
        const flat = g.toNonIndexed();
        g.dispose();
        sanitizeAttributes(flat);
        return flat;
      });

  const merged = mergeGeometries(normalized, false);
  for (const geo of normalized) geo.dispose();
  if (!merged) {
    console.warn(
      "[mergeMeshesByMaterial] merge failed; dropping",
      parts.length,
      "parts",
    );
    return null;
  }
  merged.computeVertexNormals();

  const mesh = new Mesh(merged, material);
  mesh.position.set(0, 0, 0);
  mesh.rotation.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.customDepthMaterial = depth;
  return mesh;
}
