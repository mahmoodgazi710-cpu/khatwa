// تشغيل C وC++ وJava: مترجم حقيقي ينزل مرة واحدة ثم يعمل بلا إنترنت، والبرنامج يعمل في عامل منفصل بحد زمني.
import { t } from '../lang.js';
const VENDOR = new URL('../../vendor/', import.meta.url), LIMIT = 8000;
/** حجم التنزيل الأول بالميغابايت، والملف الذي يدل على أنه محفوظ. يطبعه tools/compilers.py */
export const SIZE = { c: 25, cpp: 37, java: 4.4 }, FIRST = { c: 'clang/llvm.core.wasm.gz', cpp: 'clang/all.pch.gz', java: 'java/compiler.wasm.gz' };
export const NATIVE = { java: 'Java', cpp: 'C++\u200e', c: 'C' };
let gcOk; const gc = () => gcOk ??= WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 3, 1, 95, 0]));
export const canRun = lang => typeof DecompressionStream === 'function' && (lang !== 'java' || gc());
export const saved = async lang => { try { return !!box[lang]?.up || !!await caches.match(new URL(FIRST[lang], VENDOR).href); } catch { return false; } };

const box = {}; let seq = 0;
function boot(lang) {
  const w = new Worker(new URL(`./build-worker.js?for=${lang}`, import.meta.url), { type: 'module' }), me = { w, calls: new Map(), got: 0, watch: new Set() };
  me.ready = new Promise((ok, no) => {
    const die = m => { w.terminate(); if (box[lang] === me) delete box[lang]; const e = Error(m); no(e); me.calls.forEach(c => c.no(e)); };
    w.onmessage = ({ data }) => {
      if (data.got) { me.got = data.got; me.watch.forEach(f => f()); return; }
      if (data.ready) { me.up = true; return ok(); } if (data.id === undefined) return die(data.fatal);
      const c = me.calls.get(data.id); me.calls.delete(data.id); if (data.fatal) { c?.no(Error(data.fatal)); die(data.fatal); } else c?.ok(data);
    };
    w.onerror = e => { e.preventDefault(); die(e.message || 'worker'); };
  });
  me.ready.catch(() => {}); return me;
}

/** يشغّل البرنامج مرة. onState: ('get', النسبة) ثم 'build' ثم 'run'. الناتج: { out, error?, note?, code } */
export async function runNative(lang, code, stdin = '', onState = () => {}) {
  if (stdin && !stdin.endsWith('\n')) stdin += '\n'; const miss = lang === 'cpp' && forgot(code); if (miss) return { out: '', error: miss };
  const me = box[lang] ||= boot(lang), key = lang === 'java' ? stdin + '\u0000' + code : code; let made = me.last?.key === key && me.last;
  if (!made) {
    if (!me.up) { const tell = () => onState('get', Math.min(1, me.got / SIZE[lang] / 1e6)); me.watch.add(tell); tell(); try { await me.ready; } finally { me.watch.delete(tell); } }
    onState('build', 1); const id = ++seq; made = me.last = { key, ...await new Promise((ok, no) => { me.calls.set(id, { ok, no }); me.w.postMessage({ id, code, stdin }); }) };
  }
  if (!made.wasm) return { out: '', error: explain(made.notes || '', lang) };
  onState('run', 1);
  const r = await new Promise((ok, no) => {
    const w = new Worker(new URL('./exec-worker.js', import.meta.url), { type: 'module' }); let out = '';
    const end = v => { clearTimeout(timer); w.terminate(); ok(v); }, stop = ms => setTimeout(() => end({ out, end: { timeout: true } }), ms); let timer = stop(40000);
    w.onmessage = ({ data }) => { if (data.go) { clearTimeout(timer); timer = stop(LIMIT); return; } out = data.out; // الوقت يُحسب من بداية البرنامج نفسه، لا من تجهيزه على جهاز بطيء
      if (data.end) end(data); }; w.onerror = e => { e.preventDefault(); clearTimeout(timer); w.terminate(); no(Error(e.message || 'worker')); };
    w.postMessage({ wasm: made.wasm, runtime: lang === 'java' ? new URL('java/runtime.js', VENDOR).href : '', stdin });
  });
  const warn = [...(made.notes || '').matchAll(/^\S+?:(\d+):(?:\d+:)? warning: (.*?)(?: \[-W.*)?$/gm)].slice(0, 2).map(m => `${t('السطر', 'Line')} ${m[1]}: ${m[2]}`).join('\n');
  return { ...ending(r, lang), warn };
}

/* ——— الأخطاء بلغة بسيطة ——— */
const HEADERS = [['iostream', /\b(?:cout|cin|cerr|endl)\b/], ['vector', /\bvector\s*</], ['map', /(?<!unordered_)\b(?:map|multimap)\s*</], ['unordered_map', /\bunordered_map\s*</], ['set', /(?<!unordered_)\b(?:set|multiset)\s*</], ['unordered_set', /\bunordered_set\s*</], ['queue', /\b(?:queue|priority_queue)\s*</], ['stack', /\bstack\s*</], ['algorithm', /\b(?:sort|reverse|max_element|min_element|count_if|find_if|binary_search|lower_bound|next_permutation)\s*\(/], ['numeric', /\b(?:accumulate|iota)\s*\(/], ['memory', /\b(?:unique_ptr|shared_ptr|make_unique|make_shared)\b/], ['iomanip', /\b(?:setw|setprecision|setfill)\s*\(/], ['sstream', /\b(?:stringstream|istringstream|ostringstream)\b/], ['cmath', /\b(?:sqrt|pow|floor|ceil)\s*\(/]];
/** ترويساتنا المجهّزة تخفي نسيان include، والمترجم عند الطالب لن يسامح. فننبّه هنا. */
function forgot(code) {
  const bare = code.replace(/\/\*[^]*?\*\/|\/\/.*|"(?:[^"\\\n]|\\.)*"/g, m => m.replace(/[^\n]/g, ' ')); if (/<bits\/stdc\+\+\.h>/.test(bare)) return;
  for (const [h, use] of HEADERS) { const m = bare.match(use), name = m?.[0].match(/\w+/)[0]; if (!m || RegExp(`#\\s*include\\s*<${h}>`).test(bare) || RegExp(`\\b(?:class|struct|void|int|bool|double|auto|T)\\s+${name}\\b`).test(bare)) continue;
    const line = bare.slice(0, m.index).split('\n').length; return { where: t(`السطر ${line}`, `Line ${line}`), type: '', help: t(`استخدمت ${name} بلا مكتبته. أضف هذا السطر في أول الملف:`, `You used ${name} without its library. Add this line at the top of the file:`), msg: `#include <${h}>` }; }
}
const SAY = [
  [/expected ';'|';' expected/, t('ناقص ; في آخر هذا السطر أو الذي قبله.', 'A ; is missing at the end of this line or the one before it.')],
  [/reached end of file|expected '}'|'}' expected/, t('قوس } ناقص. كل { يحتاج } يغلقه.', 'A } is missing. Every { needs a } to close it.')],
  [/expected '\)'|'\)' expected|'\(' expected/, t('قوس دائري ناقص.', 'A round bracket is missing.')],
  [/exceptions disabled/, t('try وthrow في C++ غير متوفرة هنا. جرّب الكود على جهازك.', 'try and throw in C++ are not available here. Try this code on your computer.')],
  [/no main method|undefined symbol: (?:main|__main_void)/, t('لا يوجد main. البرنامج يبدأ منها.', 'There is no main. The program starts there.')],
  [/file not found|package .* does not exist/, t('هذه المكتبة غير متوفرة هنا.', 'This library is not available here.')],
  [/undeclared|cannot find symbol|unknown type name|no member named|has not been declared/, t('اسم غير معروف. راجع الإملاء، أو عرّفه قبل استخدامه، أو أضف المكتبة في الأعلى.', 'Unknown name. Check the spelling, define it before you use it, or add its library at the top.')],
  [/missing return|non-void function/, t('الدالة تعد بإرجاع قيمة، لكنها قد تنتهي بلا return.', 'The function promises a value but may end without return.')],
  [/might not have been initialized|uninitialized/, t('المتغير بلا قيمة. أعطه قيمة أولًا.', 'The variable has no value yet. Give it one first.')],
  [/unreported exception/, t('هذا السطر قد يرمي استثناءً. ضعه داخل try أو أضف throws.', 'This line may throw an exception. Put it inside try, or add throws.')],
  [/private access|is a private member/, t('هذا العضو private، فلا يُستخدم من خارج الصنف.', 'This member is private, so it cannot be used from outside the class.')],
  [/final|const/, t('تحاول تغيير قيمة ثابتة.', 'You are changing a value that is fixed.')],
  [/incompatible|cannot be converted|no viable|cannot initialize|no matching|cannot be applied|invalid operands|bad operand/, t('نوع القيمة لا يناسب هذا المكان.', 'The type of the value does not fit here.')],
];
function explain(notes, lang) {
  const list = [...notes.matchAll(/^(?:\S+?:(\d+):(?:\d+:)? )?(?:\S+: )?(?:fatal )?error: (.*(?:\n[ \t]+.*)*)/gm)], first = list[0], text = first?.[2] || notes.trim();
  return { where: first?.[1] ? t(`السطر ${first[1]}`, `Line ${first[1]}`) : '', type: '', help: SAY.find(s => s[0].test(text))?.[1] || t('المترجم لم يفهم هذا السطر. الرسالة الأصلية تصف السبب.', 'The compiler did not understand this line. The original message describes the cause.'), msg: text.replace(/ \[-W.*?\]/g, '').replace(/KhatwaRun\.in/g, 'System.in') };
}
const FAULT = {
  ArrayIndexOutOfBoundsException: t('مكان خارج المصفوفة. آخر مكان هو length - 1.', 'A position outside the array. The last one is length - 1.'), IndexOutOfBoundsException: t('مكان خارج القائمة. آخر مكان هو size() - 1.', 'A position outside the list. The last one is size() - 1.'), StringIndexOutOfBoundsException: t('مكان خارج النص.', 'A position outside the string.'),
  NullPointerException: t('استخدمت كائنًا قيمته null.', 'You used an object that is null.'), ArithmeticException: t('قسمة على صفر.', 'Division by zero.'), NumberFormatException: t('هذا النص ليس رقمًا.', 'This text is not a number.'), InputMismatchException: t('الإدخال ليس من النوع المطلوب.', 'The input is not of the expected type.'), NoSuchElementException: t('لا توجد قيمة أخرى. إذا كان البرنامج يقرأ إدخالًا فأضف سطرًا.', 'There is no other value. If the program reads input, add a line.'), ClassCastException: t('تحويل إلى نوع لا يناسب الكائن.', 'A cast to a type the object does not have.'), StackOverflowError: t('استدعاء ذاتي لا يتوقف. راجع الحالة الأساسية.', 'The recursion never stops. Check the base case.'), ConcurrentModificationException: t('غيّرت القائمة أثناء المرور عليها.', 'The list was changed while looping over it.'),
};
function ending({ out, end, cut }, lang) {
  if (end.timeout) { const e = Error('timeout'); e.timeout = true; e.out = out; throw e; }
  if (cut) out += '\n…'; const x = out.match(/\u0001([\w.$]+)\u0001([^]*)$/);
  if (x) { const type = x[1].split('.').pop(); return { out: out.slice(0, x.index), error: { where: '', type, help: FAULT[type] || t('رمى البرنامج استثناءً ولم يمسكه أحد.', 'The program threw an exception that nothing caught.'), msg: x[2] || x[1] } }; }
  if (!end.error) return { out, code: end.code };
  const thrown = out.match(/(\w+) was thrown in -fno-exceptions mode(?: with message "(.*?)")?/); if (thrown) out = out.slice(0, thrown.index);
  const m = end.error.msg, deep = /call stack|stack size/i.test(m) || end.error.name === 'RangeError';
  return { out, error: { where: '', type: thrown?.[1] || t('توقف البرنامج', 'The program stopped'), help: deep ? FAULT.StackOverflowError : thrown ? t('طلبت شيئًا غير موجود، مثل مكان خارج vector.', 'You asked for something that is not there, such as a position outside a vector.') : /divide by zero/.test(m) ? FAULT.ArithmeticException : /unreachable|out of bounds/.test(m) ? t('السبب غالبًا: مؤشر NULL، أو مكان خارج المصفوفة، أو قسمة على صفر.', 'Usually this is a NULL pointer, a position outside an array, or a division by zero.') : t('حدث خطأ أثناء التشغيل.', 'Something went wrong while running.'), msg: thrown?.[2] || m } };
}
