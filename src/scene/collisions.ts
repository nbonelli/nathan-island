import { BEACH_RADIUS, ISLAND_RADIUS, WALK_RADIUS } from "./constants";
import { DOCK, HOME_PADS, POND, SANCTUARY } from "./layout";

export type CircleCollider = {
  kind: "circle";
  x: number;
  z: number;
  r: number;
};

export type AabbCollider = {
  kind: "aabb";
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type Collider = CircleCollider | AabbCollider;

export type CollisionWorld = {
  colliders: Collider[];
};

/** True when standing on the marine pier (walkable over water). */
export function onMarineDock(x: number, z: number): boolean {
  // Dock group at DOCK, deck extends roughly +z in local space (~0..4.2).
  const localX = x - DOCK.x;
  const localZ = z - DOCK.z;
  return Math.abs(localX) < 1.35 && localZ > -0.4 && localZ < 4.5;
}

function resolveCircle(
  x: number,
  z: number,
  c: CircleCollider,
): { x: number; z: number } | null {
  const dx = x - c.x;
  const dz = z - c.z;
  const d = Math.hypot(dx, dz);
  if (d >= c.r || d < 1e-6) return null;
  const s = c.r / d;
  return { x: c.x + dx * s, z: c.z + dz * s };
}

function resolveAabb(
  x: number,
  z: number,
  c: AabbCollider,
): { x: number; z: number } | null {
  if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) return null;
  const left = x - c.minX;
  const right = c.maxX - x;
  const top = z - c.minZ;
  const bottom = c.maxZ - z;
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: c.minX, z };
  if (m === right) return { x: c.maxX, z };
  if (m === top) return { x, z: c.minZ };
  return { x, z: c.maxZ };
}

/** Soft slide out of solid colliders. */
export function resolveColliders(
  x: number,
  z: number,
  world: CollisionWorld,
): { x: number; z: number } {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 3; pass += 1) {
    for (const c of world.colliders) {
      const hit =
        c.kind === "circle" ? resolveCircle(px, pz, c) : resolveAabb(px, pz, c);
      if (hit) {
        px = hit.x;
        pz = hit.z;
      }
    }
  }
  return { x: px, z: pz };
}

/**
 * Walkable ground: island disk, wet sand ring near shore, and marine dock.
 * Blocks pond water and open ocean (unless on the pier).
 */
export function clampWalkable(x: number, z: number): { x: number; z: number } {
  if (onMarineDock(x, z)) return { x, z };

  const r = Math.hypot(x, z);
  // Keep off the open ocean beyond the beach lip.
  if (r > WALK_RADIUS) {
    // Allow a thin beach stroll band, not deep water.
    const maxR = Math.min(WALK_RADIUS + 1.1, ISLAND_RADIUS - 0.35);
    if (r > maxR) {
      const s = maxR / r;
      return { x: x * s, z: z * s };
    }
  }

  // Pond bowl — soft circle push-out.
  const pdx = x - POND.x;
  const pdz = z - POND.z;
  const pd = Math.hypot(pdx, pdz);
  if (pd < POND.radius - 0.15) {
    const s = (POND.radius - 0.15) / Math.max(pd, 1e-4);
    return { x: POND.x + pdx * s, z: POND.z + pdz * s };
  }

  return { x, z };
}

export function buildVillageColliders(
  treePositions: Array<{ x: number; z: number }>,
  rockPositions: Array<{ x: number; z: number; r?: number }> = [],
): CollisionWorld {
  const colliders: Collider[] = [];

  // Houses around each home pad.
  for (const pad of Object.values(HOME_PADS)) {
    colliders.push({
      kind: "aabb",
      minX: pad.x - 1.45,
      maxX: pad.x + 1.45,
      minZ: pad.z - 1.25,
      maxZ: pad.z + 1.55,
    });
  }

  // Sanctuary steles ring.
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const r = 3.2;
    colliders.push({
      kind: "circle",
      x: SANCTUARY.x + Math.cos(angle) * r,
      z: SANCTUARY.z + Math.sin(angle) * r,
      r: 0.85,
    });
  }

  // Fence-ish stakes near plaza edge — light blockers as circles.
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    colliders.push({
      kind: "circle",
      x: Math.cos(a) * 4.6,
      z: Math.sin(a) * 4.6,
      r: 0.28,
    });
  }

  for (const tree of treePositions) {
    colliders.push({ kind: "circle", x: tree.x, z: tree.z, r: 0.55 });
  }

  for (const rock of rockPositions) {
    colliders.push({
      kind: "circle",
      x: rock.x,
      z: rock.z,
      r: rock.r ?? 0.55,
    });
  }

  // Shore hard stop as many circle segments (belt) — skip dock mouth.
  const segments = 36;
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const bx = Math.cos(a) * (BEACH_RADIUS - 0.2);
    const bz = Math.sin(a) * (BEACH_RADIUS - 0.2);
    if (onMarineDock(bx * 0.92, bz * 0.92)) continue;
    colliders.push({
      kind: "circle",
      x: Math.cos(a) * (ISLAND_RADIUS + 0.15),
      z: Math.sin(a) * (ISLAND_RADIUS + 0.15),
      r: 0.9,
    });
  }

  return { colliders };
}
