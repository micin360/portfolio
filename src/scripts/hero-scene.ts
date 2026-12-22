/**
 * Zástupná three.js scéna pro hero sekci.
 * Samostatný modul – pro výměnu scény stačí napsat jiný `mount()` se stejným rozhraním.
 */
import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from 'three';

export interface SceneController {
  start(): void;
  stop(): void;
  dispose(): void;
}

export interface MountOptions {
  /** role M3 --md-sys-color-primary: drátěný model, body, hlavní světlo */
  primary: string;
  /** role M3 --md-sys-color-tertiary: prstenec částic, protisvětlo */
  tertiary: string;
  /** role M3 surface-container-high: barva jádra */
  surface: string;
  reducedMotion: boolean;
}

export function mount(container: HTMLElement, opts: MountOptions): SceneController {
  const accent = new Color(opts.primary);
  const tertiary = new Color(opts.tertiary);

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 7);

  const group = new Group();
  scene.add(group);

  // vnější drátěný dvacetistěn
  const outerGeo = new IcosahedronGeometry(1.75, 1);
  const edges = new LineSegments(
    new EdgesGeometry(outerGeo),
    new LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 }),
  );
  group.add(edges);

  // body ve vrcholech
  const points = new Points(
    outerGeo,
    new PointsMaterial({ color: accent, size: 0.06, sizeAttenuation: true }),
  );
  group.add(points);

  // vnitřní low-poly jádro
  const core = new Mesh(
    new IcosahedronGeometry(1.05, 0),
    new MeshStandardMaterial({
      color: new Color(opts.surface),
      emissive: accent,
      emissiveIntensity: 0.08,
      flatShading: true,
      roughness: 0.55,
      metalness: 0.2,
    }),
  );
  group.add(core);

  // jemný prstenec částic
  const ringGeo = new BufferGeometry();
  const ringPositions: number[] = [];
  for (let i = 0; i < 140; i++) {
    const a = (i / 140) * Math.PI * 2;
    const r = 2.6 + Math.sin(i * 12.9898) * 0.12;
    ringPositions.push(Math.cos(a) * r, Math.sin(i * 78.233) * 0.06, Math.sin(a) * r);
  }
  ringGeo.setAttribute('position', new Float32BufferAttribute(ringPositions, 3));
  const ring = new Points(
    ringGeo,
    new PointsMaterial({ color: tertiary, size: 0.025, transparent: true, opacity: 0.7 }),
  );
  ring.rotation.x = 0.35;
  scene.add(ring);

  scene.add(new AmbientLight(0xffffff, 0.35));
  const key = new DirectionalLight(accent, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new DirectionalLight(tertiary, 0.9);
  rim.position.set(-4, -2, -3);
  scene.add(rim);

  // velikost
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // reakce na myš (jen bez reduced-motion)
  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  if (!opts.reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true });

  let raf = 0;
  let last = performance.now();
  let tilt = { x: 0, y: 0 };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    group.rotation.y += dt * 0.18;
    core.rotation.x -= dt * 0.12;
    ring.rotation.y -= dt * 0.05;
    tilt.x += (pointer.y * 0.35 - tilt.x) * Math.min(dt * 2.5, 1);
    tilt.y += (pointer.x * 0.45 - tilt.y) * Math.min(dt * 2.5, 1);
    group.rotation.x = 0.3 + tilt.x;
    group.position.x = tilt.y * 0.25;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };

  // statický snímek pro reduced-motion
  group.rotation.set(0.3, 0.6, 0);
  renderer.render(scene, camera);

  return {
    start() {
      if (opts.reducedMotion || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    dispose() {
      this.stop();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((obj) => {
        const o = obj as Mesh;
        o.geometry?.dispose();
        const m = o.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}
