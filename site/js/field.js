// واجهة الموقع: أرض من الأعمدة ترتّبها خوارزمية حقيقية حتى تصير درجًا، ثم تصعده كرة، ثم تتبعثر وتبدأ خوارزمية أخرى.
import * as THREE from 'three';
import { ALGOS } from './race.js';
import { EN } from './lang.js';
import { reduced } from './util.js';

const RAMP = ['#14595c', '#0f8f95', '#3fae7c', '#ffbf3f', '#f26d4f'], ORDER = ['quick', 'merge', 'heap', 'insertion', 'bubble', 'selection'];
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** عمود بحافة عليا ملساء. القاع لا يُرى، والجوانب أغمق كلما نزلت. */
function column() {
  const s = 0.475, b = 0.07, pos = [], nor = [], col = [], idx = [], add = (x, y, z, nx, ny, nz, c) => (pos.push(x, y, z), nor.push(nx, ny, nz), col.push(c, c, c), pos.length / 3 - 1);
  const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], top = C.map(([x, z]) => add(x * (s - b), 0, z * (s - b), 0, 1, 0, 1)), ring = (y, c) => C.flatMap(([x, z], k) => { const side = [x * s, z * (s - b), x, 0], front = [x * (s - b), z * s, 0, z]; return (k % 2 ? [front, side] : [side, front]).map(([px, pz, nx, nz]) => add(px, y, pz, nx, 0, nz, c)); });
  const A = ring(-b, 1), B = ring(-2.2, 0.62), D = ring(-11, 0.45), quad = (a, b, c, d) => idx.push(a, c, b, a, d, c);
  idx.push(top[0], top[2], top[1], top[0], top[3], top[2]);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; idx.push(top[k], A[2 * k + 1], A[2 * k]); quad(top[k], top[n], A[2 * n], A[2 * k + 1]); }
  for (const [u, d] of [[A, B], [B, D]]) for (let k = 0; k < 8; k++) quad(u[k], u[(k + 1) % 8], d[(k + 1) % 8], d[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

/** opts: { reach: نسبة ما يصعده من الدرج، badge: نص فوق الكرة، onStep(اسم, عدد, حالة) } */
export function field(host, { reach = 1, badge = '', onStep = () => {} } = {}) {
  const still = reduced(), dir = EN ? 1 : -1, small = innerWidth < 760, N = small ? 16 : 24, R = small ? 9 : 12, GX = small ? 44 : 78, GZ = small ? 44 : 46, RISE = small ? 0.36 : 0.29, M = GX * GZ;
  const css = getComputedStyle(host), tone = k => css.getPropertyValue(k).trim(), ground = tone('--ground'), tile = tone('--tile'), dark = document.documentElement.dataset.theme === 'dark';
  const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.6)); r.shadowMap.enabled = true; r.domElement.setAttribute('aria-hidden', 'true'); host.prepend(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 200); scene.background = new THREE.Color(ground); scene.fog = new THREE.Fog(ground, 40, 80);
  scene.add(new THREE.HemisphereLight('#ffffff', dark ? '#2b5a60' : '#a9d6cb', dark ? 1.5 : 1.95)); const sun = new THREE.DirectionalLight(dark ? '#ffe9c4' : '#fff6e6', dark ? 1.7 : 2); sun.position.set(-dir * 13, 20, -4); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 60 }); scene.add(sun, sun.target);
  const mesh = new THREE.InstancedMesh(column(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), M); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);

  // كل بلاطة: مكانها، وهل هي من الدرج [صف, خانة]
  const X = new Float32Array(M), Z = new Float32Array(M), Y = new Float32Array(M), V = new Float32Array(M), base = new Float32Array(M), pulse = new Float32Array(M), slot = new Int16Array(M).fill(-1), x0 = -(N - 1) / 2, z0 = -(R - 1) / 2, m4 = new THREE.Matrix4(), c = new THREE.Color(), hue = new Float32Array(M * 3);
  const ramp = RAMP.map(h => new THREE.Color(h)), colorOf = (k, out) => { const f = k / (N - 1) * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(f)); return out.copy(ramp[i]).lerp(ramp[i + 1], f - i); }, floor = new THREE.Color(tile), at = []; // at[صف][خانة] = رقم البلاطة
  const palette = Array.from({ length: N }, (_, k) => colorOf(k, new THREE.Color()));
  for (let i = 0; i < M; i++) {
    const gx = i % GX, gz = Math.floor(i / GX), col = gx - Math.floor(GX * (small ? 0.5 : 0.6)) + N / 2, row = gz - Math.floor(GZ * 0.62) + Math.floor(R / 2); X[i] = dir * (x0 + col); Z[i] = z0 + row;
    const inside = col >= 0 && col < N && row >= 0 && row < R; if (inside) { slot[i] = row * N + col; (at[row] ||= [])[col] = i; }
    base[i] = -0.12 + (Math.sin(gx * 12.9 + gz * 78.2) * 43758.5 % 1) * 0.03; m4.makeScale(inside ? 1 : 1.14, 1, inside ? 1 : 1.14).setPosition(X[i], base[i], Z[i]); mesh.setMatrixAt(i, m4); c.copy(floor).offsetHSL(0, 0, (Math.sin(gx * 3.1 + gz * 7.7) * 91.7 % 1) * (dark ? 0.012 : 0.014)); mesh.setColorAt(i, c); hue.set([c.r, c.g, c.b], i * 3);
  }
  const ranks = Array.from({ length: R }, () => mix(Array.from({ length: N }, (_, k) => k))), high = k => 0.22 + k * RISE;
  const ballR = 0.52, ball = new THREE.Mesh(new THREE.SphereGeometry(ballR, 36, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })); ball.castShadow = true; scene.add(ball); const walk = Math.floor(R * 0.55), goal = Math.max(0, Math.round(reach * (N - 1)));
  const tag = badge ? Object.assign(document.createElement('div'), { className: 'here', textContent: badge }) : null; if (tag) host.append(tag);

  // المراحل: sort ثم climb ثم rest ثم burst
  let phase = 'sort', clock = 0, turn = 0, runs = [], ops = 0, name = '', wave = null, time = 0;
  function begin() {
    name = ORDER[turn++ % ORDER.length]; ops = 0; clock = 0; phase = 'sort';
    runs = ranks.map((a, k) => { let n = 0; for (const _ of ALGOS[name].run([...a])) n++; return { it: ALGOS[name].run(a), rate: n / 6.2, bank: -k * 0.04 * n / 6.2, done: false }; }); onStep(name, 0, phase);
  }
  function burst(x, z) { wave = { x, z, r: 0, next: ranks.map(() => mix(Array.from({ length: N }, (_, k) => k))), hit: new Set() }; phase = 'burst'; clock = 0; onStep(name, ops, phase); }
  const HOP = small ? 0.27 : 0.21; let landed = -1;
  function moveBall(dt) {
    const pos = k => { const kk = Math.max(-2, Math.min(N - 1, k)); return [dir * (x0 + kk), kk < 0 ? 0 : Y[at[walk][kk]]]; };
    if (phase === 'climb') {
      const k = Math.min(goal + 2, Math.floor(clock / HOP)), f = Math.min(1, clock / HOP - k), [ax, ay] = pos(k - 2), [bx, by] = pos(Math.min(goal, k - 1));
      if (k !== landed) { landed = k; const q = k - 2; if (q >= 0) for (let row = 0; row < R; row++) { const i = at[row][Math.min(q, N - 1)]; V[i] -= 2.6 * Math.exp(-((row - walk) ** 2) / 5); } }
      if (k >= goal + 2) { ball.position.set(...pos(goal), Z[at[walk][0]]); ball.position.y += ballR; phase = 'rest'; clock = 0; return; }
      ball.position.set(ax + (bx - ax) * f, ay + (by - ay) * f + Math.sin(f * Math.PI) * 0.85 + ballR, Z[at[walk][0]]);
    } else if (phase === 'rest') { const [px, py] = pos(goal), leap = clock > 2.2 ? Math.sin(Math.min(1, (clock - 2.2) / 0.7) * Math.PI) * 2.6 : 0; ball.position.set(px, py + ballR + leap, Z[at[walk][0]]); if (clock > 2.9) burst(px, ball.position.z); }
    else { const [px] = pos(-2), y = Math.abs(Math.sin(time * 2.6)) * 0.35 + ballR + 0.02; ball.position.lerp(new THREE.Vector3(px, y, Z[at[walk][0]]), Math.min(1, dt * 5)); }
  }
  function advance(dt) {
    clock += dt; time += dt;
    if (phase === 'sort') { let live = 0; runs.forEach((q, row) => { if (q.done) return; live++; q.bank += q.rate * dt; while (q.bank >= 1 && !q.done) { q.bank--; const s = q.it.next(); if (s.done) { q.done = true; for (let k = 0; k < N; k++) V[at[row][k]] += 0.5; } else { ops++; pulse[at[row][s.value[0]]] = pulse[at[row][s.value[1]]] = 1; } } }); onStep(name, ops, phase); if (!live && clock > 1) { phase = 'climb'; clock = -0.5; landed = -1; onStep(name, ops, phase); } }
    if (wave) { wave.r += dt * 26; for (let row = 0; row < R; row++) for (let k = 0; k < N; k++) { const i = at[row][k]; if (!wave.hit.has(i) && Math.hypot(X[i] - wave.x, Z[i] - wave.z) < wave.r) { wave.hit.add(i); ranks[row][k] = wave.next[row][k]; V[i] += 7; } } if (wave.r > 55) { wave = null; begin(); } }
    if (phase !== 'climb' || clock > 0) moveBall(dt);
  }
  const mouse = { on: 0, x: 0, z: 0, want: 0 };
  function settle(dt) {
    const mat = mesh.instanceMatrix.array, cols = mesh.instanceColor.array, hot = phase === 'sort'; mouse.on += (mouse.want - mouse.on) * Math.min(1, dt * 6);
    for (let i = 0; i < M; i++) {
      const s = slot[i], rank = s < 0 ? -1 : ranks[Math.floor(s / N)][s % N]; let to = rank < 0 ? base[i] + Math.sin(time * 0.9 + X[i] * 0.33 * dir + Z[i] * 0.4) * 0.05 : high(rank);
      if (mouse.on > 0.01) { const d = (X[i] - mouse.x) ** 2 + (Z[i] - mouse.z) ** 2; if (d < 26) to += mouse.on * 0.75 * Math.exp(-d / 5); }
      if (wave) { const d = Math.hypot(X[i] - wave.x, Z[i] - wave.z) - wave.r; if (d > -5 && d < 1) to += 0.9 * Math.exp(-((d + 1.5) ** 2) / 2); }
      if (pulse[i]) { to += pulse[i] * 0.4; pulse[i] = Math.max(0, pulse[i] - dt * 5); }
      V[i] += ((to - Y[i]) * 95 - V[i] * 15) * dt; Y[i] += V[i] * dt; mat[i * 16 + 13] = Y[i];
      if (rank >= 0) { const p = palette[rank], w = hot ? pulse[i] * 0.55 : 0, e = Math.min(1, dt * 9); for (let k = 0; k < 3; k++) { const v = [p.r, p.g, p.b][k]; hue[i * 3 + k] += (v + (1 - v) * w - hue[i * 3 + k]) * e; cols[i * 3 + k] = hue[i * 3 + k]; } }
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  const target = new THREE.Vector3(0, 0, 0), v = new THREE.Vector3(); let raf = 0, gone = false, seen = true, paused = false, last = 0, w = 1, h = 1, dist = 40, sway = 0, lean = 0;
  function place() { target.set(dir * (small ? 0 : 0.6), small ? 1.6 : 2.4, 0); const a = -dir * (0.52 + sway * 0.05), e = 0.6 + lean * 0.03; cam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist).add(target); cam.lookAt(target); }
  function fit() {
    w = host.clientWidth; h = host.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.clearViewOffset(); const wide = w >= 940, room = wide ? [0.56, 0.86] : [1.04, 0.5]; dist = 18; cam.updateProjectionMatrix();
    const pts = []; for (const k of [0, N - 1]) for (const z of [z0, -z0]) pts.push([dir * (x0 + k), 0, z], [dir * (x0 + k), high(k) + 0.6, z]);
    for (let n = 0; n < 90; n++) { place(); cam.updateMatrixWorld(); let xs = [], ys = []; for (const p of pts) { v.set(...p).project(cam); xs.push(v.x); ys.push(v.y); } if (Math.max(...xs) - Math.min(...xs) < room[0] * 2 && Math.max(...ys) - Math.min(...ys) < room[1] * 2) break; dist *= 1.03; }
    let xs = [], ys = []; for (const p of pts) { v.set(...p).project(cam); xs.push(v.x); ys.push(v.y); } const cx = (Math.max(...xs) + Math.min(...xs)) / 4 + 0.5, cy = 0.5 - (Math.max(...ys) + Math.min(...ys)) / 4, wantX = wide ? (EN ? 0.7 : 0.3) : 0.5, wantY = wide ? 0.5 : 1 - Math.min(0.3, 175 / h);
    cam.setViewOffset(w, h, (cx - wantX) * w, (cy - wantY) * h, w, h); scene.fog.near = dist + (small ? 6 : 9); scene.fog.far = dist + (small ? 17 : 22); draw();
  }
  function draw() { place(); r.render(scene, cam); if (tag) { v.copy(ball.position); v.y += 0.8; v.project(cam); tag.style.opacity = phase === 'climb' || phase === 'rest' ? 1 : 0; tag.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; } }
  function tick(now) { raf = 0; if (gone || paused || !seen) return; const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; sway += (mouse.sx || 0) * dt * 2 - sway * dt * 2; lean += (mouse.sy || 0) * dt * 2 - lean * dt * 2; advance(dt); settle(dt); draw(); wake(); }
  function wake() { if (!raf && !gone && seen && !paused) raf = requestAnimationFrame(tick); }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8), spot = e => { const b = r.domElement.getBoundingClientRect(), p = new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); mouse.sx = p.x; mouse.sy = p.y; ray.setFromCamera(p, cam); return ray.ray.intersectPlane(plane, v) ? [v.x, v.z] : null; };
  const move = e => { if (e.pointerType === 'touch') return; const p = spot(e); mouse.want = p ? 1 : 0; if (p) [mouse.x, mouse.z] = p; }, leave = () => { mouse.want = mouse.sx = mouse.sy = 0; }, click = e => { if (e.target !== r.domElement || paused || still) return; const p = spot(e); if (p) burst(...p); };
  if (!still) { host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); host.addEventListener('click', click); }
  const ro = new ResizeObserver(fit), io = new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; if (!still) wake(); });
  if (still) { ranks.forEach(a => a.sort((p, q) => p - q)); for (let i = 0; i < 90; i++) settle(0.03); ball.position.set(dir * (x0 + goal), high(goal) + ballR, Z[at[walk][0]]); onStep('', 0, 'rest'); } else { Y.set(base); begin(); ball.position.set(dir * (x0 - 2), 1, 0); }
  ro.observe(host); io.observe(host); fit(); if (!still) wake();
  return {
    shuffle() { if (still) return; if (paused) this.pause(); burst(dir * (x0 + N / 2), 0); }, pause() { paused = !paused; last = 0; wake(); return paused; },
    /** للصور والفحص: يقدّم الزمن دون انتظار */
    skip(sec) { for (let i = 0; i < sec * 40; i++) { advance(0.025); settle(0.025); } draw(); return phase; },
    dispose() { gone = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); host.removeEventListener('click', click); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); ball.geometry.dispose(); ball.material.dispose(); sun.shadow.map?.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); tag?.remove(); },
  };
}
