// عروض دروس هياكل البيانات والخوارزميات الجديدة. كل نص يراه الطالب مكتوب باللغتين.
import { item, ball, text as words, link } from './scene.js';
import { t } from '../lang.js';

const range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
/** كلمة داخل الرسم، بحجم مقروء */
const text = (id, x, y, label, o = {}) => words(id, x, y, label, { h: 0.95, ...o });
const mid = (i, n, gap) => (i - (n - 1) / 2) * gap;
const nums = (def, max, label = t('القيم', 'Values')) => ({ key: 'a', label, type: 'nums', def, max });

/** جدول برمجة ديناميكية: حروف a في اليسار وحروف b في الأعلى، والفراغ بين الخانات يتسع لسهم */
function board(a, b) {
  const n = a.length, m = b.length, X = j => (j - m / 2) * 1.5, Y = i => -i * 1.25;
  const g = range(n + 1, () => Array(m + 1).fill(null)), from = new Map();
  const id = (i, j) => `c${i}_${j}`;
  const draw = ({ cur, src = [], path = [], tone = 'active', extra = [], done } = {}) => {
    const has = (list, i, j) => list.some(p => p[0] === i && p[1] === j), here = (i, j) => cur && cur[0] === i && cur[1] === j;
    const items = [
      ...range(m, j => item('hb' + j, X(j + 1), 1.2, { h: 0.8, w: 0.8, label: b[j], tone: cur && cur[1] === j + 1 ? 'pivot' : 'wall' })),
      ...range(n, i => item('ha' + i, X(-1), Y(i + 1), { h: 0.8, w: 0.8, label: a[i], tone: cur && cur[0] === i + 1 ? 'pivot' : 'wall' })),
      ...range(n + 1).flatMap(i => range(m + 1, j => item(id(i, j), X(j), Y(i), { w: 0.95, h: 0.8, d: 0.6, ...(g[i][j] === null ? {} : { label: g[i][j] }), tone: here(i, j) ? tone : has(src, i, j) ? 'compare' : has(path, i, j) || done ? 'done' : g[i][j] === null ? 'dim' : 'idle' }))), ...extra];
    const links = [...from].map(([k, [i, j, p, q]]) => link(id(i, j), id(p, q), { id: 'f' + k, arrow: true, tone: here(i, j) ? 'active' : has(path, i, j) && has(path, p, q) ? 'done' : undefined }));
    return { items, links };
  };
  return { n, m, g, draw, rowY: Y(n) - 1.6, came: (i, j, p, q) => from.set(id(i, j), [i, j, p, q]) };
}
const word = (s, max) => [...s.toLowerCase().replace(/\s/g, '')].slice(0, max).join('');

/** شجرة ثنائية: x حسب الترتيب من اليسار، وy حسب العمق. الابنان في kids */
function spread(root, gap) {
  const pos = new Map(); let i = 0;
  (function walk(n, d) { if (!n) return; walk(n.kids[0], d + 1); pos.set(n, { x: i++ * gap, y: -d * 1.6 }); walk(n.kids[1], d + 1); })(root, 0);
  for (const p of pos.values()) p.x -= (i - 1) * gap / 2;
  return pos;
}

const P = { A: [0, 3], B: [2.6, 4.6], C: [2.6, 1.4], D: [5.8, 4.6], E: [5.8, 1.4], F: [8.4, 3] };
const ROADS = [['A', 'B', 4], ['A', 'C', 1], ['B', 'C', 3], ['B', 'D', 6], ['C', 'E', 5], ['D', 'E', 2], ['D', 'F', 7], ['E', 'F', 8]];

export default {
  trie: {
    title: t('شجرة البادئات Trie', 'Trie: the prefix tree'), group: 'tree', lesson: 'trie',
    params: [{ key: 'words', label: t('كلمات بينها مسافات (حتى 5)', 'Words separated by spaces (up to 5)'), type: 'text', def: 'car cat do dog tea' }, { key: 'q', label: t('البداية التي نبحث عنها', 'Prefix to look for'), type: 'text', def: 'ca' }],
    *make({ words, q }) {
      const list = [...new Set(words.split(/[\s,،]+/).map(w => word(w, 5)).filter(Boolean))].slice(0, 5); if (!list.length) list.push('car', 'cat'); q = word(q, 5);
      // نحسب أماكن العقد من الشجرة النهائية حتى لا تتحرك أثناء البناء
      const kids = { '': [] }; for (const w of list) for (let k = 1; k <= w.length; k++) { const p = w.slice(0, k); if (!kids[p]) { kids[p] = []; kids[w.slice(0, k - 1)].push(p); } }
      const at = {}; let leaf = 0;
      (function place(p) { kids[p].forEach(place); at[p] = { x: kids[p].length ? (at[kids[p][0]].x + at[kids[p].at(-1)].x) / 2 : leaf++ * 1.7, y: 0.4 - p.length * 1.55 }; })('');
      const long = Math.max(q.length, ...list.map(w => w.length)), left = -1.7 - long * 0.9, made = new Set(['']), ends = new Set();
      const cell = (r, k) => ({ x: left + k * 0.9, y: 0.4 - r * 0.95 - (r === list.length ? 0.85 : 0) });
      const draw = (r, k, cur, o = {}) => {
        const on = p => cur !== undefined && cur.startsWith(p), show = [...made];
        return {
          items: [
            ...[...list, ...(o.ask ? [q] : [])].flatMap((w, i) => [...w].map((c, j) => { const p = cell(i, j); return item(`w${i}_${j}`, p.x, p.y, { w: 0.8, h: 0.8, d: 0.5, label: c, tone: i === r ? (j === k ? 'active' : j < k ? 'done' : 'idle') : i < r ? 'dim' : 'idle' }); })),
            ...(o.ask ? [text('ask', left + 0.75, cell(list.length, 0).y + 0.88, t('نبحث عن', 'look for'), { w: 2.8, h: 0.8 })] : []),
            ...show.map(p => ball('n' + p, at[p].x, at[p].y, { label: p ? p.at(-1) : '*', tone: p === cur ? o.tone || 'active' : o.under?.(p) ? 'pivot' : ends.has(p) ? 'done' : p ? 'idle' : 'dim', ...(p === cur && r !== undefined && k >= 0 && k < 9 ? { from: cell(r, k) } : {}) }))],
          links: show.filter(Boolean).map(p => link('n' + p.slice(0, -1), 'n' + p, { tone: on(p) ? 'active' : undefined })),
        };
      };
      yield { ...draw(), at: 'self.next = {}', say: t('النجمة هي الجذر، وهو فارغ. كل كلمة ستكون طريقًا ينزل منه، حرفًا بعد حرف.', 'The star is the root, and it is empty. Each word becomes a path going down from it, one letter at a time.') };
      for (let r = 0; r < list.length; r++) {
        const w = list[r];
        for (let k = 0; k < w.length; k++) {
          const p = w.slice(0, k + 1), old = made.has(p), up = p.slice(0, -1); made.add(p);
          yield { ...draw(r, k, p), at: old ? 'node = node.next[ch]' : 'node.next[ch] = Node()', vars: `word = ${w} · ch = ${w[k]}`, say: old ? t(`الحرف ${w[k]} موجود هنا من كلمة سابقة. ننزل إليه دون إنشاء شيء.`, `The letter ${w[k]} is already here from an earlier word. We just step down, nothing new is created.`) : t(`لا يوجد فرع ${w[k]} تحت «${up || '*'}»، فننشئ عقدة جديدة.`, `There is no ${w[k]} branch under "${up || '*'}", so we create a new node.`) };
        }
        ends.add(w);
        yield { ...draw(r, 9, w, { tone: 'done' }), at: 'node.end = True', vars: `word = ${w}`, say: t(`انتهت الكلمة ${w}. نضع علامة على آخر حرف، واللون الأخضر يعني: هنا تنتهي كلمة كاملة.`, `The word ${w} ends here, so we mark its last letter. Green means: a complete word ends at this node.`) };
      }
      const R = list.length; let cur = '';
      yield { ...draw(R, -1, '', { ask: true }), at: 'node = root~2', say: t(`الآن نبحث عن «${q}». نبدأ من الجذر، ولا ننظر إلى قائمة الكلمات أبدًا.`, `Now we look for "${q}". We start at the root and never touch the word list.`) };
      for (let k = 0; k < q.length; k++) {
        const p = q.slice(0, k + 1);
        if (!made.has(p)) { yield { ...draw(R, k, cur, { ask: true, tone: 'compare' }), at: 'return None', vars: `ch = ${q[k]}`, say: t(`لا يوجد فرع ${q[k]} من هنا. إذن لا توجد أي كلمة تبدأ بـ «${q}»، ونتوقف فورًا.`, `There is no ${q[k]} branch from here. So no word starts with "${q}", and we stop at once.`) }; return; }
        cur = p; yield { ...draw(R, k, p, { ask: true }), at: 'node = node.next[ch]~2', vars: `ch = ${q[k]}`, say: t(`ننزل مع الحرف ${q[k]}. خطوة واحدة لكل حرف مهما كان عدد الكلمات.`, `Step down with ${q[k]}. One step per letter, however many words are stored.`) };
      }
      const all = [...ends].filter(w => w.startsWith(q)), full = ends.has(q);
      yield { ...draw(R, 9, q, { ask: true, tone: full ? 'done' : 'compare' }), at: 'return node is not None and node.end', say: full ? t(`«${q}» كلمة كاملة، لأن عقدتها عليها علامة النهاية.`, `"${q}" is a complete word, because its node carries the end mark.`) : t(`وصلنا، لكن هذه العقدة بلا علامة نهاية: «${q}» بداية لكلمات، وليست كلمة محفوظة.`, `We arrived, but this node has no end mark: "${q}" is a prefix, not a stored word.`) };
      yield { ...draw(R, 9, q, { ask: true, under: p => p.startsWith(q) }), at: 'return find(root, prefix)', say: t(`كل ما تحت هذه العقدة يبدأ بـ «${q}»: ${all.join(' و')}. هكذا يعمل الإكمال التلقائي.`, `Everything below this node starts with "${q}": ${all.join(', ')}. This is how autocomplete works.`) };
    },
  },

  'union-find': {
    title: t('المجموعات المنفصلة Union-Find', 'Union-Find: disjoint sets'), group: 'graph', lesson: 'union-find',
    params: [{ key: 'pairs', label: t('الأزواج (أرقام من 0 إلى 7)', 'Pairs (numbers from 0 to 7)'), type: 'text', def: '0-1 2-3 0-2 4-5 6-7 4-6 0-4' }, { key: 'x', label: t('ابحث في النهاية عن', 'Find at the end'), type: 'num', def: 7 }],
    *make({ pairs, x }) {
      const N = 8; x = Math.min(N - 1, x);
      let list = [...pairs.matchAll(/([0-7])\s*[-–:،,]?\s*([0-7])/g)].map(m => [+m[1], +m[2]]).slice(0, 9); if (!list.length) list = [[0, 1], [2, 3], [0, 2]];
      const parent = range(N), size = Array(N).fill(1), kids = v => range(N).filter(c => c !== v && parent[c] === v);
      const root = v => parent[v] === v ? v : root(parent[v]);
      const draw = (tone = () => 'idle', hot = []) => {
        const pos = {}; let leaf = 0;
        const place = (v, d) => { const k = kids(v); k.forEach(c => place(c, d + 1)); pos[v] = { x: k.length ? (pos[k[0]].x + pos[k.at(-1)].x) / 2 : leaf++ * 1.7, y: -d * 1.65 }; };
        range(N).filter(v => parent[v] === v).forEach(v => place(v, 0));
        const s = (leaf - 1) * 0.85;
        return {
          items: [...range(N, v => ball('n' + v, pos[v].x - s, pos[v].y, { label: v, tone: tone(v), ...(parent[v] === v && size[v] > 1 ? { cap: t(`الحجم ${size[v]}`, `size ${size[v]}`) } : {}) })),
            text('pl', mid(0, N, 1.2) - 1.9, -6.9, 'parent', { w: 2 }), ...range(N, v => item('p' + v, mid(v, N, 1.2), -6.9, { label: parent[v], sub: v, h: 0.8, tone: tone(v) === 'idle' ? 'dim' : tone(v) }))],
          links: range(N).filter(v => parent[v] !== v).map(v => link('n' + v, 'n' + parent[v], { id: 'e' + v, arrow: true, tone: hot.includes(v) ? 'active' : undefined })),
        };
      };
      const up = v => { const p = [v]; while (parent[p.at(-1)] !== p.at(-1)) p.push(parent[p.at(-1)]); return p; };
      const squash = v => { const p = up(v), r = p.at(-1), moved = p.slice(0, -2); for (const c of moved) parent[c] = r; return moved; };
      yield { ...draw(), at: 'self.parent = list(range(n))', say: t('ثمانية عناصر، وكل واحد مجموعة وحده: هو أب نفسه. الصف السفلي هو القائمة parent.', 'Eight items, each one a set by itself: it is its own parent. The bottom row is the parent list.') };
      for (const [a, b] of list) {
        const pa = up(a), pb = up(b), ra = pa.at(-1), rb = pb.at(-1), v = `union(${a}, ${b})`;
        yield { ...draw(k => k === ra || k === rb ? 'pivot' : pa.includes(k) || pb.includes(k) ? 'active' : 'idle', [...pa, ...pb]), at: 'a = self.find(a)', vars: v, say: ra === rb ? t(`نصعد من ${a} ومن ${b}، فنصل إلى الجذر نفسه: ${ra}.`, `Climb from ${a} and from ${b}: both reach the same root, ${ra}.`) : t(`جذر ${a} هو ${ra}، وجذر ${b} هو ${rb}. جذران مختلفان يعنيان مجموعتين مختلفتين.`, `The root of ${a} is ${ra} and the root of ${b} is ${rb}. Different roots mean different sets.`) };
        const moved = [...squash(a), ...squash(b)];
        if (moved.length) yield { ...draw(k => moved.includes(k) ? 'done' : k === ra || k === rb ? 'pivot' : 'idle', moved), at: 'self.parent[x] = root', vars: v, say: t(`أثناء البحث قصّرنا الطريق: ${moved.join(' و')} يشير الآن إلى الجذر مباشرة.`, `While searching we shortened the path: ${moved.join(' and ')} now points straight to the root.`) };
        if (ra === rb) { yield { ...draw(k => k === ra ? 'compare' : 'idle'), at: 'return False', vars: v, say: t(`${a} و${b} في مجموعة واحدة أصلًا، فلا يوجد شيء ندمجه.`, `${a} and ${b} are already in one set, so there is nothing to merge.`) }; continue; }
        const [big, small] = size[ra] < size[rb] ? [rb, ra] : [ra, rb], [sb, ss] = [size[big], size[small]];
        parent[small] = big; size[big] += ss;
        yield { ...draw(k => k === big ? 'done' : k === small ? 'active' : 'idle', [small]), at: 'self.parent[b] = a', vars: `${v} · ${sb} + ${ss} = ${sb + ss}`, say: sb === ss ? t(`الحجمان متساويان، فنختار ${big}: سهم واحد من ${small} إليه، والمجموعتان صارتا واحدة.`, `The sizes are equal, so we pick ${big}: one arrow from ${small} to it, and the two sets are one.`) : t(`مجموعة ${small} أصغر (${ss} مقابل ${sb})، فنعلقها تحت ${big}. هكذا لا تطول الشجرة.`, `The set of ${small} is smaller (${ss} against ${sb}), so it hangs under ${big}. That keeps the tree short.`) };
      }
      const path = up(x), r = path.at(-1);
      for (let i = 0; i < path.length; i++) yield { ...draw(k => k === path[i] ? (i === path.length - 1 ? 'done' : 'active') : path.slice(0, i).includes(k) ? 'pivot' : 'idle', path.slice(0, i)), at: i === path.length - 1 ? 'while self.parent[root] != root' : 'root = self.parent[root]', vars: `find(${x})`, say: i === path.length - 1 ? t(`${r} أب نفسه، إذن هو الجذر وممثل المجموعة كلها.`, `${r} is its own parent, so it is the root and it represents the whole set.`) : t(`find(${x}): نحن عند ${path[i]}، وأبوه ${parent[path[i]]}. نتبع السهم.`, `find(${x}): we are at ${path[i]}, its parent is ${parent[path[i]]}. Follow the arrow.`) };
      const moved = squash(x);
      yield moved.length ? { ...draw(k => k === r ? 'done' : moved.includes(k) ? 'active' : 'idle', moved), at: 'self.parent[x] = root', vars: `find(${x}) = ${r}`, say: t(`ضغط المسار: كل عقدة مررنا بها (${moved.join(' و')}) تشير الآن إلى ${r} مباشرة. البحث القادم خطوة واحدة.`, `Path compression: every node we passed (${moved.join(', ')}) now points straight to ${r}. The next search takes one step.`) } : { ...draw(k => k === r ? 'done' : 'idle'), at: 'while x != root', vars: `find(${x}) = ${r}`, say: t('الطريق قصير أصلًا، فلا يوجد ما نضغطه.', 'The path is already short, so there is nothing to compress.') };
      const sets = range(N).filter(v => parent[v] === v).length;
      yield { ...draw(k => root(k) === r ? 'done' : 'idle'), at: 'return root', vars: `find(${x}) = ${r}`, say: sets === 1 ? t('كل العناصر الآن في مجموعة واحدة، والسؤال «هل هما معًا؟» يحتاج خطوة أو خطوتين.', 'All items are now in one set, and asking "are these two together?" takes a step or two.') : t(`بقيت ${sets} مجموعات. العناصر الخضراء كلها جذرها ${r}، فهي معًا.`, `${sets} sets remain. All green items share the root ${r}, so they are together.`) };
    },
  },

  'red-black': {
    title: t('الشجرة الحمراء السوداء', 'Red-black tree'), group: 'tree', lesson: 'red-black',
    params: [nums('10, 20, 30, 40, 25, 28, 26', 8, t('القيم بالترتيب', 'Values in order'))],
    *make({ a }) {
      let root = null, id = 0;
      const draw = (hot, other) => {
        const pos = spread(root, 1.45), items = [], links = [];
        // هالة حول العقدة الحالية، لأن لون العقدة نفسه محجوز للأحمر والأسود
        if (hot) items.push(ball('halo', pos.get(hot).x, pos.get(hot).y, { w: 1.42, h: 1.42, d: 0.2, tone: 'active' }));
        if (other) items.push(ball('halo2', pos.get(other).x, pos.get(other).y, { w: 1.42, h: 1.42, d: 0.2, tone: 'pivot' }));
        for (const [n, p] of pos) { items.push(ball('n' + n.id, p.x, p.y, { label: n.v, tone: n.red ? 'compare' : 'wall', ...(n.up ? { from: pos.get(n.up) } : {}) })); for (const c of n.kids) if (c) links.push(link('n' + n.id, 'n' + c.id, { id: 'e' + c.id })); }
        return { items, links };
      };
      const rotate = (n, side) => {
        const c = n.kids[1 - side], top = n.up; n.kids[1 - side] = c.kids[side]; if (c.kids[side]) c.kids[side].up = n;
        c.kids[side] = n; n.up = c; c.up = top; if (!top) root = c; else top.kids[+(top.kids[1] === n)] = c;
      };
      const dir = side => side ? t('اليمين', 'right') : t('اليسار', 'left');
      for (const v of a) {
        let up = null, n = root; while (n && n.v !== v) { up = n; n = n.kids[+(v > n.v)]; }
        if (n) { yield { ...draw(n), at: 'if value == node.value', vars: `value = ${v}`, say: t(`${v} موجودة في الشجرة، فلا نكررها.`, `${v} is already in the tree, so we do not add it again.`) }; continue; }
        n = { v, id: id++, red: true, up, kids: [null, null] }; if (up) up.kids[+(v > up.v)] = n; else root = n;
        yield { ...draw(n), at: 'node = Node(value, parent)', vars: `value = ${v}`, say: !up ? t(`${v} أول قيمة. العقدة الجديدة تُضاف حمراء دائمًا (البرتقالي هنا هو الأحمر، والرمادي الداكن هو الأسود).`, `${v} is the first value. A new node is always added red (orange here is red, dark grey is black).`) : up.red ? t(`${v} حمراء، وأبوها ${up.v} أحمر أيضًا. ممنوع أن يتتالى أحمران، فيجب أن نصلح.`, `${v} is red and its parent ${up.v} is red too. Two reds in a row are forbidden, so we must repair.`) : t(`أضفنا ${v} حمراء تحت ${up.v} السوداء. لم تُكسر أي قاعدة، فلا نفعل شيئًا.`, `We add ${v} in red under the black ${up.v}. No rule is broken, so there is nothing to do.`) };
        while (n.up && n.up.red) {
          let p = n.up; const g = p.up, side = +(g.kids[1] === p), u = g.kids[1 - side], v2 = `parent = ${p.v} · grand = ${g.v} · uncle = ${u ? u.v : 'None'}`;
          if (u && u.red) {
            yield { ...draw(n, u), at: 'if uncle and uncle.red', vars: v2, say: t(`العم ${u.v} (الهالة البنفسجية) أحمر أيضًا. يكفي تغيير الألوان دون دوران.`, `The uncle ${u.v} (purple ring) is red as well. Changing colours is enough, no rotation needed.`) };
            p.red = u.red = false; g.red = true;
            yield { ...draw(g), at: 'parent.red = uncle.red = False', vars: v2, say: t(`الأب ${p.v} والعم ${u.v} صارا أسودين، والجد ${g.v} أحمر. المشكلة إن بقيت فهي عند الجد، فنفحصه.`, `Parent ${p.v} and uncle ${u.v} turn black, grandparent ${g.v} turns red. If a problem remains it is at the grandparent, so we check it next.`) };
            n = g; continue;
          }
          yield { ...draw(n, g), at: 'uncle = grand.kids[1 - side]', vars: v2, say: u ? t(`العم ${u.v} أسود، فتغيير الألوان وحده لا يكفي. نحتاج دورانًا حول الجد ${g.v} (الهالة البنفسجية).`, `The uncle ${u.v} is black, so recolouring alone is not enough. We rotate around the grandparent ${g.v} (purple ring).`) : t(`لا يوجد عم، والمكان الفارغ يُحسب أسود. نحتاج دورانًا حول الجد ${g.v} (الهالة البنفسجية).`, `There is no uncle, and an empty place counts as black. We rotate around the grandparent ${g.v} (purple ring).`) };
          if (p.kids[side] !== n) {
            rotate(p, side); [n, p] = [p, n];
            yield { ...draw(n, g), at: 'self.rotate(parent, side)', vars: `rotate(${n.v}, ${side})`, say: t(`الطريق متعرج: ${g.v} ثم ${n.v} ثم ${p.v}. دوران أول ينزل ${n.v} إلى ${dir(side)} فيصبح الثلاثة في خط واحد.`, `The path is bent: ${g.v}, ${n.v}, ${p.v}. A first rotation moves ${n.v} down to the ${dir(side)}, and the three are in one line.`) };
          }
          p.red = false; g.red = true;
          yield { ...draw(p, g), at: 'grand.red = True~2', vars: `parent = ${p.v} · grand = ${g.v}`, say: t(`قبل الدوران نبدّل اللونين: ${p.v} الذي سيصعد أسود، و${g.v} الذي سينزل أحمر.`, `Before rotating we swap two colours: ${p.v}, which will rise, turns black, and ${g.v}, which will go down, turns red.`) };
          rotate(g, 1 - side);
          yield { ...draw(p), at: 'self.rotate(grand, 1 - side)', vars: `rotate(${g.v}, ${1 - side})`, say: t(`دوران: صعد ${p.v} ونزل ${g.v} إلى ${dir(1 - side)}. القيم ما زالت مرتبة من اليسار إلى اليمين.`, `Rotation: ${p.v} goes up and ${g.v} goes down to the ${dir(1 - side)}. The values are still ordered from left to right.`) };
          break;
        }
        if (root.red) { root.red = false; yield { ...draw(root), at: 'self.root.red = False', say: t(`الجذر ${root.v} يجب أن يكون أسود، فنلوّنه. هذا آمن لأنه يزيد أسودًا واحدًا على كل الطرق بالتساوي.`, `The root ${root.v} must be black, so we colour it. This is safe: it adds one black node to every path equally.`) }; }
      }
      let blacks = 0; for (let n = root; n; n = n.kids[0]) blacks += !n.red;
      const h = (function f(n) { return n ? 1 + Math.max(f(n.kids[0]), f(n.kids[1])) : 0; })(root);
      yield { ...draw(), at: 'self.root.red = False', vars: t(`الارتفاع = ${h} · الأسود في كل طريق = ${blacks}`, `height = ${h} · blacks per path = ${blacks}`), say: t(`تتبع أي طريق من الجذر إلى مكان فارغ: عدد العقد السوداء عليه ${blacks} دائمًا. لذلك لا يصل أي طريق إلى أكثر من ضعف غيره.`, `Follow any path from the root to an empty place: it always has ${blacks} black node${blacks === 1 ? '' : 's'}. So no path is more than twice as long as another.`) };
    },
  },

  'heap-sort': {
    title: t('الترتيب بالكومة', 'Heap sort'), group: 'sort', lesson: 'heap-sort', params: [nums('5, 9, 3, 7, 2, 8', 8)],
    *make({ a: vals }) {
      const a = vals.map((v, i) => ({ v, id: i })), N = a.length, depth = Math.floor(Math.log2(N)), W = 2 ** depth * 1.7;
      const place = i => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return { x: (k + 0.5) / 2 ** d * W - W / 2, y: -d * 1.6 }; };
      const rowY = -depth * 1.6 - 1.8; let size = N;
      const draw = (tone = () => 'idle') => {
        const c = i => i >= size ? 'done' : tone(i);
        return { items: [...a.map((o, i) => ball('h' + o.id, place(i).x, place(i).y, { label: o.v, tone: c(i) })), ...a.map((o, i) => item('c' + o.id, mid(i, N, 1.15), rowY, { label: o.v, tone: c(i), sub: i }))],
          links: range(Math.max(0, size - 1), k => k + 1).map(i => link('h' + a[(i - 1) >> 1].id, 'h' + a[i].id, { id: 'e' + i })) };
      };
      const pick = (i, c) => k => k === i ? 'active' : k === c ? 'compare' : 'idle';
      function* sift(i) {
        while (2 * i + 1 < size) {
          let c = 2 * i + 1; if (c + 1 < size && a[c + 1].v > a[c].v) c++;
          const v = `i = ${i} · child = ${c} · size = ${size}`;
          if (a[i].v >= a[c].v) { yield { ...draw(pick(i, c)), at: 'if a[i] >= a[child]', vars: v, say: t(`${a[i].v} ليس أصغر من أكبر أبنائه ${a[c].v}. القاعدة محفوظة هنا.`, `${a[i].v} is not smaller than its larger child ${a[c].v}. The rule holds here.`) }; return; }
          yield { ...draw(pick(i, c)), at: 'if a[i] >= a[child]', vars: v, say: t(`أكبر أبناء ${a[i].v} هو ${a[c].v}، وهو أكبر منه. يجب أن يتبادلا.`, `The larger child of ${a[i].v} is ${a[c].v}, and it is bigger. They must swap.`) };
          [a[i], a[c]] = [a[c], a[i]]; i = c;
          yield { ...draw(k => k === i ? 'active' : 'idle'), at: 'a[i], a[child] = a[child], a[i]', vars: v, say: t(`صعد الأكبر ونزل ${a[i].v}، في الشجرة وفي القائمة معًا.`, `The larger value goes up and ${a[i].v} goes down, in the tree and in the list together.`) };
        }
      }
      yield { ...draw(), at: 'n = len(a)', say: t('الشجرة والصف هما القائمة نفسها: ابنا المكان 0 في 1 و2، وابنا المكان 1 في 3 و4، وهكذا. نريد أولًا أن يكون كل أب أكبر من أبنائه.', 'The tree and the row are the same list: the children of place 0 are at 1 and 2, those of place 1 at 3 and 4, and so on. First we want every parent to be larger than its children.') };
      for (let i = (N >> 1) - 1; i >= 0; i--) yield* sift(i);
      yield { ...draw(k => k ? 'idle' : 'pivot'), at: 'for end in range', say: t(`اكتملت الكومة، والأكبر ${a[0].v} في القمة، أي في المكان 0.`, `The heap is ready, and the largest value, ${a[0].v}, is on top, at place 0.`) };
      for (let end = N - 1; end > 0; end--) {
        [a[0], a[end]] = [a[end], a[0]]; size = end;
        yield { ...draw(k => k === 0 ? 'active' : 'idle'), at: 'a[0], a[end] = a[end], a[0]', vars: `end = ${end}`, say: t(`بدّلنا الأكبر ${a[end].v} مع آخر عنصر، فاستقر في مكانه النهائي وخرج من الكومة. في القمة الآن ${a[0].v}.`, `We swap the largest, ${a[end].v}, with the last item. It is in its final place and leaves the heap. Now ${a[0].v} is on top.`) };
        yield* sift(0);
      }
      size = 0; yield { ...draw(), at: 'return a', say: t('كل مرة أخذنا الأكبر ووضعناه في النهاية، فصارت القائمة مرتبة في مكانها دون ذاكرة إضافية.', 'Each time we took the largest and put it at the end, so the list got sorted in place, with no extra memory.') };
    },
  },

  counting: {
    title: t('ترتيب العدّ', 'Counting sort'), group: 'sort', lesson: 'counting-sort',
    params: [{ key: 's', label: t('أرقام من 0 إلى 5 (حتى 8)', 'Digits from 0 to 5 (up to 8)'), type: 'text', def: '2 5 3 0 2 3 1 3' }],
    *make({ s }) {
      let vals = (s.match(/[0-5]/g) || []).map(Number).slice(0, 8); if (!vals.length) vals = [2, 0, 1];
      const n = vals.length, K = Math.max(...vals) + 1, count = Array(K).fill(0), spot = Array(n).fill(null), left = -Math.max(mid(n - 1, n, 1.2), mid(K - 1, K, 1.5)) - 1.7;
      const name = i => vals.filter(v => v === vals[i]).length > 1 ? 'ABCDEFGH'[vals.slice(0, i).filter(v => v === vals[i]).length] : '';
      const draw = (tone = () => 'idle', ctone = () => 'idle', links = []) => ({ items: [
        text('la', left, 3, 'a', { w: 1.6 }), text('lc', left, 0, 'count', { w: 2 }), text('lo', left, -3.2, 'out', { w: 1.6 }),
        ...range(n, i => item('t' + i, mid(i, n, 1.2), 2.42, { w: 1.05, h: 0.16, d: 1, tone: 'dim' })),
        ...range(n, i => item('o' + i, mid(i, n, 1.2), -3.78, { w: 1.05, h: 0.16, d: 1, tone: 'dim', sub: i })),
        ...count.map((c, v) => item('k' + v, mid(v, K, 1.5), 0, { w: 1.1, h: 0.95, label: c, sub: v, tone: ctone(v) })),
        ...vals.map((v, i) => item('v' + i, mid(spot[i] ?? i, n, 1.2), spot[i] === null ? 3 : -3.2, { label: v + name(i), tone: tone(i) }))], links });
      yield { ...draw(), at: 'count = [0] * k', say: t('القيم صغيرة، فلكل قيمة عدّاد في الصف الأوسط. الحروف A وB وC تميّز القيم المتساوية لنراقب ترتيبها.', 'The values are small, so each value gets a counter in the middle row. The letters A, B, C mark equal values so we can watch their order.') };
      for (let i = 0; i < n; i++) { count[vals[i]]++; yield { ...draw(k => k === i ? 'active' : k < i ? 'dim' : 'idle', v => v === vals[i] ? 'active' : 'idle', [link('v' + i, 'k' + vals[i], { id: 'go', arrow: true, tone: 'active' })]), at: 'count[x] += 1', vars: `count[${vals[i]}] = ${count[vals[i]]}`, say: t(`رأينا ${vals[i]}، فنزيد عدّاده إلى ${count[vals[i]]}. لا توجد أي مقارنة بين العناصر.`, `We see a ${vals[i]}, so its counter goes up to ${count[vals[i]]}. No two items are ever compared.`) }; }
      for (let v = 1; v < K; v++) { const was = count[v]; count[v] += count[v - 1]; yield { ...draw(undefined, k => k === v ? 'active' : k === v - 1 ? 'compare' : k < v ? 'done' : 'idle', [link('k' + (v - 1), 'k' + v, { id: 'go', arrow: true, tone: 'active' })]), at: 'count[v] += count[v - 1]', vars: `count[${v}] = ${was} + ${count[v - 1]} = ${count[v]}`, say: t(`نجمع ما قبله: عدد القيم الأصغر من أو تساوي ${v} هو ${count[v]}. إذن تنتهي مجموعة ${v} قبل المكان ${count[v]}.`, `Add what came before: ${count[v]} value${count[v] === 1 ? ' is' : 's are'} less than or equal to ${v}. So the group of ${v} ends just before place ${count[v]}.`) }; }
      for (let i = n - 1; i >= 0; i--) { const v = vals[i], c = --count[v]; spot[i] = c; yield { ...draw(k => k === i ? 'active' : spot[k] !== null ? 'done' : 'idle', k => k === v ? 'active' : 'idle', [link('k' + v, 'v' + i, { id: 'go', arrow: true, tone: 'active' })]), at: 'out[count[x]] = x', vars: `count[${v}] = ${c + 1} - 1 = ${c}`, say: i === n - 1 ? t(`نمر من الآخر. القيمة ${v}: ننقص عدّادها إلى ${c}، وهذا هو مكانها بالضبط.`, `We go from the end. Value ${v}: its counter drops to ${c}, and that is exactly its place.`) : t(`القيمة ${v} تذهب إلى المكان ${c}. القيمة المساوية التي قبلها ستأخذ المكان الذي على يسارها، فيبقى ترتيبهما.`, `Value ${v} goes to place ${c}. An equal value that came earlier will land on its left, so their order is kept.`) }; }
      yield { ...draw(() => 'done'), at: 'return out', say: t('القائمة مرتبة، والحروف ما زالت A ثم B ثم C داخل كل قيمة. هذا معنى أن الترتيب مستقر.', 'The list is sorted, and within each value the letters are still A, then B, then C. That is what stable means.') };
    },
  },

  radix: {
    title: t('الترتيب بالخانات', 'Radix sort'), group: 'sort', lesson: 'radix-sort', params: [nums('47, 12, 85, 3, 42, 67, 15, 80', 9)],
    *make({ a: vals }) {
      let a = vals.map((v, i) => ({ v, id: i })), place = 1; const n = a.length, top = Math.max(...vals), show = v => String(v).padStart(String(top).length, '0');
      const digit = o => Math.floor(o.v / place) % 10, X = i => 5.4 + mid(i, n, 1.2);
      const draw = (row, piles, hot, tone) => ({ items: [
        ...range(10, d => item('b' + d, d * 1.2, 0, { w: 1.08, h: 0.8, d: 1, label: d, tone: hot && digit(hot) === d ? 'pivot' : 'wall' })),
        ...row.flatMap((o, i) => o ? [item('v' + o.id, X(i), 2.2, { label: show(o.v), tone: tone || 'idle', ...(tone ? {} : { cap: digit(o) }) })] : []),
        ...piles.flatMap((p, d) => p.map((o, j) => item('v' + o.id, d * 1.2, -1.02 - j * 0.98, { label: show(o.v), tone: o === hot ? 'active' : 'idle' })))] });
      const names = [t('الآحاد', 'ones'), t('العشرات', 'tens')];
      yield { ...draw(a, []), at: 'place = 1', say: t(`عشر سلال، واحدة لكل رقم من 0 إلى 9.${top > 9 ? ' نكتب 3 بالشكل 03 حتى تظهر خانة العشرات.' : ''}`, `Ten buckets, one for each digit from 0 to 9.${top > 9 ? ' We write 3 as 03 so its tens digit is visible.' : ''}`) };
      for (let pass = 0; Math.floor(top / place) > 0; pass++, place *= 10) {
        const row = [...a], piles = range(10, () => []);
        yield { ...draw(row, piles), at: 'buckets = [[]', vars: `place = ${place}`, say: t(`المرور ${pass + 1}: ننظر إلى خانة ${names[pass]} فقط، وهي مكتوبة فوق كل عدد.`, `Pass ${pass + 1}: we look only at the ${names[pass]} digit, written above each number.`) };
        for (let i = 0; i < n; i++) {
          const o = a[i], d = digit(o); row[i] = null; piles[d].push(o); const first = piles[d][0];
          yield { ...draw(row, piles, o), at: 'buckets[digit].append(x)', vars: `${o.v} // ${place} % 10 = ${d}`, say: first === o ? t(`رقم ${names[pass]} في ${show(o.v)} هو ${d}، فيذهب إلى السلة ${d}.`, `The ${names[pass]} digit of ${show(o.v)} is ${d}, so it goes to bucket ${d}.`) : t(`${show(o.v)} يذهب إلى السلة ${d} أيضًا، بعد ${show(piles[d].at(-2).v)}، لأنه وصل بعده.`, `${show(o.v)} also goes to bucket ${d}, after ${show(piles[d].at(-2).v)}, because it arrived later.`) };
        }
        a = piles.flat();
        yield { ...draw(a, [], null, 'done'), at: 'a = [x for bucket in buckets', vars: `place = ${place}`, say: pass === 0 ? t('نفرغ السلال من 0 إلى 9، ومن أعلى كل سلة إلى أسفلها. الأعداد الآن مرتبة حسب الآحاد فقط.', 'Empty the buckets from 0 to 9, each one from top to bottom. The numbers are now ordered by their ones digit only.') : t('نفرغ السلال مرة ثانية. من تساوت عشراتهم بقوا بترتيب الآحاد من المرور الأول، فصار الكل مرتبًا.', 'Empty the buckets again. Numbers with equal tens kept their ones order from the first pass, so everything is sorted.') };
      }
      place = Math.max(1, place / 10);
      yield { ...draw(a, [], null, 'done'), at: 'return a', say: t(`انتهى الترتيب دون أن نقارن أي عددين. عدد مرات المرور يساوي عدد خانات أكبر عدد، ${top}.`, `Sorted without comparing any two numbers. The number of passes equals the number of digits in the largest one, ${top}.`) };
    },
  },

  prim: {
    title: t('أصغر شجرة ربط Prim', 'Minimum spanning tree: Prim'), group: 'graph', lesson: 'prim', params: [{ key: 's', label: t('البداية (A إلى F)', 'Start (A to F)'), type: 'node', def: 'A' }],
    *make({ s }) {
      const near = {}; ROADS.forEach(([a, b, w], i) => { (near[a] ||= []).push([w, b, i]); (near[b] ||= []).push([w, a, i]); });
      const seen = new Set(), take = new Set(); let heap = [], total = 0;
      const draw = (cur, node, tone, cards = heap, first) => ({
        items: [...Object.entries(P).map(([k, [x, y]]) => ball(k, x, y, { w: 1.1, h: 1.1, d: 1.1, label: k, tone: k === node ? tone : seen.has(k) ? 'done' : 'idle' })),
          text('ht', -0.2, -0.75, t('الكومة', 'heap'), { w: 2 }), ...cards.map((h, i) => item(`w${h[2]}${h[1]}`, 1.8 + i * 1.75, -0.75, { w: 1.6, h: 0.85, d: 0.7, label: `(${h[0]}, ${h[1]})`, tone: i === 0 && first ? first : 'pivot' }))],
        links: ROADS.map(([a, b, w], i) => link(a, b, { label: w, tone: i === cur ? tone : take.has(i) ? 'done' : heap.some(h => h[2] === i) ? 'pivot' : undefined })),
      });
      const sum = () => t(`المجموع = ${total}`, `total = ${total}`);
      yield { ...draw(undefined, s, 'pivot', [[0, s, '-']], 'pivot'), at: 'heap = [(0, start)]', vars: sum(), say: t(`نبدأ من ${s} بكلفة 0. ستنمو الشجرة من هنا، حافة بعد حافة، وتبقى قطعة واحدة دائمًا.`, `We start at ${s} with cost 0. The tree grows from here, edge by edge, and always stays in one piece.`) };
      heap = [[0, s, '-']];
      while (heap.length) {
        const cards = [...heap], [w, node, e] = heap.shift();
        if (seen.has(node)) { yield { ...draw(e, node, 'compare', cards, 'compare'), at: 'if node in visited', vars: sum(), say: t(`الأرخص في الكومة (${w}, ${node})، لكن ${node} في الشجرة أصلًا. الحافة تغلق دورة، فنرميها.`, `The cheapest entry is (${w}, ${node}), but ${node} is already in the tree. This edge would close a cycle, so we drop it.`) }; continue; }
        if (e !== '-') yield { ...draw(e, node, 'active', cards, 'active'), at: 'w, node = heapq.heappop(heap)', vars: sum(), say: t(`أرخص حافة تخرج من الشجرة كلفتها ${w} وتصل إلى ${node}. نأخذها.`, `The cheapest edge leaving the tree costs ${w} and reaches ${node}. We take it.`) };
        seen.add(node); total += w; if (e !== '-') take.add(e);
        const fresh = near[node].filter(x => !seen.has(x[1])); heap.push(...fresh); heap.sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1));
        const list = fresh.map(x => `(${x[0]}, ${x[1]})`).join(' ');
        yield { ...draw(undefined, node, 'active'), at: fresh.length ? 'heapq.heappush(heap' : 'visited.add(node)', vars: sum(), say: fresh.length ? t(`صار ${node} في الشجرة. نضيف إلى الكومة حوافه نحو من هم خارجها: ${list}.`, `${node} joins the tree. We push its edges to nodes still outside: ${list}.`) : t(`صار ${node} في الشجرة، وكل جيرانه فيها أصلًا، فلا نضيف شيئًا.`, `${node} joins the tree. All its neighbours are already inside, so nothing is pushed.`) };
      }
      yield { ...draw(), at: 'return total', vars: sum(), say: t(`ربطنا 6 عقد بـ ${take.size} حواف خضراء، والكلفة ${total}. غيّر البداية وستحصل على الكلفة نفسها.`, `6 nodes joined by ${take.size} green edges at a cost of ${total}. Change the start and the cost stays the same.`) };
    },
  },

  floyd: {
    title: t('كل أقصر الطرق Floyd-Warshall', 'All shortest paths: Floyd-Warshall'), group: 'graph', lesson: 'floyd-warshall', params: [{ key: 'w', label: t('وزن الطريق المباشر A إلى C', 'Weight of the direct road A to C'), type: 'num', def: 9 }],
    *make({ w }) {
      const N = 'ABCD', n = 4, E = [[0, 1, 3], [1, 2, 2], [2, 3, 1], [3, 0, 4], [0, 2, w]], XY = [[0, 3.7], [4, 3.7], [4, 0], [0, 0]];
      const d = range(n, i => range(n, j => i === j ? 0 : Infinity)), next = range(n, () => Array(n).fill(null)); for (const [a, b, c] of E) { d[a][b] = c; next[a][b] = b; }
      const f = v => v === Infinity ? '∞' : v, road = (i, j) => { const p = [i]; while (i !== j) p.push(i = next[i][j]); return p; };
      const draw = ({ node = () => 'idle', cell = () => 'idle', path = [], ptone = 'active' } = {}) => {
        const on = (a, b) => path.some((x, q) => x === a && path[q + 1] === b);
        return {
          items: [...XY.map(([x, y], i) => ball('n' + i, x, y, { w: 1.1, h: 1.1, d: 1.1, label: N[i], tone: node(i) })),
            text('to', 10.32, 5.1, t('إلى', 'to'), { w: 1.4 }), text('fr', 6.05, 1.87, t('من', 'from'), { w: 1.8 }),
            ...range(n, j => text('cj' + j, 7.5 + 0.95 + j * 1.25, 4.35, N[j], { w: 0.9 })), ...range(n, i => text('ri' + i, 7.35, 3.45 - i * 1.05, N[i], { w: 0.9 })),
            ...range(n).flatMap(i => range(n, j => item(`c${i}${j}`, 8.45 + j * 1.25, 3.45 - i * 1.05, { w: 1.12, h: 0.9, d: 0.6, label: f(d[i][j]), tone: cell(i, j) })))],
          links: E.map(([a, b, c]) => link('n' + a, 'n' + b, { arrow: true, label: c, tone: on(a, b) ? ptone : undefined })),
        };
      };
      const base = (i, j) => i === j ? 'dim' : 'idle';
      yield { ...draw({ cell: base }), at: 'n = len(dist)', say: t('الجدول يبدأ بالطرق المباشرة فقط. ∞ تعني: لا يوجد طريق مباشر. السطر هو البداية والعمود هو النهاية.', 'The table starts with direct roads only. ∞ means there is no direct road. The row is the start, the column is the destination.') };
      for (let k = 0; k < n; k++) {
        const K = N[k];
        yield { ...draw({ node: i => i === k ? 'pivot' : 'idle', cell: (i, j) => i === j ? 'dim' : i === k || j === k ? 'pivot' : 'idle' }), at: 'for k in range(n)', vars: `k = ${K}`, say: t(`نسمح الآن بالمرور عبر ${K}. كل ما نحتاجه مكتوب في سطر ${K} وعموده: من يصل إليها، وإلى أين تصل.`, `Now we allow stops at ${K}. All we need is in the row and column of ${K}: who can reach it, and where it can reach.`) };
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          if (i === k || j === k || i === j || d[i][k] === Infinity || d[k][j] === Infinity) continue;
          const sum = d[i][k] + d[k][j], old = d[i][j], ok = sum < old, path = [...road(i, k), ...road(k, j).slice(1)]; if (ok) { d[i][j] = sum; next[i][j] = next[i][k]; }
          yield { ...draw({ node: q => q === k ? 'pivot' : q === i || q === j ? 'active' : 'idle', cell: (p, q) => p === i && q === j ? (ok ? 'done' : 'compare') : (p === i && q === k) || (p === k && q === j) ? 'active' : base(p, q), path, ptone: ok ? 'done' : 'compare' }), at: ok ? 'dist[i][j] = through' : 'if through < dist[i][j]', vars: `through = ${d[i][k]} + ${d[k][j]} = ${sum}`, say: ok ? t(`من ${N[i]} إلى ${N[j]} عبر ${K}: ${d[i][k]} + ${d[k][j]} = ${sum}، أقصر من ${f(old)}. نكتبه في الجدول.`, `From ${N[i]} to ${N[j]} through ${K}: ${d[i][k]} + ${d[k][j]} = ${sum}, shorter than ${f(old)}. We write it in the table.`) : t(`من ${N[i]} إلى ${N[j]} عبر ${K}: ${sum}، ليس أقصر من ${old} المكتوب. لا نغيّر شيئًا.`, `From ${N[i]} to ${N[j]} through ${K}: ${sum}, not shorter than the ${old} we have. Nothing changes.`) };
        }
      }
      yield { ...draw({ cell: (i, j) => i === j ? 'dim' : 'done' }), at: 'return dist', say: t(`بعد السماح بكل العقد صار الجدول نهائيًا: أقصر مسافة بين كل زوج. من A إلى C مثلًا ${d[0][2]}.`, `Once every node is allowed, the table is final: the shortest distance for every pair. From A to C, for example, it is ${d[0][2]}.`) };
    },
  },

  lcs: {
    title: t('أطول تسلسل مشترك', 'Longest common subsequence'), group: 'dp', lesson: 'lcs',
    params: [{ key: 'a', label: t('الكلمة الأولى (حتى 5)', 'First word (up to 5)'), type: 'text', def: 'bird' }, { key: 'b', label: t('الكلمة الثانية (حتى 6)', 'Second word (up to 6)'), type: 'text', def: 'bread' }],
    *make({ a, b }) {
      a = word(a, 5); b = word(b, 6); const B = board(a, b), { n, m, g, draw } = B;
      for (let i = 0; i <= n; i++) g[i][0] = 0; for (let j = 0; j <= m; j++) g[0][j] = 0;
      yield { ...draw(), at: 't = [[0]', say: t('كل خانة ستحمل طول أطول تسلسل مشترك بين بداية الكلمتين حتى هناك. السطر والعمود الأولان صفر: كلمة فارغة لا تشترك بشيء.', 'Each cell will hold the longest common subsequence of the two words up to that point. The first row and column are 0: an empty word shares nothing.') };
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
        const x = a[i - 1], y = b[j - 1], v = `a[${i - 1}] = ${x} · b[${j - 1}] = ${y}`;
        if (x === y) { g[i][j] = g[i - 1][j - 1] + 1; B.came(i, j, i - 1, j - 1); yield { ...draw({ cur: [i, j], src: [[i - 1, j - 1]] }), at: 't[i][j] = t[i - 1][j - 1] + 1', vars: v, say: t(`${x} يساوي ${y}. نضيف هذا الحرف إلى أفضل جواب قبلهما، في الخانة المائلة: ${g[i][j] - 1} + 1 = ${g[i][j]}.`, `${x} equals ${y}. We add this letter to the best answer before both, in the diagonal cell: ${g[i][j] - 1} + 1 = ${g[i][j]}.`) }; }
        else { const up = g[i - 1][j], le = g[i][j - 1]; g[i][j] = Math.max(up, le); B.came(i, j, ...(up >= le ? [i - 1, j] : [i, j - 1])); yield { ...draw({ cur: [i, j], src: [[i - 1, j], [i, j - 1]] }), at: 't[i][j] = max(', vars: v, say: t(`${x} لا يساوي ${y}، فنترك أحدهما: الأعلى ${up} أو اليسار ${le}. نأخذ الأكبر: ${g[i][j]}.`, `${x} differs from ${y}, so we drop one of them: above is ${up}, left is ${le}. Take the larger: ${g[i][j]}.`) }; }
      }
      const found = [], path = [], row = () => found.map((o, k) => item(o.id, mid(k, found.length, 1.05), B.rowY, { label: o.c, tone: 'done', from: o.from }));
      yield { ...draw({ cur: [n, m], tone: 'done' }), at: 'i, j = n, m', say: t(`الطول ${g[n][m]} في آخر خانة. لنعرف الحروف نفسها نتبع الأسهم إلى الوراء.`, `The length, ${g[n][m]}, is in the last cell. To get the letters themselves we follow the arrows back.`) };
      let i = n, j = m;
      while (i > 0 && j > 0) {
        path.push([i, j]); const pi = i, pj = j;
        if (a[i - 1] === b[j - 1]) { found.unshift({ id: 'r' + i, c: a[i - 1], from: { x: (j - m / 2) * 1.5, y: -i * 1.25 } }); i--; j--; yield { ...draw({ path: [...path], cur: [pi, pj], tone: 'done', extra: row() }), at: 'letters.append', vars: found.map(o => o.c).join(''), say: t(`سهم مائل: الحرف ${found[0].c} مشترك، فنضعه في أول الجواب.`, `A diagonal arrow: the letter ${found[0].c} is shared, so it goes to the front of the answer.`) }; }
        else { const up = g[i - 1][j] >= g[i][j - 1]; if (up) i--; else j--; yield { ...draw({ path: [...path], cur: [pi, pj], extra: row() }), at: up ? 'i -= 1~2' : 'j -= 1~2', vars: found.map(o => o.c).join('') || '-', say: up ? t(`السهم إلى الأعلى: الحرف ${a[pi - 1]} من الكلمة الأولى ليس في الجواب.`, `The arrow points up: the letter ${a[pi - 1]} of the first word is not in the answer.`) : t(`السهم إلى اليسار: الحرف ${b[pj - 1]} من الكلمة الثانية ليس في الجواب.`, `The arrow points left: the letter ${b[pj - 1]} of the second word is not in the answer.`) }; }
      }
      const s = found.map(o => o.c).join('');
      yield { ...draw({ path: [...path, [i, j]], extra: row() }), at: 'return "".join', vars: s || '-', say: s ? t(`الجواب ${s}: حروفه موجودة في ${a} وفي ${b} بالترتيب نفسه، حتى لو كان بينها حروف أخرى.`, `The answer is ${s}: its letters appear in ${a} and in ${b} in the same order, even with other letters in between.`) : t('لا يوجد أي حرف مشترك، فالجواب نص فارغ.', 'There is no shared letter, so the answer is an empty string.') };
    },
  },

  edit: {
    title: t('مسافة التعديل', 'Edit distance'), group: 'dp', lesson: 'edit-distance',
    params: [{ key: 'a', label: t('من كلمة (حتى 5)', 'From word (up to 5)'), type: 'text', def: 'tour' }, { key: 'b', label: t('إلى كلمة (حتى 6)', 'To word (up to 6)'), type: 'text', def: 'store' }],
    *make({ a, b }) {
      a = word(a, 5); b = word(b, 6); const B = board(a, b), { n, m, g, draw } = B;
      for (let i = 0; i <= n; i++) g[i][0] = i;
      yield { ...draw(), at: 't[i][0] = i', say: t(`نحوّل ${a} إلى ${b}. العمود الأول: للوصول إلى كلمة فارغة نحذف كل الحروف، واحدًا بعد واحد.`, `We turn ${a} into ${b}. First column: to reach an empty word we delete every letter, one by one.`) };
      for (let j = 0; j <= m; j++) g[0][j] = j;
      yield { ...draw(), at: 't[0][j] = j', say: t('السطر الأول: من كلمة فارغة نضيف كل الحروف.', 'First row: starting from an empty word we insert every letter.') };
      // من أين جاءت القيمة: الاستبدال، ثم الحذف، ثم الإضافة
      const back = (i, j) => i && j && (a[i - 1] === b[j - 1] || g[i][j] === g[i - 1][j - 1] + 1) ? [i - 1, j - 1] : i && g[i][j] === g[i - 1][j] + 1 ? [i - 1, j] : [i, j - 1];
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
        const x = a[i - 1], y = b[j - 1], v = `a[${i - 1}] = ${x} · b[${j - 1}] = ${y}`;
        if (x === y) { g[i][j] = g[i - 1][j - 1]; B.came(i, j, i - 1, j - 1); yield { ...draw({ cur: [i, j], src: [[i - 1, j - 1]] }), at: 't[i][j] = t[i - 1][j - 1]', vars: v, say: t(`${x} يساوي ${y}، فلا نحتاج أي تعديل. ننسخ الخانة المائلة: ${g[i][j]}.`, `${x} equals ${y}, so no edit is needed. Copy the diagonal cell: ${g[i][j]}.`) }; }
        else {
          const del = g[i - 1][j], ins = g[i][j - 1], rep = g[i - 1][j - 1]; g[i][j] = 1 + Math.min(del, ins, rep); const [p, q] = back(i, j); B.came(i, j, p, q);
          const how = p < i && q < j ? t(`نستبدل ${x} بـ ${y}`, `replace ${x} with ${y}`) : p < i ? t(`نحذف ${x}`, `delete ${x}`) : t(`نضيف ${y}`, `insert ${y}`);
          yield { ...draw({ cur: [i, j], src: [[i - 1, j], [i, j - 1], [i - 1, j - 1]] }), at: 't[i][j] = 1 + min(', vars: v, say: t(`${x} لا يساوي ${y}. أقل الثلاثة (استبدال ${rep}، حذف ${del}، إضافة ${ins}) هو ${g[i][j] - 1}، ومعه تعديل واحد: ${how}، فتصبح ${g[i][j]}.`, `${x} differs from ${y}. The least of the three (replace ${rep}, delete ${del}, insert ${ins}) is ${g[i][j] - 1}, plus one edit: ${how}. That makes ${g[i][j]}.`) };
        }
      }
      let s = [...a].map((c, k) => ({ id: 'l' + k, c })), i = n, j = m; const path = [], left = () => g[i][j];
      const row = (hot, tone) => s.map((o, k) => item(o.id, mid(k, s.length, 1.05), B.rowY, { label: o.c, tone: o === hot ? tone : o.ok ? 'done' : 'dim' }));
      yield { ...draw({ cur: [n, m], tone: 'done', extra: row() }), at: 'return t[n][m]', vars: t(`التعديلات = ${left()}`, `edits = ${left()}`), say: t(`أقل عدد تعديلات هو ${g[n][m]}. نتبع الأسهم من النهاية لنرى التعديلات تحدث على الكلمة ${a} في الأسفل.`, `The fewest edits is ${g[n][m]}. We follow the arrows from the end and watch the edits happen to the word ${a} below.`) };
      while (i || j) {
        const [p, q] = back(i, j), cur = [i, j], x = a[i - 1], y = b[j - 1]; path.push(cur); let say, hot, tone = 'active', gone;
        if (p < i && q < j) { hot = s[i - 1]; hot.ok = true; if (x === y) { tone = 'done'; say = t(`سهم مائل والحرفان متساويان: ${x} يبقى كما هو.`, `A diagonal arrow and equal letters: ${x} stays as it is.`); } else { hot.c = y; say = t(`سهم مائل والحرفان مختلفان: نستبدل ${x} بـ ${y}.`, `A diagonal arrow and different letters: replace ${x} with ${y}.`); } }
        else if (p < i) { hot = gone = s[i - 1]; tone = 'compare'; say = t(`سهم إلى الأعلى: نحذف ${x}.`, `An arrow pointing up: delete ${x}.`); }
        else { hot = { id: 'i' + j, c: y, ok: true }; s.splice(i, 0, hot); say = t(`سهم إلى اليسار: نضيف ${y} في هذا المكان.`, `An arrow pointing left: insert ${y} at this place.`); }
        yield { ...draw({ path: [...path], cur, extra: row(hot, tone) }), at: 'return t[n][m]', vars: t(`التعديلات الباقية = ${g[p][q]}`, `edits left = ${g[p][q]}`), say };
        if (gone) s = s.filter(o => o !== gone); i = p; j = q;
      }
      yield { ...draw({ path: [...path, [0, 0]], extra: row() }), at: 'return t[n][m]', vars: t(`المسافة = ${g[n][m]}`, `distance = ${g[n][m]}`), say: t(`وصلنا إلى ${b} بعد ${g[n][m]} تعديلات بالضبط. كل حرف أخضر في مكانه الصحيح.`, `We reached ${b} with exactly ${g[n][m]} edit${g[n][m] === 1 ? '' : 's'}. Every green letter is in its right place.`) };
    },
  },
};
