import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import {
  isReducedMotion,
  resolvedQuality,
  useAppStore,
  type Quality,
  type Theme,
} from '../store/useAppStore';
import { createOrbit, type OrbitController } from './orbit';
import { THEME_3D, applyTheme, emissiveFor, opacityFor, themeMixValue } from './theme';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// ------------------------------------------------------------------ labels

export interface LabelSpec {
  id: string;
  text: string;
  /** 编号；缺省时显示一个墨点。 */
  index?: string;
  anchor: THREE.Vector3 | (() => THREE.Vector3);
  onClick?: () => void;
}

/** Normalized screen positions of the labels for one specimen. */
export type LeaderPositions = Readonly<Record<string,readonly [number,number]>>;

/** 屏幕空间标签层：把三维锚点投影到 DOM 按钮上。 */
export class LabelLayer {
  private readonly els = new Map<string, HTMLButtonElement>();
  private readonly specs = new Map<string, LabelSpec>();
  private readonly hidden = new Set<string>();
  private readonly projected = new THREE.Vector3();

  constructor(
    private readonly layer: HTMLElement,
    specs: LabelSpec[],
  ) {
    for (const spec of specs) this.add(spec);
  }

  setHidden(id: string, hidden: boolean): void {
    if (hidden) this.hidden.add(id);
    else this.hidden.delete(id);
  }

  update(
    camera: THREE.Camera,
    w: number,
    h: number,
    opts: { show: boolean; leaders?:LeaderPositions; active?: (id: string) => boolean; dim?: (id: string) => boolean },
  ): void {
    this.layer.style.display = opts.show ? '' : 'none';
    if (!opts.show) return;
    const occupied:Array<[number,number,number]>=[];
    const ordered=[...this.els].sort(([a],[b])=>Number(!!opts.active?.(b))-Number(!!opts.active?.(a)));
    for (const [id, el] of ordered) {
      const placement=opts.leaders?.[id];
      if (this.hidden.has(id) || (opts.leaders && !placement)) {
        el.hidden=true;
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }
      const spec = this.specs.get(id);
      if (!spec) continue;
      const world = typeof spec.anchor === 'function' ? spec.anchor() : spec.anchor;
      this.projected.copy(world).project(camera);
      let onScreen =
        this.projected.z < 1 && Math.abs(this.projected.x) < 1.02 && Math.abs(this.projected.y) < 1.02;
      const x = (this.projected.x * 0.5 + 0.5) * w;
      const y = (-this.projected.y * 0.5 + 0.5) * h;
      if(placement){
        const [u,v]=placement;
        const left=Math.round(w*u),top=Math.round(h*v);
        const dx=x-left,dy=y-top;
        el.classList.add('landmark');
        el.style.transform = `translate(-50%,-50%) translate(${left}px,${top}px)`;
        const stem=el.lastElementChild as HTMLElement;
        stem.style.width=Math.hypot(dx,dy)+'px';
        stem.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
      } else {
        el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
      if (onScreen && !opts.leaders) {
        const half=w>640 && h>520? 34+spec.text.length*6:opts.active?.(id)?64:24;
        onScreen=x>=half && x<=w-half && y>24&&y<h-24 && !occupied.some(([px,py,pw])=>Math.abs(x-px)<pw+half && Math.abs(y-py)<44);
        if (onScreen) occupied.push([x,y,half]);
      }
      el.hidden=!onScreen;
      el.style.opacity = onScreen ? (opts.dim?.(id) ? '0.32' : '1') : '0';
      el.style.pointerEvents = onScreen ? '' : 'none';
      el.dataset.active = opts.active?.(id) ? 'true' : 'false';
    }
  }

  /** 追加一个标签。 */
  add(spec: LabelSpec): void {
    this.specs.set(spec.id, spec);
    const el = document.createElement('button');
    el.hidden=true;
    el.type = 'button';
    el.setAttribute('aria-label',spec.text);
    el.className = spec.index ? 'cell-label' : 'cell-label cell-label--dot';
    el.dataset.id = spec.id;
    if (!spec.index) el.title = spec.text;
    const pin = document.createElement('span');
    pin.className = 'cell-label__index';
    if (spec.index) pin.textContent = spec.index;
    const name = document.createElement('span');
    name.className = 'cell-label__name';
    name.textContent = spec.text;
    el.append(pin, name,document.createElement('i'));
    if (spec.onClick) el.addEventListener('click', () => spec.onClick?.());
    this.layer.appendChild(el);
    this.els.set(spec.id, el);
  }

  dispose(): void {
    this.layer.replaceChildren();
    this.els.clear();
  }
}

// ------------------------------------------------------------- post effects

/** 景深：直接读取渲染目标的深度纹理做散景模糊，不需要再渲染一遍场景。 */
class DepthOfFieldPass extends Pass {
  readonly uniforms: {
    tColor: { value: THREE.Texture | null };
    tDepth: { value: THREE.Texture | null };
    uNear: { value: number };
    uFar: { value: number };
    uFocus: { value: number };
    uRange: { value: number };
    uMaxBlur: { value: number };
    uTexel: { value: THREE.Vector2 };
  };
  private readonly material: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;

  constructor(private readonly camera: THREE.PerspectiveCamera) {
    super();
    this.uniforms = {
      tColor: { value: null },
      tDepth: { value: null },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uFocus: { value: 10 },
      uRange: { value: 8 },
      uMaxBlur: { value: 0 },
      uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4( position.xy, 0.0, 1.0 );
        }`,
      fragmentShader: /* glsl */ `
        #include <packing>
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform float uNear;
        uniform float uFar;
        uniform float uFocus;
        uniform float uRange;
        uniform float uMaxBlur;
        uniform vec2 uTexel;
        varying vec2 vUv;

        float viewDist( vec2 uv ) {
          float z = texture2D( tDepth, uv ).x;
          return -perspectiveDepthToViewZ( z, uNear, uFar );
        }

        float blurAt( float dist ) {
          return clamp( abs( dist - uFocus ) / uRange, 0.0, 1.0 ) * uMaxBlur;
        }

        void main() {
          vec4 base = texture2D( tColor, vUv );
          float centerBlur = blurAt( viewDist( vUv ) );
          vec3 acc = base.rgb;
          float total = 1.0;
          if ( centerBlur > 0.35 ) {
            for ( int i = 0; i < 14; i ++ ) {
              float fi = float( i ) + 0.5;
              float r = sqrt( fi / 14.0 );
              float a = fi * 2.39996323;
              vec2 offset = vec2( cos( a ), sin( a ) ) * r * centerBlur * uTexel;
              vec2 uv = vUv + offset;
              float tapBlur = blurAt( viewDist( uv ) );
              float weight = clamp( tapBlur / max( centerBlur * r, 0.001 ), 0.0, 1.0 );
              acc += texture2D( tColor, uv ).rgb * weight;
              total += weight;
            }
          }
          gl_FragColor = vec4( acc / total, base.a );
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  override setSize(width: number, height: number): void {
    this.uniforms.uTexel.value.set(1 / Math.max(1, width), 1 / Math.max(1, height));
  }

  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
  ): void {
    this.uniforms.tColor.value = readBuffer.texture;
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    this.uniforms.uNear.value = this.camera.near;
    this.uniforms.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.material.dispose();
    this.quad.dispose();
  }
}

const GrainShader = {
  name: 'RisoGrainShader',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uAmount: { value: 0.05 },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uAmount;
    uniform float uTime;
    varying vec2 vUv;
    float hash( vec2 p ) {
      vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
      p3 += dot( p3, p3.yzx + 33.33 );
      return fract( ( p3.x + p3.y ) * p3.z );
    }
    void main() {
      vec4 c = texture2D( tDiffuse, vUv );
      float n = hash( gl_FragCoord.xy + fract( uTime * 0.37 ) * 913.7 ) - 0.5;
      float luma = dot( c.rgb, vec3( 0.299, 0.587, 0.114 ) );
      c.rgb += n * uAmount * ( 0.35 + 0.65 * ( 1.0 - luma ) );
      gl_FragColor = c;
    }`,
};

// ------------------------------------------------------------------- stage

export interface StageContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  orbit: OrbitController;
  stage: Stage;
  labels: LabelLayer | null;
  reduced: () => boolean;
  /** 主题混合值：0 孔版纸感，1 微观剧场。 */
  themeMix: () => number;
  width: () => number;
  height: () => number;
}

export interface StageSetup {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  labelLayer?: HTMLElement | null;
  fov?: number;
  near?: number;
  far?: number;
  orbit?: {
    minRadius: number;
    maxRadius: number;
    panLimit: number;
    onReset?: () => void;
    onThetaDelta?: (delta: number) => void;
    onZoom?: (factor: number) => void;
  };
  build(ctx: StageContext): void;
  frame?(ctx: StageContext, dt: number, time: number): void;
  resize?(ctx: StageContext, w: number, h: number): void;
  onContextLost?(): void;
}

/**
 * 所有 3D 舞台共用的运行时：渲染器、后处理管线、双主题插值、画质分档、
 * 离屏暂停、空闲自动环绕与标签层。场景只负责 build / frame / resize。
 */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly orbit: OrbitController;
  readonly labels: LabelLayer | null;
  readonly ctx: StageContext;
  /** 本帧的空闲漂移方式，由场景在 frame 里设置。 */
  drift: 'orbit' | 'sway' | 'none' = 'none';

  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private dof: DepthOfFieldPass | null = null;
  private grain: ShaderPass | null = null;
  private quality: Quality;
  private pixelRatio = 1;
  private w = 1;
  private h = 1;
  private mix = 0;
  private mixFrom = 0;
  private mixTo = 0;
  private themeT = 1;
  private time = 0;
  private uptime = 0;
  private last = 0;
  private raf = 0;
  private started = false;
  private inView = true;
  private lost = false;
  private fpsFrames = 0;
  private fpsTime = 0;
  /** 带脉冲动画的材质：每帧按主题重算自发光强度。 */
  private tracked: THREE.Material[] = [];
  private readonly observer: ResizeObserver;
  private readonly io: IntersectionObserver;
  private readonly unsub: () => void;

  constructor(private readonly setup: StageSetup) {
    const { canvas, container } = setup;
    const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    if (!gl) throw new Error('WebGL2 unavailable');
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(THEME_3D.riso.background, 1);

    this.scene.background = new THREE.Color(THEME_3D.riso.background);
    this.scene.fog = new THREE.FogExp2(THEME_3D.riso.background, 0);

    this.camera = new THREE.PerspectiveCamera(setup.fov ?? 32, 1, setup.near ?? 0.5, setup.far ?? 2000);

    const ambient = new THREE.AmbientLight(THEME_3D.riso.ambient, THEME_3D.riso.ambientIntensity);
    ambient.userData.theme = {
      riso: { color: THEME_3D.riso.ambient, emissiveIntensity: THEME_3D.riso.ambientIntensity },
      theater: {
        color: THEME_3D.theater.ambient,
        emissiveIntensity: THEME_3D.theater.ambientIntensity,
      },
    };
    const sun = new THREE.DirectionalLight(THEME_3D.riso.sun, THEME_3D.riso.sunIntensity);
    sun.position.set(-45, 80, 90);
    sun.userData.theme = {
      riso: { color: THEME_3D.riso.sun, emissiveIntensity: THEME_3D.riso.sunIntensity },
      theater: { color: THEME_3D.theater.sun, emissiveIntensity: THEME_3D.theater.sunIntensity },
    };
    this.scene.add(ambient, sun);

    const orbitOpts = setup.orbit ?? { minRadius: 10, maxRadius: 200, panLimit: 20 };
    this.orbit = createOrbit(canvas, this.camera, { ...orbitOpts, getReduced: () => isReducedMotion() });

    this.labels = setup.labelLayer ? new LabelLayer(setup.labelLayer, []) : null;

    this.ctx = {
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      orbit: this.orbit,
      stage: this,
      labels: this.labels,
      reduced: () => isReducedMotion(),
      themeMix: () => this.mix,
      width: () => this.w,
      height: () => this.h,
    };

    this.quality = resolvedQuality(useAppStore.getState());
    this.mix = themeMixValue(useAppStore.getState().theme);

    setup.build(this.ctx);

    this.collectTracked();
    this.applyQuality();
    this.applyThemeNow();
    this.observer = new ResizeObserver(() => this.applySize());
    this.observer.observe(container);
    this.io = new IntersectionObserver(
      (entries) => {
        this.inView = entries[entries.length - 1]?.isIntersecting ?? true;
        this.sync();
      },
      { threshold: 0.01 },
    );
    this.io.observe(container);

    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    document.addEventListener('visibilitychange', this.onVisibility);

    this.unsub = useAppStore.subscribe((s, prev) => {
      if (s.theme !== prev.theme) this.setTheme(s.theme);
      const q = resolvedQuality(s);
      if (q !== this.quality) {
        this.quality = q;
        this.applyQuality();
      }
    });

    // 首帧同步渲染：不让第一屏出现空白或深色画面。
    this.frame(0.016);
    this.render();
  }

  start(): void {
    this.started = true;
    this.sync();
  }

  // ------------------------------------------------------------- theme

  setTheme(theme: Theme): void {
    const to = themeMixValue(theme);
    if(to>0 && this.quality!=='eco' && !this.composer){
      this.ensureComposer();
      this.applySize();
    }
    if (this.reduced()) {
      this.mix = to;
      this.themeT = 1;
      this.applyThemeNow();
      return;
    }
    this.mixFrom = this.mix;
    this.mixTo = to;
    this.themeT = 0;
  }

  /** 场景里新增了物体之后调用，让新材质也按当前主题上色。 */
  refreshTheme(): void {
    this.collectTracked();
    this.applyThemeNow();
  }

  private collectTracked(): void {
    const set = new Set<THREE.Material>();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (!mat) return;
      for (const m of Array.isArray(mat) ? mat : [mat]) {
        if (m.userData.tracked) set.add(m);
      }
    });
    this.tracked = [...set];
  }

  private reduced(): boolean {
    return isReducedMotion();
  }

  private applyThemeNow(): void {
    applyTheme(this.scene, this.mix);
    this.applyPost();
  }

  private applyPost(): void {
    const { riso, theater } = THEME_3D;
    const mix = this.mix;
    if (this.bloom) {
      this.bloom.strength = lerp(riso.bloom, theater.bloom, mix);
      this.bloom.threshold = lerp(riso.bloomThreshold, theater.bloomThreshold, mix);
      this.bloom.enabled = mix > 0.01;
    }
    if (this.dof) {
      this.dof.enabled = this.quality !== 'eco' && mix > 0.01;
      const px = lerp(riso.blur, theater.blur, mix) * (this.h / 900);
      this.dof.uniforms.uMaxBlur.value = px;
      const radius = this.orbit.cam.radius;
      this.dof.uniforms.uFocus.value = radius;
      this.dof.uniforms.uRange.value = Math.max(0.001, radius * 0.9);
    }
    if (this.grain) {
      this.grain.uniforms.uAmount.value = lerp(riso.grain, theater.grain, mix);
    }
  }

  // ------------------------------------------------------------ quality

  private applyQuality(): void {
    const dpr = window.devicePixelRatio || 1;
    this.pixelRatio =
      this.quality === 'cinema' ? Math.min(dpr, 2) : this.quality === 'balanced' ? Math.min(dpr, 1.5) : 1;
    if (this.quality !== 'eco' && this.mix>0) this.ensureComposer();
    this.applySize();
  }

  private ensureComposer(): void {
    if (this.composer) return;
    const target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(4, 4),
    });
    const composer = new EffectComposer(this.renderer, target);
    // A cloned depth texture can share its Source (and GPU storage) in three.
    // Reading the depth of one buffer while rendering the other needs distinct storage.
    composer.renderTarget2.depthTexture = new THREE.DepthTexture(4,4);
    composer.addPass(new RenderPass(this.scene, this.camera));
    this.dof = new DepthOfFieldPass(this.camera);
    composer.addPass(this.dof);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0, 0.55, 1);
    composer.addPass(this.bloom);
    this.grain = new ShaderPass(GrainShader);
    composer.addPass(new SMAAPass(4, 4));
    composer.addPass(new OutputPass());
    // 在输出色彩转换之后叠加少量颗粒，避免线性空间中的噪点被伽马放大。
    composer.addPass(this.grain);
    this.composer = composer;
  }

  private applySize(): void {
    const w = Math.max(1, this.setup.container.clientWidth);
    const h = Math.max(1, this.setup.container.clientHeight);
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.setSize(w, h);
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.setup.resize?.(this.ctx, w, h);
    this.applyPost();
  }

  // -------------------------------------------------------------- frame

  private frame(dt: number): void {
    if (!this.reduced()) this.time += dt;
    this.setup.frame?.(this.ctx, dt, this.time);
    this.orbit.update(dt, this.reduced() ? 'none' : this.drift);
    this.camera.updateMatrixWorld();
  }

  private render(): void {
    if (this.quality !== 'eco' && this.composer && this.mix>0) {
      // Track the subject during a dolly, including the membrane hand-off.
      if(this.dof){
        const distance=this.orbit.cam.radius;
        this.dof.uniforms.uFocus.value=distance;
        this.dof.uniforms.uRange.value=Math.max(.001,distance*.54);
      }
      this.composer.render();
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
    }
  }

  private readonly loop = (now: number): void => {
    if (!this.raf) return;
    this.raf = requestAnimationFrame(this.loop);
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = clamp(raw, 0.001, 0.05);
    this.uptime += raw;
    if (this.themeT < 1) {
      this.themeT = Math.min(1, this.themeT + raw / 0.6);
      this.mix = lerp(this.mixFrom, this.mixTo, easeInOut(this.themeT));
      this.applyThemeNow();
    }
    if (this.grain) this.grain.uniforms.uTime.value = this.time;
    this.frame(dt);
    for (const m of this.tracked) {
      (m as THREE.MeshToonMaterial).emissiveIntensity = emissiveFor(m, this.mix);
      const o = opacityFor(m, this.mix);
      if (o !== null) m.opacity = o;
    }
    this.render();
    this.monitor(raw);
  };

  /** 自动画质：持续低帧率时降一档，只降不升。 */
  private monitor(raw: number): void {
    const s = useAppStore.getState();
    if (s.quality !== 'auto') return;
    this.fpsFrames += 1;
    this.fpsTime += raw;
    if (this.fpsTime < 2.5) return;
    const fps = this.fpsFrames / this.fpsTime;
    this.fpsFrames = 0;
    this.fpsTime = 0;
    if (this.uptime < 4 || fps >= 27 || s.autoQuality === 'eco') return;
    s.setAutoQuality(s.autoQuality === 'cinema' ? 'balanced' : 'eco');
  }

  private sync(): void {
    const active = this.started && this.inView && !document.hidden && !this.lost;
    if (active && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } else if (!active && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private readonly onVisibility = (): void => this.sync();

  private readonly onLost = (e: Event): void => {
    e.preventDefault();
    this.lost = true;
    this.sync();
    this.setup.onContextLost?.();
  };

  private readonly onRestored = (): void => {
    this.lost = false;
    this.sync();
  };

  /** 当前画面是否在渲染。 */
  get active(): boolean {
    return this.raf !== 0;
  }

  /** 目标平面上的视野高度（场景单位），用于换算比例尺。 */
  viewHeightUnits(): number {
    return 2 * this.orbit.cam.radius * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
  }

  // ------------------------------------------------------------ capture

  /** 按指定分辨率渲染当前视角，返回一张 2D 画布（用于海报导出）。 */
  capture(width: number, height: number): HTMLCanvasElement {
    const prev = { pr: this.pixelRatio, w: this.w, h: this.h };
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setPixelRatio(1);
      this.composer.setSize(width, height);
    }
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.applyPost();
    this.camera.updateMatrixWorld();
    this.render();

    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const c2d = out.getContext('2d');
    if (c2d) c2d.drawImage(this.renderer.domElement, 0, 0, width, height);

    this.renderer.setPixelRatio(prev.pr);
    this.renderer.setSize(prev.w, prev.h, false);
    if (this.composer) {
      this.composer.setPixelRatio(prev.pr);
      this.composer.setSize(prev.w, prev.h);
    }
    this.camera.aspect = prev.w / prev.h;
    this.camera.updateProjectionMatrix();
    this.applyPost();
    this.render();
    return out;
  }

  dispose(): void {
    this.started = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.unsub();
    this.observer.disconnect();
    this.io.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.setup.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.setup.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.orbit.dispose();
    this.labels?.dispose();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) for (const m of mat) m.dispose();
      else if (mat) mat.dispose();
    });
    this.composer?.passes.forEach(p=>p.dispose());
    this.composer?.dispose();
    this.renderer.resetState();
    this.renderer.dispose();
  }
}
