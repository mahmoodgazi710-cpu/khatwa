// الأدوات المشتركة بين العرض ثلاثي الأبعاد والعرض المسطح.
// كل لون له معنى واحد في الموقع كله: [لون الجسم، لون الكتابة عليه، لونه ككتابة]
export const TONES = {
  teal: ['#0f8f95', '#ffffff', '#0b7379'], idle: ['#2b7cbf', '#ffffff', '#20659f'],
  active: ['#ffbf3f', '#12302f', '#a87400'],
  compare: ['#f26d4f', '#12302f', '#c94a2b'],
  done: ['#23996b', '#ffffff', '#1a7b55'],
  pivot: ['#9b5a9e', '#ffffff', '#83478a'],
  dim: ['#b3c4c0', '#12302f', '#5d7470'],
  wall: ['#35595a', '#ffffff', '#35595a'],
};

export const item = (id, x, y, o = {}) => ({ id, x, y, z: 0, w: 0.92, h: 0.92, d: 0.92, tone: 'idle', shape: 'box', ...o });
export const ball = (id, x, y, o = {}) => item(id, x, y, { shape: 'ball', w: 1, h: 1, d: 1, ...o });
export const text = (id, x, y, label, o = {}) => item(id, x, y, { shape: 'text', label, w: 1.4, h: 0.62, d: 0.1, ...o });
export const link = (a, b, o = {}) => ({ id: o.id || a + '>' + b, a, b, ...o });

export function boundsOf(frames) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const f of frames) for (const i of f.items) {
    b.x0 = Math.min(b.x0, i.x - i.w / 2); b.x1 = Math.max(b.x1, i.x + i.w / 2);
    b.y0 = Math.min(b.y0, i.y - i.h / 2 - (i.sub !== undefined ? 0.6 : 0));
    b.y1 = Math.max(b.y1, i.y + i.h / 2 + (i.cap !== undefined ? 0.65 : 0));
  }
  // مشهد صغير جدًا يبقى بحجم معقول
  const grow = (lo, hi, min) => { const g = Math.max(0, min - (b[hi] - b[lo])) / 2; b[lo] -= g; b[hi] += g; };
  if (!Number.isFinite(b.x0)) return { x0: -3, x1: 3, y0: -2, y1: 2 };
  grow('x0', 'x1', 6); grow('y0', 'y1', 3.4);
  return b;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = v => +v.toFixed(2);

/** يرسم إطارًا واحدًا كـ SVG. يُستخدم لوضع 2D، وللصور المصغرة، وكبديل إذا لم يعمل WebGL. */
export function svgOf(frame, b = boundsOf([frame])) {
  const at = new Map(frame.items.map(i => [i.id, i]));
  const font = (label, w, h) => n(Math.min(h * 0.62, w * 0.92 / Math.max(1, String(label).length) * 1.62));
  let s = '';
  for (const l of frame.links || []) {
    const p = at.get(l.a), q = at.get(l.b); if (!p || !q) continue;
    const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const edge = i => i.shape === 'ball' ? i.w / 2 : Math.min(i.w / 2 / Math.max(0.001, Math.abs(ux)), i.h / 2 / Math.max(0.001, Math.abs(uy)));
    const x1 = p.x + ux * edge(p), y1 = p.y + uy * edge(p), x2 = q.x - ux * edge(q), y2 = q.y - uy * edge(q);
    const c = TONES[l.tone]?.[0] || 'var(--stage-line)';
    s += `<line x1="${n(x1)}" y1="${n(-y1)}" x2="${n(x2)}" y2="${n(-y2)}" style="stroke:${c}" stroke-width="${l.tone ? 0.14 : 0.09}"/>`;
    if (l.arrow) { const bx = x2 - ux * 0.36, by = y2 - uy * 0.36; s += `<path d="M${n(x2)} ${n(-y2)}L${n(bx - uy * 0.19)} ${n(-(by + ux * 0.19))}L${n(bx + uy * 0.19)} ${n(-(by - ux * 0.19))}Z" style="fill:${c}"/>`; }
    if (l.label !== undefined) s += `<text x="${n((p.x + q.x) / 2 - uy * 0.36)}" y="${n(-((p.y + q.y) / 2 + Math.abs(ux) * 0.36) + 0.16)}" font-size=".46" style="fill:var(--stage-ink)">${esc(l.label)}</text>`;
  }
  for (const i of frame.items) {
    const t = TONES[i.tone] || TONES.idle;
    s += `<g style="transform:translate(${n(i.x)}px,${n(-i.y)}px)" data-id="${esc(i.id)}">`;
    if (i.shape === 'ball') s += `<circle r="${n(i.w / 2)}" fill="${t[0]}"/>`;
    else if (i.shape === 'box') s += `<rect x="${n(-i.w / 2)}" y="${n(-i.h / 2)}" width="${n(i.w)}" height="${n(i.h)}" rx=".12" fill="${t[0]}"/>`;
    if (i.label !== undefined && i.label !== '') {
      const h = Math.min(0.78, i.h * 0.8), f = font(i.label, i.w, h);
      const fill = i.shape === 'text' ? (i.tone !== 'idle' ? t[0] : 'var(--stage-ink)') : t[1];
      s += `<text y="${n((i.low ? i.h / 2 - 0.42 : 0) + f * 0.35)}" font-size="${f}" style="fill:${fill}">${esc(i.label)}</text>`;
    }
    if (i.sub !== undefined) s += `<text y="${n(i.h / 2 + 0.48)}" font-size=".38" style="fill:var(--stage-ink)">${esc(i.sub)}</text>`;
    if (i.cap !== undefined) s += `<text y="${n(-i.h / 2 - 0.2)}" font-size=".42" style="fill:var(--stage-ink)">${esc(i.cap)}</text>`;
    s += '</g>';
  }
  return `<svg viewBox="${n(b.x0 - 0.4)} ${n(-b.y1 - 0.4)} ${n(b.x1 - b.x0 + 0.8)} ${n(b.y1 - b.y0 + 0.8)}" direction="ltr" text-anchor="middle" font-family="Plex Mono, Plex Arabic, monospace" font-weight="600" aria-hidden="true">${s}</svg>`;
}

export class Scene2D {
  constructor(host) { this.host = host; this.box = document.createElement('div'); this.box.className = 'flat'; host.append(this.box); }
  frameAll(frames) { this.bounds = boundsOf(frames); }
  show(frame) {
    // نحافظ على مواقع العناصر السابقة ثم نحرّكها إلى الجديدة
    const old = new Map([...this.box.querySelectorAll('g[data-id]')].map(g => [g.dataset.id, g.style.transform]));
    this.box.innerHTML = svgOf(frame, this.bounds);
    const moved = [];
    for (const g of this.box.querySelectorAll('g[data-id]')) {
      const was = old.get(g.dataset.id), now = g.style.transform;
      if (was && was !== now) { g.style.transition = 'none'; g.style.transform = was; moved.push([g, now]); }
    }
    if (moved.length) { this.box.getBoundingClientRect(); for (const [g, now] of moved) { g.style.transition = ''; g.style.transform = now; } }
  }
  dispose() { this.box.remove(); }
}

/** رقم السطر الذي يحتوي هذا الجزء من الكود. "جزء~2" تعني التكرار الثاني. */
export function lineOf(code, at) {
  if (!at) return 0;
  const [part, nth = 1] = at.split('~');
  let left = +nth;
  const rows = code.split('\n');
  for (let i = 0; i < rows.length; i++) if (rows[i].includes(part) && --left === 0) return i + 1;
  return -1;
}
