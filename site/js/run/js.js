// تشغيل JavaScript في عامل معزول، مع حد زمني يوقف الحلقات اللانهائية.
const SRC = `const out = []; const show = v => typeof v === 'string' ? v : v === undefined ? 'undefined' : typeof v === 'function' ? String(v) : (() => { try { return JSON.stringify(v) ?? String(v); } catch { return String(v); } })();
for (const k of ['log', 'info', 'warn', 'error']) console[k] = (...a) => out.push(a.map(show).join(' '));
self.fetch = undefined; self.XMLHttpRequest = undefined; self.WebSocket = undefined; self.importScripts = undefined; self.indexedDB = undefined; self.caches = undefined;
const A = Object.getPrototypeOf(async function () {}).constructor;
const err = e => ({ type: e?.name || 'Error', msg: e?.message || String(e) });
self.onmessage = async ({ data: { code, tests } }) => {
  const rows = []; let error;
  self.addEventListener('unhandledrejection', e => { e.preventDefault(); error ||= err(e.reason); });
  try {
    if (!tests) await new A(code)();
    else { const list = tests.split('\\n').map(t => { const i = t.lastIndexOf(' => '); return [t.slice(0, i), t.slice(i + 4)]; });
      const asks = list.filter(t => t[0] !== 'out');
      const run = await new A(code + '\\n;return [' + asks.map(t => 'async () => [await (' + t[0] + '), (' + t[1] + ')]').join(',') + '];')();
      await new Promise(f => setTimeout(f, 60)); const printed = out.join('\\n'); let k = 0;
      for (const [name, want] of list) {
        if (name === 'out') { const w = want.replace(/\\|/g, '\\n'); rows.push({ name, want: w, got: printed, ok: printed.trimEnd() === w }); continue; }
        try { const [g, w] = await run[k++](); rows.push({ name, want: show(w), got: show(g), ok: JSON.stringify(g) === JSON.stringify(w) && typeof g === typeof w }); } catch (e) { rows.push({ name, want, got: '', ok: false, error: err(e) }); }
      } }
    if (!tests) await new Promise(f => setTimeout(f, 700));
  } catch (e) { error = err(e); }
  self.postMessage({ rows, out: out.join('\\n'), error });
};`;
let link;
export function runJs(code, tests = '', limit = 4000) {
  link ||= URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' }));
  return new Promise((ok, no) => {
    const w = new Worker(link), end = f => v => { clearTimeout(timer); w.terminate(); f(v); };
    const timer = setTimeout(end(() => { const e = Error('timeout'); e.timeout = true; no(e); }), limit);
    w.onmessage = e => end(ok)(e.data); w.onerror = e => { e.preventDefault(); end(ok)({ rows: [], out: '', error: { type: 'SyntaxError', msg: e.message } }); };
    w.postMessage({ code, tests });
  });
}
