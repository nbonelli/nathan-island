import { ConeGeometry, Group, Mesh, SphereGeometry } from "three";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";
import { mulberry32 } from "./rng";

export type AmbianceHandles = {
  group: Group;
  update: (time: number, dt: number) => void;
  burstDust: (x: number, z: number) => void;
};

/** Soft ambient butterflies + distant birds — original silhouettes. */
export function createAmbiance(uniforms: RollingUniforms): AmbianceHandles {
  const group = new Group();
  group.name = "ambiance";
  const rand = mulberry32(0xa11ce);
  const butterflies: Array<{
    mesh: Group;
    homeX: number;
    homeZ: number;
    phase: number;
  }> = [];
  const birds: Array<{ mesh: Group; phase: number; radius: number }> = [];

  const wingMat = createToonStandard("#f2c14e", uniforms, { flatShading: false });
  wingMat.material.transparent = true;
  wingMat.material.opacity = 0.85;
  const wingPink = createToonStandard("#f08aa0", uniforms, {
    flatShading: false,
  });
  wingPink.material.transparent = true;
  wingPink.material.opacity = 0.85;
  const bodyMat = createToonStandard("#5a3b28", uniforms, {
    flatShading: false,
  });

  for (let i = 0; i < 3; i += 1) {
    const g = new Group();
    const body = new Mesh(new SphereGeometry(0.04, 5, 4), bodyMat.material);
    const mat = i % 2 === 0 ? wingMat : wingPink;
    const left = new Mesh(new ConeGeometry(0.08, 0.16, 4), mat.material);
    left.rotation.z = Math.PI / 2;
    left.position.set(0, 0, 0.06);
    const right = left.clone();
    right.position.z = -0.06;
    g.add(body, left, right);
    g.userData.wings = [left, right];
    const homeX = (rand() - 0.5) * 16;
    const homeZ = (rand() - 0.5) * 16;
    g.position.set(homeX, 1.2, homeZ);
    group.add(g);
    butterflies.push({ mesh: g, homeX, homeZ, phase: rand() * 10 });
  }

  const birdMat = createToonStandard("#6a7a8a", uniforms, {
    flatShading: false,
  });
  for (let i = 0; i < 2; i += 1) {
    const g = new Group();
    const body = new Mesh(new SphereGeometry(0.08, 6, 5), birdMat.material);
    body.scale.set(1.4, 0.7, 0.8);
    const wing = new Mesh(new ConeGeometry(0.1, 0.28, 4), birdMat.material);
    wing.rotation.z = Math.PI / 2;
    wing.position.y = 0.02;
    g.add(body, wing);
    g.userData.wing = wing;
    group.add(g);
    birds.push({ mesh: g, phase: rand() * 10, radius: 18 + rand() * 8 });
  }

  const dust: Mesh[] = [];
  let dustT = 0;
  let dustX = 0;
  let dustZ = 0;
  for (let i = 0; i < 4; i += 1) {
    const dustMat = createToonStandard("#d8c49a", uniforms, {
      flatShading: false,
      rim: false,
    });
    dustMat.material.transparent = true;
    dustMat.material.opacity = 0;
    dustMat.material.depthWrite = false;
    const p = new Mesh(new SphereGeometry(0.05, 4, 4), dustMat.material);
    p.visible = false;
    group.add(p);
    dust.push(p);
  }

  return {
    group,
    burstDust: (x, z) => {
      dustX = x;
      dustZ = z;
      dustT = 0.45;
      for (const p of dust) {
        p.visible = true;
        p.position.set(x, 0.08, z);
      }
    },
    update: (time, dt) => {
      for (const b of butterflies) {
        const t = time + b.phase;
        b.mesh.position.x = b.homeX + Math.sin(t * 0.9) * 1.6;
        b.mesh.position.z = b.homeZ + Math.cos(t * 0.7) * 1.6;
        b.mesh.position.y = 1.1 + Math.sin(t * 2.2) * 0.35;
        const wings = b.mesh.userData.wings as Mesh[];
        const flap = Math.sin(t * 16) * 0.7;
        wings[0]!.rotation.x = flap;
        wings[1]!.rotation.x = -flap;
      }
      for (const bird of birds) {
        const t = time * 0.25 + bird.phase;
        bird.mesh.position.set(
          Math.cos(t) * bird.radius,
          6 + Math.sin(t * 2) * 0.8,
          Math.sin(t) * bird.radius,
        );
        bird.mesh.rotation.y = t + Math.PI / 2;
        const wing = bird.mesh.userData.wing as Mesh;
        wing.rotation.x = Math.sin(time * 8 + bird.phase) * 0.5;
      }
      if (dustT > 0) {
        dustT -= dt;
        dust.forEach((p, i) => {
          const ang = (i / dust.length) * Math.PI * 2;
          p.position.set(
            dustX + Math.cos(ang + time * 3) * (0.2 + (1 - dustT) * 0.45),
            0.08 + (1 - Math.max(dustT, 0)) * 0.4,
            dustZ + Math.sin(ang + time * 3) * (0.2 + (1 - dustT) * 0.45),
          );
          const mat = p.material;
          if (!Array.isArray(mat) && "opacity" in mat) {
            mat.opacity = Math.max(0, dustT * 0.55);
          }
        });
        if (dustT <= 0) {
          for (const p of dust) p.visible = false;
        }
      }
    },
  };
}
