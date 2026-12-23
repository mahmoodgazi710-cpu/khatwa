// واجهة تشغيل Python في عامل منفصل، حتى لا تتجمد الصفحة ونستطيع إيقاف الحلقات اللانهائية.
import { t } from '../lang.js';
let worker, ready, calls = new Map(), seq = 0;
const LIMIT = 8000;

function boot() {
  worker = new Worker(new URL('./py-worker.js', import.meta.url), { type: 'module' });
  ready = new Promise((ok, no) => {
    worker.onmessage = ({ data }) => {
      if (data.ready) return ok();
      if (data.id === undefined) { kill(); return no(Error(data.fatal)); }
      const c = calls.get(data.id); calls.delete(data.id); clearTimeout(c?.timer);
      if (c) data.fatal ? c.no(Error(data.fatal)) : c.ok(data.value);
    };
    worker.onerror = e => { kill(); no(Error(e.message || 'worker')); };
  });
}
function kill() { worker?.terminate(); worker = null; }

export function warmUp() { if (!worker) boot(); return ready; }

async function call(fn, ...args) {
  await warmUp();
  const id = ++seq, w = worker;
  return new Promise((ok, no) => {
    const timer = setTimeout(() => { calls.delete(id); if (worker === w) kill(); const e = Error('timeout'); e.timeout = true; no(e); warmUp().catch(() => {}); }, LIMIT);
    calls.set(id, { ok, no, timer }); w.postMessage({ id, fn, args });
  });
}
export const runPy = (code, stdin = '') => call('run', code, stdin);
export const testPy = (code, tests) => call('test', code, tests);
export const tracePy = (code, stdin = '') => call('steps', code, stdin);

const HELP = {
  SyntaxError: t('الكتابة غير صحيحة. راجع الأقواس وعلامات الاقتباس والنقطتين : في آخر if وfor وdef.', 'The syntax is not valid. Check brackets, quotes, and the colon at the end of if, for and def.'),
  IndentationError: t('الإزاحة غير صحيحة. كل قسم داخلي يحتاج 4 مسافات.', 'The indentation is wrong. Every inner block needs 4 spaces.'),
  TabError: t('خلطت بين Tab والمسافات. استخدم المسافات فقط.', 'Tabs and spaces are mixed. Use spaces only.'),
  NameError: t('اسم غير معروف. راجع الإملاء، أو عرّف المتغير قبل استخدامه.', 'Unknown name. Check the spelling, or define the variable before using it.'),
  TypeError: t('نوع غير مناسب للعملية، أو عدد القيم الممررة للدالة غير صحيح.', 'Wrong type for this operation, or the wrong number of values passed to a function.'),
  ValueError: t('القيمة لا تصلح لهذا التحويل، مثل int("abc").', 'This value cannot be converted, like int("abc").'),
  IndexError: t('طلبت مكانًا خارج القائمة. آخر مكان هو len - 1.', 'You asked for a position outside the list. The last one is len - 1.'),
  KeyError: t('المفتاح غير موجود في القاموس. جرّب get.', 'This key is not in the dictionary. Try get.'),
  AttributeError: t('هذا الكائن لا يملك هذه الصفة أو الدالة. هل قيمته None؟', 'This object has no such attribute or method. Is it None?'),
  ZeroDivisionError: t('قسمة على صفر.', 'Division by zero.'),
  RecursionError: t('استدعاء ذاتي لا يتوقف. راجع الحالة الأساسية.', 'The recursion never stops. Check the base case.'),
  EOFError: t('البرنامج طلب إدخالًا أكثر مما كتبت. أضف سطرًا في خانة الإدخال.', 'The program asked for more input than you typed. Add a line to the input box.'),
  ModuleNotFoundError: t('هذه المكتبة غير متوفرة هنا. المكتبات القياسية فقط متوفرة.', 'This library is not available here. Only the standard library is.'),
  UnboundLocalError: t('استخدمت متغيرًا داخل الدالة قبل أن تعطيه قيمة.', 'A variable was used inside the function before it got a value.'),
};
export const explainError = e => ({ where: e.line ? t(`السطر ${e.line}`, `Line ${e.line}`) : '', type: e.type, help: HELP[e.type] || t('اقرأ الرسالة الأصلية، فهي تصف السبب.', 'Read the original message, it describes the cause.'), msg: e.msg });
