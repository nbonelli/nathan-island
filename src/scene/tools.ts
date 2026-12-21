import { CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from "three";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type ToolKind = "hands" | "net" | "rod";

export function createNetTool(uniforms: RollingUniforms): Group {
  const g = new Group();
  const wood = createToonStandard("#8a6238", uniforms);
  const mesh = createToonStandard("#dcecc0", uniforms, { flatShading: false });
  const stick = new Mesh(new CylinderGeometry(0.035, 0.04, 1.15, 6), wood.material);
  stick.position.y = 0.4;
  stick.customDepthMaterial = wood.depth;
  const hoop = new Mesh(new TorusGeometry(0.28, 0.03, 6, 14), wood.material);
  hoop.position.y = 1.0;
  hoop.rotation.x = Math.PI / 2.4;
  hoop.customDepthMaterial = wood.depth;
  const bag = new Mesh(new SphereGeometry(0.26, 8, 6), mesh.material);
  bag.position.set(0, 0.85, 0.05);
  bag.scale.set(1, 1.2, 0.7);
  bag.customDepthMaterial = mesh.depth;
  g.add(stick, hoop, bag);
  g.visible = false;
  return g;
}

export function createRodTool(uniforms: RollingUniforms): Group {
  const g = new Group();
  const wood = createToonStandard("#6a4a2a", uniforms);
  const line = createToonStandard("#e8e0d0", uniforms);
  const rod = new Mesh(new CylinderGeometry(0.02, 0.035, 1.4, 6), wood.material);
  rod.position.set(0, 0.55, 0);
  rod.rotation.z = -0.25;
  rod.customDepthMaterial = wood.depth;
  const bobber = new Mesh(new SphereGeometry(0.06, 6, 5), line.material);
  bobber.position.set(0.25, -0.05, 0.4);
  bobber.customDepthMaterial = line.depth;
  g.add(rod, bobber);
  g.visible = false;
  g.userData.bobber = bobber;
  return g;
}
