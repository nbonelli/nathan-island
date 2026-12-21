/** Shared village layout anchors used by paths, houses, monuments, and gameplay. */

export const PLAZA = { x: 0, z: 0 };

export const POND = { x: -11.5, z: 9.2, radius: 3.4 };

export const SANCTUARY = { x: 0, z: -14.5 };

/** Home pads for each NPC — houses (commit 5) and path endpoints. */
export const HOME_PADS: Record<string, { x: number; z: number }> = {
  nathan: { x: 0, z: 5.8 },
  argent: { x: -9.2, z: 2.8 },
  "git-thing": { x: 9.0, z: 2.4 },
  geoprice: { x: -7.2, z: -7.4 },
  vetolib: { x: 7.4, z: -7.0 },
  lichii: { x: 3.6, z: -11.2 },
  work: { x: -4.2, z: 9.4 },
};

/** Marine pier — south beach, deck extends into the ocean (+Z). */
export const DOCK = { x: 0, z: 20.6 };

export const PATH_NODES: Array<{ x: number; z: number }> = [
  PLAZA,
  HOME_PADS.nathan!,
  HOME_PADS.argent!,
  HOME_PADS["git-thing"]!,
  HOME_PADS.geoprice!,
  HOME_PADS.vetolib!,
  HOME_PADS.lichii!,
  { x: POND.x, z: POND.z - 3.2 },
  SANCTUARY,
  DOCK,
  HOME_PADS.work!,
];

/** Edges as pairs of PATH_NODES indices for dirt ribbons. */
export const PATH_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [0, 6],
  [0, 7],
  [6, 8],
  [7, 9],
  [5, 6],
  [4, 6],
  [0, 10],
  [2, 10],
];
