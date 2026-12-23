import arrays from './arrays.js';
import structures from './structures.js';
import graphs from './graphs.js';
import extraDsa from './extra-dsa.js';
import extraLang from './extra-lang.js';
import { t as tr } from '../lang.js';
import { item, text } from './scene.js';

export const VIZ = { ...arrays, ...structures, ...graphs, ...extraDsa, ...extraLang };
for (const [id, v] of Object.entries(VIZ)) v.id = id;

// اسم المجموعة في العرض ← عنوانها
export const GROUPS = {
  search: tr('أساسيات وبحث', 'Basics and searching'), sort: tr('الترتيب', 'Sorting'), tech: tr('تقنيات الحل', 'Problem-solving techniques'),
  struct: tr('هياكل خطية', 'Linear structures'), tree: tr('الأشجار', 'Trees'), graph: tr('الرسوم البيانية', 'Graphs'), dp: tr('البرمجة الديناميكية', 'Dynamic programming'),
  concept: tr('مفاهيم ولغات', 'Concepts and languages'), data: tr('SQL وGit', 'SQL and Git'),
};

/** يحوّل ما كتبه المستخدم إلى قيم صالحة، أو يرجع رسالة خطأ. */
export function readParams(viz, raw = {}) {
  const out = {};
  for (const p of viz.params) {
    const v = raw[p.key] ?? p.def;
    if (p.type === 'nums') {
      const list = String(v).split(/[\s,،]+/).filter(Boolean).map(Number), max = p.max || 9;
      if (!list.length || list.some(n => !Number.isInteger(n) || n < 0 || n > 99)) return { error: tr(`«${p.label}»: اكتب أعدادًا صحيحة من 0 إلى 99 بينها فواصل.`, `“${p.label}”: enter whole numbers from 0 to 99, separated by commas.`) };
      if (list.length > max) return { error: tr(`«${p.label}»: الحد الأقصى ${max} قيم حتى يبقى العرض واضحًا.`, `“${p.label}”: use at most ${max} values, so the picture stays clear.`) };
      out[p.key] = list;
    } else if (p.type === 'num') {
      const n = Number(v); if (String(v).trim() === '' || !Number.isInteger(n) || n < 0 || n > 200) return { error: tr(`«${p.label}»: اكتب عددًا صحيحًا.`, `“${p.label}”: enter a whole number from 0 to 200.`) }; out[p.key] = n;
    } else if (p.type === 'node') {
      const k = String(v).trim().toUpperCase(); if (!/^[A-F]$/.test(k)) return { error: tr(`«${p.label}»: اكتب حرفًا من A إلى F.`, `“${p.label}”: enter a letter from A to F.`) }; out[p.key] = k;
    } else if (p.type === 'bool') out[p.key] = v === true || v === 'true';
    else { if (!String(v).trim()) return { error: tr(`«${p.label}» فارغ.`, `“${p.label}” is empty.`) }; out[p.key] = String(v).trim(); }
  }
  return { value: out };
}

export const framesOf = (viz, raw) => { const r = readParams(viz, raw); return r.error ? r : { frames: [...viz.make(r.value)] }; };

/** يحوّل تتبّع Python (tracer.py) إلى إطارات: صف لكل متغير. */
export function traceFrames(steps, code) {
  const rows = code.split('\n'), W = s => Math.max(0.95, String(s).length * 0.34 + 0.45);
  let before = {};
  return steps.map((s, i) => {
    const items = [], now = {}; let y = 0;
    s.scopes.forEach(([fn, vars], level) => {
      const names = Object.keys(vars); const top = level === s.scopes.length - 1;
      if (fn !== '<module>') { items.push(text('fn' + level, 0.4 + level * 0.5, y, fn + '()', { w: Math.max(2, fn.length * 0.42 + 1), tone: 'pivot' })); y -= 1; }
      for (const n of names) {
        const v = vars[n], id = level + n, x0 = level * 0.5; now[id] = JSON.stringify(v);
        const hot = now[id] !== before[id], base = top || fn === '<module>' ? 'idle' : 'dim';
        const wide = Math.max(1.6, n.length * 0.36 + 0.3);
        items.push(text('n' + id, x0, y, n, { w: wide, h: 0.62 }));
        let x = x0 + Math.max(1.5, wide / 2 + 0.5);
        const put = (k, label, tone, more = {}) => { const w = W(label); items.push(item(id + k, x + w / 2, y, { w, h: 0.85, d: 0.7, label, tone, ...more })); x += w + 0.08; };
        if (v.t === 'list') { if (!v.v.length) put('e', '[ ]', 'dim'); v.v.forEach((e, k) => { const was = before[id] && JSON.parse(before[id]).v; put(k, e, was && was[k] !== e || !before[id] ? 'active' : base); }); }
        else if (v.t === 'dict' || v.t === 'obj') { if (v.t === 'obj') put('c', v.c, 'pivot'); if (!v.v.length && v.t === 'dict') put('e', '{ }', 'dim'); v.v.forEach(([k, e]) => { const was = before[id] && JSON.parse(before[id]).v; const old = Array.isArray(was) && was.find(q => q[0] === k); put('k' + k, `${k}: ${e}`, !old || old[1] !== e ? 'active' : base); }); }
        else put('v', v.t === 'str' ? `"${v.v}"` : v.v, hot ? 'active' : base);
        y -= 1.12;
      }
    });
    before = now;
    if (!items.length) items.push(text('empty', 0, 0, tr('لا توجد متغيرات بعد', 'No variables yet'), { w: 5, tone: 'dim' }));
    const src = (rows[s.line - 1] || '').trim();
    const say = s.error && s.error !== 'limit' ? tr(`توقف البرنامج: ${s.error}`, `The program stopped: ${s.error}`) : s.error === 'limit' ? tr('توقف التتبّع هنا لأن الخطوات كثيرة.', 'Tracing stops here because there are too many steps.') : !s.line ? tr('انتهى البرنامج.', 'The program has finished.') : s.ret !== undefined ? tr(`الدالة ترجع ${s.ret}`, `The function returns ${s.ret}`) : explain(src);
    return { items, links: [], line: s.line, say, out: s.out };
  });
}

/** جملة قصيرة تصف نوع السطر الذي سيُنفذ الآن. */
function explain(src) {
  const t = [
    [/^(from|import) /, tr('الآن: استيراد كود جاهز.', 'Now: import code that is already written.')], [/^def (\w+)/, m => tr(`الآن: تعريف الدالة ${m[1]}. لا تعمل حتى نستدعيها.`, `Now: define the function ${m[1]}. It does not run until we call it.`)], [/^class (\w+)/, m => tr(`الآن: تعريف الكلاس ${m[1]}.`, `Now: define the class ${m[1]}.`)],
    [/^if (.+):/, m => tr(`الآن: هل ${m[1]} ؟`, `Now: is ${m[1]} true?`)], [/^elif (.+):/, m => tr(`الشرط السابق فشل. الآن: هل ${m[1]} ؟`, `The previous condition was false. Now: is ${m[1]} true?`)], [/^for (\w+) in/, m => tr(`الآن: خذ القيمة التالية وضعها في ${m[1]}، أو اخرج إذا انتهت القيم.`, `Now: put the next value in ${m[1]}, or leave the loop if there are none left.`)],
    [/^while (.+):/, m => tr(`الآن: ما دام ${m[1]}، كرر.`, `Now: as long as ${m[1]} is true, repeat.`)], [/^return ?(.*)/, m => tr(`الآن: احسب ${m[1] || 'None'} وأرجعه.`, `Now: work out ${m[1] || 'None'} and return it.`)], [/^print/, tr('الآن: اطبع على الشاشة.', 'Now: print to the screen.')], [/^try/, tr('الآن: جرّب الأسطر التالية.', 'Now: try the lines below.')], [/^except/, tr('حدث خطأ، فننتقل إلى البديل.', 'An error happened, so we jump to the fallback.')], [/^with open/, tr('الآن: افتح الملف، وسيُغلق تلقائيًا بعد القسم.', 'Now: open the file. It closes by itself after this block.')], [/^@/, tr('الآن: تعريف دالة تُقرأ كصفة.', 'Now: define a method that is read like an attribute.')],
    [/^([\w.\[\]]+) *[+\-*/]= /, m => tr(`الآن: عدّل ${m[1]}.`, `Now: update ${m[1]}.`)], [/^([\w.\[\]", ]+?) = /, m => tr(`الآن: احسب الطرف الأيمن وخزّنه في ${m[1]}.`, `Now: work out the right-hand side and store it in ${m[1]}.`)], [/\.append\(/, tr('الآن: أضف إلى آخر القائمة.', 'Now: add to the end of the list.')], [/^[\w.]+\(.*\)$/, tr('الآن: استدعاء دالة.', 'Now: call a function.')],
  ];
  for (const [re, s] of t) { const m = src.match(re); if (m) return typeof s === 'string' ? s : s(m); }
  return tr('الآن: تنفيذ السطر المظلّل.', 'Now: run the highlighted line.');
}
