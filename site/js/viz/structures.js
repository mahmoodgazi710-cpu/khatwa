// عروض هياكل البيانات والأشجار
import { t as tr } from '../lang.js';
import { many } from './arrays.js';
import { item, ball, text, link } from './scene.js';

/** يرتب شجرة: x حسب الترتيب من اليسار لليمين، وy حسب العمق */
function layout(root, gap = 1.25) {
  const pos = new Map(); let i = 0;
  (function walk(n, d) { if (!n) return; walk(n.left, d + 1); pos.set(n, { x: i++ * gap, y: -d * 1.7 }); walk(n.right, d + 1); })(root, 0);
  const mid = (i - 1) * gap / 2; for (const p of pos.values()) p.x -= mid;
  return pos;
}
function treeItems(root, tone = () => 'idle', more = () => ({})) {
  const pos = layout(root), items = [], links = [];
  for (const [n, p] of pos) {
    items.push(ball('n' + n.id, p.x, p.y, { label: n.v, tone: tone(n), ...more(n) }));
    for (const c of [n.left, n.right]) if (c) links.push(link('n' + n.id, 'n' + c.id, { tone: tone(n) === 'active' && tone(c) === 'active' ? 'active' : undefined }));
  }
  return { items, links };
}
const values = (def, label = tr('القيم بالترتيب', 'Values, in order')) => ({ key: 'a', label, type: 'nums', def });
const G = 'struct', T = 'tree';

export default {
  'linked-list': {
    title: tr('الإضافة في قائمة مترابطة', 'Inserting into a linked list'), group: G,
    params: [{ ...values('4, 8, 15, 23'), label: tr('القيم', 'Values'), max: 6 }, { key: 't', label: tr('أضف بعد', 'Insert after'), type: 'num', def: 8 }, { key: 'v', label: tr('القيمة الجديدة', 'New value'), type: 'num', def: 10 }],
    *make({ a, t, v }) {
      const box = (id, x, y, val, tone) => item(id, x, y, { w: 1.3, label: val, tone });
      const list = (tone, shift = -1) => a.map((x, i) => box('n' + i, (i + (shift >= 0 && i > shift ? 1 : 0)) * 2.2, 0, x, tone(i)));
      const chain = (skip = -1) => a.slice(1).flatMap((_, i) => i === skip ? [] : [link('n' + i, 'n' + (i + 1), { arrow: true })]);
      yield { items: list(() => 'idle'), links: chain(), at: 'node = head', say: tr('كل عقدة تحمل قيمة وسهمًا إلى التالية. لا نعرف إلا مكان الأولى، فنبدأ منها.', 'Each node holds a value and an arrow to the next one. We only know where the first node is, so we start there.') };
      let i = 0;
      while (i < a.length && a[i] !== t) { yield { items: list(k => k === i ? 'compare' : 'idle'), links: chain(), at: 'node = node.next', say: tr(`${a[i]} ليست ${t}، نتبع السهم إلى التالية.`, `${a[i]} is not ${t}, so we follow the arrow to the next node.`) }; i++; }
      if (i === a.length) { yield { items: list(() => 'dim'), links: chain(), at: 'return head~1', say: tr(`لم نجد ${t}، فلا نغيّر شيئًا.`, `${t} is not in the list, so we change nothing.`) }; return; }
      yield { items: list(k => k === i ? 'active' : 'idle'), links: chain(), at: 'while node is not None', say: tr(`وجدنا ${t}. سنضيف بعدها.`, `Found ${t}. The new node goes right after it.`) };
      const nx = (i + 1) * 2.2, fresh = (y, tone) => box('new', nx, y, v, tone), wide = k => k === i ? 'active' : 'idle', last = i === a.length - 1;
      yield { items: [...list(wide, i), fresh(-2.2, 'pivot')], links: chain(), at: 'new = Node(value)', say: tr(`ننشئ عقدة فيها ${v}. لا أحد يشير إليها بعد.`, `We create a node holding ${v}. Nothing points to it yet.`) };
      yield { items: [...list(wide, i), fresh(-2.2, 'pivot')], links: [...chain(), ...(last ? [] : [link('new', 'n' + (i + 1), { arrow: true, tone: 'active' })])], at: 'new.next = node.next', say: last ? tr('لا توجد عقدة بعدها، فسهمها يبقى None.', 'There is no node after this one, so the new arrow stays None.') : tr(`أولًا: الجديدة تشير إلى ${a[i + 1]}. الآن لن تضيع بقية القائمة.`, `First, the new node points to ${a[i + 1]}. Now the rest of the list cannot get lost.`) };
      const links = [...chain(i), link('n' + i, 'new', { arrow: true, tone: 'active' }), ...(last ? [] : [link('new', 'n' + (i + 1), { arrow: true })])];
      yield { items: [...list(wide, i), fresh(-2.2, 'pivot')], links, at: 'node.next = new', say: tr(`ثانيًا: ${t} تشير إلى الجديدة. غيّرنا سهمين فقط ولم يتحرك أي عنصر في الذاكرة.`, `Second, ${t} points to the new node. We changed only the links, and no element moved in memory.`) };
      yield { items: [...list(() => 'done', i), fresh(0, 'done')], links: links.map(l => ({ ...l, tone: undefined })), at: 'return head~2', say: tr('القائمة الآن متصلة بالترتيب الجديد.', 'The list is now connected in its new order.') };
    },
  },
  stack: {
    title: tr('المكدس وفحص الأقواس', 'Stack: checking brackets'), group: G, params: [{ key: 's', label: tr('النص', 'Text'), type: 'text', def: '{[()]}' }],
    *make({ s }) {
      s = [...s].slice(0, 10); const pair = { ')': '(', ']': '[', '}': '{' }, st = []; const mid = (s.length - 1) * 1.05 / 2;
      const draw = (i, mark, toneTop) => [
        ...s.map((c, k) => item('c' + k, k * 1.05 - mid, 5.6, { label: c, tone: k < i ? 'dim' : k === i ? mark : 'idle' })),
        item('base', 0, -0.1, { w: 2.4, h: 0.2, d: 2, tone: 'dim', sub: tr('المكدس', 'stack') }),
        ...st.map((o, k) => item(o.id, 0, 0.5 + k * 0.95, { w: 1.7, d: 1.3, label: o.c, tone: k === st.length - 1 && toneTop ? toneTop : 'idle', from: { x: o.x, y: 5.6 } }))];
      yield { items: draw(-1), at: 'stack = []', say: tr('المكدس فارغ. نقرأ الأقواس من اليسار إلى اليمين.', 'The stack is empty. We read the brackets from left to right.') };
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if ('([{'.includes(c)) { st.push({ id: 'k' + i, c, x: i * 1.05 - mid }); yield { items: draw(i, 'active', 'active'), at: 'stack.append(ch)', say: tr(`${c} قوس مفتوح، نضعه في القمة وننتظر إغلاقه.`, `${c} is an opening bracket. We put it on top and wait for its partner.`) }; }
        else if (pair[c]) {
          const top = st.at(-1);
          if (!top || top.c !== pair[c]) { yield { items: draw(i, 'compare', 'compare'), at: 'return False', say: top ? tr(`${c} يحتاج ${pair[c]} في القمة، لكن الموجود ${top.c}. النص غير متوازن.`, `${c} needs ${pair[c]} on top, but ${top.c} is there. The text is not balanced.`) : tr(`${c} يغلق قوسًا لم يُفتح. النص غير متوازن.`, `${c} closes a bracket that was never opened. The text is not balanced.`) }; return; }
          yield { items: draw(i, 'active', 'done'), at: 'if not stack or', say: tr(`${c} يطابق القمة ${top.c}. آخر قوس فُتح هو أول ما يُغلق.`, `${c} matches ${top.c} on top. The last bracket opened is the first one to close.`) };
          st.pop(); yield { items: draw(i + 1), at: 'stack.pop()', say: tr('أزلنا القمة، والذي تحتها أصبح القمة الجديدة.', 'We removed the top, so the one below it is now on top.') };
        }
      }
      yield { items: draw(s.length, '', 'compare'), at: 'return not stack', say: st.length ? tr(`انتهى النص وبقي ${st.length} في المكدس: قوس لم يُغلق.`, `The text ended with ${st.length} still on the stack, so ${st.length === 1 ? 'a bracket was' : 'some brackets were'} never closed.`) : tr('المكدس فارغ في النهاية، إذن كل الأقواس متوازنة.', 'The stack is empty at the end, so every bracket found its partner.') };
    },
  },
  queue: {
    title: tr('الطابور', 'Queue'), group: G, params: [{ key: 's', label: tr('الأسماء (حروف)', 'Names (letters)'), type: 'text', def: 'ABCD' }],
    *make({ s }) {
      s = [...s].slice(0, 7); const q = [], out = [];
      const draw = (hot, tone) => [
        item('desk', -1.7, 0, { w: 1.1, h: 1.6, d: 1.6, tone: 'wall', label: tr('خدمة', 'Desk') }), text('front', 0, -1.2, tr('الأمام', 'front'), { w: 2 }), text('back', Math.max(1, s.length - 1) * 1.25, -1.2, tr('الخلف', 'back'), { w: 2 }),
        ...q.map((o, i) => ball(o.id, i * 1.25, 0, { label: o.c, tone: o === hot ? tone : 'idle', from: { x: s.length * 1.25 + 3, y: 0 } })),
        ...out.map((o, i) => ball(o.id, -1.7 + i * 1.25, 2.4, { label: o.c, tone: o === hot ? tone : 'done' }))];
      yield { items: draw(), at: 'line = deque()', say: tr('الطابور فارغ. الدخول من الخلف والخروج من الأمام.', 'The queue is empty. People join at the back and leave from the front.') };
      for (let i = 0; i < s.length; i++) { const o = { id: 'q' + i, c: s[i] }; q.push(o); yield { items: draw(o, 'active'), at: 'line.append(name)', say: tr(`وصل ${o.c} ووقف في الخلف.`, `${o.c} arrives and stands at the back.`) }; }
      while (q.length) { const o = q.shift(); out.push(o); yield { items: draw(o, 'active'), at: 'person = line.popleft()', say: tr(`خُدم ${o.c} لأنه الأقدم. الباقون يقتربون من الأمام.`, `It is ${o.c}'s turn, because ${o.c} has waited longest. Everyone else moves closer to the front.`) }; }
      yield { items: draw(), at: 'return order', say: tr(`ترتيب الخدمة هو نفس ترتيب الوصول: ${s.join(' ثم ')}.`, `People were served in the order they arrived: ${s.join(', then ')}.`) };
    },
  },
  hash: {
    title: tr('جدول التجزئة', 'Hash table'), group: G, lesson: 'hash-table', params: [{ ...values('12, 7, 22, 5, 17'), label: tr('المفاتيح', 'Keys'), max: 8 }],
    *make({ a }) {
      const S = 5, t = Array.from({ length: S }, () => []);
      const draw = (hand, b, tone) => [
        ...t.map((_, i) => item('b' + i, i * 1.7, 0, { w: 1.4, h: 0.3, d: 1.4, tone: i === b ? 'active' : 'dim', sub: i })),
        ...t.flatMap((r, i) => r.map((k, j) => item('k' + k, i * 1.7, 0.68 + j * 1, { w: 1.15, label: k, tone: i === b ? tone(k) : 'idle' }))), ...(hand ? [hand] : [])];
      yield { items: draw(), at: 'table = [[]', say: tr('خمس خانات فارغة. رقم الخانة = المفتاح % 5.', 'Five empty slots. Slot number = key % 5.') };
      for (const k of a) {
        const i = k % S, dup = t[i].includes(k);
        const hand = x => item(dup ? 'again' : 'k' + k, x, 5.6, { w: 1.15, label: k, tone: 'pivot' });
        yield { items: draw(hand(3.4), i, () => 'idle'), at: 'index = key % len(table)', vars: `${k} % 5 = ${i}`, say: tr(`المفتاح ${k}: الباقي على 5 هو ${i}. نعرف الخانة بحساب واحد دون بحث.`, `Key ${k}: the remainder after dividing by 5 is ${i}. One calculation gives us the slot, with no searching.`) };
        if (dup) { yield { items: draw(hand(i * 1.7), i, x => x === k ? 'done' : 'idle'), at: 'if key in bucket', say: tr(`${k} موجود من قبل، فلا نضيفه مرة ثانية.`, `${k} is already here, so we do not add it again.`) }; continue; }
        if (t[i].length) yield { items: draw(hand(i * 1.7), i, () => 'compare'), at: 'if key in bucket', say: tr(`تصادم! الخانة ${i} فيها ${t[i].join(' و')}. نقارن، ثم نضيف فوقها في السلسلة.`, `Collision! Slot ${i} already holds ${t[i].join(' and ')}. We compare first, then add the new key to the chain.`) };
        t[i].push(k); yield { items: draw(null, i, x => x === k ? 'done' : 'idle'), at: 'bucket.append(key)', say: tr(`استقر ${k} في الخانة ${i}.`, `${k} settles in slot ${i}.`) };
      }
      const m = Math.max(...t.map(r => r.length));
      yield { items: draw(), at: 'return table', say: tr(`أطول سلسلة فيها ${m}. كلما كانت السلاسل أقصر كان البحث أسرع.`, `The longest chain holds ${m}. The shorter the chains, the faster the search.`) };
    },
  },
  bst: {
    title: tr('شجرة البحث الثنائية', 'Binary search tree'), group: T, params: [{ ...values('50, 30, 70, 20, 40, 60, 80'), max: 10 }],
    *make({ a }) {
      let root = null, id = 0;
      for (const v of a) {
        if (!root) { root = { v, id: id++ }; yield { ...treeItems(root, () => 'done'), at: 'return Node(value)', say: tr(`${v} أول قيمة، فتصبح الجذر.`, `${v} is the first value, so it becomes the root.`) }; continue; }
        let n = root; const path = new Set();
        while (true) {
          path.add(n); const side = v < n.v ? 'left' : 'right';
          if (v === n.v) { yield { ...treeItems(root, x => path.has(x) ? 'active' : 'idle'), at: 'return node', say: tr(`${v} موجودة أصلًا، فلا نكررها.`, `${v} is already in the tree, so we do not add it twice.`) }; break; }
          const more = x => x === n ? { cap: tr(`${v}؟`, `${v}?`) } : {};
          yield { ...treeItems(root, x => x === n ? 'compare' : path.has(x) ? 'active' : 'idle', more), at: side === 'left' ? 'if value < node.value' : 'elif value > node.value', say: tr(`نضيف ${v}: ${side === 'left' ? 'أصغر' : 'أكبر'} من ${n.v}، فننزل إلى ${side === 'left' ? 'اليسار' : 'اليمين'}.`, `Adding ${v}: it is ${side === 'left' ? 'smaller' : 'bigger'} than ${n.v}, so we go down to the ${side}.`) };
          if (!n[side]) { const c = n[side] = { v, id: id++ }; yield { ...treeItems(root, x => x === c ? 'done' : path.has(x) ? 'active' : 'idle'), at: 'return Node(value)', say: tr(`المكان فارغ، فنضع ${v} هنا.`, `This place is empty, so ${v} goes here.`) }; break; }
          n = n[side];
        }
      }
      const h = (function f(n) { return n ? 1 + Math.max(f(n.left), f(n.right)) : 0; })(root);
      yield { ...treeItems(root), at: 'return node', say: tr(`${id} قيم والارتفاع ${h}. ${h > Math.log2(id + 1) + 2 ? 'الشجرة مائلة جدًا وتشبه قائمة، فالبحث بطيء.' : 'جرّب إدخال 1,2,3,4,5 لترى الشجرة تميل.'}`, `${many(id, 'value')}, height ${h}. ${h > Math.log2(id + 1) + 2 ? 'The tree leans so much that it is almost a list, so searching is slow.' : 'Try entering 1,2,3,4,5 to see the tree lean over.'}`) };
    },
  },
  avl: {
    title: tr('توازن AVL', 'AVL balancing'), group: T, params: [{ ...values('10, 20, 30, 40, 50, 25'), max: 9 }],
    *make({ a }) {
      let id = 0; const h = n => n ? n.h : 0, up = n => { n.h = 1 + Math.max(h(n.left), h(n.right)); }, bal = n => h(n.left) - h(n.right);
      const top = { left: null }; // عقدة وهمية فوق الجذر ليسهل استبدال أي شجرة فرعية
      const view = tone => treeItems(top.left, tone, n => ({ cap: bal(n) }));
      function* add(parent, side, v) {
        const n = parent[side];
        if (!n) { const c = parent[side] = { v, id: id++, h: 1 }; for (const p of [...path].reverse()) up(p); yield { ...view(x => x === c ? 'done' : 'idle'), at: 'return Node(value)', say: tr(`أضفنا ${v}. الرقم فوق كل عقدة هو معامل توازنها: ارتفاع اليسار − ارتفاع اليمين.`, `We added ${v}. The number above each node is its balance: height of the left side − height of the right side.`) }; return; }
        if (v === n.v) return;
        path.push(n); const s = v < n.v ? 'left' : 'right'; yield* add(n, s, v); path.pop();
        up(n); const b = bal(n); if (Math.abs(b) < 2) return;
        const heavy = b > 1 ? 'left' : 'right', c = n[heavy];
        yield { ...view(x => x === n ? 'compare' : x === c ? 'active' : 'idle'), at: b > 1 ? 'if balance > 1' : 'if balance < -1', say: tr(`معامل ${n.v} صار ${b}، خارج المسموح. الجهة ${b > 1 ? 'اليسرى' : 'اليمنى'} أثقل.`, `The balance of ${n.v} is now ${b}, and only −1, 0 and 1 are allowed. The ${b > 1 ? 'left' : 'right'} side is too tall.`) };
        const inner = heavy === 'left' ? 'right' : 'left';
        if (heavy === 'left' ? v > c.v : v < c.v) {
          n[heavy] = turn(c, inner);
          yield { ...view(x => x === n ? 'compare' : x === n[heavy] ? 'active' : 'idle'), at: heavy === 'left' ? 'n.left = rotate_left' : 'n.right = rotate_right', say: tr(`الميل متعرج، فدوران أول حول ${c.v} يجعله في خط واحد.`, `The path bends, so a first rotation around ${c.v} puts it in a straight line.`) };
        }
        const mid = n[heavy]; parent[side] = turn(n, heavy); for (const p of [...path].reverse()) up(p);
        yield { ...view(x => x === mid ? 'done' : x === n ? 'active' : 'idle'), at: heavy === 'left' ? 'return rotate_right' : 'return rotate_left', say: tr(`دوران: صعد ${mid.v} ونزل ${n.v}. القيم ما زالت مرتبة من اليسار إلى اليمين.`, `Rotation: ${mid.v} moves up and ${n.v} moves down. The values are still in order from left to right.`) };
      }
      const turn = (n, side) => { const other = side === 'left' ? 'right' : 'left', c = n[side]; n[side] = c[other]; c[other] = n; up(n); up(c); return c; };
      let path = [];
      for (const v of a) { path = []; yield* add(top, 'left', v); }
      yield { ...view(() => 'idle'), at: 'return n~2', say: tr(`${id} قيم والارتفاع ${h(top.left)} فقط. مهما كان ترتيب الإدخال تبقى الشجرة قصيرة.`, `${many(id, 'value')} and a height of only ${h(top.left)}. The tree stays short whatever order you insert in.`) };
    },
  },
  heap: {
    title: tr('الكومة Min-Heap', 'Min-heap'), group: T, params: [{ ...values('8, 5, 9, 2, 6, 1'), max: 10 }],
    *make({ a }) {
      const H = []; const N = a.length, depth = Math.floor(Math.log2(N)), W = 2 ** depth * 1.35;
      const place = i => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return { x: (k + 0.5) / 2 ** d * W - W / 2, y: -d * 1.6 }; };
      const rowY = -(depth + 1) * 1.6 - 0.5;
      const draw = (tone = () => 'idle', extra = []) => ({
        items: [...H.map((o, i) => { const p = place(i); return ball(o.id, p.x, p.y, { label: o.v, tone: tone(i) }); }), ...H.map((o, i) => item('c' + i, (i - (N - 1) / 2) * 1.05, rowY, { label: o.v, tone: tone(i), sub: i })), ...extra],
        links: H.slice(1).map((o, i) => link(H[i >> 1].id, o.id, { id: 'e' + (i + 1) })),
      });
      let id = 0;
      for (const v of a) {
        H.push({ id: 'h' + id++, v }); let i = H.length - 1;
        yield { ...draw(k => k === i ? 'active' : 'idle'), at: 'heap.append(value)', say: tr(`نضيف ${v} في آخر المصفوفة، أي في أول مكان فارغ من الشجرة.`, `We add ${v} at the end of the array, which is the first free place in the tree.`) };
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (H[i].v >= H[p].v) { yield { ...draw(k => k === i ? 'done' : k === p ? 'compare' : 'idle'), at: 'if heap[i] >= heap[parent]', say: tr(`${H[i].v} ليس أصغر من أبيه ${H[p].v}. القاعدة محفوظة.`, `${H[i].v} is not smaller than its parent ${H[p].v}. The heap rule holds, so we stop.`) }; break; }
          yield { ...draw(k => k === i ? 'active' : k === p ? 'compare' : 'idle'), at: 'parent = (i - 1) // 2', vars: `i = ${i} · parent = ${p}`, say: tr(`${H[i].v} أصغر من أبيه ${H[p].v}، يجب أن يصعد.`, `${H[i].v} is smaller than its parent ${H[p].v}, so it has to move up.`) };
          [H[i], H[p]] = [H[p], H[i]]; i = p;
          yield { ...draw(k => k === i ? 'active' : 'idle'), at: 'heap[i], heap[parent] =', say: tr(`تبادلا المكان في الشجرة وفي المصفوفة معًا.`, 'They swapped places in the tree and in the array at once, because both show the same data.') };
        }
      }
      yield { ...draw(k => k === 0 ? 'done' : 'idle'), at: 'top = heap[0]', say: tr(`الآن نسحب الأصغر: ${H[0].v}، وهو في القمة دائمًا.`, `Now we take out the smallest value, ${H[0].v}. It is always at the top.`) };
      const topV = H[0].v, last = H.pop();
      if (H.length) {
        H[0] = last; let i = 0;
        yield { ...draw(k => k === 0 ? 'active' : 'idle'), at: 'heap[0] = last', say: tr(`خرج ${topV}، ووضعنا آخر عنصر ${last.v} في القمة. الآن قد يكون أكبر من أبنائه.`, `${topV} is out, and the last element ${last.v} takes the top. It may now be bigger than its children.`) };
        while (2 * i + 1 < H.length) {
          let c = 2 * i + 1; if (c + 1 < H.length && H[c + 1].v < H[c].v) c++;
          if (H[i].v <= H[c].v) break;
          yield { ...draw(k => k === i ? 'active' : k === c ? 'compare' : 'idle'), at: 'if heap[i] <= heap[child]', say: tr(`أصغر الابنين هو ${H[c].v}، وهو أصغر من ${H[i].v}. نبدّلهما.`, `The smaller child is ${H[c].v}, and it is less than ${H[i].v}. We swap them.`) };
          [H[i], H[c]] = [H[c], H[i]]; i = c;
          yield { ...draw(k => k === i ? 'active' : 'idle'), at: 'heap[i], heap[child] =', say: tr(`نزل ${H[i].v} مستوى.`, `${H[i].v} moved down one level.`) };
        }
      }
      yield { ...draw(k => k === 0 ? 'done' : 'idle'), at: 'return top', say: H.length ? tr(`عادت القاعدة، والأصغر الآن ${H[0].v}.`, `The heap rule holds again, and the smallest value is now ${H[0].v}.`) : tr('الكومة فارغة.', 'The heap is empty.') };
    },
  },
  recursion: {
    title: tr('شجرة استدعاءات fib', 'The call tree of fib'), group: 'search', params: [{ key: 'n', label: tr('n (حتى 5)', 'n (up to 5)'), type: 'num', def: 4 }],
    *make({ n }) {
      n = Math.max(1, Math.min(5, n)); let id = 0, calls = 0;
      const build = k => { const o = { k, id: id++ }; if (k > 1) { o.left = build(k - 1); o.right = build(k - 2); } return o; };
      const root = build(n), pos = layout(root, 1.35), on = new Map(), res = new Map(), seen = new Map();
      const draw = cur => { const items = [], links = []; for (const [o, p] of pos) if (on.has(o)) { const r = res.get(o); items.push(item('f' + o.id, p.x, p.y, { w: 1.25, h: 0.95, label: r === undefined ? `f(${o.k})` : r, tone: o === cur ? 'active' : on.get(o) === 'again' ? 'compare' : r === undefined ? 'idle' : 'done', ...(r === undefined ? {} : { cap: `f(${o.k})` }) })); for (const c of [o.left, o.right]) if (c && on.has(c)) links.push(link('f' + o.id, 'f' + c.id)); } return { items, links }; };
      function* run(o) {
        calls++; const again = seen.has(o.k) && o.k > 1; on.set(o, again ? 'again' : 'new');
        yield { ...draw(o), at: 'def fib', vars: tr(`الاستدعاءات = ${calls}`, `calls = ${calls}`), say: again ? tr(`نحسب fib(${o.k}) مرة أخرى مع أننا حسبناها من قبل! هذا عمل ضائع.`, `We are computing fib(${o.k}) again, even though we already know it. This work is wasted.`) : tr(`استدعاء fib(${o.k}).`, `Calling fib(${o.k}).`) };
        if (o.k < 2) { res.set(o, o.k); yield { ...draw(o), at: 'return n', vars: tr(`الاستدعاءات = ${calls}`, `calls = ${calls}`), say: tr(`fib(${o.k}) حالة أساسية، جوابها ${o.k} مباشرة.`, `fib(${o.k}) is a base case, so the answer is simply ${o.k}.`) }; return o.k; }
        const l = yield* run(o.left), r = yield* run(o.right); res.set(o, l + r); seen.set(o.k, 1);
        yield { ...draw(o), at: 'return left + right', vars: tr(`الاستدعاءات = ${calls}`, `calls = ${calls}`), say: tr(`رجع الجوابان: ${l} + ${r} = ${l + r}. إذن fib(${o.k}) = ${l + r}.`, `Both answers came back: ${l} + ${r} = ${l + r}. So fib(${o.k}) = ${l + r}.`) };
        return l + r;
      }
      const v = yield* run(root);
      yield { ...draw(null), line: 0, say: tr(`fib(${n}) = ${v} بعد ${calls} استدعاء. العقد البرتقالية حُسبت أكثر من مرة.`, `fib(${n}) = ${v} after ${many(calls, 'call')}. Orange marks a call we had already solved before.`), vars: tr(`الاستدعاءات = ${calls}`, `calls = ${calls}`) };
    },
  },
  segtree: {
    title: tr('شجرة المقاطع', 'Segment tree'), group: T, lesson: 'segment-tree', params: [{ ...values('5, 3, 8, 6, 2, 7, 4, 1'), label: tr('القيم', 'Values'), max: 8 }, { key: 'l', label: tr('من', 'From'), type: 'num', def: 2 }, { key: 'r', label: tr('إلى', 'To'), type: 'num', def: 6 }],
    *make({ a, l, r }) {
      const n = a.length; l = Math.max(0, Math.min(n - 1, l)); r = Math.max(l, Math.min(n - 1, r)); const all = [];
      const mk = (lo, hi, d, i) => { const o = { lo, hi, d, i }; all.push(o); if (lo === hi) o.sum = a[lo]; else { const m = (lo + hi) >> 1; o.L = mk(lo, m, d + 1, 2 * i); o.R = mk(m + 1, hi, d + 1, 2 * i + 1); o.sum = o.L.sum + o.R.sum; } return o; };
      const root = mk(0, n - 1, 0, 1), made = new Set(), tone = new Map();
      const draw = cur => ({ items: all.filter(o => made.has(o)).map(o => item('s' + o.i, (o.lo + o.hi) / 2 * 1.35, -o.d * 1.75, { w: Math.max(1.05, (o.hi - o.lo + 1) * 1.35 - 0.3), label: o.sum, sub: o.lo === o.hi ? o.lo : `${o.lo}..${o.hi}`, tone: o === cur ? 'active' : tone.get(o) || 'idle' })), links: all.filter(o => o.L && made.has(o)).flatMap(o => [o.L, o.R].map(c => link('s' + o.i, 's' + c.i))) });
      all.filter(o => o.lo === o.hi).forEach(o => made.add(o));
      yield { ...draw(), at: 'if lo == hi', say: tr('الأوراق هي القيم الأصلية.', 'The leaves are the original values.') };
      for (const o of all.filter(o => o.L).sort((x, y) => y.d - x.d)) { made.add(o); yield { ...draw(o), at: 'tree[node] = tree[2 * node]', say: tr(`الأب يحمل مجموع ابنيه: ${o.L.sum} + ${o.R.sum} = ${o.sum}.`, `A parent stores the sum of its two children: ${o.L.sum} + ${o.R.sum} = ${o.sum}.`) }; }
      let sum = 0;
      function* ask(o) {
        if (r < o.lo || o.hi < l) { tone.set(o, 'dim'); yield { ...draw(), at: 'if r < lo or hi < l', vars: tr(`المجموع = ${sum}`, `sum = ${sum}`), say: tr(`المقطع ${o.lo}..${o.hi} خارج المدى المطلوب، نتجاهله.`, `Segment ${o.lo}..${o.hi} is outside the range we want, so we ignore it.`) }; return; }
        if (l <= o.lo && o.hi <= r) { tone.set(o, 'done'); sum += o.sum; yield { ...draw(), at: 'return tree[node]', vars: tr(`المجموع = ${sum}`, `sum = ${sum}`), say: tr(`المقطع ${o.lo}..${o.hi} داخل المدى كاملًا. نأخذ ${o.sum} جاهزًا ولا ننزل.`, `Segment ${o.lo}..${o.hi} is fully inside the range. We take its ready sum ${o.sum} and go no deeper.`) }; return; }
        tone.set(o, 'compare'); yield { ...draw(), at: 'mid = (lo + hi) // 2~2', vars: tr(`المجموع = ${sum}`, `sum = ${sum}`), say: tr(`المقطع ${o.lo}..${o.hi} متداخل جزئيًا مع ${l}..${r}، نسأل الابنين.`, `Segment ${o.lo}..${o.hi} only partly overlaps ${l}..${r}, so we ask both children.`) };
        yield* ask(o.L); yield* ask(o.R);
      }
      yield* ask(root);
      yield { ...draw(), at: 'return left + right', vars: tr(`المجموع = ${sum}`, `sum = ${sum}`), say: tr(`مجموع المدى ${l}..${r} هو ${sum}. جمعنا القطع الخضراء فقط.`, `The sum of ${l}..${r} is ${sum}. We only had to add the green pieces.`) };
    },
  },
  queens: {
    title: tr('مسألة الملكات', 'The queens problem'), group: 'tech', lesson: 'backtracking', params: [{ key: 'n', label: tr('حجم الرقعة (4 إلى 6)', 'Board size (4 to 6)'), type: 'num', def: 4 }], tilt: [0.35, 0.75],
    *make({ n }) {
      n = Math.max(4, Math.min(6, n)); const cols = []; let tries = 0;
      const X = c => c * 1.05, Y = r => -r * 1.05;
      const board = (hot = () => '') => Array.from({ length: n * n }, (_, i) => { const r = Math.floor(i / n), c = i % n; return item('b' + i, X(c), Y(r), { d: 0.25, w: 1.02, h: 1.02, tone: hot(r, c) || ((r + c) % 2 ? 'dim' : 'wall'), flat: true }); });
      const qs = (tone = 'active') => cols.map((c, r) => ball('q' + r, X(c), Y(r), { z: 0.62, w: 0.8, h: 0.8, d: 0.8, label: '♛', tone: r === cols.length - 1 ? tone : 'active' }));
      yield { items: board(), at: 'cols = []', say: tr('نضع ملكة واحدة في كل صف، من الأعلى إلى الأسفل.', 'We place one queen in each row, from top to bottom.') };
      function* place(row) {
        if (row === n) return true;
        for (let c = 0; c < n; c++) {
          tries++; const enemy = cols.findIndex((q, r) => q === c || Math.abs(q - c) === row - r);
          if (enemy >= 0) { yield { items: [...board((r, k) => r === row && k === c ? 'compare' : ''), ...qs()], at: 'if safe(row, col)', vars: tr(`المحاولات = ${tries}`, `tries = ${tries}`), say: tr(`الصف ${row + 1} العمود ${c + 1}: مهدد من ملكة الصف ${enemy + 1}. لا نكمل من هنا.`, `Row ${row + 1}, column ${c + 1}: the queen in row ${enemy + 1} attacks it, so there is no point going on from here.`) }; continue; }
          cols.push(c); yield { items: [...board(), ...qs('done')], at: 'cols.append(col)', vars: tr(`المحاولات = ${tries}`, `tries = ${tries}`), say: tr(`الصف ${row + 1} العمود ${c + 1} آمن، نضع الملكة وننتقل إلى الصف التالي.`, `Row ${row + 1}, column ${c + 1} is safe. We place the queen and go to the next row.`) };
          if (yield* place(row + 1)) return true;
          yield { items: [...board(), ...qs('compare')], at: 'cols.pop()', vars: tr(`المحاولات = ${tries}`, `tries = ${tries}`), say: tr(`لا يوجد حل بعد هذا الاختيار. نتراجع ونرفع ملكة الصف ${row + 1}.`, `No solution follows from this choice. We step back and lift the queen from row ${row + 1}.`) }; cols.pop();
        }
        return false;
      }
      yield* place(0);
      yield { items: [...board(), ...cols.map((c, r) => ball('q' + r, X(c), Y(r), { z: 0.62, w: 0.8, h: 0.8, d: 0.8, label: '♛', tone: 'done' }))], at: 'return cols', say: tr(`وجدنا حلًا بعد ${tries} محاولة، بدل تجربة ${n ** n} ترتيبًا.`, `We found a solution after ${many(tries, 'try', 'tries')}, instead of testing ${n ** n} arrangements.`) };
    },
  },
};
