// عروض المصفوفات: البحث والترتيب والنوافذ. كل دالة تولّد إطارات مشروحة.
import { t as tr } from '../lang.js';
import { item, text, link } from './scene.js';

/** عدد مع الاسم في الإنجليزية: many(1, 'swap') = '1 swap' */
export const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;

const wrap = vals => vals.map((v, i) => ({ id: 'v' + i, v }));
const tall = (v, max) => 0.85 + (v / max) * 3.2;

/** صف أعمدة. tone(i) يحدد اللون، وptr: {اسم المؤشر: مكانه} */
function bars(a, tone = () => 'idle', ptr = {}, { base = 0, lift = {}, max = Math.max(1, ...a.map(o => o.v)), sub = true } = {}) {
  const out = a.map((o, i) => {
    const h = tall(Math.max(0, o.v), max);
    return item(o.id, i * 1.1, base + h / 2 + (lift[o.id] || 0), { h, label: o.v, low: true, tone: tone(i) || 'idle', ...(sub ? { sub: i } : {}) });
  });
  const seats = {};
  for (const [name, i] of Object.entries(ptr)) if (i !== undefined && i !== null) (seats[i] ||= []).push(name);
  for (const [i, names] of Object.entries(seats)) out.push(text('p' + names[0], i * 1.1, base - 1.15, names.join('='), { tone: 'compare', flat: true }));
  return out;
}
const cells = (vals, tone, { y = 0, pre = 'c', sub, x0 = 0, from } = {}) =>
  vals.map((v, i) => item(pre + i, x0 + i * 1.05, y, { label: v, tone: tone(i) || 'idle', ...(sub ? { sub: sub(i) } : {}), ...(from ? { from } : {}) }));

const nums = (def, label = tr('القيم', 'Values')) => ({ key: 'a', label, type: 'nums', def });

const sortDone = (a, say) => ({ items: bars(a, () => 'done'), say });

export default {
  'array-insert': {
    title: tr('الإضافة في وسط مصفوفة', 'Inserting into the middle of an array'), group: 'struct',
    params: [nums('12, 24, 36, 48, 60'), { key: 'pos', label: tr('المكان', 'Index'), type: 'num', def: 2 }, { key: 'value', label: tr('القيمة', 'Value'), type: 'num', def: 42 }],
    *make({ a: vals, pos, value }) {
      pos = Math.max(0, Math.min(vals.length, pos));
      const n = vals.length, ids = vals.map((v, i) => ({ id: 'v' + i, v }));
      const slots = Array.from({ length: n + 1 }, (_, i) => item('s' + i, i * 1.1, -0.72, { h: 0.22, d: 1.05, w: 1.02, tone: 'dim', sub: i }));
      const row = (places, tone = () => 'idle', extra = []) => [...slots, ...ids.map((o, k) => item(o.id, places[k] * 1.1, 0, { label: o.v, tone: tone(k) })), ...extra];
      const pl = ids.map((_, i) => i), wait = item('new', pos * 1.1, 2.2, { label: value, tone: 'pivot' });
      yield { items: row(pl, () => 'idle', [wait]), at: 'a.append(None)', say: tr(`نريد وضع ${value} في المكان ${pos}. نضيف أولًا خانة فارغة في النهاية.`, `We want ${value} at index ${pos}. An array has no gaps, so we first add an empty slot at the end.`) };
      let moves = 0;
      for (let i = n; i > pos; i--) {
        pl[i - 1] = i; moves++;
        yield { items: row(pl, k => k === i - 1 ? 'active' : 'idle', [wait]), at: 'a[i] = a[i - 1]', vars: tr(`i = ${i} · الإزاحات = ${moves}`, `i = ${i} · shifts = ${moves}`), say: tr(`انقل ${ids[i - 1].v} خانة إلى اليمين. بدأنا من الآخر حتى لا نكتب فوق قيمة لم تُنقل بعد.`, `Move ${ids[i - 1].v} one slot to the right. We start from the end so that we never overwrite a value that has not moved yet.`) };
      }
      yield { items: row(pl, () => 'idle', [{ ...wait, y: 0, tone: 'done' }]), at: 'a[pos] = value', vars: tr(`الإزاحات = ${moves}`, `shifts = ${moves}`), say: tr(`الخانة صارت فارغة، فوضعنا فيها ${value}. احتجنا ${moves} إزاحة. لو أضفنا في البداية لتحركت كل العناصر.`, `The slot is free now, so ${value} goes in. That took ${many(moves, 'shift')}. Inserting at the very start would have moved every element.`) };
    },
  },
  linear: {
    title: tr('البحث الخطي', 'Linear search'), group: 'search', lesson: 'search',
    code: `def linear_search(a, target):
    for i in range(len(a)):
        if a[i] == target:
            return i
    return -1`,
    params: [nums('7, 3, 9, 1, 8, 4'), { key: 't', label: tr('الهدف', 'Target'), type: 'num', def: 8 }],
    *make({ a: vals, t }) {
      const a = wrap(vals);
      yield { items: bars(a), at: 'def linear', say: tr(`نبحث عن ${t}. القائمة غير مرتبة، فلا يوجد أمامنا إلا الفحص واحدًا واحدًا.`, `We are looking for ${t}. The list is not sorted, so nothing tells us where to look: we have to check one by one.`) };
      for (let i = 0; i < a.length; i++) {
        const hit = a[i].v === t;
        yield { items: bars(a, k => k < i ? 'dim' : k === i ? (hit ? 'done' : 'compare') : 'idle', { i }), at: hit ? 'return i' : 'if a[i] == target', vars: tr(`i = ${i} · المقارنات = ${i + 1}`, `i = ${i} · comparisons = ${i + 1}`), say: hit ? tr(`وجدنا ${t} في المكان ${i} بعد ${i + 1} مقارنة.`, `Found ${t} at index ${i} after ${many(i + 1, 'comparison')}.`) : tr(`${a[i].v} ليس ${t}، ننتقل إلى التالي.`, `${a[i].v} is not ${t}, so we move on to the next one.`) };
        if (hit) return;
      }
      yield { items: bars(a, () => 'dim'), at: 'return -1', say: tr(`فحصنا كل العناصر ولم نجد ${t}. هذه أسوأ حالة: ${a.length} مقارنة.`, `We checked every element and ${t} is not there. This is the worst case: ${many(a.length, 'comparison')}.`) };
    },
  },
  'binary-search': {
    title: tr('البحث الثنائي', 'Binary search'), group: 'search',
    params: [nums('3, 7, 12, 18, 25, 31, 44, 58, 63', tr('القيم (سنرتبها لك)', 'Values (we sort them for you)')), { key: 't', label: tr('الهدف', 'Target'), type: 'num', def: 44 }],
    *make({ a: vals, t }) {
      const a = wrap([...vals].sort((x, y) => x - y));
      let lo = 0, hi = a.length - 1, steps = 0;
      const tone = (mid, c) => k => k < lo || k > hi ? 'dim' : k === mid ? c : 'idle';
      yield { items: bars(a, tone(-1), { lo, hi }), at: 'hi = len(a) - 1', vars: `lo = ${lo} · hi = ${hi}`, say: tr(`القائمة مرتبة، ونبحث عن ${t}. الهدف ممكن في أي مكان بين lo و hi.`, `The list is sorted and we are looking for ${t}. It could be anywhere between lo and hi.`) };
      while (lo <= hi) {
        const mid = (lo + hi) >> 1; steps++;
        const v = `lo = ${lo} · hi = ${hi} · mid = ${mid}`;
        yield { items: bars(a, tone(mid, 'compare'), { lo, mid, hi }), at: 'mid = (lo + hi) // 2', vars: v, say: tr(`المحاولة ${steps}: نفتح من الوسط، المكان ${mid}، وقيمته ${a[mid].v}.`, `Try ${steps}: look at the middle, index ${mid}. The value there is ${a[mid].v}.`) };
        if (a[mid].v === t) { yield { items: bars(a, k => k === mid ? 'done' : 'dim', { mid }), at: 'return mid', vars: v, say: tr(`وجدنا ${t} بعد ${steps} محاولة فقط من أصل ${a.length} عنصرًا.`, `Found ${t} after only ${many(steps, 'try', 'tries')} in a list of ${many(a.length, 'element')}.`) }; return; }
        const right = a[mid].v < t;
        if (right) lo = mid + 1; else hi = mid - 1;
        yield { items: bars(a, tone(-1), lo <= hi ? { lo, hi } : {}), at: right ? 'lo = mid + 1' : 'hi = mid - 1', vars: `lo = ${lo} · hi = ${hi}`, say: right ? tr(`${a[mid].v} أصغر من ${t}، إذن كل ما على يساره أصغر أيضًا. حذفنا النصف الأيسر.`, `${a[mid].v} is smaller than ${t}, so everything to its left is too small as well. We drop the left half.`) : tr(`${a[mid].v} أكبر من ${t}، إذن كل ما على يمينه أكبر أيضًا. حذفنا النصف الأيمن.`, `${a[mid].v} is bigger than ${t}, so everything to its right is too big as well. We drop the right half.`) };
      }
      yield { items: bars(a, () => 'dim'), at: 'return -1', say: tr(`تجاوز lo قيمة hi، فالمنطقة فارغة: ${t} غير موجود.`, `lo has passed hi, so there is nowhere left to look: ${t} is not in the list.`) };
    },
  },
  bubble: {
    title: tr('ترتيب الفقاعات', 'Bubble sort'), group: 'sort', lesson: 'bubble-sort',
    params: [nums('6, 3, 8, 2, 7, 4')],
    *make({ a: vals }) {
      const a = wrap(vals), n = a.length; let cmp = 0, sw = 0, end = n - 1;
      const v = () => tr(`المقارنات = ${cmp} · التبديلات = ${sw}`, `comparisons = ${cmp} · swaps = ${sw}`);
      yield { items: bars(a), at: 'n = len(a)', say: tr('ارتفاع كل عمود هو قيمته. نريدها من الأقصر إلى الأطول.', 'The height of each bar is its value. We want them from shortest to tallest.') };
      for (; end > 0; end--) {
        let swapped = false;
        for (let j = 0; j < end; j++) {
          cmp++;
          const big = a[j].v > a[j + 1].v;
          const tone = c => k => k > end ? 'done' : k === j || k === j + 1 ? c : 'idle';
          yield { items: bars(a, tone('compare'), { j }), at: 'if a[j] > a[j + 1]', vars: v(), say: big ? tr(`${a[j].v} أكبر من ${a[j + 1].v}، والأكبر يجب أن يكون على اليمين. سنبدّل.`, `${a[j].v} is bigger than ${a[j + 1].v}, and the bigger one belongs on the right. We will swap them.`) : tr(`${a[j].v} ليس أكبر من ${a[j + 1].v}. الترتيب صحيح، نتركهما.`, `${a[j].v} is not bigger than ${a[j + 1].v}. They are already in order, so we leave them.`) };
          if (big) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]]; sw++; swapped = true;
            yield { items: bars(a, tone('active'), { j }), at: 'a[j], a[j + 1] = ', vars: v(), say: tr(`بدّلنا. ${a[j + 1].v} يتقدم خطوة نحو النهاية.`, `Swapped. ${a[j + 1].v} is one step closer to the end.`) };
          }
        }
        if (!swapped) { yield { items: bars(a, k => k > end ? 'done' : 'active'), at: 'if not swapped', vars: v(), say: tr('مرور كامل بلا أي تبديل. إذن القائمة مرتبة ونتوقف مبكرًا.', 'A full pass without a single swap means the list is already sorted, so we can stop early.') }; break; }
        yield { items: bars(a, k => k >= end ? 'done' : 'idle'), at: 'for end in range', vars: v(), say: tr(`انتهى المرور: ${a[end].v} وصل إلى مكانه النهائي ولن نلمسه بعد الآن.`, `The pass is over: ${a[end].v} has reached its final place, and we will not touch it again.`) };
      }
      yield { ...sortDone(a, tr(`انتهى الترتيب بعد ${cmp} مقارنة و${sw} تبديل.`, `Sorted after ${many(cmp, 'comparison')} and ${many(sw, 'swap')}.`)), at: 'return a', vars: v() };
    },
  },
  selection: {
    title: tr('ترتيب الاختيار', 'Selection sort'), group: 'sort', lesson: 'selection-insertion',
    code: `def selection_sort(a):
    for i in range(len(a) - 1):
        small = i
        for j in range(i + 1, len(a)):
            if a[j] < a[small]:
                small = j
        a[i], a[small] = a[small], a[i]
    return a`,
    params: [nums('6, 3, 8, 2, 7, 4')],
    *make({ a: vals }) {
      const a = wrap(vals), n = a.length; let cmp = 0;
      for (let i = 0; i < n - 1; i++) {
        let small = i;
        const tone = j => k => k < i ? 'done' : k === small ? 'pivot' : k === j ? 'compare' : 'idle';
        yield { items: bars(a, tone(-1), { i }), at: 'small = i', vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`), say: tr(`نبحث عن الأصغر من المكان ${i} حتى النهاية. نفترض مؤقتًا أنه ${a[i].v}.`, `We look for the smallest value from index ${i} to the end. For now we assume it is ${a[i].v}.`) };
        for (let j = i + 1; j < n; j++) {
          cmp++; const less = a[j].v < a[small].v, was = a[small].v;
          yield { items: bars(a, tone(j), { i, j }), at: 'if a[j] < a[small]', vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`), say: less ? tr(`${a[j].v} أصغر من ${was}، فهو المرشح الجديد.`, `${a[j].v} is smaller than ${was}, so it is the new candidate.`) : tr(`${a[j].v} ليس أصغر من ${was}.`, `${a[j].v} is not smaller than ${was}.`) };
          if (less) small = j;
        }
        [a[i], a[small]] = [a[small], a[i]];
        yield { items: bars(a, k => k <= i ? 'done' : 'idle', { i }), at: 'a[i], a[small] =', vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`), say: tr(`وضعنا الأصغر ${a[i].v} في المكان ${i}. هذا مكانه النهائي.`, `The smallest one, ${a[i].v}, goes to index ${i}. That is its final place.`) };
      }
      yield { ...sortDone(a, tr(`انتهى بعد ${cmp} مقارنة، ونفس العدد حتى لو كانت القائمة مرتبة أصلًا.`, `Done after ${many(cmp, 'comparison')}. A list that was already sorted would need exactly as many.`)), at: 'return a' };
    },
  },
  insertion: {
    title: tr('ترتيب الإدراج', 'Insertion sort'), group: 'sort', lesson: 'selection-insertion',
    params: [nums('6, 3, 8, 2, 7, 4')],
    *make({ a: vals }) {
      const a = wrap(vals), n = a.length, max = Math.max(...vals); let moves = 0;
      const draw = (order, key, tone) => { // order: مصفوفة فيها فراغ null
        const list = order.flatMap((o, i) => { if (!o) return []; const h = tall(o.v, max); return [item(o.id, i * 1.1, h / 2, { h, low: true, label: o.v, tone: tone(i, o) })]; });
        if (key) { const h = tall(key.o.v, max); list.push(item(key.o.id, key.x * 1.1, h / 2 + 4.6, { h, low: true, label: key.o.v, tone: 'active' })); }
        return list;
      };
      yield { items: draw(a, null, i => i === 0 ? 'done' : 'idle'), at: 'for i in range', say: tr('عنصر واحد وحده مرتب دائمًا. الجزء الأخضر على اليسار سيبقى مرتبًا طوال الوقت.', 'One element on its own is always sorted. The green part on the left will stay sorted the whole time.') };
      for (let i = 1; i < n; i++) {
        const key = a[i], row = [...a]; row[i] = null; let j = i - 1;
        yield { items: draw(row, { o: key, x: i }, k => k < i ? 'done' : 'idle'), at: 'key = a[i]', vars: tr(`key = ${key.v} · الإزاحات = ${moves}`, `key = ${key.v} · shifts = ${moves}`), say: tr(`نرفع ${key.v} مثل ورقة لعب، ونبحث عن مكانها بين الأوراق المرتبة.`, `We lift ${key.v} like a playing card and look for its place among the cards that are already sorted.`) };
        while (j >= 0 && row[j].v > key.v) {
          row[j + 1] = row[j]; row[j] = null; moves++;
          const at = j;
          yield { items: draw(row, { o: key, x: at }, k => k === at + 1 ? 'compare' : k <= i ? 'done' : 'idle'), at: 'a[j + 1] = a[j]', vars: tr(`key = ${key.v} · الإزاحات = ${moves}`, `key = ${key.v} · shifts = ${moves}`), say: tr(`${row[j + 1].v} أكبر من ${key.v}، فيتحرك خطوة لليمين.`, `${row[j + 1].v} is bigger than ${key.v}, so it moves one step right to make room.`) };
          j--;
        }
        row[j + 1] = key; for (let k = 0; k < n; k++) a[k] = row[k];
        yield { items: draw(a, null, k => k === j + 1 ? 'active' : k <= i ? 'done' : 'idle'), at: 'a[j + 1] = key', vars: tr(`الإزاحات = ${moves}`, `shifts = ${moves}`), say: j < 0 ? tr(`وصلنا إلى البداية، فمكان ${key.v} هو الأول.`, `We reached the start, so ${key.v} goes first.`) : tr(`${a[j].v} ليس أكبر من ${key.v}، إذن هذا هو المكان.`, `${a[j].v} is not bigger than ${key.v}, so this is the right place.`) };
      }
      yield { ...sortDone(a, tr(`انتهى بعد ${moves} إزاحة. جرّب قائمة شبه مرتبة وستجد العدد صغيرًا جدًا.`, `Done after ${many(moves, 'shift')}. Try a list that is almost sorted and you will see a very small number.`)), at: 'return a' };
    },
  },
  merge: {
    title: tr('ترتيب الدمج', 'Merge sort'), group: 'sort', lesson: 'merge-sort',
    params: [nums('6, 3, 8, 2, 7, 4, 1, 5')],
    *make({ a: vals }) {
      const a = wrap(vals), n = a.length, max = Math.max(...vals), out = []; let cmp = 0;
      const low = -5.6;
      const draw = (top, bottom, tone) => [
        ...top.flatMap((o, i) => o ? [bar(o, i, 0, tone(o, i))] : []),
        ...bottom.map(b => bar(b.o, b.x, low, tone(b.o, b.x)))];
      const bar = (o, x, base, tone) => { const h = tall(o.v, max); return item(o.id, x * 1.1, base + h / 2, { h, low: true, label: o.v, tone }); };
      const floor = [text('t1', -1.9, 0.6, tr('القائمة', 'List'), { w: 2, h: .55 }), text('t2', -1.9, low + 0.6, tr('للدمج', 'Merging'), { w: 2, h: .55 })];
      const done = new Set();
      function* sort(lo, hi) {
        if (hi - lo <= 1) return;
        const mid = (lo + hi) >> 1;
        yield { items: [...draw(a, [], (o, i) => i < lo || i >= hi ? 'dim' : i < mid ? 'idle' : 'pivot'), ...floor], at: 'mid = (lo + hi) // 2', vars: tr(`من ${lo} إلى ${hi - 1}`, `from ${lo} to ${hi - 1}`), say: tr(`نقسم هذا الجزء إلى نصفين: ${mid - lo} على اليسار و${hi - mid} على اليمين.`, `We split this part into two halves: ${mid - lo} on the left and ${hi - mid} on the right.`) };
        yield* sort(lo, mid); yield* sort(mid, hi);
        const L = a.slice(lo, mid), R = a.slice(mid, hi), top = [...a];
        for (let k = lo; k < hi; k++) top[k] = null;
        const rest = () => [...L.slice(i).map((o, k) => ({ o, x: lo + i + k })), ...R.slice(j).map((o, k) => ({ o, x: mid + j + k }))];
        let i = 0, j = 0;
        const tone = o => L.includes(o) ? 'idle' : R.includes(o) ? 'pivot' : 'dim';
        yield { items: [...draw(top, rest(), tone), ...floor], at: 'left = a[lo:mid]', vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`), say: tr('النصفان مرتبان. ننزلهما جانبًا، ثم نأخذ الأصغر من بدايتيهما كل مرة.', 'Both halves are sorted. We set them aside, then keep taking the smaller of their two front values.') };
        for (let k = lo; k < hi; k++) {
          const left = j === R.length || (i < L.length && L[i].v <= R[j].v);
          const both = i < L.length && j < R.length; if (both) cmp++;
          const pair = both ? [L[i].v, R[j].v] : null;
          const o = left ? L[i++] : R[j++];
          top[k] = o; a[k] = o;
          yield { items: [...draw(top, rest(), x => x === o ? 'active' : top.includes(x) && top.indexOf(x) >= lo && top.indexOf(x) < hi ? 'done' : tone(x)), ...floor], at: left ? 'a[k] = left[i]' : 'a[k] = right[j]', vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`), say: pair ? tr(`بين ${pair[0]} و${pair[1]} الأصغر هو ${o.v}، فيصعد.`, `The front values are ${pair[0]} and ${pair[1]}. We take ${o.v}, because nothing left in either half is smaller.`) : tr(`النصف الآخر انتهى، فنأخذ ${o.v} مباشرة.`, `The other half is used up, so we take ${o.v} without comparing.`) };
        }
      }
      yield { items: [...draw(a, [], () => 'idle'), ...floor], at: 'def merge_sort', say: tr('الفكرة: دمج قائمتين مرتبتين سهل. فلنقسم حتى نصل إلى عنصر واحد، ثم ندمج صعودًا.', 'The idea: merging two sorted lists is easy. So we split until each part has one element, then merge our way back up.') };
      yield* sort(0, n);
      yield { items: [...draw(a, [], () => 'done'), ...floor], line: 0, say: tr(`انتهى بعد ${cmp} مقارنة. قارن هذا العدد بترتيب الفقاعات على نفس القيم.`, `Done after ${many(cmp, 'comparison')}. Compare that with bubble sort on the same values.`), vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`) };
    },
  },
  quick: {
    title: tr('الترتيب السريع', 'Quick sort'), group: 'sort', lesson: 'quick-sort',
    params: [nums('6, 3, 8, 2, 7, 1, 5')],
    *make({ a: vals }) {
      const a = wrap(vals), fixed = new Set(); let cmp = 0;
      yield { items: bars(a), at: 'def quick_sort', say: tr('سنختار آخر عنصر محورًا، ونضع الأصغر على يساره والأكبر على يمينه.', 'We will use the last element as the pivot, and put smaller values on its left and bigger ones on its right.') };
      function* sort(lo, hi) {
        if (lo > hi) return;
        if (lo === hi) { fixed.add(a[lo].id); return; }
        const p = a[hi]; let i = lo;
        const tone = j => k => fixed.has(a[k].id) ? 'done' : k < lo || k > hi ? 'dim' : a[k] === p ? 'pivot' : k === j ? 'compare' : k < i ? 'active' : 'idle';
        yield { items: bars(a, tone(-1), { i }), at: 'pivot = a[hi]', vars: tr(`المحور = ${p.v} · المقارنات = ${cmp}`, `pivot = ${p.v} · comparisons = ${cmp}`), say: tr(`المحور هو ${p.v}. المنطقة الصفراء ستجمع كل ما هو أصغر منه، وهي فارغة الآن.`, `The pivot is ${p.v}. The yellow zone will collect everything smaller than it. It is still empty.`) };
        for (let j = lo; j < hi; j++) {
          cmp++; const less = a[j].v < p.v, val = a[j].v;
          yield { items: bars(a, tone(j), { i, j }), at: 'if a[j] < pivot', vars: tr(`المحور = ${p.v} · المقارنات = ${cmp}`, `pivot = ${p.v} · comparisons = ${cmp}`), say: less ? tr(`${val} أصغر من المحور، ننقله إلى المنطقة الصفراء.`, `${val} is smaller than the pivot, so we move it into the yellow zone.`) : tr(`${val} ليس أصغر من المحور، يبقى مكانه.`, `${val} is not smaller than the pivot, so it stays where it is.`) };
          if (less) { [a[i], a[j]] = [a[j], a[i]]; i++; yield { items: bars(a, tone(-1), { i, j }), at: 'a[i], a[j] =', vars: tr(`المحور = ${p.v} · المقارنات = ${cmp}`, `pivot = ${p.v} · comparisons = ${cmp}`), say: tr(`كبرت منطقة الأصغر، وفيها الآن ${i - lo}.`, `The zone of smaller values grew. It now holds ${i - lo}.`) }; }
        }
        [a[i], a[hi]] = [a[hi], a[i]]; fixed.add(p.id);
        yield { items: bars(a, tone(-1), { i }), at: 'a[i], a[hi] =', vars: tr(`المقارنات = ${cmp}`, `comparisons = ${cmp}`), say: tr(`وضعنا المحور ${p.v} بين المنطقتين. هذا مكانه النهائي، ونكرر على الجانبين.`, `The pivot ${p.v} goes between the two zones. That is its final place, and we repeat the same thing on each side.`) };
        yield* sort(lo, i - 1); yield* sort(i + 1, hi);
      }
      yield* sort(0, a.length - 1);
      yield { ...sortDone(a, tr(`انتهى بعد ${cmp} مقارنة. جرّب قائمة مرتبة مثل 1,2,3,4,5 وراقب كيف يزيد العمل.`, `Done after ${many(cmp, 'comparison')}. Try a sorted list like 1,2,3,4,5 and watch the work grow.`)), line: 0 };
    },
  },
  'two-pointers': {
    title: tr('المؤشران', 'Two pointers'), group: 'tech', params: [nums('2, 4, 7, 9, 12, 15', tr('القيم (سنرتبها لك)', 'Values (we sort them for you)')), { key: 't', label: tr('المجموع المطلوب', 'Target sum'), type: 'num', def: 16 }],
    *make({ a: vals, t }) {
      const a = wrap([...vals].sort((x, y) => x - y)); let l = 0, r = a.length - 1;
      const tone = c => k => k < l || k > r ? 'dim' : k === l || k === r ? c : 'idle';
      yield { items: bars(a, tone('active'), { left: l, right: r }), at: 'right = len(a) - 1', say: tr(`نريد عددين مجموعهما ${t}. نبدأ بالأصغر والأكبر.`, `We want two numbers that add up to ${t}. We start with the smallest and the biggest.`) };
      while (l < r) {
        const s = a[l].v + a[r].v;
        if (s === t) { yield { items: bars(a, k => k === l || k === r ? 'done' : 'dim', { left: l, right: r }), at: 'return [left, right]', vars: `total = ${s}`, say: tr(`${a[l].v} + ${a[r].v} = ${t}. وجدنا الحل في مرور واحد.`, `${a[l].v} + ${a[r].v} = ${t}. We found the answer in a single pass.`) }; return; }
        yield { items: bars(a, tone('compare'), { left: l, right: r }), at: 'total = a[left]', vars: `total = ${s}`, say: tr(`${a[l].v} + ${a[r].v} = ${s}، وهو ${s < t ? 'أصغر' : 'أكبر'} من ${t}.`, `${a[l].v} + ${a[r].v} = ${s}, which is ${s < t ? 'less' : 'more'} than ${t}.`) };
        const gone = s < t ? a[l].v : a[r].v; if (s < t) l++; else r--;
        yield { items: bars(a, tone('active'), l === r ? { left: l } : { left: l, right: r }), at: s < t ? 'left += 1' : 'right -= 1', say: s < t ? tr(`${gone} مع أكبر عدد متاح لا يكفي، فلا فائدة منه. نحرّك الأيسر.`, `${gone} is too small even with the biggest number left, so it can never work. We move the left pointer.`) : tr(`${gone} مع أصغر عدد متاح أكثر من المطلوب. نحرّك الأيمن.`, `${gone} is too big even with the smallest number left, so it can never work. We move the right pointer.`) };
      }
      yield { items: bars(a, () => 'dim'), at: 'return []', say: tr(`التقى المؤشران: لا يوجد عددان مجموعهما ${t}.`, `The pointers met: no two numbers add up to ${t}.`) };
    },
  },
  sliding: {
    title: tr('النافذة المنزلقة', 'Sliding window'), group: 'tech', lesson: 'sliding-window', params: [nums('4, 2, 9, 7, 1, 8, 3'), { key: 'k', label: tr('طول النافذة', 'Window size'), type: 'num', def: 3 }],
    *make({ a: vals, k }) {
      k = Math.max(1, Math.min(vals.length, k));
      const a = wrap(vals); let total = vals.slice(0, k).reduce((x, y) => x + y, 0), best = total, bestAt = 0;
      yield { items: bars(a, i => i < k ? 'active' : 'idle'), at: 'total = sum', vars: `total = ${total} · best = ${best}`, say: tr(`نجمع أول ${k} عناصر مرة واحدة فقط: ${total}.`, `We add up the first ${many(k, 'element')} just once: ${total}.`) };
      for (let r = k; r < a.length; r++) {
        const out = r - k;
        yield { items: bars(a, i => i === r ? 'done' : i === out ? 'compare' : i > out && i < r ? 'active' : 'idle'), at: 'total += a[right]', vars: `total = ${total} + ${a[r].v} − ${a[out].v}`, say: tr(`النافذة تتحرك: يدخل ${a[r].v} ويخرج ${a[out].v}. الباقي لا نعيد جمعه.`, `The window moves: ${a[r].v} comes in and ${a[out].v} goes out. The rest is already in the total, so we do not add it again.`) };
        total += a[r].v - a[out].v; const better = total > best; if (better) { best = total; bestAt = out + 1; }
        yield { items: bars(a, i => i > out && i <= r ? 'active' : 'idle'), at: 'best = max', vars: `total = ${total} · best = ${best}`, say: better ? tr(`المجموع ${total} هو الأعلى حتى الآن.`, `The total ${total} is the highest so far.`) : tr(`المجموع ${total}، والأعلى ما زال ${best}.`, `The total is ${total}, and the highest is still ${best}.`) };
      }
      yield { items: bars(a, i => i >= bestAt && i < bestAt + k ? 'done' : 'dim'), at: 'return best', vars: `best = ${best}`, say: tr(`أعلى مجموع لـ ${k} عناصر متتالية هو ${best}.`, `The highest total for ${many(k, 'element')} in a row is ${best}.`) };
    },
  },
  coins: {
    title: tr('أقل عدد من العملات', 'Fewest coins'), group: 'dp', lesson: 'dp', params: [{ key: 'a', label: tr('العملات', 'Coins'), type: 'nums', def: '1, 3, 4' }, { key: 'n', label: tr('المبلغ (حتى 10)', 'Amount (up to 10)'), type: 'num', def: 6 }],
    *make({ a: coins, n }) {
      n = Math.max(1, Math.min(10, n)); coins = coins.slice(0, 4);
      const best = [0, ...Array(n).fill(Infinity)], show = v => v === Infinity ? '∞' : v, pick = [];
      const row = (tone, links = []) => ({ items: cells(best.map(show), tone, { sub: i => i }), links });
      yield { ...row(i => i === 0 ? 'done' : 'dim'), at: 'best = [0]', say: tr('كل خانة تجيب: كم أقل عدد عملات لهذا المبلغ؟ المبلغ 0 يحتاج 0 عملة، والباقي لا نعرفه بعد.', 'Each cell answers one question: what is the fewest coins for this amount? Amount 0 needs 0 coins, and we do not know the rest yet.') };
      for (let x = 1; x <= n; x++) {
        for (const c of coins) {
          if (c > x || c < 1) continue;
          const cand = best[x - c] + 1, better = cand < best[x];
          const s = tr(`آخر عملة ${c}: نحتاج جواب المبلغ ${x - c} وهو ${show(best[x - c])}، ثم عملة واحدة = ${show(cand)}. ${better ? 'أفضل مما عندنا، نحفظه.' : 'ليس أفضل من ' + show(best[x]) + '.'}`, `Last coin ${c}: we take the answer for amount ${x - c}, which is ${show(best[x - c])}, and add one coin = ${show(cand)}. ${better ? 'That beats what we had, so we save it.' : 'That does not beat ' + show(best[x]) + '.'}`);
          if (better) { best[x] = cand; pick[x] = c; }
          yield { ...row(i => i === x ? 'active' : i === x - c ? 'compare' : i < x ? 'done' : 'dim'), at: better ? 'best[x] = best' : 'if c <= x', vars: `x = ${x} · c = ${c}`, say: s };
        }
      }
      const used = []; for (let x = n; x > 0 && pick[x]; x -= pick[x]) used.push(pick[x]);
      yield { ...row(i => i === n ? 'done' : 'idle'), at: 'return best[amount]', say: best[n] === Infinity ? tr(`لا يمكن تكوين ${n} بهذه العملات.`, `These coins cannot make ${n}.`) : tr(`الجواب للمبلغ ${n}: ${best[n]} عملات، وهي ${used.join(' + ')}.`, `The answer for amount ${n} is ${many(best[n], 'coin')}: ${used.join(' + ')}.`) };
    },
  },
  knapsack: {
    title: tr('مسألة الحقيبة', 'The knapsack problem'), group: 'dp', params: [{ key: 'cap', label: tr('السعة (حتى 8)', 'Capacity (up to 8)'), type: 'num', def: 5 }],
    *make({ cap }) {
      cap = Math.max(1, Math.min(8, cap));
      const items = [[1, 2], [3, 5], [2, 4]], n = items.length, t = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0));
      const x = w => 2 + w * 1.05, y = i => -i * 1.05;
      const heads = [...items.map(([w, v], i) => text('h' + i, -0.6, y(i + 1), tr(`وزن ${w} قيمة ${v}`, `weight ${w} value ${v}`), { w: 3.6, h: .6 })), ...Array.from({ length: cap + 1 }, (_, w) => text('w' + w, x(w), 1, w, { w: 1, h: .6 })), text('hc', -0.6, 1, tr('السعة', 'capacity'), { w: 3, h: .6 })];
      const draw = (tone, filled) => [...heads, ...t.flatMap((r, i) => r.map((v, w) => { const on = i < filled[0] || (i === filled[0] && w <= filled[1]); const d = 0.3 + (on ? v * 0.16 : 0); return item(`t${i}_${w}`, x(w), y(i), { z: d / 2, d, label: on ? v : '', tone: tone(i, w) || (on ? 'idle' : 'dim'), flat: true }); }))];
      yield { items: draw(() => '', [0, cap]), at: 't = [[0]', say: tr('الصف الأول: بلا أغراض تكون القيمة 0 لكل السعات. بروز الخانة يمثل قيمتها.', 'First row: with no items the value is 0 for every capacity. The further a cell sticks out, the more it is worth.') };
      for (let i = 1; i <= n; i++) for (let w = 0; w <= cap; w++) {
        const [wt, val] = items[i - 1], skip = t[i - 1][w], take = wt <= w ? val + t[i - 1][w - wt] : -1;
        t[i][w] = Math.max(skip, take);
        const won = take > skip;
        yield { items: draw((r, c) => r === i && c === w ? 'active' : r === i - 1 && c === w ? (won ? 'compare' : 'done') : r === i - 1 && take >= 0 && c === w - wt ? (won ? 'done' : 'compare') : '', [i, w]), at: won ? 't[i][w] = take' : take < 0 ? 't[i][w] = t[i - 1][w]' : 'if take > t[i][w]', vars: tr(`ترك = ${skip} · أخذ = ${take < 0 ? 'لا يتسع' : take}`, `skip = ${skip} · take = ${take < 0 ? 'does not fit' : take}`), say: take < 0 ? tr(`السعة ${w} لا تتسع لوزن ${wt}، فننقل القيمة من الأعلى.`, `Capacity ${w} cannot hold a weight of ${wt}, so we copy the value from the row above.`) : won ? tr(`نأخذه: ${val} + أفضل قيمة للسعة الباقية ${w - wt} = ${take}، أكبر من ${skip}.`, `We take it: ${val} + the best value for the ${w - wt} capacity left = ${take}, which is more than ${skip}.`) : tr(`الأخذ يعطي ${take} والترك ${skip}، فالترك لا يخسر شيئًا.`, `Taking it gives ${take} and skipping it gives ${skip}, so we lose nothing by skipping.`) };
      }
      yield { items: draw((r, c) => r === n && c === cap ? 'done' : '', [n, cap]), at: 'return t[n][capacity]', say: tr(`أكبر قيمة للسعة ${cap} هي ${t[n][cap]}.`, `The highest value for capacity ${cap} is ${t[n][cap]}.`) };
    },
  },
  kmp: {
    title: tr('البحث في النص KMP', 'KMP text search'), group: 'tech', params: [{ key: 's', label: tr('النص', 'Text'), type: 'text', def: 'abababcab' }, { key: 'p', label: tr('الكلمة', 'Word'), type: 'text', def: 'ababc' }],
    *make({ s, p }) {
      s = s.slice(0, 14) || 'a'; p = p.slice(0, 7) || 'a';
      const fail = [0]; for (let i = 1, k = 0; i < p.length; i++) { while (k && p[i] !== p[k]) k = fail[k - 1]; if (p[i] === p[k]) k++; fail[i] = k; }
      const draw = (i, k, mark) => [...cells([...s], j => j >= i - k && j < i ? 'done' : j === i ? mark : 'idle', { y: 2, pre: 's', sub: j => j }), ...cells([...p], j => j < k ? 'done' : j === k ? mark : 'dim', { y: 0, pre: 'w', x0: (i - k) * 1.05, sub: j => fail[j] })];
      yield { items: draw(0, 0, 'idle'), at: 'fail = build_fail(word)~1', say: tr('فوق النص، وتحته الكلمة. الأرقام تحت الكلمة هي جدول fail: إلى أي طول نرجع عند الاختلاف.', 'The text is on top and the word is below it. The numbers under the word are the fail table: how much of the match we can keep after a mismatch.') };
      let k = 0;
      for (let i = 0; i < s.length; i++) {
        while (k > 0 && s[i] !== p[k]) {
          yield { items: draw(i, k, 'compare'), at: 'while k > 0 and text[i]', vars: `i = ${i} · k = ${k}`, say: tr(`الحرف ${s[i]} لا يساوي ${p[k]}. لكننا نعرف أن آخر ${fail[k - 1]} من الحروف المطابقة هي بداية الكلمة أيضًا.`, `${s[i]} does not match ${p[k]}. ${fail[k - 1] ? `But we know the last ${many(fail[k - 1], 'matched letter')} can also start the word, so we keep that much.` : 'No ending of the matched part can start the word, so we go back to its first letter.'}`) };
          k = fail[k - 1];
          yield { items: draw(i, k, 'active'), at: 'k = fail[k - 1]~2', vars: `i = ${i} · k = ${k}`, say: tr(`نزيح الكلمة ونكمل من ${k}. لاحظ أن مكاننا في النص لم يرجع.`, `We slide the word along and continue from position ${k} in it. Notice that our place in the text never went back.`) };
        }
        if (s[i] === p[k]) { yield { items: draw(i, k, 'active'), at: 'if text[i] == word[k]', vars: `i = ${i} · k = ${k + 1}`, say: tr(`${s[i]} = ${p[k]}، تطابق. طول التطابق الآن ${k + 1}.`, `${s[i]} = ${p[k]}, a match. The match is now ${k + 1} long.`) }; k++; }
        else yield { items: draw(i, k, 'compare'), at: 'if text[i] == word[k]', vars: `i = ${i} · k = 0`, say: tr(`${s[i]} لا يساوي أول حرف ${p[0]}. ننتقل إلى الحرف التالي في النص.`, `${s[i]} is not the first letter ${p[0]}, so no match can start here. We go to the next letter of the text.`) };
        if (k === p.length) { yield { items: draw(i + 1, k, 'idle'), at: 'return i - k + 1', say: tr(`وجدنا الكلمة كاملة، وتبدأ من المكان ${i - k + 1}.`, `We found the whole word. It starts at index ${i - k + 1}.`) }; return; }
      }
      yield { items: cells([...s], () => 'dim', { y: 2, pre: 's', sub: j => j }), at: 'return -1', say: tr('انتهى النص ولم نجد الكلمة.', 'The text ended and we did not find the word.') };
    },
  },
  bigo: {
    title: tr('نمو عدد الخطوات', 'How the number of steps grows'), group: 'search', lesson: 'big-o', params: [],
    *make() {
      const f = [['O(1)', () => 1], ['O(log n)', n => Math.log2(n)], ['O(n)', n => n], ['O(n log n)', n => n * Math.log2(n)], ['O(n²)', n => n * n]];
      const say = { 2: tr('مع عنصرين فقط كل الخوارزميات تبدو متشابهة. ارتفاع العمود هو عدد الخطوات.', 'With only two elements every algorithm looks much the same. The height of a bar is its number of steps.'), 4: tr('ضاعفنا البيانات إلى 4. بدأ الفرق يظهر.', 'We doubled the data to 4, and the gap is starting to show.'), 8: tr('عند 8 عناصر صار O(n²) يعمل 64 خطوة، وO(log n) ثلاثًا فقط.', 'At 8 elements O(n²) already takes 64 steps, while O(log n) takes just three.'), 16: tr('عند 16: خطوة واحدة مقابل 256. تخيّل مليون عنصر: O(log n) تحتاج 20 خطوة تقريبًا، وO(n²) تحتاج ألف مليار.', 'At 16 it is 1 step against 256. Now imagine a million elements: O(log n) needs about 20 steps, and O(n²) needs a trillion.') };
      for (const n of [2, 4, 8, 16]) yield { items: f.map(([name, g], i) => { const v = g(n), h = 0.25 + v / 256 * 6.5; return item('b' + i, i * 2.3, h / 2, { w: 1.5, d: 1.5, h, tone: ['done', 'done', 'idle', 'active', 'compare'][i], cap: Math.round(v), sub: name }); }), at: n === 2 ? 'def constant' : n === 4 ? 'def linear' : 'for b in nums', vars: `n = ${n}`, say: say[n] };
    },
  },
};
export { cells };
