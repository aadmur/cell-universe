import * as THREE from 'three';
import { makeHexRadial, type RadialFn } from './build';

/** Riso inks and overprint mixes used across the specimen. */
export const COLORS = {
  paper: 0xfaf4e8,
  ink: 0x1e1b3a,
  coral: 0xff7b6b,
  mint: 0x6fd3b8,
  butter: 0xffd66b,
  leaf: 0x2e9e6b,
  card: 0xfffdf7,

  lavender: 0xc79ad9,
  nucleoplasm: 0xf4dde9,
  nucleolus: 0x8572d6,
  chromatin: 0xff7b6b,

  sap: 0xb9eedd,
  tonoplast: 0x49c4a3,
  cytosol: 0xf7efdc,

  wallCut: 0xf5c445,
  membraneCut: 0xff6a59,

  mito: 0xffa46d,
  mitoMatrix: 0xff8f6b,
  er: 0xbca9ee,
  tubule: 0xd9b9f4,
  golgi: 0x3fc2a0,
  microtubule: 0x1f7d55,
  granum: 0x1f7d55,
  stroma: 0x8fd9b4,
} as const;

/**
 * Scene units are micrometres: the cell is 40 units across its flat faces.
 * Wall and membranes are drawn far thicker than life so the layers read.
 */
export const CELL = {
  inradius: 20,
  cornerRadius: 4.5,
  yBottom: -17,
  yTop: 17,
  wallThickness: 1.4,
  membraneThickness: 0.5,
  membraneGap: 0.06,
  /** The quarter wedge facing the camera is removed: 45° … 135°. */
  cutStart: (135 * Math.PI) / 180,
  cutLength: (270 * Math.PI) / 180,
} as const;

export const CUT_START = CELL.cutStart;
export const CUT_END = CELL.cutStart + CELL.cutLength;

export const WALL = { rOut: 20, rIn: 18.6 } as const;
export const MEMBRANE = { rOut: 18.54, rIn: 18.04, yB: -15.54, yT: 15.54 } as const;
export const CYTOSOL = { rIn: 16.2, rOut: 18.0, yB: -15.0, yT: 15.0 } as const;
export const VACUOLE = { radius: 16.2, yB: -13.4, yT: 9.6, corner: 4.2 } as const;

/** Rounded-hexagon radial scale: 1 on the flat faces, ~1.15 on the corners. */
export const hexRadial = makeHexRadial(CELL.inradius, CELL.cornerRadius);

/** The vacuole is a soft hexagon that roughly follows the wall. */
export const vacuoleRadial: RadialFn = (theta) =>
  1 + 0.045 * Math.cos(6 * (theta - Math.PI / 6));

export const deg = (d: number) => (d * Math.PI) / 180;

/** Raw polar placement (no radial scaling). */
export function polar(thetaDeg: number, r: number, y: number): THREE.Vector3 {
  const t = deg(thetaDeg);
  return new THREE.Vector3(r * Math.cos(t), y, r * Math.sin(t));
}

/** Polar placement that hugs the hexagon shape. */
export function onHex(thetaDeg: number, r: number, y: number): THREE.Vector3 {
  const t = deg(thetaDeg);
  return new THREE.Vector3(r * hexRadial(t) * Math.cos(t), y, r * hexRadial(t) * Math.sin(t));
}

/** Middle of the cortical cytoplasm layer at a given angle. */
export function midLayer(theta: number): number {
  return 0.5 * (VACUOLE.radius * vacuoleRadial(theta) + MEMBRANE.rIn * hexRadial(theta));
}

/** Cyclosis track: a loop on the cortex that wraps the cut-away vacuole. */
export function streamPoint(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const a = Math.PI / 2 + 0.66 * Math.cos(t * Math.PI * 2);
  const y = -1.2 + 12.2 * Math.sin(t * Math.PI * 2);
  const r = midLayer(a);
  return out.set(r * Math.cos(a), y, r * Math.sin(a));
}
