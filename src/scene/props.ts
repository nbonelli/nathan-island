import { createWoodTexture } from "./textures";
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
} from "three";
import { POND, PLAZA } from "./layout";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type Bench = {
  group: Group;
  seatX: number;
  seatZ: number;
};

export function createBenches(uniforms: RollingUniforms): Bench[] {
  const wood = createToonStandard("#ffffff", uniforms, { roughness: 0.85, cacheKey: "bench-wood-tex" });
  wood.material.map = createWoodTexture("#9a6c3e", 2, 1);
  wood.material.needsUpdate = true;
  const benches: Bench[] = [];
  const spots = [
    { x: PLAZA.x + 3.2, z: PLAZA.z + 2.4, ry: -0.4 },
    { x: POND.x + 4.2, z: POND.z - 0.5, ry: 1.2 },
  ];
  for (const spot of spots) {
    const group = new Group();
    group.position.set(spot.x, 0, spot.z);
    group.rotation.y = spot.ry;
    const seat = new Mesh(new BoxGeometry(1.4, 0.12, 0.45), wood.material);
    seat.position.y = 0.42;
    seat.customDepthMaterial = wood.depth;
    seat.castShadow = true;
    const back = new Mesh(new BoxGeometry(1.4, 0.45, 0.1), wood.material);
    back.position.set(0, 0.7, -0.18);
    back.customDepthMaterial = wood.depth;
    const legL = new Mesh(new CylinderGeometry(0.05, 0.05, 0.42, 6), wood.material);
    legL.position.set(-0.5, 0.21, 0);
    legL.customDepthMaterial = wood.depth;
    const legR = legL.clone();
    legR.position.x = 0.5;
    group.add(seat, back, legL, legR);
    benches.push({ group, seatX: spot.x, seatZ: spot.z });
  }
  return benches;
}

export function createFallenFruit(
  uniforms: RollingUniforms,
  x: number,
  z: number,
  color: string,
): Mesh {
  const mat = createToonStandard(color, uniforms, { flatShading: false });
  const mesh = new Mesh(new SphereGeometry(0.14, 8, 6), mat.material);
  mesh.position.set(x, 0.14, z);
  mesh.castShadow = true;
  mesh.customDepthMaterial = mat.depth;
  return mesh;
}
