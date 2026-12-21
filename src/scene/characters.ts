import {
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
} from "three";
import type { NpcDefinition } from "../data/npcs";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";

export type ActorHandles = {
  group: Group;
  body: Mesh;
};

export function createVillager(
  options: {
    shirt: string;
    accent: string;
    skin?: string;
  },
  uniforms: RollingUniforms,
): ActorHandles {
  const group = new Group();
  const skin = createToonStandard(options.skin ?? "#f0c7a0", uniforms, {
    flatShading: false,
    roughness: 0.7,
  });
  const shirt = createToonStandard(options.shirt, uniforms, { flatShading: false });
  const accent = createToonStandard(options.accent, uniforms, { flatShading: false });

  const body = new Mesh(new CylinderGeometry(0.32, 0.38, 0.72, 10), shirt.material);
  body.position.y = 0.52;
  body.castShadow = true;
  body.customDepthMaterial = shirt.depth;

  const head = new Mesh(new SphereGeometry(0.34, 12, 10), skin.material);
  head.position.y = 1.12;
  head.castShadow = true;
  head.customDepthMaterial = skin.depth;

  const hair = new Mesh(new SphereGeometry(0.36, 10, 8), accent.material);
  hair.position.set(0, 1.28, -0.02);
  hair.scale.set(1, 0.72, 1);
  hair.castShadow = false;
  hair.customDepthMaterial = accent.depth;

  group.add(body, head, hair);
  return { group, body };
}

export function createNpcActor(
  npc: NpcDefinition,
  uniforms: RollingUniforms,
): ActorHandles {
  const actor = createVillager(
    { shirt: npc.shirt, accent: npc.accent },
    uniforms,
  );
  actor.group.position.set(npc.position.x, 0, npc.position.z);
  actor.group.userData.npcId = npc.id;
  actor.group.traverse((child) => {
    child.userData.npcId = npc.id;
  });
  return actor;
}
