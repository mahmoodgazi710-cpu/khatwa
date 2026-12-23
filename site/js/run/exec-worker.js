// يشغّل برنامجًا مترجمًا مرة واحدة في عامل معزول. إذا علق، تُنهي الصفحة هذا العامل وحده ويبقى المترجم جاهزًا.
const MAX = 200000; let out = '';
let told = 0, posts = 0; // لا مؤقتات هنا: حلقة لا تنتهي تحجز العامل، فنرسل ما طُبع أثناء الطباعة نفسها
const say = s => { if (out.length < MAX) out += s; if (posts < 300 && s.includes('\n') || performance.now() - told > 200) { posts++; told = performance.now(); postMessage({ out }); } };
const quiet = () => { for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker']) try { self[k] = undefined; } catch { } };

/** واجهة WASI بأقل ما تحتاجه برامج التعلّم: شاشة وإدخال ووقت وأرقام عشوائية. */
async function wasi(bytes, stdin) {
  let mem; const text = new TextDecoder(), input = new TextEncoder().encode(stdin); let at = 0;
  const v = () => new DataView(mem.buffer), u8 = () => new Uint8Array(mem.buffer), OK = 0, BADF = 8, NOSYS = 52;
  const vec = (p, n) => Array.from({ length: n }, (_, i) => [v().getUint32(p + i * 8, true), v().getUint32(p + i * 8 + 4, true)]);
  const calls = {
    fd_write(fd, p, n, done) { let k = 0; for (const [a, l] of vec(p, n)) { say(text.decode(u8().slice(a, a + l), { stream: true })); k += l; } v().setUint32(done, k, true); return OK; },
    fd_read(fd, p, n, done) { if (fd) return BADF; let k = 0; for (const [a, l] of vec(p, n)) { const s = input.subarray(at, at + l); u8().set(s, a); at += s.length; k += s.length; } v().setUint32(done, k, true); return OK; },
    fd_fdstat_get(fd, p) { if (fd > 2) return BADF; u8().fill(0, p, p + 24); v().setUint8(p, 2); v().setBigUint64(p + 8, fd ? 64n : 2n, true); return OK; },
    fd_close: () => OK, fd_seek: () => 70, fd_prestat_get: () => BADF, fd_prestat_dir_name: () => BADF, sched_yield: () => OK,
    args_sizes_get(a, b) { v().setUint32(a, 1, true); v().setUint32(b, 5, true); return OK; }, args_get(a, b) { v().setUint32(a, b, true); u8().set([109, 97, 105, 110, 0], b); return OK; },
    environ_sizes_get(a, b) { v().setUint32(a, 0, true); v().setUint32(b, 0, true); return OK; }, environ_get: () => OK,
    clock_time_get(id, _, p) { v().setBigUint64(p, BigInt(Math.round((id ? performance.now() : Date.now()) * 1e6)), true); return OK; }, clock_res_get(id, p) { v().setBigUint64(p, 1000000n, true); return OK; },
    random_get(p, n) { for (let i = 0; i < n; i += 65536) crypto.getRandomValues(u8().subarray(p + i, p + Math.min(n, i + 65536))); return OK; },
    poll_oneoff(i, o, n, done) { const till = v().getUint16(i + 8, true) === 0 && Number(v().getBigUint64(i + 24, true)) / 1e6; if (till) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(till, 5000)); u8().fill(0, o, o + 32); v().setBigUint64(o, v().getBigUint64(i, true), true); v().setUint32(done, 1, true); return OK; },
    proc_exit(c) { throw Object.assign(Error('exit'), { exit: c }); },
  };
  const m = await WebAssembly.compile(bytes), imports = {}; for (const { module, name } of WebAssembly.Module.imports(m)) (imports[module] ||= {})[name] = calls[name] || (() => NOSYS);
  const app = await WebAssembly.instantiate(m, imports); mem = app.exports.memory; quiet(); postMessage({ go: true });
  try { app.exports._start(); return { code: 0 }; } catch (e) { if (e.exit !== undefined) return { code: e.exit }; throw e; }
}
async function java(bytes, runtime) {
  const { load } = await import(runtime);
  const app = await load(new Int8Array(bytes), { installImports(o) { const c = o.teavmConsole; c.putcharStdout = c.putcharStderr = n => say(String.fromCharCode(n)); } });
  quiet(); postMessage({ go: true }); await app.exports.main([]); return { code: 0 };
}
onmessage = async ({ data: { wasm, runtime, stdin } }) => {
  let end; try { end = await (runtime ? java(wasm, runtime) : wasi(wasm, stdin)); } catch (e) { end = { error: { name: e?.name || 'Error', msg: String(e?.message || e), stack: String(e?.stack || '') } }; }
  postMessage({ out, end, cut: out.length >= MAX });
};
