import {
  BoxGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import { CRITTERS, type CritterDef, type CritterId } from "../data/critters";
import { BEACH_RADIUS, ISLAND_RADIUS } from "./constants";
import { DOCK, POND } from "./layout";
import { createToonStandard } from "./materials";
import type { RollingUniforms } from "./rollingWorld";
import { mulberry32 } from "./rng";

export type CritterActor = {
  def: CritterDef;
  group: Group;
  caught: boolean;
  phase: number;
  home: Vector3;
  shadow?: Mesh;
  /** Parts animated while held aloft during catch showcase. */
  animateParts?: Mesh[];
};

function bugMesh(def: CritterDef, uniforms: RollingUniforms): Group {
  const g = new Group();
  const bodyMat = createToonStandard(def.color, uniforms, {
    flatShading: false,
  });
  const dark = createToonStandard("#2a2a2a", uniforms, { flatShading: false });
  const parts: Mesh[] = [];

  if (def.id === "morpho") {
    const thorax = new Mesh(new SphereGeometry(0.08, 8, 6), bodyMat.material);
    thorax.scale.set(1.1, 0.7, 1.4);
    const abdomen = new Mesh(
      new CylinderGeometry(0.04, 0.06, 0.18, 8),
      bodyMat.material,
    );
    abdomen.rotation.z = Math.PI / 2;
    abdomen.position.x = -0.12;
    const wingGeo = new BoxGeometry(0.42, 0.02, 0.28);
    const wingMat = createToonStandard("#4a82f0", uniforms, {
      flatShading: false,
    });
    wingMat.material.transparent = true;
    wingMat.material.opacity = 0.82;
    const left = new Mesh(wingGeo, wingMat.material);
    left.position.set(-0.05, 0.04, 0.18);
    const right = left.clone();
    right.position.z = -0.18;
    // Antennae.
    for (const s of [-1, 1]) {
      const ant = new Mesh(
        new CylinderGeometry(0.008, 0.008, 0.16, 4),
        dark.material,
      );
      ant.position.set(0.12, 0.08, s * 0.04);
      ant.rotation.z = -0.8;
      g.add(ant);
    }
    g.add(thorax, abdomen, left, right);
    g.userData.wings = [left, right];
    parts.push(left, right);
  } else if (def.id === "scarab") {
    const shell = new Mesh(new SphereGeometry(0.16, 10, 8), bodyMat.material);
    shell.scale.set(1.1, 0.65, 1.35);
    const head = new Mesh(new SphereGeometry(0.08, 8, 6), dark.material);
    head.position.set(0.16, 0.02, 0);
    const horn = new Mesh(
      new CylinderGeometry(0.015, 0.03, 0.16, 5),
      dark.material,
    );
    horn.position.set(0.24, 0.1, 0);
    horn.rotation.z = -0.9;
    for (let i = 0; i < 6; i += 1) {
      const leg = new Mesh(
        new CylinderGeometry(0.012, 0.012, 0.14, 4),
        dark.material,
      );
      const side = i < 3 ? -1 : 1;
      leg.position.set(-0.05 + (i % 3) * 0.08, -0.06, side * 0.12);
      leg.rotation.z = side * 0.7;
      g.add(leg);
    }
    g.add(shell, head, horn);
    parts.push(shell);
  } else if (def.id === "dragonfly") {
    const body = new Mesh(
      new CylinderGeometry(0.035, 0.05, 0.42, 8),
      bodyMat.material,
    );
    body.rotation.z = Math.PI / 2;
    const head = new Mesh(new SphereGeometry(0.07, 8, 6), bodyMat.material);
    head.position.x = 0.24;
    const wingMat = createToonStandard("#a8f0d0", uniforms, {
      flatShading: false,
    });
    wingMat.material.transparent = true;
    wingMat.material.opacity = 0.7;
    const wings: Mesh[] = [];
    for (const z of [-0.12, 0.12]) {
      for (const x of [-0.05, 0.08]) {
        const w = new Mesh(new BoxGeometry(0.08, 0.015, 0.32), wingMat.material);
        w.position.set(x, 0.04, z);
        wings.push(w);
        g.add(w);
      }
    }
    g.add(body, head);
    g.userData.wings = wings;
    parts.push(...wings);
  } else if (def.id === "ladybug") {
    const shell = new Mesh(new SphereGeometry(0.14, 10, 8), bodyMat.material);
    shell.scale.set(1.15, 0.7, 1.1);
    const head = new Mesh(new SphereGeometry(0.07, 8, 6), dark.material);
    head.position.set(0.14, 0.02, 0);
    for (let i = 0; i < 5; i += 1) {
      const spot = new Mesh(new SphereGeometry(0.03, 5, 4), dark.material);
      spot.position.set(-0.04 + (i % 3) * 0.06, 0.08, -0.06 + Math.floor(i / 3) * 0.1);
      g.add(spot);
    }
    for (const s of [-1, 1]) {
      const ant = new Mesh(
        new CylinderGeometry(0.008, 0.008, 0.1, 4),
        dark.material,
      );
      ant.position.set(0.18, 0.08, s * 0.04);
      ant.rotation.z = -0.9;
      g.add(ant);
    }
    g.add(shell, head);
    parts.push(shell);
  } else if (def.id === "cricket") {
    // Restless Cricket — segmented prairie body, Z hind legs, fine antennae.
    const head = new Mesh(new SphereGeometry(0.07, 8, 6), bodyMat.material);
    head.position.set(0.16, 0.04, 0);
    const thorax = new Mesh(new SphereGeometry(0.09, 8, 6), bodyMat.material);
    thorax.scale.set(1.1, 0.75, 0.85);
    const abdomen = new Mesh(
      new CylinderGeometry(0.05, 0.08, 0.22, 8),
      bodyMat.material,
    );
    abdomen.rotation.z = Math.PI / 2;
    abdomen.position.set(-0.12, 0.02, 0);
    const wingSoft = createToonStandard("#8fd46a", uniforms, {
      flatShading: false,
    });
    wingSoft.material.transparent = true;
    wingSoft.material.opacity = 0.75;
    const wingL = new Mesh(new BoxGeometry(0.2, 0.015, 0.1), wingSoft.material);
    wingL.position.set(-0.02, 0.08, 0.06);
    const wingR = wingL.clone();
    wingR.position.z = -0.06;
    for (const s of [-1, 1]) {
      const ant = new Mesh(
        new CylinderGeometry(0.006, 0.006, 0.22, 4),
        dark.material,
      );
      ant.position.set(0.22, 0.12, s * 0.04);
      ant.rotation.z = -1.0;
      g.add(ant);
      // Z-folded hind legs
      const thigh = new Mesh(
        new CylinderGeometry(0.018, 0.022, 0.14, 5),
        bodyMat.material,
      );
      thigh.position.set(-0.02, -0.02, s * 0.1);
      thigh.rotation.set(s * 0.5, 0, s * 1.1);
      const shin = new Mesh(
        new CylinderGeometry(0.012, 0.016, 0.16, 5),
        bodyMat.material,
      );
      shin.position.set(-0.12, -0.08, s * 0.14);
      shin.rotation.set(s * 0.2, 0, s * -0.9);
      g.add(thigh, shin);
      parts.push(thigh, shin);
    }
    g.add(head, thorax, abdomen, wingL, wingR);
    g.userData.wings = [wingL, wingR];
    parts.push(wingL, wingR);
  } else {
    // Firefly.
    const body = new Mesh(new SphereGeometry(0.09, 8, 6), bodyMat.material);
    body.scale.set(1.2, 0.7, 1);
    const glow = createToonStandard("#fff4a8", uniforms, { flatShading: false });
    glow.material.transparent = true;
    glow.material.opacity = 0.75;
    const bulb = new Mesh(new SphereGeometry(0.09, 8, 6), glow.material);
    bulb.position.x = -0.12;
    const wing = new Mesh(new BoxGeometry(0.16, 0.02, 0.1), bodyMat.material);
    wing.position.set(0.02, 0.05, 0.08);
    const wing2 = wing.clone();
    wing2.position.z = -0.08;
    g.add(body, bulb, wing, wing2);
    g.userData.glow = bulb;
    g.userData.wings = [wing, wing2];
    parts.push(wing, wing2, bulb);
  }

  g.userData.animateParts = parts;
  return g;
}

function fishMesh(def: CritterDef, uniforms: RollingUniforms): Group {
  const g = new Group();
  const bodyMat = createToonStandard(def.color, uniforms, {
    flatShading: false,
  });
  const belly = createToonStandard("#f5efe0", uniforms, { flatShading: false });
  const eyeWhite = createToonStandard("#fff8f0", uniforms, {
    flatShading: false,
  });
  const pupil = createToonStandard("#1a1a1a", uniforms, { flatShading: false });
  const parts: Mesh[] = [];

  if (def.id === "windfish") {
    // Wind Fish (Link's Awakening) — smooth LatheGeometry periwinkle whale, cream belly,
    // sculpted white/gold feathered wings, wrapped red/yellow/blue striped headband, glossy eyes, curved fluke.
    const whalePts = [
      new Vector2(0.01, -0.58), // tail peduncle tip
      new Vector2(0.055, -0.44),
      new Vector2(0.11, -0.28),
      new Vector2(0.19, -0.10),
      new Vector2(0.245, 0.08), // plump mid-body
      new Vector2(0.26, 0.24),  // broad forehead
      new Vector2(0.22, 0.38),
      new Vector2(0.13, 0.46),
      new Vector2(0.01, 0.50),  // rounded nose
    ];
    const whaleGeo = new LatheGeometry(whalePts, 24);
    whaleGeo.rotateZ(-Math.PI / 2); // +X = nose, -X = tail
    const body = new Mesh(whaleGeo, bodyMat.material);
    body.scale.set(1.0, 0.92, 0.88);
    body.castShadow = true;

    // Smooth cream ventral belly
    const bellyGeo = new LatheGeometry(whalePts, 20);
    bellyGeo.rotateZ(-Math.PI / 2);
    const under = new Mesh(bellyGeo, belly.material);
    under.scale.set(0.92, 0.58, 0.78);
    under.position.set(0.02, -0.095, 0);

    // Striped red/yellow/blue headband wrapped snugly around the forehead (NO floating boxes!)
    const bandCanvas = document.createElement("canvas");
    bandCanvas.width = 256;
    bandCanvas.height = 64;
    const bctx = bandCanvas.getContext("2d");
    if (bctx) {
      const stripes = ["#e04646", "#f7d44c", "#2d74c4", "#f7d44c", "#e04646", "#2d74c4"];
      const sw = 256 / stripes.length;
      stripes.forEach((col, idx) => {
        bctx.fillStyle = col;
        bctx.fillRect(idx * sw, 0, sw + 1, 64);
      });
      bctx.fillStyle = "#ffe888";
      bctx.fillRect(0, 0, 256, 6);
      bctx.fillRect(0, 58, 256, 6);
    }
    const bandTex = new CanvasTexture(bandCanvas);
    bandTex.colorSpace = SRGBColorSpace;
    bandTex.needsUpdate = true;
    const headbandMat = createToonStandard("#ffffff", uniforms, {
      flatShading: false,
      roughness: 0.65,
      rim: false,
      cacheKey: "windfish-headband",
    });
    headbandMat.material.map = bandTex;
    headbandMat.material.emissive.set("#ffffff");
    headbandMat.material.emissiveMap = bandTex;
    headbandMat.material.emissiveIntensity = 0.22;
    headbandMat.material.needsUpdate = true;
    const headband = new Mesh(
      new CylinderGeometry(0.254, 0.266, 0.105, 24, 1, true),
      headbandMat.material,
    );
    headband.rotation.z = Math.PI / 2 - 0.08;
    headband.position.set(0.23, 0.01, 0);
    headband.scale.set(0.96, 1.0, 0.91);

    // Sculpted white & gold feathered wings (ExtrudeGeometry)
    const wingMat = createToonStandard("#fffdf7", uniforms, {
      flatShading: false,
      roughness: 0.55,
      rimColor: "#fff4cc",
      rimStrength: 0.12,
    });
    const gold = createToonStandard("#f0c84b", uniforms, {
      flatShading: false,
      roughness: 0.35,
      metalness: 0.25,
    });
    const wingShape = new Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.18, 0.14, 0.42, 0.24);
    wingShape.quadraticCurveTo(0.64, 0.30, 0.72, 0.14);
    wingShape.quadraticCurveTo(0.60, 0.04, 0.52, -0.02);
    wingShape.quadraticCurveTo(0.40, -0.10, 0.26, -0.08);
    wingShape.quadraticCurveTo(0.14, -0.14, 0.0, -0.06);
    wingShape.closePath();
    const wingGeo = new ExtrudeGeometry(wingShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    wingGeo.translate(0, 0, -0.014);

    const wingL = new Mesh(wingGeo, wingMat.material);
    wingL.position.set(0.06, 0.12, 0.16);
    wingL.rotation.set(0.45, -Math.PI / 2 + 0.15, 0.18);
    const wingR = new Mesh(wingGeo, wingMat.material);
    wingR.position.set(0.06, 0.12, -0.16);
    wingR.rotation.set(-0.45, Math.PI / 2 - 0.15, -0.18);

    // Golden wing-shoulder crests
    const goldTrimL = new Mesh(new SphereGeometry(0.055, 8, 6), gold.material);
    goldTrimL.scale.set(1.8, 0.65, 0.8);
    goldTrimL.position.set(0.08, 0.15, 0.24);
    const goldTrimR = goldTrimL.clone();
    goldTrimR.position.z = -0.24;

    // Graceful twin-lobe curved whale fluke tail (ExtrudeGeometry)
    const flukeShape = new Shape();
    flukeShape.moveTo(0, 0);
    flukeShape.quadraticCurveTo(-0.08, 0.14, -0.18, 0.22);
    flukeShape.quadraticCurveTo(-0.14, 0.06, -0.09, 0);
    flukeShape.quadraticCurveTo(-0.14, -0.06, -0.18, -0.22);
    flukeShape.quadraticCurveTo(-0.08, -0.14, 0, 0);
    const flukeGeo = new ExtrudeGeometry(flukeShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    flukeGeo.rotateX(Math.PI / 2);
    const fluke = new Mesh(flukeGeo, bodyMat.material);
    fluke.position.set(-0.52, 0.01, 0);

    // Glossy eyes on BOTH sides with bright white catchlights
    const specMat = createToonStandard("#ffffff", uniforms, { flatShading: false, rim: false });
    for (const s of [-1, 1]) {
      const eye = new Mesh(new SphereGeometry(0.046, 10, 8), eyeWhite.material);
      eye.position.set(0.34, 0.03, s * 0.195);
      const pup = new Mesh(new SphereGeometry(0.028, 8, 6), pupil.material);
      pup.position.set(0.356, 0.03, s * 0.218);
      const glint = new Mesh(new SphereGeometry(0.011, 6, 5), specMat.material);
      glint.position.set(0.364, 0.044, s * 0.228);
      g.add(eye, pup, glint);
    }

    g.add(body, under, headband, wingL, wingR, goldTrimL, goldTrimR, fluke);
    parts.push(wingL, wingR, fluke);
  } else if (def.id === "manta") {
    const body = new Mesh(new SphereGeometry(0.22, 12, 8), bodyMat.material);
    body.scale.set(1.1, 0.35, 1.4);
    const wingL = new Mesh(new ConeGeometry(0.35, 0.9, 4), bodyMat.material);
    wingL.rotation.z = Math.PI / 2;
    wingL.rotation.y = 0.2;
    wingL.position.set(0, 0.02, 0.45);
    wingL.scale.set(0.35, 0.2, 1);
    const wingR = wingL.clone();
    wingR.position.z = -0.45;
    wingR.rotation.y = -0.2;
    const tail = new Mesh(
      new CylinderGeometry(0.02, 0.04, 0.45, 5),
      bodyMat.material,
    );
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.4;
    g.add(body, wingL, wingR, tail);
    parts.push(wingL, wingR, tail);
  } else {
    const body = new Mesh(new SphereGeometry(0.2, 12, 10), bodyMat.material);
    body.scale.set(
      def.id === "salmon" ? 1.7 : def.id === "bass" ? 1.55 : 1.45,
      0.72,
      0.85,
    );
    body.customDepthMaterial = bodyMat.depth;
    const under = new Mesh(new SphereGeometry(0.16, 10, 8), belly.material);
    under.scale.set(1.2, 0.5, 0.7);
    under.position.y = -0.05;

    const tail = new Mesh(new ConeGeometry(0.14, 0.26, 6), bodyMat.material);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.32;
    const dorsal = new Mesh(new ConeGeometry(0.08, 0.18, 5), bodyMat.material);
    dorsal.position.set(0.02, 0.16, 0);
    const pecL = new Mesh(new ConeGeometry(0.06, 0.14, 5), bodyMat.material);
    pecL.position.set(0.05, -0.02, 0.14);
    pecL.rotation.x = 0.6;
    const pecR = pecL.clone();
    pecR.position.z = -0.14;
    pecR.rotation.x = -0.6;

    const eyeL = new Mesh(new SphereGeometry(0.04, 6, 5), eyeWhite.material);
    eyeL.position.set(0.16, 0.05, 0.12);
    const pupL = new Mesh(new SphereGeometry(0.02, 5, 4), pupil.material);
    pupL.position.set(0.18, 0.05, 0.14);
    const eyeR = eyeL.clone();
    eyeR.position.z = -0.12;
    const pupR = pupL.clone();
    pupR.position.z = -0.14;

    if (def.id === "clownfish") {
      const stripe = createToonStandard("#fff8f0", uniforms, {
        flatShading: false,
      });
      for (const x of [-0.05, 0.08]) {
        const band = new Mesh(
          new BoxGeometry(0.05, 0.22, 0.28),
          stripe.material,
        );
        band.position.set(x, 0, 0);
        g.add(band);
      }
    }
    if (def.id === "dorade") {
      const gold = createToonStandard("#f0d878", uniforms, {
        flatShading: false,
      });
      const stripe = new Mesh(new BoxGeometry(0.35, 0.04, 0.02), gold.material);
      stripe.position.set(0.02, 0.08, 0.14);
      g.add(stripe);
    }

    g.add(body, under, tail, dorsal, pecL, pecR, eyeL, pupL, eyeR, pupR);
    parts.push(tail, dorsal, pecL, pecR);
  }

  g.userData.animateParts = parts;
  // Hide detailed fish body while swimming — shadow represents it until catch.
  g.visible = false;
  return g;
}

export function createCritterWorld(uniforms: RollingUniforms): {
  group: Group;
  actors: CritterActor[];
} {
  const group = new Group();
  group.name = "critters";
  const rand = mulberry32(0xc71f7e);
  const actors: CritterActor[] = [];

  for (const def of CRITTERS) {
    const actorGroup =
      def.kind === "bug" ? bugMesh(def, uniforms) : fishMesh(def, uniforms);
    const home = new Vector3();
    if (def.id === "morpho") home.set(4 + rand() * 2, 0.9, 6 + rand());
    else if (def.id === "scarab") home.set(10, 0.35, 4);
    else if (def.id === "dragonfly") home.set(POND.x, 1.2, POND.z);
    else if (def.id === "ladybug") home.set(-5, 0.35, 8);
    else if (def.id === "firefly") home.set(2, 0.7, -4);
    else if (def.id === "cricket") home.set(-3.5, 0.25, 5.5);
    else if (def.id === "windfish") {
      home.set(DOCK.x + 3.5, -0.42, DOCK.z + 5.5);
    } else {
      // Ocean fish along beach & around marine dock.
      const aroundDock = rand() > 0.45;
      if (aroundDock) {
        home.set(
          DOCK.x + (rand() - 0.5) * 6,
          -0.42,
          DOCK.z + 2.5 + rand() * 4.5,
        );
      } else {
        const a = rand() * Math.PI * 2;
        const r = ISLAND_RADIUS + 1.2 + rand() * (BEACH_RADIUS - ISLAND_RADIUS + 2);
        home.set(Math.cos(a) * r, -0.42, Math.sin(a) * r);
      }
    }
    actorGroup.position.copy(home);

    let shadow: Mesh | undefined;
    if (def.kind === "fish") {
      const shadowMat = createToonStandard("#1e3038", uniforms, { rim: false });
      shadowMat.material.transparent = true;
      shadowMat.material.opacity = 0.4;
      shadowMat.material.depthWrite = false;
      const scale =
        def.id === "windfish"
          ? 2.6
          : def.id === "manta"
            ? 2.2
            : def.id === "salmon"
              ? 1.8
              : 1.5;
      shadow = new Mesh(new SphereGeometry(0.2, 10, 6), shadowMat.material);
      shadow.scale.set(scale, 0.08, scale * 0.55);
      shadow.position.copy(home);
      shadow.position.y = -0.48;
      // Tail tip for undulation cue.
      const tip = new Mesh(new ConeGeometry(0.08, 0.16, 4), shadowMat.material);
      tip.rotation.z = Math.PI / 2;
      tip.position.set(-0.28 * scale * 0.5, 0, 0);
      shadow.add(tip);
      shadow.userData.tail = tip;
      group.add(shadow);
    }

    if (def.kind === "bug") {
      group.add(actorGroup);
      actorGroup.visible = true;
    } else {
      group.add(actorGroup);
    }

    const actor: CritterActor = {
      def,
      group: actorGroup,
      caught: false,
      phase: rand() * Math.PI * 2,
      home: home.clone(),
    };
    const parts = actorGroup.userData.animateParts as Mesh[] | undefined;
    if (parts) actor.animateParts = parts;
    if (shadow) actor.shadow = shadow;
    actors.push(actor);
  }

  return { group, actors };
}

export function updateCritters(
  actors: CritterActor[],
  time: number,
  options?: { bobber?: Vector3 | null },
): void {
  const bobber = options?.bobber ?? null;
  for (const actor of actors) {
    if (actor.caught) {
      actor.group.visible = actor.group.userData.showcase === true;
      if (actor.shadow) actor.shadow.visible = false;
      continue;
    }
    actor.phase += 0.016;
    const t = time + actor.phase;
    if (actor.def.kind === "bug") {
      actor.group.visible = true;
      actor.group.position.x = actor.home.x + Math.sin(t * 1.3) * 0.8;
      actor.group.position.z = actor.home.z + Math.cos(t * 1.1) * 0.8;
      actor.group.position.y = actor.home.y + Math.sin(t * 2.2) * 0.15;
      const wings = actor.group.userData.wings as Mesh[] | undefined;
      if (wings) {
        const flap = Math.sin(t * 18) * 0.65;
        wings.forEach((w, i) => {
          w.rotation.z = i % 2 === 0 ? flap : -flap;
        });
      }
      const glow = actor.group.userData.glow as Mesh | undefined;
      if (glow) {
        const mat = glow.material;
        if (!Array.isArray(mat) && "opacity" in mat) {
          mat.opacity = 0.45 + 0.4 * Math.abs(Math.sin(t * 4));
        }
      }
    } else if (actor.shadow) {
      let tx = actor.home.x + Math.sin(t * 0.85) * 1.4;
      let tz = actor.home.z + Math.cos(t * 0.65) * 1.4;
      // Swim toward bobber when nearby.
      if (bobber) {
        const d = Math.hypot(tx - bobber.x, tz - bobber.z);
        if (d < 4.5) {
          tx += (bobber.x - tx) * 0.035;
          tz += (bobber.z - tz) * 0.035;
          actor.shadow.rotation.y = Math.atan2(bobber.x - tx, bobber.z - tz);
        } else {
          actor.shadow.rotation.y = Math.atan2(
            Math.cos(t * 0.85),
            -Math.sin(t * 0.65),
          );
        }
      } else {
        actor.shadow.rotation.y = Math.atan2(
          Math.cos(t * 0.85),
          -Math.sin(t * 0.65),
        );
      }
      actor.shadow.position.x = tx;
      actor.shadow.position.z = tz;
      actor.group.position.copy(actor.shadow.position);
      actor.group.position.y = -0.35;
      const tip = actor.shadow.userData.tail as Mesh | undefined;
      if (tip) tip.rotation.y = Math.sin(t * 6) * 0.45;
    }
  }
}

export function animateHeldCritter(actor: CritterActor, time: number): void {
  const parts = actor.animateParts;
  if (!parts) return;
  if (actor.def.kind === "fish") {
    parts.forEach((p, i) => {
      p.rotation.y = Math.sin(time * 10 + i) * 0.35;
    });
  } else {
    const wings = actor.group.userData.wings as Mesh[] | undefined;
    if (wings) {
      const flap = Math.sin(time * 22) * 0.7;
      wings.forEach((w, i) => {
        w.rotation.z = i % 2 === 0 ? flap : -flap;
      });
    }
  }
}

export function nearestBug(
  actors: CritterActor[],
  x: number,
  z: number,
  radius: number,
): CritterActor | null {
  let best: CritterActor | null = null;
  let bestD = radius;
  for (const actor of actors) {
    if (actor.caught || actor.def.kind !== "bug") continue;
    const d = Math.hypot(actor.group.position.x - x, actor.group.position.z - z);
    if (d < bestD) {
      best = actor;
      bestD = d;
    }
  }
  return best;
}

export function nearestFishShadow(
  actors: CritterActor[],
  x: number,
  z: number,
  radius: number,
): CritterActor | null {
  let best: CritterActor | null = null;
  let bestD = radius;
  for (const actor of actors) {
    if (actor.caught || actor.def.kind !== "fish" || !actor.shadow) continue;
    const d = Math.hypot(actor.shadow.position.x - x, actor.shadow.position.z - z);
    if (d < bestD) {
      best = actor;
      bestD = d;
    }
  }
  return best;
}

export type CatchResult = { id: CritterId; def: CritterDef };
