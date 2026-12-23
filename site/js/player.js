// مشغّل الخطوات: مشهد + شرح + كود متزامن + تحكم.
import { Scene2D, lineOf, TONES } from './viz/scene.js';
import { framesOf } from './viz/index.js';
import { $, $$, esc, paint } from './util.js';
import { state, save } from './store.js';
import { EN, t } from './lang.js';
import { ui } from './ui-icons.js';

const MEANING = { active: t('الحالي', 'Current'), compare: t('مقارنة أو تنبيه', 'Comparing or warning'), done: t('انتهى', 'Finished'), pivot: t('مميّز أو ينتظر', 'Special or waiting'), dim: t('خارج البحث', 'Ruled out') };
const SPEEDS = [0.5, 1, 1.5, 2.5];
const PLAY = ui('play') + t('تشغيل', 'Play'), PAUSE = ui('pause') + t('إيقاف', 'Pause'), AGAIN = ui('rotate-ccw') + t('إعادة', 'Replay');

/** opts: { frames, code, lang, tilt } أو { viz }، وnoCode يخفي الكود */
export function player(host, opts) {
  const { viz } = opts;
  const code = opts.code ?? viz.code, lang = opts.lang ?? viz?.lang ?? 'python';
  let frames = opts.frames || framesOf(viz).frames, at = 0, timer = 0, scene, gone = false, flat = state.flat;
  const uid = Math.random().toString(36).slice(2, 7);

  host.classList.add('player'); if (opts.noCode) host.classList.add('nocode');
  host.innerHTML = `
    <div class="view">
      <div class="stage" role="img" aria-label="${t('رسم متحرك يوضح الخطوة. الشرح مكتوب تحته.', 'Animated drawing of this step. The explanation is written below it.')}"></div>
      <div class="corner"><button class="mode" type="button"></button><button class="full" type="button" aria-label="${t('ملء الشاشة', 'Full screen')}">${ui('maximize')}</button></div>
      <ul class="legend"></ul>
    </div>
    <div class="tell">
      <p class="say" aria-live="polite"></p>
      <p class="vars"></p>
      <div class="bar">
        <button type="button" class="play main-btn">${PLAY}</button>
        <button type="button" class="prev" aria-label="${t('الخطوة السابقة', 'Previous step')}">${ui('skip-back', 'flip')}</button>
        <button type="button" class="next" aria-label="${t('الخطوة التالية', 'Next step')}">${ui('skip-forward', 'flip')}</button>
        <input type="range" id="seek-${uid}" min="0" value="0" aria-label="${t('الخطوة', 'Step')}">
        <output for="seek-${uid}"></output>
        <label class="speed">${t('السرعة', 'Speed')} <select id="speed-${uid}">${SPEEDS.map(s => `<option value="${s}" ${s === state.speed ? 'selected' : ''}>${s}×</option>`).join('')}</select></label>
      </div>
    </div>
    <div class="source" ${opts.noCode ? 'hidden' : ''}><pre class="code lines" dir="ltr" tabindex="0" aria-label="${t('الكود', 'Code')}"></pre><div class="printed" hidden><b>${t('الشاشة', 'Screen')}</b><pre dir="ltr"></pre></div></div>
    ${viz?.params.length ? `<form class="params"><b>${ui('target')}${t('جرّب قيمك', 'Try your own values')}</b>${viz.params.map(p => p.type === 'bool'
      ? `<label class="check"><input type="checkbox" id="${uid}-${p.key}" name="${p.key}"> ${esc(p.label)}</label>`
      : `<label for="${uid}-${p.key}">${esc(p.label)}<input id="${uid}-${p.key}" name="${p.key}" dir="ltr" value="${esc(p.def)}" ${p.type === 'num' ? 'inputmode="numeric" size="4"' : 'size="22"'}></label>`).join('')}
      <button>${ui('check')}${t('طبّق', 'Apply')}</button>${viz.params.some(p => p.type === 'nums') ? `<button type="button" class="rand">${ui('shuffle')}${t('قيم عشوائية', 'Random values')}</button>` : ''}<p class="bad" role="alert"></p></form>` : ''}`;
  const el = s => $(s, host), stage = el('.stage'), seek = el('[type=range]'), lines = el('.lines');
  lines.innerHTML = paint(code, lang).split('\n').map(l => `<span>${l || ' '}</span>`).join('');
  const rows = $$('span', lines);

  function legend() {
    const used = new Set(frames.flatMap(f => f.items.map(i => i.tone)));
    el('.legend').innerHTML = opts.legend === false ? '' : Object.entries(MEANING).filter(([k]) => used.has(k)).map(([k, s]) => `<li><i style="background:${TONES[k][0]}"></i>${s}</li>`).join('');
  }
  function show(i, instant) {
    at = Math.max(0, Math.min(frames.length - 1, i)); const f = frames[at];
    scene?.show(f, instant || undefined);
    el('.say').textContent = f.say; el('.vars').textContent = f.vars || '';
    seek.max = frames.length - 1; seek.value = at; seek.style.setProperty('--p', frames.length > 1 ? at / (frames.length - 1) * 100 + '%' : '0%'); el('output').textContent = `${at + 1} / ${frames.length}`;
    el('.prev').disabled = at === 0; el('.next').disabled = at === frames.length - 1;
    const n = f.line ?? lineOf(code, f.at);
    rows.forEach((r, k) => r.classList.toggle('on', k + 1 === n));
    if (n > 0 && rows[n - 1]) { const r = rows[n - 1], top = r.offsetTop; if (top < lines.scrollTop + 20 || top > lines.scrollTop + lines.clientHeight - 50) lines.scrollTop = top - lines.clientHeight / 2; }
    const p = el('.printed'); p.hidden = f.out === undefined; if (f.out !== undefined) p.lastChild.textContent = f.out || ' ';
    if (at === frames.length - 1) { stop(); opts.onEnd?.(); }
  }
  function stop() { clearTimeout(timer); timer = 0; el('.play').innerHTML = at === frames.length - 1 && at ? AGAIN : PLAY; }
  function next() { timer = setTimeout(() => { show(at + 1); if (at < frames.length - 1) next(); }, (900 + frames[at].say.length * (EN ? 18 : 24)) / state.speed); }
  function toggle() { if (timer) return stop(); if (at === frames.length - 1) show(0); el('.play').innerHTML = PAUSE; next(); }
  function go(d) { if (timer) stop(); show(at + d); if (!timer) stop(); }

  async function build() {
    scene?.dispose(); scene = new Scene2D(stage); scene.frameAll(frames); show(at, true);
    const label = () => { el('.mode').innerHTML = ui('box') + (flat ? '3D' : '2D'); el('.mode').setAttribute('aria-label', flat ? t('عرض ثلاثي الأبعاد', 'Switch to 3D') : t('عرض مسطح', 'Switch to 2D')); };
    label(); if (flat) return;
    try {
      const { Scene3D } = await import('./viz/scene3d.js'); await document.fonts.ready;
      if (gone || flat) return; const s3 = new Scene3D(stage, { tilt: opts.tilt || viz?.tilt });
      scene.dispose(); scene = s3; s3.frameAll(frames); show(at, true);
    } catch (e) { console.warn('3D', e); flat = true; if (!gone) label(); }
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.matches('.play')) toggle(); else if (b.matches('.next')) go(1); else if (b.matches('.prev')) go(-1);
    else if (b.matches('.mode')) { flat = state.flat = !flat; save(); build(); }
    else if (b.matches('.full')) document.fullscreenElement ? document.exitFullscreen() : host.requestFullscreen?.().catch(() => {});
    else if (b.matches('.rand')) { for (const p of viz.params) if (p.type === 'nums') { const n = Math.min(p.max || 9, String(p.def).split(',').length), set = new Set(); while (set.size < n) set.add(1 + Math.floor(Math.random() * 60)); el(`[name=${p.key}]`).value = [...set].join(', '); } el('form').requestSubmit(); }
  });
  seek.addEventListener('input', () => { stop(); show(+seek.value); stop(); });
  el('.speed select').addEventListener('change', e => { state.speed = +e.target.value; save(); });
  host.addEventListener('keydown', e => { if (e.target.matches('input,select,textarea')) return; const f = EN ? 1 : -1; if (e.key === 'ArrowRight') { e.preventDefault(); go(f); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-f); } });
  el('form')?.addEventListener('submit', e => {
    e.preventDefault(); const raw = {}; for (const p of viz.params) { const i = el(`[name=${p.key}]`); raw[p.key] = p.type === 'bool' ? i.checked : i.value; }
    const r = framesOf(viz, raw); el('.bad').textContent = r.error || ''; if (r.error) return;
    stop(); frames = r.frames; at = 0; legend(); build(); stop();
  });
  legend(); build(); stop();
  return { play: () => { if (!timer) toggle(); }, dispose() { gone = true; clearTimeout(timer); scene?.dispose(); } };
}
