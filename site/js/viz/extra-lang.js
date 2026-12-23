// عروض أدوات Python المتقدمة، واللغات الأخرى، وتعديل الجداول، والمستودع البعيد.
import { item, ball, text as plain, link } from './scene.js';
import { t } from '../lang.js';

/** نص حر بحجم مقروء، وعرضه يناسب طوله */
const text = (id, x, y, label, o = {}) => plain(id, x, y, label, { ...o, h: 0.95, w: Math.max(o.w || 0, String(label).length * 0.33 + 0.2) });
const box = (id, x, y, w, label, tone = 'idle', o = {}) => item(id, x, y, { w, h: 0.85, d: 0.6, label, tone, ...o });
/** خلفية تحيط بمنطقة، وعنوانها أعلاها */
const zone = (id, x, y, w, h, cap, tone = 'dim', o = {}) => item(id, x, y, { w, h, d: 0.2, z: -0.42, label: '', cap, tone, ...o });
/** أرضية تحمل ما فوقها، واسمها تحتها. لا تغطي الأسهم مثل zone */
const floor = (id, x, y, w, sub) => item(id, x, y, { w, h: 0.16, d: 2, label: '', sub, tone: 'dim' });
/** سطور ما طُبع على الشاشة */
const printed = (list, x, y, w = 1.8, hot = true) => [text('ot', x, y, t('الشاشة', 'Screen')), ...list.map((s, i) => box('o' + i, x + 1.4 + w / 2 + i * (w + 0.15), y, w, s, hot && i === list.length - 1 ? 'active' : 'done'))];

export default {
  comprehension: {
    title: t('خط إنتاج التعبير البنائي', 'A comprehension as a factory line'), group: 'concept', lesson: 'comprehensions',
    params: [{ key: 'nums', label: t('الأعداد', 'Numbers'), type: 'nums', def: '3, 8, 5, 12, 7, 10', max: 8 }],
    *make({ nums }) {
      const X = i => 1 + i * 1.15, out = [];
      const view = (k, spot, gate, turn, bad) => ({
        items: [text('tn', -1.6, 4.6, 'nums'), text('td', -1.6, 0, 'doubled'),
          box('gate', 2.1, 2.3, 3.6, 'n % 2 == 0 ?', gate || 'dim', { h: 1.1 }), box('turn', 7.1, 2.3, 2.6, 'n * 2', turn || 'dim', { h: 1.1 }),
          // الأصل يبقى مكانه: الذي يتحرك نسخة منه
          ...nums.map((n, i) => item('n' + i, X(i), 4.6, { label: n, tone: i === k ? 'active' : i < k || k === undefined ? 'dim' : 'idle' })),
          ...out.map((o, i) => item('m' + o.i, X(i), 0, { label: o.v, tone: 'done' })),
          ...(spot ? [item('m' + k, spot === 1 ? -0.7 : 9.4, 2.3, { label: spot === 1 ? nums[k] : nums[k] * 2, tone: bad ? 'compare' : 'active', from: { x: X(k), y: 4.6 } })] : [])],
        links: [link('gate', 'turn', { arrow: true, tone: turn })], vars: k >= 0 && k < nums.length ? `n = ${nums[k]}` : undefined,
      });
      yield { ...view(-1), at: 'nums = [', say: t('القيم تنتظر في الأعلى، والقائمة الجديدة في الأسفل فارغة.', 'The values wait at the top, and the new list at the bottom is empty.') };
      for (let i = 0; i < nums.length; i++) {
        const n = nums[i], ok = n % 2 === 0;
        yield { ...view(i, 1, ok ? 'done' : 'compare', undefined, !ok), at: 'if n % 2 == 0', say: ok ? t(`${n} زوجي، فيمر من الشرط.`, `${n} is even, so it passes the condition.`) : t(`${n} فردي، فيُستبعد ولا يدخل القائمة الجديدة.`, `${n} is odd, so it is left out of the new list.`) };
        if (!ok) continue;
        yield { ...view(i, 2, undefined, 'active'), at: 'n * 2', say: t(`الآن فقط نحسب التعبير: ${n} × 2 = ${n * 2}، ونضيفه إلى النتيجة.`, `Only now is the expression worked out: ${n} × 2 = ${n * 2}, and it joins the result.`) };
        out.push({ i, v: n * 2 });
      }
      yield { ...view(), at: 'print(doubled)', say: t(`النتيجة فيها ${out.length} من ${nums.length} قيم. القائمة الأصلية nums بقيت كما هي.`, `The result has ${out.length} of the ${nums.length} values. The original list nums is unchanged.`) };
    },
  },

  generator: {
    title: t('المولّد يعمل عند الطلب', 'A generator works on request'), group: 'concept', lesson: 'generators', params: [],
    *make() {
      const S = { new: [t('لم يبدأ', 'not started'), 'dim'], run: [t('يعمل', 'running'), 'active'], wait: [t('متوقف مؤقتًا', 'paused'), 'pivot'], end: [t('انتهى', 'finished'), 'done'] };
      const view = (state, n, val, out, ask) => ({
        items: [box('main', 0, 2.6, 3.4, ask || t('برنامجك', 'your program'), ask ? 'active' : 'idle', { h: 1.2, cap: t('الذي يطلب', 'who asks') }),
          ...(state ? [box('gen', 8, 2.6, 4.2, 'count_up(3)', S[state][1], { h: 1.2, cap: S[state][0] }), box('n', 8, 1.35, 2.4, n ? 'n = ' + n : t('n غير موجود', 'no n yet'), n ? 'idle' : 'dim')] : []),
          ...(val ? [ball('v' + val[0], val[1], val[1] < 5 ? 1.2 : 2.6, { w: 1.1, h: 1.1, d: 1.1, label: val[0], tone: 'active', from: { x: 8, y: 2.6 } })] : []),
          text('ot', -0.6, -0.7, t('الشاشة', 'Screen')), ...out.map((s, i) => ball('v' + s, 1.8 + i * 1.5, -0.7, { w: 1.1, h: 1.1, d: 1.1, label: s, tone: 'done' }))],
        links: state ? [link('main', 'gen', { arrow: true, tone: state === 'run' ? 'active' : undefined })] : [],
      });
      yield { ...view('new', 0, 0, []), at: 'numbers = count_up(3)', say: t('الاستدعاء أنشأ مولّدًا فقط. لم يُنفذ أي سطر من الدالة، وحتى n غير موجود.', 'The call only created a generator. No line of the function has run, and even n does not exist.') };
      yield { ...view('run', 1, 0, [], 'next()'), at: 'n = 1', say: t('أول next توقظ الدالة، فتبدأ من أول سطر.', 'The first next wakes the function, and it starts from its first line.') };
      yield { ...view('wait', 1, [1, 4.4], [], 'next()'), at: 'yield n', say: t('yield ترسل 1 إلى من طلب، ثم تتوقف الدالة هنا وتحتفظ بـ n.', 'yield sends 1 to whoever asked, then the function stops here and keeps n.') };
      yield { ...view('wait', 1, 0, [1]), at: 'print(next(numbers))', say: t('طُبع 1. المولّد لا يعمل الآن ولا يستهلك وقتًا.', 'Printed 1. The generator is idle now and uses no time.') };
      yield { ...view('run', 2, 0, [1], 'next()'), at: 'n += 1', say: t('طلب ثانٍ: تكمل الدالة من السطر الذي بعد yield، وليس من البداية.', 'A second request: the function continues from the line after yield, not from the top.') };
      yield { ...view('wait', 2, [2, 4.4], [1], 'next()'), at: 'yield n', say: t('ما زال 2 ضمن الحد، فتعطيه وتتوقف من جديد.', '2 is still within the limit, so it hands it over and pauses again.') };
      yield { ...view('wait', 2, 0, [1, 2]), at: 'print(next(numbers))~2', say: t('طُبع 2. في الذاكرة قيمة واحدة لـ n، لا قائمة.', 'Printed 2. Memory holds one value of n, not a list.') };
      yield { ...view('wait', 3, [3, 4.4], [1, 2], 'for'), at: 'for x in numbers', say: t('حلقة for تنادي next بدلًا منك، وتكمل من حيث توقفنا: 3.', 'The for loop calls next for you, and carries on from where we stopped: 3.') };
      yield { ...view('wait', 3, 0, [1, 2, 3]), at: 'print(x)', say: t('طُبع 3. القيمتان 1 و2 لا تعودان، فالمولّد يُستهلك مرة واحدة.', 'Printed 3. The values 1 and 2 do not come back, because a generator is used up once.') };
      yield { ...view('run', 4, 0, [1, 2, 3], 'for'), at: 'while n <= limit', say: t('تطلب for قيمة أخرى. أصبحت n تساوي 4، والشرط لم يعد صحيحًا.', 'for asks for another value. Now n is 4, and the condition is no longer true.') };
      yield { ...view('end', 4, 0, [1, 2, 3]), at: 'for x in numbers', say: t('انتهت الدالة فأرسلت StopIteration، وفهمتها for وتوقفت بهدوء.', 'The function ended and raised StopIteration. for understood it and stopped quietly.') };
    },
  },

  decorator: {
    title: t('غلاف حول الدالة', 'A wrapper around a function'), group: 'concept', lesson: 'decorators', params: [],
    *make() {
      const view = (wrap, v, o = {}, out = []) => ({
        items: [text('name', 0, 4.3, 'greet', { w: 2.2, tone: 'pivot' }),
          ...(wrap ? [item('wrap', 0, 0.7, { w: 8.6, h: 4.2, d: 0.3, z: -0.7, label: 'wrapper', low: true, tone: o.wrap || 'dim' })] : []),
          item('func', 0, 1.1, { w: 3.3, h: 2.3, d: 0.4, z: -0.2, label: wrap ? 'func' : 'greet', low: true, tone: o.func || 'idle' }),
          ...(v ? [box('v', v[1], v[2] ?? 1.4, v[3] || 2.2, v[0], o.v || 'active', { z: 0.6 })] : []),
          ...(out.length ? printed(out, -4.6, -2.3, 2.4) : [])],
        links: [link('name', wrap ? 'wrap' : 'func', { arrow: true, tone: 'pivot' })],
      });
      yield { ...view(false, 0, { func: 'active' }), at: 'def greet(name)', say: t('دالة عادية، والاسم greet يشير إليها مباشرة.', 'An ordinary function, and the name greet points straight at it.') };
      yield { ...view(false, 0, { func: 'compare' }), at: '@loud', say: t('السطر @loud يمرر greet نفسها إلى الدالة loud، دون أن يستدعيها.', 'The line @loud passes greet itself to the function loud, without calling it.') };
      yield { ...view(true, 0, { wrap: 'pivot' }), at: 'return wrapper', say: t('أرجعت loud غلافًا، فأصبح الاسم greet يشير إليه. الدالة الأصلية في الداخل باسم func.', 'loud returned a wrapper, and now the name greet points to it. The original function sits inside, known as func.') };
      yield { ...view(true, ['"Sara"', -6]), at: 'print(greet("Sara"))', say: t('استدعينا greet، لكن الاستدعاء يصل إلى الغلاف أولًا.', 'We call greet, but the call reaches the wrapper first.') };
      yield { ...view(true, ['"Sara"', -2.95], { wrap: 'pivot' }), at: 'def wrapper(name)', say: t('القيمة دخلت الغلاف. هنا نستطيع فحصها أو تسجيلها.', 'The value is inside the wrapper. Here we could check it or log it.') };
      yield { ...view(true, ['"Sara"', -2.95], { wrap: 'pivot' }, ['before']), at: 'print("before")', say: t('عمل إضافي قبل الدالة: طُبعت كلمة before.', 'Extra work before the function: the word before is printed.') };
      yield { ...view(true, ['"Sara"', 0], { func: 'active' }, ['before']), at: 'result = func(name)', say: t('الآن فقط ينادي الغلاف الدالة الأصلية ويمرر لها القيمة.', 'Only now does the wrapper call the original function and pass the value on.') };
      yield { ...view(true, ['"hi Sara"', 0, 1.4, 2.5], { func: 'done' }, ['before']), at: 'return "hi " + name', say: t('الدالة الأصلية تعمل كما كُتبت، ولا تعرف أن حولها غلافًا.', 'The original function works exactly as written. It does not know there is a wrapper around it.') };
      yield { ...view(true, ['"hi Sara"', 2.95, 1.4, 2.3], { wrap: 'pivot' }, ['before']), at: 'result = func(name)', say: t('عادت النتيجة إلى الغلاف، وليس إليك بعد.', 'The result came back to the wrapper, not to you yet.') };
      yield { ...view(true, ['"HI SARA"', 2.95, 1.4, 2.3], { wrap: 'pivot', v: 'done' }, ['before']), at: 'return result.upper()', say: t('عمل إضافي بعد الدالة: تحويل النتيجة إلى أحرف كبيرة.', 'Extra work after the function: the result becomes upper case.') };
      yield { ...view(true, ['"HI SARA"', 6, 1.4, 2.3], { v: 'done' }, ['before', 'HI SARA']), at: 'print(greet("Sara"))', say: t('خرجت النتيجة. أضفنا سلوكًا قبل الدالة وبعدها دون أن نغيّر حرفًا فيها.', 'The result comes out. We added behaviour before and after the function without changing a letter of it.') };
    },
  },

  regex: {
    title: t('كيف يمشي النمط على النص', 'How a pattern walks over text'), group: 'concept', lesson: 'regex',
    params: [{ key: 'text', label: t('النص (حتى 14 حرفًا)', 'Text (up to 14 characters)'), type: 'text', def: 'a7 cat-42 x-9' }],
    *make({ text: raw }) {
      const s = raw.slice(0, 14), P = [['[a-z]+', c => /[a-z]/.test(c), true], ['-', c => c === '-', false], ['\\d+', c => /[0-9]/.test(c), true]];
      const names = [t('حرف صغير', 'a small letter'), t('شرطة', 'a dash'), t('رقم', 'a digit')], found = [];
      const mid = (s.length - 1) / 2, show = c => c === ' ' ? t('مسافة', 'a space') : `"${c}"`;
      const view = (start, i, part, bad) => ({
        items: [...P.map((p, k) => box('p' + k, mid + (k - 1) * 2.6, 4.2, 2.3, p[0], part === undefined ? 'idle' : k < part ? 'done' : k === part ? (bad ? 'compare' : 'active') : 'dim', k ? {} : { cap: undefined })),
          ...[...s].map((c, k) => item('c' + k, k, 2, { label: c, sub: k, tone: found.some(f => k >= f[0] && k < f[1]) ? 'done' : k === i ? (bad ? 'compare' : 'active') : start !== undefined && k >= start && k < i ? 'pivot' : k < (start ?? 0) ? 'dim' : 'idle' })),
          text('ft', mid - 4.4, -0.4, 'found'), ...found.map((f, k) => { const w = found.slice(0, k).reduce((a, g) => a + (g[1] - g[0]) * 0.4 + 0.9, 0), me = (f[1] - f[0]) * 0.4 + 0.75; return box('f' + k, mid - 3.2 + w + me / 2, -0.4, me, s.slice(...f), 'done'); })],
        links: part !== undefined && i < s.length ? [link('p' + part, 'c' + i, { arrow: true, tone: bad ? 'compare' : 'active' })] : [],
      });
      yield { ...view(), at: 'pattern =', say: t('النمط ثلاثة أجزاء: حروف صغيرة، ثم شرطة، ثم أرقام. يجب أن تأتي متتالية.', 'The pattern has three parts: small letters, then a dash, then digits. They must come one right after another.') };
      let start = 0;
      while (start < s.length) {
        let i = start, part = 0, count = 0, fail = null; // count: كم حرفًا أخذ الجزء الحالي
        while (part < P.length) {
          const ok = i < s.length && P[part][1](s[i]);
          if (ok) {
            yield { ...view(start, i, part), at: 're.findall', say: start === i ? t(`نجرب من الموقع ${start}: ${show(s[i])} يناسب الجزء الأول.`, `Try from position ${start}: ${show(s[i])} fits the first part.`) : t(`نحتاج ${names[part]}، و${show(s[i])} مناسب، فنتقدم خطوة.`, `We need ${names[part]}, and ${show(s[i])} fits, so we move one step.`) };
            i++; count++; if (!P[part][2]) { part++; count = 0; }
          } else if (count) { part++; count = 0; } // الجزء المتكرر اكتفى، والحرف نفسه يُفحص مع الجزء التالي
          else { fail = part; break; }
        }
        if (fail !== null) {
          yield { ...view(start, i, fail, true), at: 're.findall', say: i >= s.length ? t(`انتهى النص وما زلنا نحتاج ${names[fail]}. فشلت المحاولة من الموقع ${start}.`, `The text ended while we still needed ${names[fail]}. The attempt from position ${start} fails.`) : t(`نحتاج ${names[fail]}، والموجود ${show(s[i])}. فشلت المحاولة، فنبدأ من الموقع التالي.`, `We need ${names[fail]} but found ${show(s[i])}. The attempt fails, so we start again one position later.`) };
          start++;
        } else {
          found.push([start, i]);
          yield { ...view(start, i), at: 're.findall', say: t(`اكتملت الأجزاء الثلاثة: "${s.slice(start, i)}". نكمل البحث بعد نهايتها.`, `All three parts are complete: "${s.slice(start, i)}". The search continues after its end.`) };
          start = i;
        }
      }
      yield { ...view(s.length, s.length), at: 'print(found)', say: found.length ? t(`انتهى النص. عدد المطابقات: ${found.length}.`, `End of the text. Matches found: ${found.length}.`) : t('انتهى النص دون أي مطابقة، فالنتيجة قائمة فارغة.', 'End of the text with no match, so the result is an empty list.') };
    },
  },

  'java-interface': {
    title: t('الواجهة والمجموعات في Java', 'Interfaces and collections in Java'), group: 'concept', lesson: 'java-oop', params: [],
    *make() {
      const view = (n, o = {}) => ({
        items: [box('i', 2.6, 4.6, 4.2, 'interface Shape', o.i || 'pivot'), box('i1', 2.6, 3.75, 3.4, 'int area()', o.i || 'pivot', { h: 0.7 }),
          ...(n > 0 ? [box('s', 0, 1.6, 3.6, 'Square', o.s || 'idle'), box('s1', 0, 0.75, 3.6, 'side * side', o.s || 'idle', { h: 0.7 })] : []),
          ...(n > 1 ? [box('r', 5.2, 1.6, 3.6, 'Rect', o.r || 'idle'), box('r1', 5.2, 0.75, 3.6, 'w * h', o.r || 'idle', { h: 0.7 })] : []),
          ...(n > 2 ? [zone('list', 11, 4.1, 5.6, 1.5, 'ArrayList<Shape>')] : []), ...(n > 3 ? [box('e0', 9.7, 4.1, 2.4, 'Square 3', o.e0 || 'idle')] : []), ...(n > 4 ? [box('e1', 12.3, 4.1, 2.4, 'Rect 2 5', o.e1 || 'idle')] : []),
          ...(o.total !== undefined ? [box('t', 11, 2.2, 3.4, 'total = ' + o.total, o.t || 'active')] : []),
          ...(o.map ? [text('map', 11, 0.85, 'HashMap<String, Integer>'), box('k', 9.5, -0.4, 2.6, o.map > 1 ? '"total"' : t('مفتاح', 'key'), o.map > 1 ? 'pivot' : 'dim'), box('mv', 12.8, -0.4, 2, o.map > 1 ? 19 : t('قيمة', 'value'), o.map > 1 ? 'done' : 'dim')] : [])],
        links: [...(n > 0 ? [link('s', 'i1', { arrow: true, tone: o.ls })] : []), ...(n > 1 ? [link('r', 'i1', { arrow: true, tone: o.lr })] : []), ...(o.map ? [link('k', 'mv', { arrow: true })] : [])],
      });
      yield { ...view(0, { i: 'active' }), at: 'interface Shape', say: t('الواجهة اتفاق: كل شكل يجب أن يملك area. لا يوجد فيها حساب.', 'The interface is an agreement: every shape must have area. It contains no calculation.') };
      yield { ...view(1, { s: 'active', ls: 'active' }), at: 'class Square implements Shape', say: t('Square يلتزم بالاتفاق، ويحسب المساحة بطريقته.', 'Square follows the agreement and works out the area in its own way.') };
      yield { ...view(2, { r: 'active', lr: 'active' }), at: 'class Rect implements Shape', say: t('وRect أيضًا، بمعادلة مختلفة. لو نسي area لرفض المترجم البرنامج.', 'So does Rect, with a different formula. If it forgot area, the compiler would refuse the program.') };
      yield { ...view(3), at: 'new ArrayList<>()', say: t('قائمة تقبل أي شيء يلتزم بـ Shape، وتكبر وحدها.', 'A list that accepts anything following Shape, and grows by itself.') };
      yield { ...view(4, { e0: 'active' }), at: 'new Square(3)', say: t('أضفنا مربعًا. القائمة لا يهمها نوعه، يكفي أنه Shape.', 'We added a square. The list does not care about its class, only that it is a Shape.') };
      yield { ...view(5, { e1: 'active' }), at: 'new Rect(2, 5)', say: t('ومستطيلًا في القائمة نفسها.', 'And a rectangle in the same list.') };
      yield { ...view(5, { total: 0 }), at: 'int total = 0', say: t('نبدأ المجموع من صفر.', 'The total starts at zero.') };
      yield { ...view(5, { e0: 'active', s: 'active', total: 9 }), at: 'total += s.area()', say: t('العنصر الأول مربع، فتعمل نسخة Square: 3 × 3 = 9.', 'The first item is a square, so the Square version runs: 3 × 3 = 9.') };
      yield { ...view(5, { e0: 'done', e1: 'active', r: 'active', total: 19 }), at: 'total += s.area()', say: t('السطر نفسه، لكن العنصر مستطيل، فتعمل نسخة Rect: 2 × 5 = 10. المجموع 19.', 'The same line, but the item is a rectangle, so the Rect version runs: 2 × 5 = 10. The total is 19.') };
      yield { ...view(5, { total: 19, t: 'idle', map: 1 }), at: 'new HashMap<>()', say: t('HashMap مثل القاموس في Python. نحدد نوع المفتاح ونوع القيمة.', 'A HashMap is like a Python dictionary. We state the type of the key and of the value.') };
      yield { ...view(5, { total: 19, t: 'idle', map: 2 }), at: 'report.put', say: t('put تخزن القيمة 19 تحت المفتاح total.', 'put stores the value 19 under the key total.') };
      yield { ...view(5, { total: 19, t: 'idle', map: 2 }), at: 'report.get', say: t('get تجدها بالمفتاح مباشرة، ويُطبع 19.', 'get finds it directly by its key, and 19 is printed.') };
    },
  },

  'vector-grow': {
    title: t('كيف يكبر vector', 'How a vector grows'), group: 'concept', lesson: 'cpp-stl',
    params: [{ key: 'nums', label: t('القيم المضافة', 'Values to add'), type: 'nums', def: '5, 2, 9, 4, 7', max: 8 }],
    *make({ nums }) {
      let cap = 0, gen = 0; const vals = []; // [المعرّف، القيمة]
      const slots = (g, n, y, tone, title) => [text('st' + g, -2.3, y, title), ...Array.from({ length: n }, (_, i) => item(`s${g}_${i}`, i * 1.25, y, { w: 1.15, h: 1.15, d: 0.2, z: -0.42, tone, label: '' }))];
      const cells = (y, tone, list = vals) => list.map((v, i) => item('v' + v[0], i * 1.25, y, { w: 0.86, h: 0.86, d: 0.6, label: v[1], tone: typeof tone === 'function' ? tone(i) : tone }));
      const now = t('محجوز', 'reserved'), old = t('القديم', 'old'), bigger = t('الجديد', 'new'), vars = () => `size = ${vals.length} · capacity = ${cap}`;
      yield { items: [text('st0', -2.3, 0, 'v', { w: 1.5 }), text('none', 1.2, 0, t('لا مكان محجوز بعد', 'nothing reserved yet'), { w: 4.6, tone: 'dim' })], vars: vars(), at: 'std::vector<int> v;', say: t('vector جديد: الحجم صفر والسعة صفر.', 'A new vector: size zero and capacity zero.') };
      for (let k = 0; k < nums.length; k++) {
        const x = nums[k];
        if (vals.length === cap) {
          const next = cap ? cap * 2 : 1;
          if (cap) {
            yield { items: [...slots(gen, cap, 0, 'dim', now), ...cells(0, 'compare')], vars: vars(), at: 'v.push_back(x)', say: t(`نريد إضافة ${x}، لكن الأماكن امتلأت: الحجم يساوي السعة.`, `We want to add ${x}, but every place is taken: size equals capacity.`) };
            yield { items: [...slots(gen, cap, 0, 'dim', old), ...slots(gen + 1, next, -2, 'dim', bigger), ...cells(-2, 'active')], vars: vars(), at: 'v.push_back(x)', say: t(`نحجز ${next} أماكن متجاورة في موضع آخر، وننقل ${vals.length === 1 ? 'العنصر' : 'العناصر'} إليها. هذه هي الخطوة المكلفة.`, `We reserve ${next} places side by side somewhere else, and move the ${vals.length === 1 ? 'element' : 'elements'} there. This is the expensive step.`) };
          }
          cap = next; gen++;
        }
        vals.push([k, x]);
        yield { items: [...slots(gen, cap, 0, 'dim', now), ...cells(0, i => i === k ? 'active' : 'idle')], vars: vars(), at: 'v.push_back(x)', say: cap === 1 ? t(`حجزنا مكانًا واحدًا ووضعنا فيه ${x}.`, `We reserved one place and put ${x} in it.`) : Math.log2(k) % 1 === 0 ? t(`حُرر المكان القديم، وأخذ ${x} أول مكان فارغ.`, `The old block is freed, and ${x} takes the first empty place.`) : t(`يوجد مكان جاهز، فنضع ${x} مباشرة دون أي نقل.`, `There is a place ready, so ${x} goes straight in and nothing moves.`) };
      }
      vals.sort((a, b) => a[1] - b[1]);
      yield { items: [...slots(gen, cap, 0, 'dim', now), ...cells(0, 'done')], vars: vars(), at: 'std::sort', say: t('sort ترتب العناصر من begin إلى end في المكان نفسه، والسعة لا تتغير.', 'sort puts the elements from begin to end in order, in the same place, and the capacity stays the same.') };
      const map = [box('k', 0.4, -2, 2.6, '"Sara"', 'pivot'), box('mv', 4, -2, 1.6, 20, 'active'), text('mt', -2.3, -2, 'map')];
      yield { items: [...slots(gen, cap, 0, 'dim', now), ...cells(0, 'done'), ...map], links: [link('k', 'mv', { arrow: true })], vars: vars(), at: 'age["Sara"] = 20', say: t('أما map فتربط مفتاحًا بقيمة، وتبقي المفاتيح مرتبة دائمًا.', 'A map, on the other hand, ties a key to a value, and always keeps its keys sorted.') };
      yield { items: [...slots(gen, cap, 0, 'dim', now), ...cells(0, i => i ? 'idle' : 'active'), ...map.map(m => m.id === 'mv' ? { ...m, tone: 'done' } : m)], links: [link('k', 'mv', { arrow: true })], vars: vars(), at: 'std::cout', say: t(`يُطبع أصغر عنصر ${vals[0][1]}، ثم الحجم ${vals.length}، ثم 20.`, `It prints the smallest element ${vals[0][1]}, then the size ${vals.length}, then 20.`) };
    },
  },

  'c-string': {
    title: t('النص في C صف من الحروف', 'A string in C is a row of letters'), group: 'concept', lesson: 'c-start', params: [],
    *make() {
      const S = ['O', 'm', 'a', 'r', '\\0', '\\0'];
      const view = (n, o = {}) => ({
        items: [...(n > 0 ? [box('age', 1.4, 4.4, 2.2, 20, o.age || 'idle', { cap: 'int age', sub: t('4 بايت', '4 bytes') })] : []), ...(n > 1 ? [box('avg', 6.2, 4.4, 4.4, 88.5, o.avg || 'idle', { cap: 'double avg', sub: t('8 بايت', '8 bytes') })] : []),
          ...(n > 2 ? [text('nm', -1.6, 1.5, 'name'), ...S.map((c, i) => item('c' + i, 0.4 + i * 1.5, 1.5, { w: 1.4, h: 1.2, label: c, sub: i, tone: o.c?.(i) || (i > 3 ? 'pivot' : 'idle') }))] : []),
          ...(o.len !== undefined ? [box('len', 11.2, 1.5, 2.6, 'len = ' + o.len, o.lt || 'active')] : []),
          ...(o.out ? [text('ot', -1.4, -1.1, t('الشاشة', 'Screen')), box('o0', 2.6, -1.1, 5, 'Omar 20 88.5', o.out > 1 ? 'done' : 'active'), ...(o.out > 1 ? [box('o1', 6.2, -1.1, 1.4, 4, 'active')] : [])] : [])],
      });
      yield { ...view(1, { age: 'active' }), at: 'int age = 20', say: t('المترجم يحجز 4 بايتات لـ int، وهو الحجم المعتاد. النوع يحدد الحجم وطريقة القراءة.', 'The compiler reserves 4 bytes for an int, which is the usual size. The type decides the size and how to read it.') };
      yield { ...view(2, { avg: 'active' }), at: 'double avg = 88.5', say: t('العدد العشري double يأخذ عادة 8 بايتات.', 'A decimal number, double, usually takes 8 bytes.') };
      yield { ...view(3, { c: () => 'active' }), at: 'char name[6]', say: t('حجزنا 6 خانات. النص يملأ أربعًا، وتصبح الباقية \\0.', 'We reserved 6 places. The text fills four, and the rest become \\0.') };
      yield { ...view(3, { c: i => i < 4 ? 'done' : i === 4 ? 'compare' : 'dim', out: 1 }), at: 'printf("%s %d', say: t('تستبدل printf كل رمز بقيمة. ومع %s تطبع الحروف حتى تصل إلى أول \\0.', 'printf replaces each symbol with a value. For %s it prints letters until it reaches the first \\0.') };
      yield { ...view(3, { len: 0, out: 1 }), at: 'int len = 0', say: t('الطول غير مخزن في أي مكان، فيجب أن نعدّ بأنفسنا.', 'The length is not stored anywhere, so we have to count it ourselves.') };
      for (let i = 0; i < 4; i++) yield { ...view(3, { len: i + 1, out: 1, c: k => k < i ? 'done' : k === i ? 'active' : undefined }), at: 'len++', say: t(`name[${i}] هو '${S[i]}' وليس \\0، فنزيد len إلى ${i + 1}.`, `name[${i}] is '${S[i]}' and not \\0, so len becomes ${i + 1}.`) };
      yield { ...view(3, { len: 4, lt: 'done', out: 1, c: k => k < 4 ? 'done' : k === 4 ? 'compare' : undefined }), at: "while (name[len] != '\\0')", say: t('name[4] هو \\0، فتتوقف الحلقة. الطول 4، والمستخدم من المصفوفة 5 خانات.', 'name[4] is \\0, so the loop stops. The length is 4, and the string uses 5 places of the array.') };
      yield { ...view(3, { len: 4, lt: 'done', out: 2, c: k => k < 4 ? 'done' : undefined }), at: 'printf("%d\\n", len)', say: t('يُطبع 4. هذا بالضبط ما تفعله الدالة الجاهزة strlen.', 'It prints 4. This is exactly what the ready-made function strlen does.') };
    },
  },

  malloc: {
    title: t('المكدس والكومة', 'The stack and the heap'), group: 'concept', lesson: 'c-memory', params: [],
    *make() {
      const view = (o = {}) => ({
        items: [floor('zs', 0, -0.6, 4.4, t('المكدس: main', 'Stack: main')), floor('zh', 9, -0.6, 7, t('الكومة', 'Heap')),
          ...(o.n === false ? [] : [box('n', 0, 1.8, 3.4, 'n = 3', o.n || 'idle')]), ...(o.a ? [box('a', 0, 0.65, 3.4, o.a, o.at || 'pivot')] : []),
          ...(o.h ? o.h.map((v, i) => item('h' + i, 6.8 + i * 2.2, 0.65, { w: 2, h: 1.2, label: v, cap: 'a[' + i + ']', tone: o.ht?.(i) || 'idle' })) : []),
          ...(o.out ? printed(['20'], -0.6, -2.7) : [])],
        links: o.go ? [link('a', 'h0', { arrow: true, tone: o.go })] : [],
      });
      const A = 'a = 500';
      yield { ...view({ n: 'active' }), at: 'int n = 3', say: t('n متغير عادي في المكدس. يُحجز ويُحرر وحده مع الدالة.', 'n is an ordinary variable on the stack. It is reserved and released together with the function.') };
      yield { ...view({ a: A, h: ['?', '?', '?'], ht: () => 'active', go: 'active' }), at: 'malloc(n * sizeof(int))', say: t('malloc حجزت مكانًا لثلاثة أعداد في الكومة، وأعطتنا عنوانه 500. القيم فيه عشوائية.', 'malloc reserved room for three numbers on the heap and gave us its address, 500. The values there are leftovers.') };
      yield { ...view({ a: A, h: ['?', '?', '?'], at: 'active', go: 'pivot' }), at: 'if (a == NULL)', say: t('هل نجح الحجز؟ العنوان ليس NULL، فنكمل.', 'Did it succeed? The address is not NULL, so we go on.') };
      for (let k = 0; k < 3; k++) yield { ...view({ a: A, h: [0, 1, 2].map(i => i <= k ? i * 10 : '?'), ht: i => i === k ? 'active' : i < k ? 'done' : 'idle', go: 'pivot' }), vars: `i = ${k}`, at: 'a[i] = i * 10', say: t(`نذهب عبر المؤشر إلى الخانة ${k} ونكتب ${k * 10}.`, `Through the pointer we go to place ${k} and write ${k * 10}.`) };
      yield { ...view({ a: A, h: [0, 10, 20], ht: i => i === 2 ? 'done' : 'idle', go: 'pivot', out: 1 }), at: 'printf("%d\\n", a[2])', say: t('نقرأ الخانة الثالثة ونطبع 20.', 'We read the third place and print 20.') };
      yield { ...view({ a: A, at: 'compare', h: ['', '', ''], ht: () => 'dim', go: 'compare', out: 1 }), at: 'free(a)', say: t('free أعادت المكان، لكن a ما زال يحمل 500. هذا مؤشر معلّق، ولا يجوز استخدامه.', 'free gave the place back, but a still holds 500. This is a dangling pointer, and it must not be used.') };
      yield { ...view({ a: 'a = NULL', at: 'done', out: 1 }), at: 'a = NULL', say: t('نضع NULL، فلا يبقى عنوان قديم نستخدمه بالخطأ.', 'We set it to NULL, so no old address is left to use by mistake.') };
      yield { ...view({ n: false, out: 1 }), at: 'return 0;', say: t('انتهت الدالة، فاختفت متغيرات المكدس وحدها. الكومة نظيفة.', 'The function ended, and its stack variables disappeared by themselves. The heap is clean.') };
      yield { ...view({ n: false, h: [0, 10, 20], ht: () => 'compare', out: 1 }), at: 'free(a)', say: t('ولو نسينا free؟ يختفي المؤشر، وتبقى الخانات محجوزة بلا عنوان يصل إليها. هذا هو التسريب.', 'And if we had forgotten free? The pointer disappears, while the places stay reserved with no address leading to them. That is a leak.') };
    },
  },

  'js-types': {
    title: t('القيم والمصفوفات في JavaScript', 'Values and arrays in JavaScript'), group: 'concept', lesson: 'js-start', params: [],
    *make() {
      const N = [1, 2, 3, 4];
      const row = (pre, name, list, y, tone) => [text(pre + 't', 4.6, y, name, { w: 2.4 }), ...list.map((v, i) => item(pre + v[0], 6.7 + i * 1.2, y, { label: v[1], tone: tone(i), from: v[2] }))];
      const view = (o = {}) => ({
        items: [box('name', 0, 4.4, 4.4, 'name = "Lina"', o.name || 'idle', { cap: 'const' }), ...(o.score ? [box('score', 0, 2.5, 4.4, 'score = ' + o.score, o.st || 'idle', { cap: 'let' })] : []),
          ...(o.nums ? row('n', 'nums', N.map(v => [v, v]), 4.4, o.nt || (() => 'idle')) : []), ...(o.big ? row('b', 'big', o.big.map(v => [v, v, { x: 5.5 + v * 1.2, y: 4.4 }]), 2.5, o.bt || (() => 'done')) : []),
          ...(o.dbl ? row('d', 'doubled', o.dbl.map((v, i) => [v, v, { x: 6.7 + i * 1.2, y: 2.5 }]), 0.6, () => o.dt || 'done') : []),
          ...(o.user ? [box('user', 0, 0.4, 2.6, 'user', o.ut || 'pivot', { cap: 'const' }), box('un', -1.2, -0.9, 2.9, 'name: Lina', 'idle', { h: 0.75 }), box('us', 2, -0.9, 2.9, 'score: ' + o.user, o.ust || 'idle', { h: 0.75 })] : []),
          ...(o.eq ? [box('q1', 6.6, -0.9, 3.6, '"1" == 1', 'compare', { sub: 'true' }), box('q2', 10.8, -0.9, 3.6, '"1" === 1', o.eq > 1 ? 'done' : 'dim', { sub: o.eq > 1 ? 'false' : '?' })] : [])],
      });
      yield { ...view({ name: 'active' }), at: 'const name', say: t('const تربط الاسم بقيمة، ولا يمكن ربطه بغيرها لاحقًا.', 'const ties the name to a value, and it cannot be tied to another one later.') };
      yield { ...view({ score: 7, st: 'active' }), at: 'let score', say: t('let لاسم نتوقع أن يتغير.', 'let is for a name we expect to change.') };
      yield { ...view({ score: 8, st: 'active' }), at: 'score = score + 1', say: t('مسموح مع let. السطر نفسه مع const يعطي TypeError.', 'Allowed with let. The same line with const gives a TypeError.') };
      yield { ...view({ score: 8, nums: 1, nt: () => 'active' }), at: 'const nums', say: t('المصفوفة تشبه قائمة Python، والعد يبدأ من صفر.', 'An array is like a Python list, and counting starts at zero.') };
      for (const v of N) yield { ...view({ score: 8, nums: 1, nt: i => N[i] === v ? (v > 2 ? 'active' : 'compare') : N[i] < v && N[i] <= 2 ? 'dim' : 'idle', big: N.filter(x => x > 2 && x <= v) }), vars: `n = ${v}`, at: 'nums.filter', say: v > 2 ? t(`الدالة السهمية n => n > 2 أعطت true مع ${v}، فيدخل المصفوفة الجديدة.`, `The arrow function n => n > 2 gave true for ${v}, so it joins the new array.`) : t(`${v} > 2 غير صحيح، فلا ننسخه.`, `${v} > 2 is false, so it is not copied.`) };
      yield { ...view({ score: 8, nums: 1, big: [3, 4], bt: () => 'active', dbl: [6, 8], dt: 'active' }), at: 'big.map', say: t('map تحوّل كل عنصر: 3 تصبح 6، و4 تصبح 8. عدد العناصر لا يتغير أبدًا.', 'map transforms every item: 3 becomes 6 and 4 becomes 8. The number of items never changes.') };
      yield { ...view({ score: 8, st: 'active', name: 'active', nums: 1, big: [3, 4], dbl: [6, 8], user: 8, ut: 'active' }), at: 'const user', say: t('{ name, score } اختصار: كائن يأخذ أسماء المتغيرات وقيمها.', '{ name, score } is a shortcut: an object that takes the names and values of the variables.') };
      yield { ...view({ score: 8, nums: 1, big: [3, 4], dbl: [6, 8], user: 10, ust: 'active' }), at: 'user.score = 10', say: t('مسموح مع أن user ثابت: غيّرنا محتوى الكائن، لا الاسم. والمتغير score بقي 8.', 'Allowed even though user is const: we changed the contents, not the name. The variable score is still 8.') };
      yield { ...view({ score: 8, nums: 1, big: [3, 4], dbl: [6, 8], user: 10, eq: 1 }), at: '"1" == 1', say: t('== تحوّل النص "1" إلى عدد قبل المقارنة، فتقول true. هذا مصدر أخطاء كثيرة.', '== converts the string "1" to a number before comparing, so it says true. Many bugs start here.') };
      yield { ...view({ score: 8, nums: 1, big: [3, 4], dbl: [6, 8], user: 10, eq: 2 }), at: '"1" === 1', say: t('=== تنظر إلى النوع أيضًا: نص وعدد، فالنتيجة false. استخدمها دائمًا.', '=== looks at the type too: a string and a number, so the answer is false. Always use it.') };
    },
  },

  'event-loop': {
    title: t('حلقة الأحداث', 'The event loop'), group: 'concept', lesson: 'js-async', params: [],
    *make() {
      const X = [0, 5, 10], out = [];
      const view = (stack, micro, timers) => ({
        items: [zone('z0', X[0], 2.8, 4.4, 3.6, t('المكدس', 'Call stack')), zone('z1', X[1], 2.8, 4.4, 3.6, t('المهام الصغيرة', 'Microtasks')), zone('z2', X[2], 2.8, 4.4, 3.6, t('المؤقتات', 'Timers')),
          ...stack.map((s, i) => box('j' + s, X[0], 1.6 + i * 1.05, 3.9, s, i === stack.length - 1 ? 'active' : 'idle')), ...micro.map((s, i) => box('j' + s, X[1], 1.6 + i * 1.05, 3.9, s, 'pivot')), ...timers.map((s, i) => box('j' + s, X[2], 1.6 + i * 1.05, 3.9, s, 'pivot')),
          text('ot', -1.2, -0.4, t('الشاشة', 'Screen')), ...out.map((s, i) => { const w = [1.7, 1.7, 1.7, 3.1, 1.8], x = 0.2 + w.slice(0, i).reduce((a, b) => a + b + 0.15, 0); return box('o' + i, x + w[i] / 2, -0.4, w[i], s, 'done'); })],
      });
      const M = 'main', L = 'load()', T = 'timer', R = 'rest of load';
      const rest = t('بقية load', R);
      out.push('start');
      yield { ...view([M], [], []), at: 'console.log("start")', say: t('الكود العادي يعمل سطرًا سطرًا في المكدس.', 'Ordinary code runs line by line on the stack.') };
      yield { ...view([M], [], [T]), at: 'setTimeout', say: t('setTimeout لا تنتظر. تسلّم الدالة إلى صف المؤقتات ويكمل البرنامج.', 'setTimeout does not wait. It hands the function to the timers and the program carries on.') };
      yield { ...view([M], [], [T]), at: 'async function load', say: t('تعريف الدالة فقط. لا يعمل منها شيء بعد.', 'This only defines the function. None of it runs yet.') };
      yield { ...view([M, L], [], [T]), at: 'load();', say: t('استدعاء load يضعها فوق المكدس، وتبدأ فورًا مثل أي دالة.', 'Calling load puts it on top of the stack, and it starts at once like any function.') };
      out.push('load');
      yield { ...view([M, L], [], [T]), at: 'console.log("load")', say: t('كل ما قبل await يعمل الآن.', 'Everything before the await runs now.') };
      yield { ...view([M], [rest], [T]), at: 'await Promise.resolve()', say: t('عند await تخرج load من المكدس. بقيتها تنتظر في المهام الصغيرة لأن الوعد جاهز.', 'At the await, load leaves the stack. The rest of it waits in the microtasks, because the promise is ready.') };
      out.push('end');
      yield { ...view([M], [rest], [T]), at: 'console.log("end")', say: t('البرنامج لم يتوقف: طُبعت end قبل أن تكمل load.', 'The program did not stop: end is printed before load finishes.') };
      yield { ...view([], [rest], [T]), at: 'console.log("end")', say: t('فرغ المكدس. حلقة الأحداث تختار التالي، والمهام الصغيرة لها الأولوية.', 'The stack is empty. The event loop picks what is next, and microtasks come first.') };
      out.push('after await');
      yield { ...view([rest], [], [T]), at: 'console.log("after await")', say: t('عادت load إلى المكدس وأكملت من بعد await.', 'load is back on the stack and continues after the await.') };
      yield { ...view([], [], [T]), at: 'setTimeout', say: t('انتهت المهام الصغيرة كلها. الآن فقط يأتي دور المؤقتات.', 'All the microtasks are done. Only now is it the turn of the timers.') };
      out.push('timer');
      yield { ...view([T], [], []), at: 'console.log("timer")', say: t('طُبعت timer أخيرًا، مع أن مدتها صفر وكُتبت في السطر الثاني.', 'timer is printed last, although its delay is zero and it was written on the second line.') };
      yield { ...view([], [], []), at: 'console.log("timer")', say: t('كل الصفوف فارغة. الترتيب: الكود الحالي، ثم المهام الصغيرة، ثم المؤقتات.', 'Every queue is empty. The order is: current code, then microtasks, then timers.') };
    },
  },

  'sql-create': {
    title: t('جدول جديد وقواعده', 'A new table and its rules'), group: 'data', lesson: 'sql-tables', params: [],
    *make() {
      const C = [['id', 0, 3, 'PRIMARY KEY'], ['title', 3.8, 4.4, 'NOT NULL'], ['student_id', 7.7, 3.2, 'REFERENCES']], St = [[3, 'Lina'], [5, 'Mona']];
      const cell = (r, row, y, tone, o = {}) => C.map(([, x, w], k) => box(`${r}_${k}`, x, y, w - 0.1, row[k], Array.isArray(tone) ? tone[k] : tone, { h: 0.8, ...o }));
      const view = (cols, rows, o = {}) => ({
        items: [...C.slice(0, cols).map(([n, x, w, rule], k) => box('h' + k, x, 3.4, w - 0.1, n, k === o.hot ? 'active' : 'pivot', { cap: rule })),
          ...rows.flatMap((r, i) => cell('r' + r[0], r, 2.3 - i, o.tone?.(i) || 'idle')), ...(o.bad ? cell('bad', o.bad, -0.7, o.badTone) : []),
          ...(cols > 2 ? [text('st', 12.4, 3.4, 'students', { w: 3 }), ...St.map((s, i) => box('s' + s[0], 12.4, 2.3 - i, 3, s.join('  '), o.st === s[0] ? 'active' : 'dim'))] : [])],
        links: (o.link || []).map(([a, b, tone]) => link(a, b, { arrow: true, tone })),
      });
      const r1 = [1, 'SQL Basics', 3], r2 = [2, 'Clean Code', 5], both = [['r1_2', 's3'], ['r2_2', 's5']];
      yield { ...view(1, [], { hot: 0 }), at: 'id INTEGER PRIMARY KEY', say: t('العمود الأول id عدد صحيح، وهو المفتاح الأساسي: لا يتكرر.', 'The first column, id, is a whole number and the primary key: it never repeats.') };
      yield { ...view(2, [], { hot: 1 }), at: 'title TEXT NOT NULL', say: t('العنوان نص، و NOT NULL تعني أنه إجباري.', 'The title is text, and NOT NULL means it is required.') };
      yield { ...view(3, [], { hot: 2 }), at: 'REFERENCES students(id)', say: t('student_id مفتاح أجنبي: قيمته يجب أن تكون id لطالب موجود.', 'student_id is a foreign key: its value must be the id of a student who exists.') };
      yield { ...view(3, [r1], { tone: () => 'active' }), at: "(1, 'SQL Basics', 3)", say: t('أول صف. القيم تدخل بترتيب الأعمدة المكتوبة في INSERT.', 'The first row. The values go in the order of the columns written in the INSERT.') };
      yield { ...view(3, [r1], { st: 3, link: [['r1_2', 's3', 'active']] }), at: "(1, 'SQL Basics', 3)", say: t('الرقم 3 يشير إلى Lina. لم ننسخ الاسم، بل حفظنا رقمها فقط.', 'The number 3 points to Lina. We did not copy the name, only stored the number.') };
      yield { ...view(3, [r1, r2], { tone: i => i === 1 ? 'active' : 'idle', st: 5, link: [['r1_2', 's3'], ['r2_2', 's5', 'active']] }), at: "(2, 'Clean Code', 5)", say: t('صف ثانٍ برقم مختلف، وكتابه عند Mona.', 'A second row with a different id, and its book is with Mona.') };
      yield { ...view(3, [r1, r2], { hot: 0, bad: [1, 'Git Guide', 3], badTone: ['compare', 'dim', 'dim'], tone: i => i ? 'idle' : ['compare', 'idle', 'idle'] }), at: 'id INTEGER PRIMARY KEY', say: t('جرّبنا صفًا جديدًا برقم 1. الرقم مستخدم، فترفضه القاعدة.', 'We try a new row with id 1. That number is taken, so the database refuses it.') };
      yield { ...view(3, [r1, r2], { hot: 1, bad: [3, 'NULL', 3], badTone: ['dim', 'compare', 'dim'] }), at: 'title TEXT NOT NULL', say: t('وهذا بلا عنوان. القاعدة NOT NULL تمنعه.', 'And this one has no title. The NOT NULL rule stops it.') };
      yield { ...view(3, [r1, r2], { hot: 2, bad: [3, 'Git Guide', 99], badTone: ['dim', 'dim', 'compare'] }), at: 'REFERENCES students(id)', say: t('لا يوجد طالب رقمه 99، فيُرفض الصف عندما يكون فحص المفاتيح الأجنبية مفعّلًا.', 'There is no student number 99, so the row is refused when foreign key checks are on.') };
      yield { ...view(3, [r1, r2], { tone: () => 'done', link: both }), at: 'SELECT * FROM books', say: t('في الجدول صفان صحيحان فقط. القواعد تعمل مع أي برنامج يكتب فيه.', 'The table holds only the two valid rows. The rules apply to every program that writes to it.') };
    },
  },

  'sql-update': {
    title: t('التعديل داخل معاملة', 'Changing data inside a transaction'), group: 'data', lesson: 'sql-change',
    params: [{ key: 'back', label: t('ألغِ بـ ROLLBACK بدل COMMIT', 'Cancel with ROLLBACK instead of COMMIT'), type: 'bool', def: false }],
    *make({ back }) {
      const S = [['Sara', 'Nablus', 92], ['Omar', 'Ramallah', 74], ['Lina', 'Nablus', 81], ['Yousef', 'Hebron', 66], ['Mona', 'Ramallah', 88], ['Khaled', 'Nablus', 59]];
      let saved = S.map((s, i) => [i, ...s]), draft = null;
      const col = (pre, rows, x, tone) => rows.map(r => box(pre + r[0], x, 4 - r[0], 5.4, `${r[1]}  ${r[2]}  ${r[3]}`, tone(r), { h: 0.8 }));
      const view = (tone = () => 'idle', left = () => 'dim') => ({
        items: [text('ts', 0, 5.2, t('المحفوظ', 'Saved'), { w: 3 }), ...col('s', saved, 0, draft ? left : tone), ...(draft ? [text('td', 7.4, 5.2, t('داخل المعاملة', 'In the transaction'), { w: 4.6, tone: 'pivot' }), ...col('d', draft, 7.4, tone).map(b => ({ ...b, from: { x: 0, y: b.y } }))] : [])],
      });
      const near = r => r[2] === 'Nablus';
      yield { ...view(), at: 'BEGIN', say: t('جدول الطلاب: الاسم والمدينة والعلامة.', 'The table of students: name, city and grade.') };
      draft = saved.map(r => [...r]);
      yield { ...view(), at: 'BEGIN', say: t('بعد BEGIN نعمل كأننا على مسودة. ما في اليسار لا يتغير حتى نثبّت.', 'After BEGIN it is as if we work on a draft. What is on the left does not change until we commit.') };
      for (let k = 0; k < draft.length; k++) {
        const ok = near(draft[k]), was = draft[k][3]; if (ok) draft[k][3] += 5;
        yield { ...view(r => r[0] === k ? (ok ? 'active' : 'compare') : r[0] < k ? (near(r) ? 'done' : 'dim') : 'idle'), at: 'UPDATE students', say: ok ? t(`${draft[k][1]} من Nablus، فالشرط صحيح: ${was} تصبح ${was + 5}.`, `${draft[k][1]} is from Nablus, so the condition is true: ${was} becomes ${was + 5}.`) : t(`${draft[k][1]} من ${draft[k][2]}، فلا يمسّه التعديل.`, `${draft[k][1]} is from ${draft[k][2]}, so the update does not touch this row.`) };
      }
      yield { ...view(r => r[3] < 65 ? 'compare' : 'idle'), at: 'DELETE FROM students', say: t('أي صف علامته أقل من 65؟ Khaled فقط، وعلامته الآن 64.', 'Which row has a grade under 65? Only Khaled, whose grade is now 64.') };
      draft = draft.filter(r => r[3] >= 65);
      yield { ...view(), at: 'DELETE FROM students', say: t('حُذف الصف من المسودة، لكنه ما زال في الجدول المحفوظ.', 'The row is gone from the draft, but it is still in the saved table.') };
      if (!back) saved = draft.map(r => [...r]);
      const kept = draft; draft = null;
      yield { ...view(() => back ? 'pivot' : 'done'), at: 'COMMIT', say: back ? t('لو كتبنا ROLLBACK هنا بدل COMMIT لاختفت المسودة كلها، وبقي الجدول كما كان.', 'If we had written ROLLBACK here instead of COMMIT, the whole draft would vanish and the table would stay as it was.') : t('COMMIT ثبّتت التعديلين معًا في لحظة واحدة. الآن لا يفيد ROLLBACK.', 'COMMIT made both changes permanent at the same moment. ROLLBACK can no longer help.') };
      yield { ...view(() => 'done'), at: 'SELECT name, grade', say: back ? t('ما زال في الجدول 6 صفوف بعلاماتها القديمة.', 'The table still has 6 rows with their old grades.') : t(`النتيجة ${kept.length} صفوف. إما أن ينجح كل شيء أو لا يحدث شيء.`, `The result has ${kept.length} rows. Either everything succeeds or nothing happens.`) };
    },
  },

  'git-push': {
    title: t('بين جهازك والخادم', 'Between your computer and the server'), group: 'data', lesson: 'git-remote', params: [],
    *make() {
      const Y = { l: 0, r: 5 }, X = { C1: 0, C2: 2.8, C3: 5.6, C4: 8.4 }, up = { C3: 1.6 }, par = { C2: ['C1'], C3: ['C2'], C4: ['C2', 'C3'] };
      const row = (pre, ids, caps, tone) => ({ items: ids.map(c => ball(pre + c, X[c], Y[pre] + (up[c] || 0), { w: 1.2, h: 1.2, d: 1.2, label: c, tone: tone[c] || (up[c] ? 'pivot' : 'idle'), ...(caps[c] ? { cap: caps[c] } : {}), from: { x: X[c], y: Y[pre === 'l' ? 'r' : 'l'] + (up[c] || 0) } })), links: ids.flatMap(c => (par[c] || []).map(p => link(pre + c, pre + p, { arrow: true }))) });
      const view = (far, near, extra = []) => {
        const a = row('r', ...far), b = near ? row('l', ...near) : { items: [text('none', 3, 0, t('لا شيء بعد', 'nothing yet'), { w: 4, tone: 'dim' })], links: [] };
        return { items: [text('tr', -3.4, 5, t('الخادم', 'Server')), text('tl', -3.4, 0, t('جهازك', 'Your computer')), item('sea', 3.3, 3.55, { w: 15.6, h: 0.08, d: 0.6, tone: 'dim' }), ...a.items, ...b.items, ...extra], links: [...a.links, ...b.links] };
      };
      const two = ['C1', 'C2'], three = ['C1', 'C2', 'C3'], all = ['C1', 'C2', 'C3', 'C4'], F = [two, { C2: 'main' }, { C2: 'done' }], G = [three, { C2: 'main', C3: 'feature' }, { C2: 'done' }], H = [all, { C3: 'feature', C4: 'main' }, { C4: 'done' }];
      const pr = tone => [box('pr', 9.4, 6.6, 3.2, t('طلب سحب', 'Pull request'), tone)];
      yield { ...view(F), at: 'git clone', say: t('مشروع الفريق على الخادم، وفيه لقطتان. جهازك فارغ.', 'The team project is on the server, with two commits. Your computer is empty.') };
      yield { ...view(F, [two, { C2: 'main' }, { C1: 'active', C2: 'active' }]), at: 'git clone', say: t('clone تنسخ التاريخ كله، وليس آخر نسخة فقط. وتسمّي الخادم origin.', 'clone copies the whole history, not only the latest version. It names the server origin.') };
      yield { ...view(F, [two, { C2: 'main · feature' }, { C2: 'active' }]), at: 'git switch -c feature', say: t('فرع جديد على جهازك فقط. الخادم لا يعرف عنه شيئًا.', 'A new branch, only on your computer. The server knows nothing about it.') };
      yield { ...view(F, [three, { C2: 'main', C3: 'feature' }, { C3: 'active' }]), at: 'git commit', say: t('اللقطة C3 محلية. لا يراها أحد من الفريق بعد.', 'The commit C3 is local. Nobody on the team can see it yet.') };
      yield { ...view([G[0], G[1], { C2: 'done', C3: 'active' }], [three, { C2: 'main', C3: 'feature' }, {}]), at: 'git push', say: t('push ترفع اللقطات الناقصة، فظهر الفرع feature على الخادم. فرع main لم يتغير.', 'push uploads the missing commits, so the branch feature appears on the server. The branch main has not changed.') };
      yield { ...view(G, [three, { C2: 'main', C3: 'feature' }, {}], pr('active')), at: 'git push', say: t('في الموقع تفتح طلب سحب: «أقترح إدخال feature إلى main». يراجعه زملاؤك.', 'On the website you open a pull request: "I propose bringing feature into main". Your teammates review it.') };
      yield { ...view([H[0], H[1], { C4: 'active' }], [three, { C2: 'main', C3: 'feature' }, {}], pr('done')), at: 'git push', say: t('وافق الفريق ودُمج الطلب. وُلدت لقطة الدمج C4 على الخادم، وليس على جهازك.', 'The team approved and merged it. The merge commit C4 was born on the server, not on your computer.') };
      yield { ...view(H, [three, { C2: '► main', C3: 'feature' }, { C2: 'compare' }]), at: 'git switch main', say: t('رجعت إلى main على جهازك، وهو ما زال عند C2 القديمة.', 'You are back on main on your computer, and it is still at the old C2.') };
      yield { ...view(H, [all, { C2: '► main', C3: 'feature', C4: 'origin/main' }, { C2: 'compare', C4: 'pivot' }]), at: 'git pull', say: t('الجزء الأول من pull هو fetch: نزلت C4، وعرفنا مكان main على الخادم. فرعك لم يتحرك بعد.', 'The first half of pull is fetch: C4 is downloaded, and we know where main is on the server. Your branch has not moved yet.') };
      yield { ...view(H, [all, { C3: 'feature', C4: '► main' }, { C4: 'active' }]), at: 'git pull', say: t('والجزء الثاني دمج: تقدم main إلى C4. جهازك والخادم متطابقان الآن.', 'The second half is a merge: main moves forward to C4. Your computer and the server now match.') };
    },
  },
};
