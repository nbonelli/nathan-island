import {
  CircleGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  type Vector3,
} from "three";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";

const dummy = new Object3D();

export type ContactShadowPose = {
  x: number;
  z: number;
  /** Vertical lift of the actor (bounce / jump). Higher → smaller, fainter blob. */
  lift?: number;
};

export function createContactShadows(
  count: number,
  uniforms: RollingUniforms,
): InstancedMesh {
  const material = new MeshBasicMaterial({
    color: "#3d4a28",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  applyRollingWorld(material, uniforms);

  // Geometry lies in XZ already — do NOT rotate the InstancedMesh, or instance
  // (x, z) coords map to the wrong world axes and leave an orphan blob.
  const geo = new CircleGeometry(0.5, 16);
  geo.rotateX(-Math.PI / 2);

  const mesh = new InstancedMesh(geo, material, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function updateContactShadows(
  mesh: InstancedMesh,
  poses: Array<ContactShadowPose | Vector3>,
): void {
  poses.forEach((pose, i) => {
    const x = "x" in pose ? pose.x : 0;
    const z = "z" in pose ? pose.z : 0;
    const lift =
      "lift" in pose && typeof pose.lift === "number"
        ? pose.lift
        : "y" in pose && typeof pose.y === "number"
          ? Math.max(0, pose.y)
          : 0;
    const shrink = 1 / (1 + lift * 2.4);
    dummy.position.set(x, 0.045, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(shrink, 1, shrink);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  // Opacity tracks the player (index 0) lift for a soft fade while airborne.
  const first = poses[0];
  const lift0 =
    first && "lift" in first && typeof first.lift === "number"
      ? first.lift
      : first && "y" in first && typeof first.y === "number"
        ? Math.max(0, first.y)
        : 0;
  const mat = mesh.material;
  if (!Array.isArray(mat) && "opacity" in mat) {
    mat.opacity = 0.22 * (1 / (1 + lift0 * 3.2));
  }
}
