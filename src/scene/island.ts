import {
  BackSide,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
} from "three";
import { BEACH_RADIUS, ISLAND_RADIUS, WATER_RADIUS } from "./constants";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type IslandHandles = {
  group: Group;
  ground: Mesh;
  water: Mesh;
};

function paintRolling(
  mesh: Mesh,
  material: MeshStandardMaterial,
  depth: Mesh["customDepthMaterial"],
): void {
  mesh.material = material;
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
}

export function createIsland(uniforms: RollingUniforms): IslandHandles {
  const group = new Group();
  group.name = "island";

  const grass = createToonStandard("#7cb342", uniforms, { roughness: 0.92 });
  const dirt = createToonStandard("#c4a06a", uniforms, { roughness: 0.95 });
  const sand = createToonStandard("#e6d3a3", uniforms, { roughness: 0.9 });
  const waterMat = createToonStandard("#4aa3c4", uniforms, {
    roughness: 0.35,
    flatShading: false,
  });
  const plaza = createToonStandard("#d9c39a", uniforms, { roughness: 0.88 });
  const path = createToonStandard("#cbb48a", uniforms, { roughness: 0.9 });

  const groundGeo = new CircleGeometry(ISLAND_RADIUS, 72);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const hill =
        Math.sin(x * 0.18) * Math.cos(z * 0.15) * 0.38 +
        Math.sin((x + z) * 0.11) * 0.22;
      const flatten = Math.min(1, r / 6);
      pos.setY(i, hill * flatten * (1 - r / ISLAND_RADIUS));
    }
    pos.needsUpdate = true;
    groundGeo.computeVertexNormals();
  }

  const ground = new Mesh(groundGeo, grass.material);
  paintRolling(ground, grass.material, grass.depth);
  ground.receiveShadow = true;
  ground.castShadow = false;
  ground.name = "ground";

  const cliff = new Mesh(
    new CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.6, 1.6, 48, 1, true),
    dirt.material,
  );
  paintRolling(cliff, dirt.material, dirt.depth);
  cliff.position.y = -0.8;

  const beachGeo = new RingGeometry(ISLAND_RADIUS - 0.15, BEACH_RADIUS, 72);
  beachGeo.rotateX(-Math.PI / 2);
  const beach = new Mesh(beachGeo, sand.material);
  paintRolling(beach, sand.material, sand.depth);
  beach.position.y = -0.04;
  beach.receiveShadow = true;
  beach.castShadow = false;
  beach.name = "beach";

  const waterGeo = new CircleGeometry(WATER_RADIUS, 64);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new Mesh(waterGeo, waterMat.material);
  water.material = waterMat.material;
  water.customDepthMaterial = waterMat.depth;
  water.position.y = -0.55;
  water.receiveShadow = true;
  water.name = "water";

  const plazaMesh = new Mesh(new CircleGeometry(4.2, 32), plaza.material);
  plazaMesh.rotation.x = -Math.PI / 2;
  plazaMesh.position.y = 0.03;
  plazaMesh.receiveShadow = true;
  plazaMesh.material = plaza.material;
  plazaMesh.customDepthMaterial = plaza.depth;

  const pathMesh = new Mesh(new RingGeometry(4.2, 5.15, 32), path.material);
  pathMesh.rotation.x = -Math.PI / 2;
  pathMesh.position.y = 0.025;
  pathMesh.receiveShadow = true;
  pathMesh.customDepthMaterial = path.depth;

  const skyMat = new MeshStandardMaterial({
    color: "#9fd4ee",
    roughness: 1,
    metalness: 0,
    side: BackSide,
    fog: false,
    depthWrite: false,
  });
  const sky = new Mesh(new SphereGeometry(120, 24, 16), skyMat);
  sky.castShadow = false;
  sky.receiveShadow = false;
  sky.frustumCulled = false;

  group.add(water, cliff, beach, ground, plazaMesh, pathMesh, sky);

  return { group, ground, water };
}
