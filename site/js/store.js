// تقدّم الطالب. محفوظ في هذا المتصفح فقط.
const KEY = 'khatwa-v1', DAY = 864e5;
const fresh = () => ({ v: 1, theme: '', flat: false, speed: 1, sound: false, last: '', name: '', plan: '', lessons: {}, review: {}, exams: [], days: {}, play: {}, badges: {}, cleared: {}, size: 0, wiped: 0 });
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const valid = d => isObj(d) && d.v === 1 && isObj(d.lessons) && isObj(d.review) && Array.isArray(d.exams);
/** نسخة 1 كانت تحفظ تمرينًا واحدًا: solved وcode. ننقلها إلى التمرين الأول. */
function upgrade(d) {
  d = { ...fresh(), ...d }; for (const k of ['days', 'play', 'badges', 'cleared']) if (!isObj(d[k])) d[k] = {};
  for (const l of Object.values(d.lessons)) { if (!isObj(l.t)) l.t = {}; if (l.solved === true) { l.t[1] = 1; delete l.solved; } if (typeof l.code === 'string') { l.c = { ...l.c, 1: l.code }; delete l.code; } }
  return d;
}
function read() { try { const d = JSON.parse(localStorage.getItem(KEY)); return valid(d) ? upgrade(d) : fresh(); } catch { return fresh(); } }

export const state = read();
export let saveFailed = false;
let after = () => {};
/** يُستدعى بعد كل حفظ. الحساب يستخدمه ليعرف أن شيئًا تغيّر. */
export const onSave = f => { after = f; };
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; } after(); }
export const lesson = id => { const l = state.lessons[id] ||= {}; l.t ||= {}; l.c ||= {}; return l; };
export const isDone = id => !!state.lessons[id]?.done;
export const isSolved = (id, n = 1) => !!state.lessons[id]?.t?.[n];

/* أيام النشاط */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function act(n = 1) { const k = dayKey(); state.days[k] = (state.days[k] || 0) + n; save(); }
export function streak() {
  let n = 0; const d = new Date(); if (!state.days[dayKey(d)]) d.setDate(d.getDate() - 1); // اليوم لم ينته بعد
  while (state.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n;
}
export const today = () => state.days[dayKey()] || 0;

/** المراجعة المتباعدة: السؤال الخاطئ يرجع غدًا، ثم بعد 3 أيام، ثم 7، ثم 21. */
const GAPS = [1, 3, 7, 21];
export function answered(qid, ok) {
  const r = state.review[qid];
  if (!ok) state.review[qid] = { step: 0, due: Date.now() };
  else if (r && r.due <= Date.now()) { if (r.step >= GAPS.length) { delete state.review[qid]; state.cleared[qid] = Date.now(); } else { r.due = Date.now() + GAPS[r.step] * DAY; r.step++; } }
  act();
}
export const due = () => Object.keys(state.review).filter(q => state.review[q].due <= Date.now());

export const exportData = () => JSON.stringify(state);
function replace(d) { for (const k of Object.keys(state)) delete state[k]; Object.assign(state, upgrade(d)); save(); }
export function importData(text) { const d = JSON.parse(text); if (!valid(d)) throw Error('bad'); replace(d); }
export function reset() { const { theme, flat, speed, sound, size } = state; replace({ ...fresh(), theme, flat, speed, sound, size, wiped: Date.now() }); }
/** دمج نسخة جهاز آخر: الإنجاز لا يضيع أبدًا، والكود والملاحظات من الأحدث. والمسح يصل إلى كل الأجهزة. */
export function merge(d) {
  if (!valid(d)) return; d = upgrade(d); if (d.wiped < state.wiped) return;
  if (d.wiped > state.wiped) { const { theme, flat, speed, sound, size } = state; for (const k of Object.keys(state)) delete state[k]; Object.assign(state, fresh(), { theme, flat, speed, sound, size, wiped: d.wiped }); }
  for (const [id, r] of Object.entries(d.lessons)) {
    const l = lesson(id), newer = (r.m || 0) > (l.m || 0); if (r.done) l.done = true; if (r.quiz) l.quiz = true; if (r.at) l.at ||= r.at; l.step ||= r.step; l.seen = { ...r.seen, ...l.seen }; Object.assign(l.t, r.t);
    l.c = newer ? { ...l.c, ...r.c } : { ...r.c, ...l.c }; l.note = (newer ? r.note ?? l.note : l.note ?? r.note) || ''; l.m = Math.max(l.m || 0, r.m || 0);
  }
  for (const [q, at] of Object.entries(d.cleared)) { state.cleared[q] = Math.max(state.cleared[q] || 0, at); if (state.review[q]?.due <= at) delete state.review[q]; }
  for (const [q, r] of Object.entries(d.review)) if (!state.review[q] && !(state.cleared[q] >= r.due)) state.review[q] = r;
  for (const [k, n] of Object.entries(d.days)) state.days[k] = Math.max(state.days[k] || 0, n);
  const seen = new Set(state.exams.map(e => e.at)); state.exams = [...state.exams, ...d.exams.filter(e => e && !seen.has(e.at))].sort((a, b) => a.at - b.at).slice(-30);
  state.play = { ...d.play, ...state.play }; state.badges = { ...d.badges, ...state.badges }; state.name ||= d.name; state.plan ||= d.plan; state.last ||= d.last;
}

/* نقل التقدّم برابط: مضغوط، بلا أكواد ولا ملاحظات حتى يتسع في رمز QR */
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export const pack = async o => btoa(String.fromCharCode(...await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unpack = async s => JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))));
export const transfer = () => pack({ k: 1, n: state.name, l: Object.entries(state.lessons).filter(([, l]) => l.done || l.quiz || Object.keys(l.t || {}).length).map(([i, l]) => [i, (l.done ? 1 : 0) + (l.quiz ? 2 : 0), Object.keys(l.t || {}).join('')]), r: Object.entries(state.review).map(([q, r]) => [q, r.step, Math.round(r.due / 36e5)]), d: Object.entries(state.days).slice(-60), e: state.exams.slice(-8) });
/** يدمج ولا يمسح: ما أنجزته على أي جهاز يبقى. */
export async function receive(s) {
  const d = await unpack(s); if (d.k !== 1 || !Array.isArray(d.l)) throw Error('bad');
  for (const [i, f, ts] of d.l) { const l = lesson(i); if (f & 1) l.done = true; if (f & 2) l.quiz = true; for (const n of String(ts)) l.t[n] = 1; }
  for (const [q, step, h] of d.r || []) state.review[q] ||= { step: +step, due: h * 36e5 };
  for (const [k, n] of d.d || []) state.days[k] = Math.max(state.days[k] || 0, +n || 0);
  const seen = new Set(state.exams.map(e => e.at)); for (const e of d.e || []) if (e && !seen.has(e.at)) state.exams.push(e); state.exams.sort((a, b) => a.at - b.at);
  state.name ||= String(d.n || '').slice(0, 60); save();
}
