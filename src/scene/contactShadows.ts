import {
  CircleGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  type Vector3,
} from "three";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";

const dummy = new Object3D();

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
  const mesh = new InstancedMesh(new CircleGeometry(0.5, 16), material, count);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.045;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function updateContactShadows(
  mesh: InstancedMesh,
  positions: Vector3[],
): void {
  positions.forEach((pos, i) => {
    dummy.position.set(pos.x, pos.z, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}
