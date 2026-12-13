import * as THREE from 'three';

export type RadialFn = (theta: number) => number;

/** Tiny 2D path builder that never emits duplicate consecutive points. */
export class Path2 {
  readonly pts: THREE.Vector2[] = [];

  moveTo(x: number, y: number): this {
    this.pts.push(new THREE.Vector2(x, y));
    return this;
  }

  lineTo(x: number, y: number): this {
    const last = this.pts[this.pts.length - 1];
    if (!last || Math.abs(last.x - x) > 1e-6 || Math.abs(last.y - y) > 1e-6) {
      this.pts.push(new THREE.Vector2(x, y));
    }
    return this;
  }

  arc(cx: number, cy: number, r: number, a0: number, a1: number, seg: number): this {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      this.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    return this;
  }
}

/** Rounded rectangle in the (r, y) half-plane, counter-clockwise. */
export function rectProfile(o: {
  r0: number;
  r1: number;
  yB: number;
  yT: number;
  cr: number;
  seg?: number;
}): THREE.Vector2[] {
  const seg = o.seg ?? 6;
  const { r0, r1, yB, yT, cr } = o;
  return new Path2()
    .moveTo(r0, yB)
    .lineTo(r1 - cr, yB)
    .arc(r1 - cr, yB + cr, cr, -Math.PI / 2, 0, seg)
    .lineTo(r1, yT - cr)
    .arc(r1 - cr, yT - cr, cr, 0, Math.PI / 2, seg)
    .lineTo(r0, yT)
    .pts;
}

/**
 * Cup-shaped cross-section of a hollow shell that is closed at the top and
 * bottom: outer boundary, then the inner boundary traced back down.
 */
export function cupProfile(o: {
  rOut: number;
  rIn: number;
  yB: number;
  yT: number;
  tB: number;
  tT: number;
  crOut: number;
  crIn: number;
  seg?: number;
}): THREE.Vector2[] {
  const seg = o.seg ?? 6;
  const { rOut, rIn, yB, yT, tB, tT, crOut, crIn } = o;
  return new Path2()
    .moveTo(0, yB)
    .lineTo(rOut - crOut, yB)
    .arc(rOut - crOut, yB + crOut, crOut, -Math.PI / 2, 0, seg)
    .lineTo(rOut, yT - crOut)
    .arc(rOut - crOut, yT - crOut, crOut, 0, Math.PI / 2, seg)
    .lineTo(0, yT)
    .lineTo(0, yT - tT)
    .lineTo(rIn + crIn, yT - tT)
    .arc(rIn + crIn, yT - tT - crIn, crIn, Math.PI / 2, Math.PI, seg)
    .lineTo(rIn, yB + tB + crIn)
    .arc(rIn + crIn, yB + tB + crIn, crIn, Math.PI, Math.PI * 1.5, seg)
    .lineTo(0, yB + tB)
    .pts;
}

/**
 * Radial scale function for a rounded regular hexagon whose corners sit at
 * 30° + 60°·k, so a corner points straight at the default camera.
 */
export function makeHexRadial(inradius: number, cornerRadius: number): RadialFn {
  const pts: THREE.Vector2[] = [];
  const rc = inradius / Math.cos(Math.PI / 6);
  const half = Math.PI / 3;
  const tangentLen = cornerRadius / Math.tan(half);
  const centerDist = cornerRadius / Math.sin(half);

  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3;
    const vx = rc * Math.cos(a);
    const vy = rc * Math.sin(a);
    const cx = vx - (vx / rc) * centerDist;
    const cy = vy - (vy / rc) * centerDist;
    const prevA = a - Math.PI / 3;
    const nextA = a + Math.PI / 3;
    const t1x = vx + (rc * Math.cos(prevA) - vx) * (tangentLen / rc);
    const t1y = vy + (rc * Math.sin(prevA) - vy) * (tangentLen / rc);
    const t2x = vx + (rc * Math.cos(nextA) - vx) * (tangentLen / rc);
    const t2y = vy + (rc * Math.sin(nextA) - vy) * (tangentLen / rc);
    const a1 = Math.atan2(t1y - cy, t1x - cx);
    let sweep = Math.atan2(t2y - cy, t2x - cx) - a1;
    while (sweep < 0) sweep += Math.PI * 2;
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const ang = a1 + (sweep * i) / steps;
      pts.push(new THREE.Vector2(cx + cornerRadius * Math.cos(ang), cy + cornerRadius * Math.sin(ang)));
    }
  }

  return (theta: number) => {
    const dx = Math.cos(theta);
    const dy = Math.sin(theta);
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      const nx = q.y - p.y;
      const ny = -(q.x - p.x);
      const denom = nx * dx + ny * dy;
      if (denom <= 1e-9) continue;
      const t = (nx * p.x + ny * p.y) / denom;
      if (t > 0 && t < best) best = t;
    }
    return best / inradius;
  };
}

export interface RevolvedResult {
  side: THREE.BufferGeometry;
  capStart: THREE.BufferGeometry | null;
  capEnd: THREE.BufferGeometry | null;
  rimStart: THREE.BufferGeometry | null;
  rimEnd: THREE.BufferGeometry | null;
}

function flipWinding(geometry: THREE.BufferGeometry): void {
  const index = geometry.getIndex();
  if (!index) return;
  const arr = index.array as Uint16Array | Uint32Array;
  for (let i = 0; i < arr.length; i += 3) {
    const tmp = arr[i + 1];
    arr[i + 1] = arr[i + 2];
    arr[i + 2] = tmp;
  }
  index.needsUpdate = true;
  geometry.computeVertexNormals();
}

/**
 * Revolve a closed (r, y) profile around the Y axis over a limited angle and
 * cap both cut ends, so wall, membrane and vacuole share one wedge.
 */
export function buildRevolved(o: {
  profile: THREE.Vector2[];
  thetaStart: number;
  thetaLength: number;
  radial: RadialFn;
  segments: number;
  caps?: boolean;
  rims?: boolean;
  rimRadius?: number;
  rimOpen?: boolean;
}): RevolvedResult {
  const { profile, thetaStart, thetaLength, radial, segments } = o;
  const n = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const uvRef = 18;

  for (let i = 0; i <= segments; i++) {
    const theta = thetaStart + (thetaLength * i) / segments;
    const f = radial(theta);
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    for (let j = 0; j < n; j++) {
      const p = profile[j];
      positions.push(p.x * f * c, p.y, p.x * f * s);
      uvs.push(theta * uvRef, p.y);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      const pa = profile[j];
      const pb = profile[j2];
      if (pa.x < 1e-6 && pb.x < 1e-6) continue;
      const a = i * n + j;
      const b = i * n + j2;
      const c = (i + 1) * n + j;
      const d = (i + 1) * n + j2;
      indices.push(a, c, b, b, c, d);
    }
  }

  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  side.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  side.setIndex(indices);
  side.computeVertexNormals();

  // Make sure the outside of the profile faces away from the axis.
  const pos = side.getAttribute('position');
  const nor = side.getAttribute('normal');
  let probe = 0;
  let probeR = -1;
  const midColumn = Math.floor(segments / 2) * n;
  for (let j = 0; j < n; j++) {
    const r = Math.hypot(pos.getX(midColumn + j), pos.getZ(midColumn + j));
    if (r > probeR) {
      probeR = r;
      probe = midColumn + j;
    }
  }
  const outward =
    nor.getX(probe) * pos.getX(probe) + nor.getZ(probe) * pos.getZ(probe);
  if (outward < 0) flipWinding(side);

  const result: RevolvedResult = {
    side,
    capStart: null,
    capEnd: null,
    rimStart: null,
    rimEnd: null,
  };

  if (o.caps !== false) {
    result.capStart = buildCap(profile, thetaStart, radial, 1);
    result.capEnd = buildCap(profile, thetaStart + thetaLength, radial, -1);
  }
  if (o.rims) {
    const r = o.rimRadius ?? 0.12;
    result.rimStart = buildRim(profile, thetaStart, radial, r, o.rimOpen ?? false);
    result.rimEnd = buildRim(profile, thetaStart + thetaLength, radial, r, o.rimOpen ?? false);
  }
  return result;
}

/** Flat cross-section cap placed on the cut plane at `theta`. */
export function buildCap(
  profile: THREE.Vector2[],
  theta: number,
  radial: RadialFn,
  normalSign: 1 | -1,
  offset = 0,
): THREE.BufferGeometry {
  const contour = profile.map((p) => p.clone());
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const f = radial(theta);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const nx = normalSign * s;
  const nz = -normalSign * c;
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const p of contour) {
    positions.push(p.x * f * c + nx * offset, p.y, p.x * f * s + nz * offset);
    uvs.push(p.x, p.y);
  }
  const indices: number[] = [];
  for (const t of tris) indices.push(t[0], t[1], t[2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const nor = g.getAttribute('normal');
  if (nor.getX(0) * nx + nor.getZ(0) * nz < 0) flipWinding(g);
  return g;
}

/** Ink line that traces the outline of a cut face. */
export function buildRim(
  profile: THREE.Vector2[],
  theta: number,
  radial: RadialFn,
  radius: number,
  open = false,
): THREE.BufferGeometry {
  const f = radial(theta);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const pts = profile.map((p) => new THREE.Vector3(p.x * f * c, p.y, p.x * f * s));
  const curve = new THREE.CatmullRomCurve3(pts, !open, 'catmullrom', 0.5);
  return new THREE.TubeGeometry(curve, pts.length * 2, radius, 6, !open);
}

/** Closed ink line through a list of points. */
export function buildLoopTube(
  pts: THREE.Vector3[],
  radius: number,
  closed = true,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.5);
  return new THREE.TubeGeometry(curve, Math.max(24, pts.length * 3), radius, 6, closed);
}
