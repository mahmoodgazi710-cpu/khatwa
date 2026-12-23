// مشهد ثلاثي الأبعاد عام: يأخذ إطارًا (قائمة عناصر وروابط) ويحرّك المشهد إليه بسلاسة.
import * as THREE from 'three';
import { OrbitControls } from '../../vendor/three/OrbitControls.js';
import { RoundedBoxGeometry } from '../../vendor/three/RoundedBoxGeometry.js';
import { TONES, boundsOf } from './scene.js';

const textCache = new Map();
function textTexture(text, color, ratio) {
  const key = text + '|' + color + '|' + ratio.toFixed(2);
  if (textCache.has(key)) return textCache.get(key);
  const c = document.createElement('canvas');
  c.height = 128; c.width = Math.round(128 * ratio);
  const g = c.getContext('2d');
  let size = 92;
  const font = () => { g.font = `600 ${size}px "Plex Mono","Plex Arabic",sans-serif`; };
  font();
  const room = c.width - 14;
  const wide = g.measureText(text).width;
  if (wide > room) { size = Math.max(20, size * room / wide); font(); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  textCache.set(key, t);
  return t;
}

const plane = new THREE.PlaneGeometry(1, 1);
const tube = new THREE.CylinderGeometry(1, 1, 1, 10);
const cone = new THREE.ConeGeometry(1, 1, 16);
const ball = new THREE.SphereGeometry(0.5, 32, 20);
const boxes = new Map();
function boxGeometry(w, h, d) {
  const k = [w, h, d].map(n => n.toFixed(2)).join();
  if (!boxes.has(k)) boxes.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(0.12, w / 4, h / 4, d / 4)));
  return boxes.get(k);
}

export class Scene3D {
  constructor(host, { tilt = [0.42, 0.3], still = false } = {}) {
    this.host = host; this.tilt = tilt;
    this.still = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    host.append(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c4dd, 2.1));
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0005;
    this.scene.add(sun, sun.target);
    this.floor = new THREE.Mesh(plane, new THREE.ShadowMaterial({ opacity: 0.16 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.scale.set(200, 200, 1); this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enablePan: false, enableDamping: false, minPolarAngle: 0.4, maxPolarAngle: 1.75, minAzimuthAngle: -1.2, maxAzimuthAngle: 1.2 });
    this.controls.enableZoom = false; // العجلة تبقى لتمرير الصفحة
    this.renderer.domElement.style.touchAction = 'pan-y';
    this.controls.addEventListener('change', () => this.wake());
    this.items = new Map(); this.links = new Map();
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host);
    this.tick = this.tick.bind(this);
  }

  frameAll(frames) {
    const b = this.bounds = boundsOf(frames), seen = new Set(); this.points = [];
    const add = (x, y, z) => { const k = `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`; if (!seen.has(k)) { seen.add(k); this.points.push(new THREE.Vector3(x, y, z)); } };
    for (const f of frames) for (const i of f.items) for (const x of [i.x - i.w / 2, i.x + i.w / 2]) for (const y of [i.y - i.h / 2 - (i.sub !== undefined ? 0.6 : 0), i.y + i.h / 2 + (i.cap !== undefined ? 0.65 : 0)]) for (const z of [i.z - i.d / 2, i.z + i.d / 2]) add(x, y, z);
    // حد أدنى للمساحة حتى لا يصير عنصر وحيد ضخمًا
    const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2; add(mx - 3, my, 0); add(mx + 3, my, 0); add(mx, my - 1.7, 0); add(mx, my + 1.7, 0);
    this.fit(true);
  }

  fit(reset) {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h || !this.bounds) return;
    this.renderer.setSize(w, h);
    const b = this.bounds, cam = this.camera;
    cam.aspect = w / h;
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    const target = new THREE.Vector3(cx, cy, 0);
    if (reset || !this.dir) this.dir = new THREE.Vector3(Math.sin(this.tilt[0]), Math.sin(this.tilt[1]), 1).normalize();
    else this.dir.copy(cam.position).sub(this.controls.target).normalize();
    // نقرّب الكاميرا إلى أقصى حد تبقى فيه كل النقاط ظاهرة، مع ترك مكان لمفتاح الألوان في الأعلى
    const top = 22, half = Math.tan(cam.fov * Math.PI / 360), hx = half * cam.aspect * 0.93, hy = half * (1 - (2 * top + 20) / h);
    const right = new THREE.Vector3(0, 1, 0).cross(this.dir).normalize(), up = this.dir.clone().cross(right), v = new THREE.Vector3();
    let dist = 10;
    for (let k = 0; k < 6; k++) {
      dist = 4;
      for (const p of this.points) { v.copy(p).sub(target); const z = v.dot(this.dir); dist = Math.max(dist, z + Math.abs(v.dot(right)) / hx, z + Math.abs(v.dot(up)) / hy); }
      let l = 9, r = -9, d = 9, t = -9;
      for (const p of this.points) { v.copy(p).sub(target); const z = dist - v.dot(this.dir), a = v.dot(right) / z, c = v.dot(up) / z; l = Math.min(l, a); r = Math.max(r, a); d = Math.min(d, c); t = Math.max(t, c); }
      target.addScaledVector(right, (l + r) / 2 * dist).addScaledVector(up, (d + t) / 2 * dist);
    }
    cam.setViewOffset(w, h, 0, -top, w, h);
    cam.position.copy(target).addScaledVector(this.dir, dist);
    this.controls.target.copy(target); this.controls.update();
    cam.updateProjectionMatrix();
    this.floor.position.y = b.y0 - 0.02;
    const r = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2 + 3;
    Object.assign(this.sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 6 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.position.set(cx - r * 0.7, cy + r * 1.7, r * 1.5); this.sun.target.position.copy(target);
    this.wake();
  }

  label(parent, spec, w, h, x, y, z, color, sprite) {
    // spec: النص. نعيد استخدام نفس اللوحة إذا لم يتغير النص.
    let m = parent;
    const map = textTexture(String(spec), color, w / h);
    if (!m) {
      m = sprite ? new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }))
        : new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      if (sprite) m.renderOrder = 5;
    }
    if (m.material.map !== map) { m.material.map = map; m.material.needsUpdate = true; }
    m.scale.set(w, h, 1); m.position.set(x, y, z);
    return m;
  }

  show(frame, instant = this.still) {
    const css = getComputedStyle(this.host);
    const ink = css.getPropertyValue('--stage-ink').trim() || '#12302f';
    const seen = new Set();
    for (const s of frame.items) {
      seen.add(s.id);
      let it = this.items.get(s.id);
      const tone = TONES[s.tone] || TONES.idle;
      if (!it) {
        const g = new THREE.Group();
        it = { g, base: [s.w, s.h, s.d], p: 0, k: instant ? 1 : 0.01, x: s.from?.x ?? s.x, y: s.from?.y ?? s.y, z: s.z, sw: 1, sh: 1, sd: 1, color: new THREE.Color(tone[0]) };
        if (s.shape !== 'text') {
          const geo = s.shape === 'ball' ? ball : boxGeometry(s.w, s.h, s.d);
          it.body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 }));
          it.body.castShadow = true; it.body.receiveShadow = s.shape !== 'ball';
          if (s.shape === 'ball') { it.base = [1, 1, 1]; }
          g.add(it.body);
        }
        this.scene.add(g); this.items.set(s.id, it);
      }
      it.s = s; it.dead = false; it.to = new THREE.Color(tone[0]);
      const onBall = s.shape === 'ball', flat = s.shape === 'text';
      const put = (name, text, w, h, x, y, z, color, sprite) => {
        if (text === undefined || text === '') { if (it[name]) it[name].visible = false; return; }
        const m = this.label(it[name], text, w, h, x, y, z, color, sprite);
        if (!it[name]) { it[name] = m; it.g.add(m); }
        m.visible = true;
      };
      const lh = flat ? Math.max(0.8, s.h) : Math.min(0.78, s.h * 0.8);
      const ly = s.low ? -s.h / 2 + 0.42 : 0;
      put('main', s.label, onBall ? s.w : s.w * 0.94, lh, 0, ly, onBall || flat ? 0 : s.d / 2 + 0.012, flat ? (s.tone && s.tone !== 'idle' ? tone[2] : ink) : tone[1], onBall || flat);
      put('low', s.sub, Math.max(1.5, s.w, String(s.sub).length * 0.28), 0.5, 0, -s.h / 2 - 0.34, s.d / 2, ink, true);
      put('cap', s.cap, Math.max(1.5, s.w, String(s.cap).length * 0.28), 0.55, 0, s.h / 2 + 0.36 + (onBall ? 0 : s.d * 0.22), 0, ink, true);
      if (instant) this.settle(it);
    }
    for (const [id, it] of this.items) if (!seen.has(id)) { if (instant) this.drop(this.items, id); else it.dead = true; }

    const live = new Set();
    for (const l of frame.links || []) {
      live.add(l.id);
      let k = this.links.get(l.id);
      const color = TONES[l.tone]?.[0] || css.getPropertyValue('--stage-line').trim() || '#7f9a96';
      if (!k) {
        k = { g: new THREE.Group(), grow: instant ? 1 : 0.02 };
        k.rod = new THREE.Mesh(tube, new THREE.MeshStandardMaterial({ roughness: 0.6 })); k.g.add(k.rod);
        k.head = new THREE.Mesh(cone, k.rod.material); k.g.add(k.head);
        this.scene.add(k.g); this.links.set(l.id, k);
      }
      k.s = l; k.rod.material.color.set(color);
      if (l.label !== undefined) {
        const m = this.label(k.tag, l.label, 1.1, 0.56, 0, 0, 0, ink, true);
        if (!k.tag) { k.tag = m; k.g.add(m); } k.tag.visible = true;
      } else if (k.tag) k.tag.visible = false;
    }
    for (const id of this.links.keys()) if (!live.has(id)) this.drop(this.links, id);
    this.wake();
  }

  settle(it) { const s = it.s; Object.assign(it, { x: s.x, y: s.y, z: s.z, k: 1, sw: s.w / it.base[0], sh: s.h / it.base[1], sd: s.d / it.base[2] }); it.color.copy(it.to); }

  drop(map, id) {
    const it = map.get(id); map.delete(id); this.scene.remove(it.g);
    it.g.traverse(o => o.material?.dispose?.());
  }

  wake() { if (!this.raf && !this.gone) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }

  tick(now) {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const a = this.still ? 1 : 1 - Math.exp(-dt * 9);
    let moving = false;
    const ease = (from, to) => { const d = to - from; if (Math.abs(d) > 0.002) { moving = true; return from + d * a; } return to; };
    for (const [id, it] of this.items) {
      const s = it.s;
      it.x = ease(it.x, s.x); it.y = ease(it.y, s.y); it.z = ease(it.z, s.z);
      it.k = ease(it.k, it.dead ? 0 : 1);
      if (it.dead && it.k < 0.03) { this.drop(this.items, id); moving = true; continue; }
      it.sw = ease(it.sw, s.w / it.base[0]); it.sh = ease(it.sh, s.h / it.base[1]); it.sd = ease(it.sd, s.d / it.base[2]);
      // عند التبديل يمر أحد العنصرين أمام الآخر، فيظهر التبديل بوضوح.
      const gap = s.x - it.x;
      it.g.position.set(it.x, it.y, it.z + Math.max(-1.3, Math.min(1.3, gap * 0.9)) * (s.flat ? 0 : 1));
      it.g.scale.setScalar(Math.max(0.01, it.k));
      if (it.body) {
        it.body.scale.set(it.sw, it.sh, it.sd);
        if (Math.abs(it.color.r - it.to.r) + Math.abs(it.color.g - it.to.g) + Math.abs(it.color.b - it.to.b) > 0.01) { it.color.lerp(it.to, a * 1.3 > 1 ? 1 : a * 1.3); moving = true; }
        else it.color.copy(it.to);
        it.body.material.color.copy(it.color);
      }
    }
    const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const k of this.links.values()) {
      const s = k.s, p = this.items.get(s.a), q = this.items.get(s.b);
      if (!p || !q) { k.g.visible = false; continue; }
      k.g.visible = true; k.grow = ease(k.grow, 1);
      A.copy(p.g.position); B.copy(q.g.position); D.copy(B).sub(A);
      const len = D.length() || 0.001; D.divideScalar(len);
      const edge = it => it.s.shape === 'ball' ? it.s.w / 2 : Math.min(it.s.w / 2 / Math.max(0.001, Math.abs(D.x)), it.s.h / 2 / Math.max(0.001, Math.abs(D.y)));
      const start = edge(p), end = Math.max(start + 0.01, (len - edge(q) - (s.arrow ? 0.34 : 0)) * k.grow + start * (1 - k.grow));
      const r = s.tone ? 0.075 : 0.05;
      k.rod.position.copy(A).addScaledVector(D, (start + end) / 2); k.rod.scale.set(r, end - start, r); k.rod.quaternion.setFromUnitVectors(up, D);
      k.head.visible = !!s.arrow;
      if (s.arrow) { k.head.position.copy(A).addScaledVector(D, end + 0.15); k.head.scale.set(0.19, 0.36, 0.19); k.head.quaternion.copy(k.rod.quaternion); }
      if (k.tag) k.tag.position.copy(A).lerp(B, 0.5).add(new THREE.Vector3(-D.y * 0.38, Math.abs(D.x) * 0.38, 0.2));
    }
    this.renderer.render(this.scene, this.camera);
    if (moving) this.wake();
  }

  dispose() {
    this.gone = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.controls.dispose();
    for (const m of [this.items, this.links]) for (const id of [...m.keys()]) this.drop(m, id);
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
