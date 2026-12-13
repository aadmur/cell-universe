import * as THREE from 'three';

export interface OrbitOptions {
  minRadius: number;
  maxRadius: number;
  /** Pan is clamped to a box of this half-size so the specimen stays in reach. */
  panLimit: number;
  getReduced: () => boolean;
  /** Azimuth delta produced by user input, for scenes that track a moving target. */
  onThetaDelta?: (delta: number) => void;
  /** Called when the user presses 0, R or Esc. */
  onReset?: () => void;
  /** Seconds of inactivity before the slow auto-orbit starts. */
  idleDelay?: number;
  /** When set, zoom gestures drive this callback instead of the camera radius. */
  onZoom?: (factor: number) => void;
}

export interface OrbitState {
  theta: number;
  phi: number;
  radius: number;
  target: THREE.Vector3;
}

export interface OrbitController {
  readonly cam: OrbitState;
  readonly goal: OrbitState;
  readonly dragging: boolean;
  setGoal(next: Partial<OrbitState>): void;
  /** Jump the camera straight to the goal, used for the very first frame. */
  snap(): void;
  zoom(factor: number): void;
  /** Mark the camera as freshly handled so the idle drift waits again. */
  touch(): void;
  update(dt: number, drift: 'orbit' | 'sway' | 'none'): void;
  dispose(): void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Smooth pointer orbit shared by every 3D stage: drag to orbit, pinch or
 * Ctrl + wheel to zoom, right-drag to pan, idle drift, reduced-motion snap.
 * The wheel only takes over when a modifier is held or the stage is focused.
 */
export function createOrbit(
  canvas: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  options: OrbitOptions,
): OrbitController {
  const { minRadius, maxRadius, panLimit } = options;
  const idleDelay = options.idleDelay ?? 8;
  const applyZoom = (factor: number) => {
    if (options.onZoom) options.onZoom(factor);
    else goal.radius = clamp(goal.radius * factor, minRadius, maxRadius);
    idle = 0;
  };
  const cam: OrbitState = { theta: 0, phi: 1.2, radius: 80, target: new THREE.Vector3() };
  const goal: OrbitState = { theta: 0, phi: 1.2, radius: 80, target: new THREE.Vector3() };

  let velTheta = 0;
  let velPhi = 0;
  let idle = 0;
  let dragging = false;
  let hovering = false;
  let focused = false;
  let swaying = false;
  let swayBase = 0;
  let swayClock = 0;

  const pointers = new Map<number, { x: number; y: number }>();
  let pinchDist = 0;
  let lastMove = 0;

  const pointerDistance = () => {
    const pts = [...pointers.values()];
    return pts.length < 2 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const clampTarget = () => {
    goal.target.set(
      clamp(goal.target.x, -panLimit, panLimit),
      clamp(goal.target.y, -panLimit, panLimit),
      clamp(goal.target.z, -panLimit, panLimit),
    );
  };

  const orbitBy = (delta: number) => {
    goal.theta += delta;
    options.onThetaDelta?.(delta);
  };

  function onPointerDown(e: PointerEvent): void {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging = true;
    idle = 0;
    velTheta = 0;
    velPhi = 0;
    lastMove = performance.now();
    canvas.focus({ preventScroll: true });
    if (pointers.size === 2) pinchDist = pointerDistance();
  }

  function onPointerMove(e: PointerEvent): void {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    idle = 0;

    if (pointers.size === 1) {
      if (e.buttons === 2 || e.shiftKey) {
        const scale = goal.radius * 0.0016;
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        goal.target.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale);
        clampTarget();
      } else {
        orbitBy(-dx * 0.0065);
        goal.phi = clamp(goal.phi - dy * 0.0065, 0.2, 2.95);
        const now = performance.now();
        const dtEvent = Math.max(0.008, (now - lastMove) / 1000);
        lastMove = now;
        velTheta = (-dx * 0.0065) / dtEvent;
        velPhi = (-dy * 0.0065) / dtEvent;
      }
    } else if (pointers.size === 2) {
      const d = pointerDistance();
      if (pinchDist > 0 && d > 0) applyZoom(pinchDist / d);
      pinchDist = d;
    }
  }

  function onPointerUp(e: PointerEvent): void {
    pointers.delete(e.pointerId);
    pinchDist = 0;
    if (pointers.size === 0) {
      dragging = false;
      if (performance.now() - lastMove > 120) {
        velTheta = 0;
        velPhi = 0;
      }
    }
  }

  function onWheel(e: WheelEvent): void {
    if (e.target !== canvas) return;
    const mayZoom = e.ctrlKey || e.metaKey || e.shiftKey || (focused && hovering);
    if (!mayZoom) return;
    e.preventDefault();
    applyZoom(Math.exp(e.deltaY * 0.0014));
  }

  function onKeyDown(e: KeyboardEvent): void {
    switch (e.key) {
      case 'ArrowLeft':
        orbitBy(0.12);
        break;
      case 'ArrowRight':
        orbitBy(-0.12);
        break;
      case 'ArrowUp':
        goal.phi = clamp(goal.phi - 0.08, 0.2, 2.95);
        break;
      case 'ArrowDown':
        goal.phi = clamp(goal.phi + 0.08, 0.2, 2.95);
        break;
      case '+':
      case '=':
        applyZoom(0.88);
        break;
      case '-':
      case '_':
        applyZoom(1.14);
        break;
      case '0':
      case 'r':
      case 'R':
      case 'Escape':
        options.onReset?.();
        break;
      default:
        return;
    }
    idle = 0;
    e.preventDefault();
  }

  const onEnter = () => {
    hovering = true;
  };
  const onLeave = () => {
    hovering = false;
    if (document.activeElement === canvas) canvas.blur();
  };
  const onFocus = () => {
    focused = true;
  };
  const onBlur = () => {
    focused = false;
  };
  const onContext = (e: Event) => e.preventDefault();

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerenter', onEnter);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('focus', onFocus);
  canvas.addEventListener('blur', onBlur);
  canvas.addEventListener('contextmenu', onContext);

  return {
    cam,
    goal,
    get dragging() {
      return dragging;
    },
    setGoal(next) {
      if (next.theta !== undefined) goal.theta = next.theta;
      if (next.phi !== undefined) goal.phi = next.phi;
      if (next.radius !== undefined) goal.radius = clamp(next.radius, minRadius, maxRadius);
      if (next.target) goal.target.copy(next.target);
    },
    snap() {
      cam.theta = goal.theta;
      cam.phi = goal.phi;
      cam.radius = goal.radius;
      cam.target.copy(goal.target);
    },
    zoom(factor) {
      applyZoom(factor);
    },
    touch() {
      idle = 0;
      swaying = false;
      velTheta = 0;
      velPhi = 0;
    },
    update(dt, drift) {
      idle += dt;
      const reduced = options.getReduced();

      const mayDrift = !reduced && !dragging && idle > idleDelay && drift !== 'none';
      if (mayDrift) {
        if (!swaying) {
          swaying = true;
          swayBase = goal.theta;
          swayClock = 0;
        }
        swayClock += dt;
        if (drift === 'orbit') goal.theta += dt * 0.09;
        else goal.theta = swayBase + Math.sin(swayClock * 0.22) * 0.26;
      } else if (idle <= idleDelay) {
        swaying = false;
      }

      if (!dragging && !reduced) {
        orbitBy(velTheta * dt);
        goal.phi = clamp(goal.phi + velPhi * dt, 0.2, 2.95);
        const decay = Math.exp(-dt * 4.5);
        velTheta *= decay;
        velPhi *= decay;
      }

      const k = reduced ? 1 : 1 - Math.exp(-dt * 5.5);
      cam.theta += (goal.theta - cam.theta) * k;
      cam.phi += (goal.phi - cam.phi) * k;
      cam.radius += (goal.radius - cam.radius) * k;
      cam.target.lerp(goal.target, k);

      const sinPhi = Math.sin(cam.phi);
      camera.position.set(
        cam.target.x + cam.radius * sinPhi * Math.sin(cam.theta),
        cam.target.y + cam.radius * Math.cos(cam.phi),
        cam.target.z + cam.radius * sinPhi * Math.cos(cam.theta),
      );
      camera.lookAt(cam.target);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerenter', onEnter);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('focus', onFocus);
      canvas.removeEventListener('blur', onBlur);
      canvas.removeEventListener('contextmenu', onContext);
    },
  };
}
