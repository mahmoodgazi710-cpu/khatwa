// يترجم C وC++ وJava إلى WebAssembly داخل المتصفح. يبقى حيًا بين مرة وأخرى لأن تجهيزه هو الجزء البطيء.
const lang = new URL(location.href).searchParams.get('for'), base = new URL(`../../vendor/${lang === 'java' ? 'java' : 'clang'}/`, import.meta.url);
const real = self.fetch.bind(self); let got = 0, last = 0;
/** الملفات الكبيرة محفوظة مضغوطة: نفكّها أثناء التنزيل ونخبر الصفحة كم وصل. */
async function open(name) {
  const r = await real(new URL(name + '.gz', base)); if (!r.ok) throw Error('download ' + r.status);
  const count = new TransformStream({ transform(c, out) { got += c.length; if (performance.now() - last > 80) { last = performance.now(); postMessage({ got }); } out.enqueue(c); } });
  return new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip')), { headers: { 'content-type': name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' } });
}
const file = u => { u = new URL(u.url || u, base); return u.href.startsWith(base.href) && /\.(wasm|tar|bin)$/.test(u.pathname) ? u.pathname.split('/').pop() : ''; };
self.fetch = (u, o) => { const f = file(u); return f ? open(f) : real(u, o); };

/* ترويسات C++ مترجمة مسبقًا: بدونها يأخذ كل تشغيل ثلاث ثوانٍ أو أكثر. tools/compilers.py يولّدها بالخيارات نفسها. */
const HEAD = ['iostream', 'iomanip', 'sstream', 'string', 'vector', 'map', 'set', 'unordered_map', 'unordered_set', 'queue', 'stack', 'algorithm', 'numeric', 'functional', 'memory', 'optional', 'cmath', 'climits'].map(h => `#include <${h}>\n`).join('');
const CPP = ['-std=c++20', '-fno-exceptions', '-O0', '-fsanitize=null,bounds,integer-divide-by-zero', '-fsanitize-trap=all'], C = ['-std=c17', '-O0', '-fsanitize=null,bounds,integer-divide-by-zero', '-fsanitize-trap=all'];
async function clang() {
  const cpp = lang === 'cpp', src = cpp ? 'main.cpp' : 'main.c', making = new URL(location.href).searchParams.has('head');
  const [{ commands }, pch] = await Promise.all([import(new URL('bundle.js', base)), cpp && !making && open('all.pch').then(async r => new Uint8Array(await r.arrayBuffer()))]);
  const call = async (args, files) => {
    let say = ''; const text = new TextDecoder();
    try { return { files: await commands[cpp ? 'clang++' : 'clang'](args, files, { stdout: null, stderr: b => { if (b) say += text.decode(b, { stream: true }); } }), notes: say }; } catch (e) { if (e.code === undefined && !say) throw e; return { notes: say || e.message }; }
  };
  if (making) return async () => { const r = await call(['-x', 'c++-header', 'all.h', '-o', 'all.pch', ...CPP], { 'all.h': HEAD }); return { wasm: r.files?.['all.pch'], notes: r.notes }; };
  const compile = async code => {
    const r = await call([src, '-o', 'app', ...(cpp ? [...CPP, '-I.', '-include-pch', 'all.pch'] : [...C, '-lm']), '-Wall', '-Wno-unused', '-fno-caret-diagnostics', '-fno-color-diagnostics', '-Wl,-z,stack-size=1048576'], { [src]: code, ...(cpp && { 'all.h': HEAD, 'all.pch': pch, bits: { 'stdc++.h': HEAD } }) });
    return { wasm: r.files?.app, notes: r.notes };
  };
  await compile(cpp ? 'int main(){ std::cout << 1; }' : '#include <stdio.h>\nint main(void){ printf("1"); return 0; }'); return compile;
}
/* مكتبة TeaVM بلا Scanner، فنضيف واحدًا صغيرًا. والغلاف يجهّز الإدخال ويطبع الاستثناءات كما تفعل Java الحقيقية. */
const SCANNER = `import java.util.NoSuchElementException;
public class Scanner implements AutoCloseable, java.util.Iterator<String> {
  private final java.io.InputStream in; private String text; private int at;
  public Scanner(java.io.InputStream in) { this.in = in; }
  public Scanner(String s) { in = null; text = s; }
  private void load() { if (text != null) return; java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream(); try { int c; while ((c = in.read()) >= 0) b.write(c); } catch (java.io.IOException e) { } text = new String(b.toByteArray(), java.nio.charset.StandardCharsets.UTF_8); }
  private int skip() { load(); int i = at; while (i < text.length() && Character.isWhitespace(text.charAt(i))) i++; return i; }
  private String peek() { int i = skip(), j = i; while (j < text.length() && !Character.isWhitespace(text.charAt(j))) j++; return i == j ? null : text.substring(i, j); }
  public boolean hasNext() { return peek() != null; }
  public String next() { String s = peek(); if (s == null) throw new NoSuchElementException(); at = skip() + s.length(); return s; }
  public boolean hasNextLine() { load(); return at < text.length(); }
  public String nextLine() { load(); if (at >= text.length()) throw new NoSuchElementException("No line found"); int e = text.indexOf('\\n', at); if (e < 0) e = text.length(); String s = text.substring(at, e); at = Math.min(e + 1, text.length()); return s.endsWith("\\r") ? s.substring(0, s.length() - 1) : s; }
  private interface Read<T> { T of(String s); }
  private <T> T as(Read<T> f) { String s = peek(); if (s == null) throw new NoSuchElementException(); T v; try { v = f.of(s); } catch (NumberFormatException e) { throw new InputMismatchException("For input string: \\"" + s + "\\""); } next(); return v; }
  private boolean can(Read<?> f) { String s = peek(); if (s == null) return false; try { f.of(s); return true; } catch (NumberFormatException e) { return false; } }
  public int nextInt() { return as(Integer::parseInt); } public long nextLong() { return as(Long::parseLong); } public double nextDouble() { return as(Double::parseDouble); }
  public boolean nextBoolean() { return Boolean.parseBoolean(next()); }
  public boolean hasNextInt() { return can(Integer::parseInt); } public boolean hasNextLong() { return can(Long::parseLong); } public boolean hasNextDouble() { return can(Double::parseDouble); }
  public void remove() { throw new UnsupportedOperationException(); }
  public void close() { }
}
class InputMismatchException extends NoSuchElementException { InputMismatchException(String s) { super(s); } }`;
const wrap = (main, stdin) => `public class KhatwaRun { public static java.io.InputStream in; public static void main(String[] args) {
  int[] raw = {${[...new TextEncoder().encode(stdin)].join(',')}}; byte[] b = new byte[raw.length]; for (int i = 0; i < b.length; i++) b[i] = (byte) raw[i];
  in = new java.io.ByteArrayInputStream(b);
  try { ${main}.main(args); } catch (Throwable e) { System.out.flush(); System.err.print("\\u0001" + e.getClass().getName() + "\\u0001" + (e.getMessage() == null ? "" : e.getMessage())); }
} }`;
/** اسم الصنف الخارجي الذي يحوي main. */
function owner(code, kind) {
  code = code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""'); let depth = 0, top = '';
  for (const m of code.matchAll(RegExp('[{}]|\\bvoid\\s+main\\s*\\(|\\b' + kind, 'g'))) { if (m[0] === '{') depth++; else if (m[0] === '}') depth--; else if (m[1]) { if (!depth) top = m[1]; } else if (depth === 1) return top; }
}
async function java() {
  const { load } = await import(new URL('runtime.js', base));
  const bytes = async n => new Int8Array(await (await open(n)).arrayBuffer());
  const [app, sdk, lib] = await Promise.all([load(await bytes('compiler.wasm')), bytes('compile-classlib-teavm.bin'), bytes('runtime-classlib-teavm.bin')]);
  const c = app.exports.createCompiler(); c.setSdk(sdk); c.setTeaVMClasslib(lib); let notes = []; const seen = new Set();
  c.onDiagnostic(d => { if (d.severity === 'other') return; const s = `${d.fileName || 'Main.java'}:${d.lineNumber}: ${d.severity}: ${d.message}`; if (!seen.has(s)) { seen.add(s); notes.push(s); } });
  return async (code, stdin) => {
    notes = []; seen.clear(); c.clearSourceFiles(); c.clearInputClassFiles?.(); c.clearOutputFiles?.();
    const bare = code.replace(/\/\*[^]*?\*\/|\/\/.*/g, ''), kind = '(?:class|interface|enum|record)\\s+(\\w+)', name = bare.match(RegExp('public\\s+(?:(?:final|abstract|sealed)\\s+)*' + kind))?.[1] || bare.match(RegExp(kind))?.[1] || 'Main';
    const pack = bare.match(/^\s*package\s+([\w.]+)\s*;/)?.[1]; if (pack) code = code.replace(/package\s+[\w.]+\s*;/, '');
    code = code.replace(/import\s+java\.util\.(Scanner|InputMismatchException)\s*;/g, '').replace(/"(?:[^"\\\n]|\\.)*"|\bjava\.util\.Scanner\b|\bSystem\.in\b/g, m => m[0] === '"' ? m : m === 'System.in' ? 'KhatwaRun.in' : 'Scanner');
    const main = owner(bare, kind); if (!main) return { notes: `${name}.java:1: error: no main method` };
    c.addSourceFile(name + '.java', code); if (/\bScanner\b/.test(bare)) c.addSourceFile('Scanner.java', SCANNER); c.addSourceFile('KhatwaRun.java', wrap(main, stdin));
    if (!c.compile()) return { notes: notes.join('\n') };
    const ok = await c.generateWebAssembly({ outputName: 'app', mainClass: 'KhatwaRun', strictMode: true, obfuscated: false });
    return ok ? { wasm: new Uint8Array(c.getWebAssemblyOutputFile('app.wasm')), notes: notes.join('\n') } : { notes: notes.join('\n') };
  };
}
const ready = (lang === 'java' ? java : clang)();
ready.then(() => postMessage({ ready: true }), e => postMessage({ fatal: String(e?.message || e) }));
onmessage = async ({ data: { id, code, stdin } }) => { try { postMessage({ id, ...await (await ready)(code, stdin) }); } catch (e) { postMessage({ id, fatal: String(e?.message || e) }); } };
