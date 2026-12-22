import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  MeshBasicMaterial,
  TubeGeometry,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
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
  const tip = createToonStandard("#d8c49a", uniforms);
  const rod = new Mesh(new CylinderGeometry(0.018, 0.035, 1.55, 7), wood.material);
  rod.position.set(0.08, 0.62, 0);
  rod.rotation.z = -0.32;
  rod.customDepthMaterial = wood.depth;
  const tipMesh = new Mesh(new SphereGeometry(0.025, 6, 5), tip.material);
  tipMesh.position.set(0.32, 1.32, 0);
  tipMesh.name = "rod-tip";
  g.add(rod, tipMesh);
  g.visible = false;
  g.userData.tip = tipMesh;
  return g;
}

/** Red & white ACNH bobber floating in the world. */
export function createWorldBobber(uniforms: RollingUniforms): Group {
  const g = new Group();
  g.name = "bobber";
  const red = createToonStandard("#d94a4a", uniforms, { flatShading: false });
  const white = createToonStandard("#fff6e4", uniforms, { flatShading: false });
  const top = new Mesh(new SphereGeometry(0.09, 10, 8), red.material);
  top.position.y = 0.05;
  const bottom = new Mesh(new SphereGeometry(0.09, 10, 8), white.material);
  bottom.position.y = -0.04;
  bottom.scale.set(1, 0.85, 1);
  const stem = new Mesh(new CylinderGeometry(0.012, 0.012, 0.12, 5), white.material);
  stem.position.y = 0.16;
  g.add(top, bottom, stem);
  g.visible = false;
  return g;
}

export function createFishingLine(): Line {
  const positions = new Float32Array(24);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const mat = new LineBasicMaterial({
    color: "#e8e4d8",
    transparent: true,
    opacity: 0.85,
  });
  const line = new Line(geo, mat);
  line.frustumCulled = false;
  line.visible = false;
  line.name = "fishing-line";
  const tube = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({ color: "#fbf8ee" }),
  );
  tube.frustumCulled = false;
  tube.name = "fishing-line-tube";
  line.add(tube);
  line.userData.tube = tube;
  return line;
}

export function updateFishingLine(
  line: Line,
  tip: Vector3,
  bobber: Vector3,
  sag = 0.35,
): void {
  const mid = tip.clone().lerp(bobber, 0.5);
  mid.y -= sag;
  const curve = new CatmullRomCurve3([tip.clone(), mid, bobber.clone()]);
  const pts = curve.getPoints(7);
  const attr = line.geometry.getAttribute("position");
  if (!attr) return;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i]!;
    attr.setXYZ(i, p.x, p.y, p.z);
  }
  // Clear unused slots if buffer larger.
  for (let i = pts.length; i < attr.count; i += 1) {
    const last = pts[pts.length - 1]!;
    attr.setXYZ(i, last.x, last.y, last.z);
  }
  attr.needsUpdate = true;
  line.geometry.setDrawRange(0, pts.length);
  const tube = line.userData.tube as Mesh | undefined;
  if (tube) {
    line.updateMatrixWorld();
    const inv = line.matrixWorld.clone().invert();
    const local = new CatmullRomCurve3(
      curve.getPoints(16).map((p) => p.clone().applyMatrix4(inv)),
    );
    tube.geometry.dispose();
    tube.geometry = new TubeGeometry(local, 24, 0.018, 5, false);
  }
  line.visible = true;
}

/** Soft splash ring for taps / hook. */
export function createSplashRing(uniforms: RollingUniforms): Mesh {
  const mat = createToonStandard("#dff4ff", uniforms, {
    flatShading: false,
    rim: false,
  });
  mat.material.transparent = true;
  mat.material.opacity = 0.55;
  mat.material.depthWrite = false;
  const mesh = new Mesh(new TorusGeometry(0.35, 0.04, 6, 18), mat.material);
  mesh.rotation.x = Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

/** Star burst particles for catch showcase. */
export function createCatchStars(uniforms: RollingUniforms, count = 6): Group {
  const g = new Group();
  g.name = "catch-stars";
  const gold = createToonStandard("#ffe875", uniforms, {
    flatShading: false,
    rim: false,
  });
  gold.material.emissive.set("#ffd040");
  gold.material.emissiveIntensity = 0.85;
  for (let i = 0; i < count; i += 1) {
    const star = new Group();
    const vBar = new Mesh(new CylinderGeometry(0.008, 0.008, 0.14, 4), gold.material);
    const hBar = new Mesh(new CylinderGeometry(0.008, 0.008, 0.14, 4), gold.material);
    hBar.rotation.z = Math.PI / 2;
    const core = new Mesh(new SphereGeometry(0.026, 6, 5), gold.material);
    star.add(vBar, hBar, core);
    star.userData.angle = (i / count) * Math.PI * 2;
    star.userData.speed = 0.8 + (i % 3) * 0.2;
    g.add(star);
  }
  g.visible = false;
  return g;
}
