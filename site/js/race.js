// سباق الترتيب: كل خوارزمية ترتّب نفس البيانات، وكل عملية مقارنة أو كتابة خطوة واحدة.
import { $, $$ } from './util.js';
import { t } from './lang.js';
import { ui } from './ui-icons.js';
import { state, save } from './store.js';

// كل مولّد يعطي [i, j, كتابة؟] بعد كل عملية
export const ALGOS = {
  bubble: { title: t('الفقاعات', 'Bubble'), lesson: 'bubble-sort', *run(a) { for (let e = a.length - 1; e > 0; e--) { let s = false; for (let j = 0; j < e; j++) { yield [j, j + 1]; if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; s = true; yield [j, j + 1, 1]; } } if (!s) return; } } },
  selection: { title: t('الاختيار', 'Selection'), lesson: 'selection-insertion', *run(a) { for (let i = 0; i < a.length - 1; i++) { let m = i; for (let j = i + 1; j < a.length; j++) { yield [m, j]; if (a[j] < a[m]) m = j; } if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; yield [i, m, 1]; } } } },
  insertion: { title: t('الإدراج', 'Insertion'), lesson: 'selection-insertion', *run(a) { for (let i = 1; i < a.length; i++) for (let j = i; j > 0; j--) { yield [j - 1, j]; if (a[j - 1] <= a[j]) break; [a[j], a[j - 1]] = [a[j - 1], a[j]]; yield [j - 1, j, 1]; } } },
  merge: { title: t('الدمج', 'Merge'), lesson: 'merge-sort', *run(a, lo = 0, hi = a.length) { if (hi - lo < 2) return; const m = (lo + hi) >> 1; yield* this.run(a, lo, m); yield* this.run(a, m, hi); const L = a.slice(lo, m), R = a.slice(m, hi); let i = 0, j = 0; for (let k = lo; k < hi; k++) { if (i < L.length && j < R.length) yield [k, m + j]; a[k] = j >= R.length || i < L.length && L[i] <= R[j] ? L[i++] : R[j++]; yield [k, k, 1]; } } },
  quick: { title: t('السريع', 'Quick'), lesson: 'quick-sort', *run(a, lo = 0, hi = a.length - 1) { if (lo >= hi) return; const m = (lo + hi) >> 1; [a[m], a[hi]] = [a[hi], a[m]]; yield [m, hi, 1]; const p = a[hi]; let i = lo; for (let j = lo; j < hi; j++) { yield [j, hi]; if (a[j] < p) { if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; yield [i, j, 1]; } i++; } } [a[i], a[hi]] = [a[hi], a[i]]; yield [i, hi, 1]; yield* this.run(a, lo, i - 1); yield* this.run(a, i + 1, hi); } },
  heap: { title: t('الكومة', 'Heap'), lesson: 'heap-sort', *run(a) { const n = a.length; function* down(i, n) { for (;;) { let c = 2 * i + 1; if (c >= n) return; if (c + 1 < n) { yield [c, c + 1]; if (a[c + 1] > a[c]) c++; } yield [i, c]; if (a[i] >= a[c]) return; [a[i], a[c]] = [a[c], a[i]]; yield [i, c, 1]; i = c; } } for (let i = (n >> 1) - 1; i >= 0; i--) yield* down(i, n); for (let e = n - 1; e > 0; e--) { [a[0], a[e]] = [a[e], a[0]]; yield [0, e, 1]; yield* down(0, e); } } },
};
const DATA = {
  random: [t('عشوائية', 'Random'), n => mix(Array.from({ length: n }, (_, i) => i + 1))], near: [t('شبه مرتبة', 'Nearly sorted'), n => { const a = Array.from({ length: n }, (_, i) => i + 1); for (let k = 0; k < n / 10; k++) { const i = Math.floor(Math.random() * (n - 1)); [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return a; }],
  back: [t('معكوسة', 'Reversed'), n => Array.from({ length: n }, (_, i) => n - i)], few: [t('قيم مكررة كثيرًا', 'Many duplicates'), n => mix(Array.from({ length: n }, (_, i) => Math.ceil((i % 5 + 1) * n / 5)))],
};
function mix(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** compact: للرئيسية، بلا خيارات وتعيد نفسها. */
export function race(host, { compact = false } = {}) {
  let on = new Set(compact ? ['bubble', 'insertion', 'merge', 'quick'] : Object.keys(ALGOS)), size = compact ? 40 : 48, kind = 'random', speed = 6, base = [], lanes = [], raf = 0, going = false, gone = false, place = 0, seen = true, hold = 0, audio;
  host.classList.add('race');
  host.innerHTML = `${compact ? '' : `<form class="racebar">
    <fieldset><legend>${t('المتسابقون', 'Racers')}</legend>${Object.entries(ALGOS).map(([k, a]) => `<label class="chip"><input type="checkbox" value="${k}" checked>${a.title}</label>`).join('')}</fieldset>
    <label for="rk">${t('البيانات', 'Data')}<select id="rk">${Object.entries(DATA).map(([k, d]) => `<option value="${k}">${d[0]}</option>`).join('')}</select></label>
    <label for="rn">${t('عدد العناصر', 'Items')}<select id="rn">${[16, 32, 48, 96, 160].map(n => `<option ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label for="rs">${t('السرعة', 'Speed')}<input id="rs" type="range" min="1" max="40" value="6"></label>
    <div class="actions"><button type="button" class="main-btn go-race">${ui('flag')}${t('ابدأ السباق', 'Start the race')}</button><button type="button" class="mixup">${ui('shuffle')}${t('بيانات جديدة', 'New data')}</button><button type="button" class="snd" aria-pressed="${state.sound}">${ui(state.sound ? 'volume-2' : 'volume-x')}${t('الصوت', 'Sound')}</button></div></form>`}<div class="lanes"></div>`;
  const box = $('.lanes', host), css = getComputedStyle(host), tone = k => css.getPropertyValue('--c-' + k).trim();
  function setup(fresh = true) {
    if (fresh) base = DATA[kind][1](size); place = 0; going = false;
    box.innerHTML = [...on].map(k => `<article data-k="${k}"><header><b>${ALGOS[k].title}</b><em></em><span>0</span></header><canvas></canvas></article>`).join('');
    lanes = [...on].map(k => { const el = $(`[data-k=${k}]`, box), a = [...base]; return { k, el, a, it: ALGOS[k].run(a), ops: 0, hot: [], cv: $('canvas', el), out: $('span', el), fin: $('em', el) }; });
    size2(); label();
  }
  const label = () => { const b = $('.go-race', host); if (b) b.innerHTML = going ? ui('pause') + t('إيقاف مؤقت', 'Pause') : ui('flag') + (lanes.some(l => l.ops) && !lanes.every(l => l.done) ? t('أكمل', 'Resume') : t('ابدأ السباق', 'Start the race')); };
  function size2() { const k = Math.min(2, devicePixelRatio); for (const l of lanes) { l.cv.width = l.cv.clientWidth * k; l.cv.height = l.cv.clientHeight * k; draw(l); } }
  function draw(l) {
    const c = l.cv.getContext('2d'), w = l.cv.width, h = l.cv.height, n = l.a.length, s = w / n, gap = s > 6 ? s * 0.16 : 0; c.clearRect(0, 0, w, h);
    l.a.forEach((v, i) => { c.fillStyle = tone(l.done ? 'done' : l.hot.includes(i) ? (l.hot[2] ? 'compare' : 'active') : 'idle'); const y = v / n * h * 0.96; c.fillRect(i * s + gap / 2, h - y, s - gap, y); });
  }
  function beep(l) { if (!state.sound || compact) return; audio ||= new AudioContext(); if (audio.currentTime < (audio.t || 0)) return; audio.t = audio.currentTime + 0.035; const o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.value = 180 + 720 * l.a[l.hot[1]] / l.a.length; g.gain.setValueAtTime(0.05, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.09); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.1); }
  let bank = 0;
  function tick() {
    raf = 0; if (gone || !going) return; if (!seen) { raf = requestAnimationFrame(tick); return; }
    bank += compact ? 1.5 : speed / 3; const n = Math.floor(bank); bank -= n; let live = 0;
    for (const l of lanes) { if (l.done) continue; for (let i = 0; i < n && !l.done; i++) { const r = l.it.next(); if (r.done) { l.done = true; l.hot = []; place++; l.fin.textContent = t(`المركز ${place}`, `Place ${place}`); l.el.classList.add('fin'); if (place === 1) l.el.classList.add('first'); } else { l.ops++; l.hot = r.value; } } l.out.textContent = l.ops.toLocaleString('en'); draw(l); if (!l.done) { live++; beep(l); } }
    if (live) raf = requestAnimationFrame(tick); else { going = false; label(); if (compact) hold = setTimeout(() => { if (!gone) { setup(); start(); } }, 3500); }
  }
  function start() { going = true; label(); raf ||= requestAnimationFrame(tick); }
  $('.go-race', host)?.addEventListener('click', () => { if (going) { going = false; label(); } else { if (lanes.every(l => l.done)) setup(false); start(); } });
  $('.mixup', host)?.addEventListener('click', () => setup());
  $('.snd', host)?.addEventListener('click', e => { state.sound = !state.sound; save(); const b = e.currentTarget; b.setAttribute('aria-pressed', state.sound); b.innerHTML = ui(state.sound ? 'volume-2' : 'volume-x') + t('الصوت', 'Sound'); });
  $('form', host)?.addEventListener('submit', e => e.preventDefault());
  $('form', host)?.addEventListener('input', e => { if (e.target.id === 'rs') { speed = +e.target.value; return; } on = new Set($$('.chip input:checked', host).map(i => i.value)); if (!on.size) { on.add('quick'); $('.chip input[value=quick]', host).checked = true; } kind = $('#rk').value; size = +$('#rn').value; setup(); });
  const ro = new ResizeObserver(size2); ro.observe(box); const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(host); setup();
  if (compact && !matchMedia('(prefers-reduced-motion: reduce)').matches) hold = setTimeout(start, 900);
  return { dispose() { gone = true; cancelAnimationFrame(raf); clearTimeout(hold); ro.disconnect(); io.disconnect(); audio?.close(); } };
}
