// عروض الرسوم البيانية وعروض المفاهيم (OOP وSQL وGit والويب)
import { t as tr } from '../lang.js';
import { many } from './arrays.js';
import { item, ball, text, link } from './scene.js';

const G = 'graph';
const P = { A: [0, 3], B: [2.6, 4.4], C: [2.6, 1.6], D: [5.4, 4.4], E: [5.4, 1.6], F: [8, 3] };
const NEAR = { A: ['B', 'C'], B: ['A', 'D'], C: ['A', 'D', 'E'], D: ['B', 'C', 'F'], E: ['C', 'F'], F: ['D', 'E'] };
const nodes = (pos, tone, more = () => ({})) => Object.entries(pos).map(([k, [x, y]]) => ball(k, x, y, { w: 1.1, h: 1.1, d: 1.1, label: k, tone: tone(k), ...under(more(k), y < 3) }));
// رقم العقدة السفلى يُكتب تحتها حتى لا تغطيه الخطوط
const under = ({ cap, ...o }, low) => cap === undefined ? o : { ...o, [low ? 'sub' : 'cap']: cap };
const plain = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F']];
const edges = (list, tone = () => undefined, o = {}) => list.map(([a, b, w]) => link(a, b, { ...(w !== undefined ? { label: w } : {}), tone: tone(a, b), ...o }));
const both = (a, b, x, y) => (a === x && b === y) || (a === y && b === x);
/** صف ينتظر أسفل الرسم: طابور أو مكدس أو كومة */
const line = (name, list, y = -0.9) => [text('lt', -0.6, y, name, { w: 2.4 }), ...list.map((s, i) => item('w' + s, 1.8 + i * 1.7, y, { w: 1.55, h: 0.85, d: 0.7, label: s, tone: i ? 'idle' : 'active' }))];
const INF = '∞';

const cards = (list, x, y0, { w = 3.2, tone = () => 'idle', pre = 'r' } = {}) => list.map((s, i) => item(pre + i, x, y0 - i * 0.95, { w, h: 0.8, d: 0.5, label: s, tone: tone(i) }));

export default {
  'graph-build': {
    title: tr('بناء رسم بياني', 'Building a graph'), group: G, lesson: 'graph', params: [],
    *make() {
      const g = {}, on = [];
      const show = () => Object.entries(g).map(([k, v]) => `${k}: ${v.join(' ')}`).join(' · ');
      yield { items: nodes(P, () => 'dim'), at: 'graph = {}', say: tr('العقد مدن، ولا يوجد بينها طرق بعد.', 'The nodes are cities, and there are no roads between them yet.') };
      for (const [a, b] of plain) {
        on.push([a, b]); (g[a] ||= []).push(b); (g[b] ||= []).push(a);
        yield { items: nodes(P, k => k === a || k === b ? 'active' : g[k] ? 'idle' : 'dim'), links: edges(on, (x, y) => both(x, y, a, b) ? 'active' : undefined), at: 'graph[a].append(b)', vars: show(), say: tr(`طريق بين ${a} و${b}: نضيف ${b} إلى جيران ${a}، و${a} إلى جيران ${b}.`, `A road between ${a} and ${b}: we add ${b} to the neighbours of ${a}, and ${a} to the neighbours of ${b}.`) };
      }
      yield { items: nodes(P, () => 'done'), links: edges(on), at: 'return graph', vars: show(), say: tr(`${on.length} حواف مخزنة في قائمة الجيران. كل حافة مكتوبة مرتين لأن الطريق بالاتجاهين.`, `${on.length} edges stored in the adjacency list. Each edge is written twice because the road goes both ways.`) };
    },
  },
  bfs: {
    title: tr('البحث بالعرض BFS', 'Breadth-first search (BFS)'), group: G, params: [{ key: 's', label: tr('البداية (A إلى F)', 'Start (A to F)'), type: 'node', def: 'A' }],
    *make({ s }) {
      const dist = { [s]: 0 }, q = [s], done = new Set();
      const view = (cur, look) => ({ items: [...nodes(P, k => k === cur ? 'active' : k === look ? 'compare' : done.has(k) ? 'done' : k in dist ? 'pivot' : 'idle', k => ({ cap: dist[k] ?? '·' })), ...line(tr('الطابور', 'queue'), q)], links: edges(plain, (a, b) => cur && look && both(a, b, cur, look) ? 'active' : undefined) });
      yield { ...view(), at: 'queue = deque', say: tr(`نبدأ من ${s} بمسافة 0. البنفسجي: ينتظر في الطابور.`, `We start from ${s} at distance 0. Purple means waiting in the queue.`) };
      while (q.length) {
        const n = q.shift(); yield { ...view(n), at: 'node = queue.popleft()', say: tr(`نخرج ${n} من أمام الطابور، ومسافته ${dist[n]}.`, `We take ${n} from the front of the queue. Its distance is ${dist[n]}.`) };
        for (const m of NEAR[n]) {
          if (m in dist) { yield { ...view(n, m), at: 'if next_node not in dist', say: tr(`${m} اكتُشف من قبل بمسافة ${dist[m]}، ولا يمكن أن نجد أقصر.`, `${m} was already found at distance ${dist[m]}, and BFS never finds a shorter one later.`) }; continue; }
          dist[m] = dist[n] + 1; q.push(m); yield { ...view(n, m), at: 'dist[next_node] =', say: tr(`${m} جديد: مسافته ${dist[n]} + 1 = ${dist[m]}، ويدخل آخر الطابور.`, `${m} is new: its distance is ${dist[n]} + 1 = ${dist[m]}, and it joins the back of the queue.`) };
        }
        done.add(n);
      }
      yield { ...view(), at: 'return dist', say: tr(`انتهينا. الرقم فوق كل عقدة هو أقل عدد حواف من ${s}.`, `Done. The number on each node is the fewest edges from ${s}.`) };
    },
  },
  dfs: {
    title: tr('البحث بالعمق DFS', 'Depth-first search (DFS)'), group: G, params: [{ key: 's', label: tr('البداية (A إلى F)', 'Start (A to F)'), type: 'node', def: 'A' }],
    *make({ s }) {
      const seen = [], st = [], used = [];
      const view = (cur, look) => ({ items: [...nodes(P, k => k === cur ? 'active' : k === look ? 'compare' : st.includes(k) ? 'pivot' : seen.includes(k) ? 'done' : 'idle', k => seen.includes(k) ? { cap: seen.indexOf(k) + 1 } : {}), ...line(tr('المكدس', 'stack'), [...st].reverse())], links: edges(plain, (a, b) => used.some(([x, y]) => both(a, b, x, y)) ? 'active' : undefined) });
      function* go(n) {
        seen.push(n); st.push(n); yield { ...view(n), at: 'seen.append(node)', say: tr(`نزور ${n}، وهو رقم ${seen.length} في الترتيب.`, `We visit ${n}. It is number ${seen.length} in the order.`) };
        for (const m of NEAR[n]) {
          if (seen.includes(m)) { yield { ...view(n, m), at: 'if next_node not in seen', say: tr(`${m} زرناه من قبل، نتجاوزه.`, `We have already visited ${m}, so we skip it.`) }; continue; }
          used.push([n, m]); yield { ...view(n, m), at: 'dfs(graph, next_node, seen)', say: tr(`${m} جديد. ننزل إليه فورًا قبل بقية جيران ${n}.`, `${m} is new. We go down into it right away, before the other neighbours of ${n}.`) }; yield* go(m);
        }
        st.pop(); yield { ...view(st.at(-1)), at: 'return seen', say: st.length ? tr(`انتهى جيران ${n}، نرجع إلى ${st.at(-1)}.`, `${n} has no neighbours left to try, so we go back to ${st.at(-1)}.`) : tr(`رجعنا إلى البداية. الترتيب: ${seen.join(' ')}.`, `We are back at the start. The order was ${seen.join(' ')}.`) };
      }
      yield* go(s);
    },
  },
  dijkstra: {
    title: tr('أقصر طريق Dijkstra', 'Shortest path (Dijkstra)'), group: G, params: [{ key: 's', label: tr('البداية (A إلى F)', 'Start (A to F)'), type: 'node', def: 'A' }],
    *make({ s }) {
      const E = [['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2], ['B', 'D', 5], ['C', 'D', 8], ['C', 'E', 10], ['D', 'E', 2], ['D', 'F', 6], ['E', 'F', 3]];
      const near = {}; for (const [a, b, w] of E) { (near[a] ||= []).push([b, w]); (near[b] ||= []).push([a, w]); }
      const d = Object.fromEntries(Object.keys(P).map(k => [k, Infinity])), from = {}, done = new Set(); d[s] = 0;
      const wait = () => Object.keys(P).filter(k => !done.has(k) && d[k] < Infinity).sort((a, b) => d[a] - d[b]);
      const view = (cur, look) => ({ items: [...nodes(P, k => k === cur ? 'active' : k === look ? 'compare' : done.has(k) ? 'done' : d[k] < Infinity ? 'pivot' : 'idle', k => ({ cap: d[k] === Infinity ? INF : d[k] })), ...line(tr('الكومة', 'heap'), wait().filter(k => k !== cur).map(k => `${k}:${d[k]}`))], links: edges(E, (a, b) => cur && look && both(a, b, cur, look) ? 'active' : from[a] === b || from[b] === a ? 'done' : undefined) });
      yield { ...view(), at: 'dist[start] = 0', say: tr(`${s} مسافتها 0، والبقية ∞ لأننا لا نعرف طريقًا إليها بعد.`, `${s} is at distance 0. The others are ∞ because we do not know a way to them yet.`) };
      while (wait().length) {
        const n = wait()[0]; yield { ...view(n), at: 'heapq.heappop', say: tr(`الأقرب بين غير المثبتة هو ${n} بمسافة ${d[n]}. هذه المسافة نهائية الآن.`, `The nearest node not yet settled is ${n}, at distance ${d[n]}. No other way there can be shorter, so this distance is final.`) };
        done.add(n);
        for (const [m, w] of near[n]) {
          if (done.has(m)) continue; const t = d[n] + w, old = d[m], ok = t < old; if (ok) { d[m] = t; from[m] = n; }
          yield { ...view(n, m), at: ok ? 'dist[next_node] = new' : 'if new < dist', vars: `new = ${d[n]} + ${w} = ${t}`, say: ok ? tr(`إلى ${m} عبر ${n}: ${t}، أفضل من ${old === Infinity ? INF : old}. نحدّث.`, `To ${m} through ${n}: ${t}, better than ${old === Infinity ? INF : old}. We update it.`) : tr(`إلى ${m} عبر ${n}: ${t}، ليس أفضل من ${old}.`, `To ${m} through ${n}: ${t}, no better than ${old}.`) };
        }
      }
      yield { ...view(), at: 'return dist', say: tr(`كل المسافات من ${s} نهائية، والحواف الخضراء هي أقصر الطرق.`, `All distances from ${s} are final, and the green edges are the shortest paths.`) };
    },
  },
  bellman: {
    title: 'Bellman-Ford', group: G, lesson: 'bellman-ford', params: [{ key: 'neg', label: tr('أضف دورة سالبة', 'Add a negative cycle'), type: 'bool', def: false }],
    *make({ neg }) {
      const pos = { A: [0, 3], B: [3, 4.5], C: [3, 1.5], D: [6, 4.5], E: [6, 1.5] };
      const E = [['D', 'E', 2], ['B', 'D', 3], ['C', 'B', -2], ['A', 'B', 4], ['A', 'C', 5], neg ? ['B', 'E', 6] : ['C', 'E', 6], ...(neg ? [['E', 'C', -4]] : [])];
      const d = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity }, f = v => v === Infinity ? INF : v;
      const view = (e, tone) => ({ items: nodes(pos, k => e && k === e[1] ? tone : e && k === e[0] ? 'active' : d[k] < Infinity ? 'idle' : 'dim', k => ({ cap: f(d[k]) })), links: edges(E, (a, b) => e && e[0] === a && e[1] === b ? tone : undefined, { arrow: true }) });
      yield { ...view(), at: 'dist[start] = 0', say: tr('يوجد وزن سالب، فلا نستطيع تثبيت الأقرب. سنمر على كل الحواف عدة جولات.', 'One weight is negative, so we cannot settle the nearest node early. Instead we go over all the edges several times.') };
      let round = 0;
      for (; round < 4; round++) {
        let ch = 0;
        for (const e of E) {
          const [a, b, w] = e, t = d[a] + w, ok = t < d[b], old = d[b]; if (ok) { d[b] = t; ch++; }
          yield { ...view(e, ok ? 'done' : 'compare'), at: ok ? 'dist[b] = dist[a] + w' : 'if dist[a] + w < dist[b]', vars: tr(`الجولة ${round + 1}`, `round ${round + 1}`), say: d[a] === Infinity ? tr(`لا نعرف طريقًا إلى ${a} بعد، فلا فائدة من هذه الحافة الآن.`, `We do not know a way to ${a} yet, so this edge cannot help us now.`) : ok ? tr(`${a} إلى ${b}: ${d[a]} + (${w}) = ${t}، أفضل من ${f(old)}.`, `${a} to ${b}: ${d[a]} + (${w}) = ${t}, better than ${f(old)}.`) : tr(`${a} إلى ${b}: ${t}، ليس أفضل من ${f(old)}.`, `${a} to ${b}: ${t}, no better than ${f(old)}.`) };
        }
        if (!ch) { yield { ...view(), at: 'if not changed', vars: tr(`الجولة ${round + 1}`, `round ${round + 1}`), say: tr('جولة كاملة بلا أي تحسين، إذن المسافات نهائية.', 'A whole round without any improvement, so the distances are final.') }; break; }
      }
      const bad = E.find(([a, b, w]) => d[a] + w < d[b]);
      yield bad ? { ...view(bad, 'compare'), at: 'return None', say: tr(`بعد 4 جولات ما زلنا نستطيع تحسين ${bad[1]}. توجد دورة سالبة ولا يوجد أقصر طريق.`, `After 4 rounds we can still improve ${bad[1]}. That means there is a negative cycle, so no shortest path exists.`) } : { ...view(), at: 'return dist', say: tr(`المسافات النهائية من A. لاحظ أن B وصلت إلى ${d.B} عبر C رغم وجود طريق مباشر.`, `The final distances from A. Notice that B got down to ${d.B} through C, even though there is a direct road.`) };
    },
  },
  astar: {
    title: tr('البحث الذكي A*', 'A* search'), group: G, lesson: 'a-star', tilt: [0.25, 0.6], params: [{ key: 'h0', label: tr('ألغِ التقدير (يصبح Dijkstra)', 'Turn off the estimate (becomes Dijkstra)'), type: 'bool', def: false }],
    *make({ h0 }) {
      const map = ['.........', '....#....', '....#....', '.S..#..G.', '....#....', '.........'], R = map.length, C = map[0].length;
      const find = ch => { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (map[r][c] === ch) return [r, c]; };
      const S = find('S'), T = find('G'), key = (r, c) => r * C + c, h = (r, c) => h0 ? 0 : Math.abs(r - T[0]) + Math.abs(c - T[1]);
      const g = { [key(...S)]: 0 }, from = {}, open = [[h(...S), ...S]], done = new Set(), path = new Set();
      const view = cur => ({ items: Array.from({ length: R * C }, (_, k) => {
        const r = Math.floor(k / C), c = k % C, wall = map[r][c] === '#', known = k in g, d = wall ? 1.5 : 0.25 + (known ? g[k] * 0.12 : 0);
        return item('g' + k, c, -r, { w: 0.94, h: 0.94, d, z: d / 2, flat: true, label: k === key(...S) ? 'S' : k === key(...T) ? 'G' : known && !wall ? g[k] + h(r, c) : '', tone: wall ? 'wall' : path.has(k) ? 'done' : k === cur ? 'active' : k === key(...T) ? 'compare' : done.has(k) ? 'idle' : known ? 'pivot' : 'dim' });
      }) });
      yield { ...view(), at: 'heap = [(h(start), start)]', say: tr('نريد الوصول من S إلى G، والجدار الداكن في الطريق. الرقم على كل خلية هو f = g + h.', 'We want to get from S to G, with the dark wall in the way. The number on each cell is f = g + h.') };
      while (open.length) {
        open.sort((a, b) => a[0] - b[0] || g[key(b[1], b[2])] - g[key(a[1], a[2])]);
        const [f, r, c] = open.shift(), k = key(r, c); if (done.has(k)) continue;
        if (r === T[0] && c === T[1]) {
          for (let x = k; x !== undefined; x = from[x]) path.add(x);
          yield { ...view(), at: 'return g[cell]', vars: tr(`الخلايا المفحوصة = ${done.size}`, `cells checked = ${done.size}`), say: tr(`وصلنا! الطول ${g[k]}، بعد فحص ${done.size} خلية. ${h0 ? 'مع التقدير يفحص خلايا أقل.' : 'ألغِ التقدير وقارن عدد الخلايا.'}`, `We made it! The path is ${g[k]} long, after checking ${done.size} cells. ${h0 ? 'With the estimate on, it checks fewer.' : 'Turn off the estimate and compare the number of cells.'}`) }; return;
        }
        done.add(k);
        for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
          if (y < 0 || x < 0 || y >= R || x >= C || map[y][x] === '#') continue; const m = key(y, x);
          if (g[k] + 1 < (g[m] ?? Infinity)) { g[m] = g[k] + 1; from[m] = k; open.push([g[m] + h(y, x), y, x]); }
        }
        yield { ...view(k), at: 'heapq.heappop', vars: `g = ${g[k]} · h = ${h(r, c)} · f = ${f}`, say: tr(`أصغر f هي ${f}: قطعنا ${g[k]}، ونقدّر الباقي بـ ${h(r, c)}. نفتح جيرانها.`, `The smallest f is ${f}: we have walked ${g[k]} and estimate ${h(r, c)} more. We open its neighbours.`) };
      }
    },
  },
  topo: {
    title: tr('الترتيب الطوبولوجي', 'Topological sort'), group: G, lesson: 'topological', params: [],
    *make() {
      const [code1, maths, code2, structs, logic, algos] = tr(['برمجة 1', 'رياضيات', 'برمجة 2', 'هياكل', 'منطق', 'خوارزميات'], ['Coding 1', 'Maths', 'Coding 2', 'Structures', 'Logic', 'Algorithms']);
      const pos = { [code1]: [0, 3], [maths]: [0, 0.6], [code2]: [3.6, 3], [structs]: [7.2, 3], [logic]: [3.6, 0.6], [algos]: [7.2, 0.6] };
      const E = [[code1, code2], [code2, structs], [maths, logic], [logic, algos], [structs, algos]];
      const need = Object.fromEntries(Object.keys(pos).map(k => [k, E.filter(e => e[1] === k).length])), order = [], q = Object.keys(pos).filter(k => !need[k]);
      const view = cur => ({ items: [...Object.entries(pos).map(([k, [x, y]]) => item(k, x, y, { w: 2.5, h: 1, label: k, [y < 1 ? 'sub' : 'cap']: order.includes(k) ? tr(`رقم ${order.indexOf(k) + 1}`, `no. ${order.indexOf(k) + 1}`) : tr(`ينتظر ${need[k]}`, `waits for ${need[k]}`), tone: k === cur ? 'active' : order.includes(k) ? 'done' : need[k] ? 'dim' : 'pivot' }))], links: edges(E.filter(e => !order.includes(e[0]) || e[0] === cur), a => a === cur ? 'active' : undefined, { arrow: true }) });
      yield { ...view(), at: 'need = {n: 0', say: tr('السهم من مادة إلى أخرى يعني: الأولى شرط للثانية. الرقم هو عدد الشروط الباقية.', 'An arrow from one course to another means the first is required for the second. The number is how many requirements are left.') };
      yield { ...view(), at: 'queue = deque', say: tr(`المواد البنفسجية بلا شروط، نستطيع البدء بها: ${q.join(' و')}.`, `The purple courses require nothing, so we can start with them: ${q.join(' and ')}.`) };
      while (q.length) {
        const n = q.shift(); order.push(n); const free = [];
        for (const [a, b] of E) if (a === n && --need[b] === 0) { q.push(b); free.push(b); }
        yield { ...view(n), at: free.length ? 'queue.append(m)' : 'order.append(n)', say: tr(`أنهينا ${n}، فنحذف أسهمها.${free.length ? ` أصبحت ${free.join(' و')} متاحة.` : ''}`, `We finished ${n}, so we remove its arrows.${free.length ? ` That unlocks ${free.join(' and ')}.` : ''}`) };
      }
      yield { ...view(), at: 'return order if', say: tr(`ترتيب صحيح: ${order.join('، ')}.`, `A valid order: ${order.join(', ')}.`) };
    },
  },
  kruskal: {
    title: tr('أصغر شجرة ربط Kruskal', 'Minimum spanning tree (Kruskal)'), group: G, params: [],
    *make() {
      const E = [['A', 'B', 4], ['A', 'C', 1], ['B', 'C', 3], ['B', 'D', 6], ['C', 'E', 5], ['D', 'E', 2], ['D', 'F', 7], ['E', 'F', 8]].sort((a, b) => a[2] - b[2]);
      const par = Object.fromEntries(Object.keys(P).map(k => [k, k])), find = x => par[x] === x ? x : find(par[x]), take = [], skip = []; let total = 0;
      const view = (e, t) => ({ items: nodes(P, k => e && (k === e[0] || k === e[1]) ? 'active' : take.some(x => x.includes(k)) ? 'done' : 'idle', k => ({ cap: find(k) })), links: edges(E.filter(x => !skip.includes(x)), (a, b) => e && e[0] === a && e[1] === b ? t : take.some(x => x[0] === a && x[1] === b) ? 'done' : undefined) });
      yield { ...view(), at: 'parent = {n: n', say: tr('كل عقدة مجموعة وحدها، والحرف فوقها هو ممثل مجموعتها. سنفحص الحواف من الأرخص.', 'Each node starts as its own group, and the letter on it is the leader of its group. We check the cheapest edges first.') };
      for (const e of E) {
        const [a, b, w] = e, x = find(a), y = find(b);
        yield { ...view(e, 'active'), at: 'ra = find(a)', vars: tr(`المجموع = ${total}`, `total = ${total}`), say: tr(`أرخص حافة باقية: ${a} مع ${b} بكلفة ${w}.`, `The cheapest edge left joins ${a} and ${b} at a cost of ${w}.`) };
        if (x === y) { yield { ...view(e, 'compare'), at: 'if ra != rb', vars: tr(`المجموع = ${total}`, `total = ${total}`), say: tr(`${a} و${b} في نفس المجموعة ${x}، فإضافتها تغلق دورة. نتجاوزها.`, `${a} and ${b} are already in the same group ${x}, so this edge would close a cycle. We skip it.`) }; skip.push(e); }
        else { par[x] = y; total += w; take.push(e); yield { ...view(e, 'done'), at: 'total += w', vars: tr(`المجموع = ${total}`, `total = ${total}`), say: tr(`مجموعتان مختلفتان، نأخذ الحافة وندمجهما تحت ${y}.`, `They are in different groups, so we take the edge and merge both groups under ${y}.`) }; }
      }
      yield { ...view(), at: 'return total', vars: tr(`المجموع = ${total}`, `total = ${total}`), say: tr(`ربطنا 6 عقد بـ ${take.length} حواف، والكلفة ${total} هي الأقل.`, `We connected 6 nodes with ${take.length} edges, and ${total} is the lowest possible cost.`) };
    },
  },
  inheritance: {
    title: tr('كيف يبحث Python في الوراثة', 'How Python looks things up with inheritance'), group: 'concept', params: [],
    *make() {
      const view = (t, extra = [], el = []) => ({ items: [
        item('p', 0, 3.4, { w: 4, h: 0.9, label: 'class Person', tone: t.p || 'idle' }), item('p1', 0, 2.5, { w: 3.6, h: 0.7, label: 'hello()', tone: t.p1 || 'dim' }),
        item('s', 0, 0.6, { w: 4, h: 0.9, label: 'class Student', tone: t.s || 'pivot' }), item('s1', 0, -0.3, { w: 3.6, h: 0.7, label: 'study()', tone: t.s1 || 'dim' }), ...extra],
      links: [link('s', 'p1', { arrow: true, tone: t.up }), ...el] });
      yield { ...view({ p: 'active' }), at: 'class Person', say: tr('الأب Person فيه المشترك: الاسم والتعريف.', 'The parent class Person holds what everyone shares: the name and the greeting.') };
      yield { ...view({ s: 'active', up: 'active' }), at: 'class Student(Person)', say: tr('Student يرث من Person، ويضيف study الخاصة به.', 'Student inherits from Person and adds its own study method.') };
      const o = (tone, a, b) => [item('o', 6, 1.6, { w: 2.6, h: 0.9, label: 's', tone }), ...(a ? [item('o1', 6, 0.7, { w: 2.6, h: 0.7, label: 'name = Sara', tone: a })] : []), ...(b ? [item('o2', 6, -0.05, { w: 2.6, h: 0.7, label: 'year = 1', tone: b })] : [])];
      const ol = [link('o', 's', { arrow: true })];
      yield { ...view({}, o('active'), ol), at: 's = Student("Sara", 1)', say: tr('أنشأنا كائنًا من Student. تعمل __init__ الخاصة بالطالب أولًا.', 'We created a Student object. The __init__ of Student runs first.') };
      yield { ...view({ p: 'active', up: 'active' }, o('idle', 'active'), ol), at: 'super().__init__(name)', say: tr('super تنادي __init__ عند الأب، فيضع الاسم في الكائن.', 'super calls the __init__ of the parent, which puts the name in the object.') };
      yield { ...view({}, o('idle', 'dim', 'active'), ol), at: 'self.year = year', say: tr('ثم يضيف الابن صفته الخاصة: السنة.', 'Then the child class adds its own attribute: the year.') };
      yield { ...view({ s: 'active', s1: 'done' }, o('active', 'dim', 'dim'), ol), at: 'print(s.study())', say: tr('s.study(): يبحث Python في Student فيجدها فورًا.', 's.study(): Python looks in Student and finds it right away.') };
      yield { ...view({ s: 'compare' }, o('active', 'dim', 'dim'), ol), at: 'print(s.hello())', say: tr('s.hello(): يبحث في Student فلا يجدها...', 's.hello(): Python looks in Student and does not find it...') };
      yield { ...view({ p: 'active', p1: 'done', up: 'active' }, o('active', 'dim', 'dim'), ol), at: 'print(s.hello())', say: tr('...فيصعد إلى الأب Person ويجدها هناك. هذه هي الوراثة.', '...so it goes up to the parent Person and finds it there. That is inheritance.') };
    },
  },
  compile: {
    title: tr('رحلة برنامج Java', 'The journey of a Java program'), group: 'concept', lesson: 'java-start', params: [],
    *make() {
      const names = ['Main.java', 'javac', 'Main.class', 'JVM', '15'], X = i => i * 3.3;
      const view = (n, bad) => ({ items: names.slice(0, n + 1).map((s, i) => item('j' + i, X(i), 0, { w: 2.5, h: i % 2 ? 1.5 : 1, d: i % 2 ? 1.5 : 0.6, label: s, tone: i === n ? (bad ? 'compare' : i === 4 ? 'done' : 'active') : i % 2 ? 'pivot' : 'idle', from: { x: X(Math.max(0, i - 1)), y: 0 } })), links: names.slice(1, n + 1).map((_, i) => link('j' + i, 'j' + (i + 1), { arrow: true })) });
      yield { ...view(0), at: 'public class Main', say: tr('تكتب الكود في ملف اسمه Main.java، بنفس اسم الكلاس.', 'You write the code in a file called Main.java, the same name as the class.') };
      yield { ...view(1), at: 'static int sum', say: tr('المترجم javac يقرأ كل الملف ويفحص الأنواع. لو كتبت نصًا في متغير int لتوقف هنا قبل التشغيل.', 'The compiler, javac, reads the whole file and checks the types. Text in an int variable would stop it here, before the program ever runs.') };
      yield { ...view(2), at: 'int total = 0', say: tr('إذا نجح الفحص يُنتج Main.class: تعليمات جاهزة لأي نظام تشغيل.', 'If the check passes, it produces Main.class: instructions that are ready for any operating system.') };
      yield { ...view(3), at: 'public static void main', say: tr('الـ JVM تبدأ التنفيذ من main.', 'The JVM starts running from main.') };
      yield { ...view(4), at: 'System.out.println', say: tr('النتيجة: 4 + 9 + 2 = 15.', 'The result: 4 + 9 + 2 = 15.') };
    },
  },
  pointers: {
    title: tr('المؤشرات والذاكرة', 'Pointers and memory'), group: 'concept', lesson: 'cpp-start', params: [],
    *make() {
      const adr = ['100', '104', '108', '112'];
      const view = (v, tone = {}, arrow, name = {}) => ({ items: adr.map((a, i) => item('m' + i, i * 2.1, 0, { w: 1.8, h: 1.3, label: v[i] ?? '', sub: a, ...(name[i] ? { cap: name[i] } : {}), tone: tone[i] || (v[i] === undefined ? 'dim' : 'idle') })), links: arrow ? [link('m2', 'up', { id: 'x1', tone: 'active' }), link('up', 'm0', { id: 'x2', tone: 'active', arrow: true })] : [] });
      const via = f => ({ ...f, items: [...f.items, ball('up', 2.1, 2.6, { w: 0.3, h: 0.3, d: 0.3, tone: 'active' })] });
      yield { ...view({}), at: 'int main()', say: tr('الذاكرة خانات، وتحت كل خانة عنوانها.', 'Memory is a row of slots, and each slot has its address below it.') };
      yield { ...view({ 0: 5 }, { 0: 'active' }, false, { 0: 'x' }), at: 'int x = 5', say: tr('حجزنا خانة عنوانها 100 للمتغير x، وفيها 5.', 'We reserved the slot at address 100 for the variable x, and it holds 5.') };
      yield { ...via(view({ 0: 5, 2: '100' }, { 2: 'pivot' }, true, { 0: 'x', 2: 'p' })), at: 'int* p = &x', say: tr('المؤشر p خانة عادية، لكن قيمتها 100: عنوان x.', 'The pointer p is an ordinary slot, but the value in it is 100: the address of x.') };
      yield { ...via(view({ 0: 9, 2: '100' }, { 0: 'done', 2: 'pivot' }, true, { 0: 'x', 2: 'p' })), at: '*p = 9', say: tr('النجمة تعني: اذهب إلى العنوان. كتبنا 9 هناك، فتغيّر x نفسه.', 'The star means: go to that address. We wrote 9 there, so x itself changed.') };
      yield { ...via(view({ 0: 9, 1: 9, 2: '100' }, { 1: 'active', 2: 'pivot' }, true, { 0: 'x', 1: 'y', 2: 'p' })), at: 'int y = *p', say: tr('قرأنا القيمة عبر المؤشر ونسخناها إلى y.', 'We read the value through the pointer and copied it into y.') };
      yield { ...via(view({ 0: 9, 1: 9, 2: '100' }, { 0: 'done', 1: 'done', 2: 'pivot' }, true, { 0: 'x', 1: 'y', 2: 'p' })), at: 'std::cout', say: tr('يطبع 9 ثم 9، مع أننا لم نكتب x = 9 أبدًا.', 'It prints 9 and then 9, although we never wrote x = 9.') };
    },
  },
  'sql-where': {
    title: tr('كيف يعمل SELECT', 'How SELECT works'), group: 'data', lesson: 'sql-select', params: [],
    *make() {
      const S = [['Sara', 92], ['Omar', 74], ['Lina', 81], ['Yousef', 66], ['Mona', 88], ['Khaled', 59]], X = 0;
      const row = (i, y, tone) => item('r' + i, X, y, { w: 5, h: 0.8, d: 0.6, label: `${S[i][0]}  ${S[i][1]}`, tone });
      yield { items: S.map((_, i) => row(i, -i, 'idle')), at: 'FROM students', say: tr('نبدأ من FROM: كل صفوف جدول الطلاب.', 'We start with FROM: every row of the students table.') };
      for (let k = 0; k < S.length; k++) yield { items: S.map((s, i) => row(i, -i, i < k ? (s[1] >= 80 ? 'done' : 'dim') : i === k ? (s[1] >= 80 ? 'done' : 'compare') : 'idle')), at: 'WHERE grade >= 80', say: tr(`${S[k][0]}: هل ${S[k][1]} ≥ 80؟ ${S[k][1] >= 80 ? 'نعم، يبقى.' : 'لا، يُستبعد.'}`, `${S[k][0]}: is ${S[k][1]} ≥ 80? ${S[k][1] >= 80 ? 'Yes, it stays.' : 'No, it is left out.'}`) };
      const keep = S.map((s, i) => [s[1], i]).filter(s => s[0] >= 80);
      yield { items: keep.map(([, i], k) => row(i, -k - 1.5, 'done')), at: 'WHERE grade >= 80', say: tr('بقيت الصفوف التي حققت الشرط فقط.', 'Only the rows that meet the condition are left.') };
      yield { items: keep.sort((a, b) => b[0] - a[0]).map(([, i], k) => row(i, -k - 1.5, 'active')), at: 'ORDER BY grade DESC', say: tr('رتبناها من الأعلى إلى الأقل.', 'We sorted them from highest to lowest.') };
      yield { items: keep.map(([, i], k) => row(i, -k - 1.5, 'done')), at: 'SELECT name, grade', say: tr('وأخيرًا نعرض العمودين المطلوبين. لاحظ: SELECT مكتوبة أولًا لكنها تُنفذ متأخرة.', 'Finally we show the two columns we asked for. Notice that SELECT is written first but runs late.') };
    },
  },
  'sql-group': {
    title: tr('كيف يعمل GROUP BY', 'How GROUP BY works'), group: 'data', params: [],
    *make() {
      const S = [['Sara', 'Nablus', 92], ['Omar', 'Ramallah', 74], ['Lina', 'Nablus', 81], ['Yousef', 'Hebron', 66], ['Mona', 'Ramallah', 88], ['Khaled', 'Nablus', 59]], C = ['Nablus', 'Ramallah', 'Hebron'], T = ['idle', 'pivot', 'active'];
      const it = (i, x, y, o = {}) => item('r' + i, x, y, { w: 3.4, h: 0.8, d: 0.6, label: `${S[i][0]} ${S[i][2]}`, tone: T[C.indexOf(S[i][1])], ...o });
      yield { items: S.map((_, i) => it(i, 4, -i)), at: 'FROM students', say: tr('ستة طلاب، ولون كل صف يمثل مدينته.', 'Six students. The colour of each row is the city.') };
      const cnt = {}, spot = S.map(s => { const k = C.indexOf(s[1]); cnt[k] = (cnt[k] || 0) + 1; return [k * 4, -cnt[k]]; });
      const heads = C.map((c, k) => text('h' + k, k * 4, 0.1, c, { w: 3.4, h: 0.7 }));
      yield { items: [...heads, ...S.map((_, i) => it(i, ...spot[i]))], at: 'GROUP BY city', say: tr('GROUP BY يجمع أصحاب المدينة نفسها معًا.', 'GROUP BY brings together the students from the same city.') };
      const avg = k => { const v = S.filter(s => s[1] === C[k]).map(s => s[2]); return [v.length, (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)]; };
      yield { items: [...heads, ...C.map((_, k) => item('g' + k, k * 4, -1.4, { w: 3.6, h: 1.2, label: `${avg(k)[0]} · ${avg(k)[1]}`, tone: T[k] }))], at: 'COUNT(*) AS total', say: tr('كل مجموعة تصبح صفًا واحدًا: العدد ثم المعدل.', 'Each group becomes one row: the count, then the average.') };
      yield { items: [...heads, ...C.map((_, k) => item('g' + k, k * 4, -1.4, { w: 3.6, h: 1.2, label: `${avg(k)[0]} · ${avg(k)[1]}`, tone: 'done' }))], at: 'ORDER BY total DESC', say: tr('ثم نرتب حسب العدد. ستة صفوف أعطت ثلاثة.', 'Then we sort by the count. Six rows gave us three.') };
    },
  },
  'sql-join': {
    title: tr('كيف يعمل JOIN', 'How JOIN works'), group: 'data', params: [{ key: 'left', label: tr('استخدم LEFT JOIN', 'Use LEFT JOIN'), type: 'bool', def: false }],
    *make({ left }) {
      const A = ['1 Sara', '2 Omar', '3 Lina', '4 Yousef'], B = [[1, 'Book'], [1, 'Pen'], [2, 'Bag'], [3, 'Notebook']], out = [];
      const view = (i, hits = []) => ({ items: [text('ta', 0, 1, 'students', { w: 3.4 }), text('tb', 5.4, 1, 'orders', { w: 3.4 }), text('tc', 11, 1, tr('النتيجة', 'result'), { w: 3.4 }), ...cards(A, 0, 0, { pre: 'a', w: 3, tone: k => k === i ? 'active' : 'idle' }), ...cards(B.map(b => `${b[0]} ${b[1]}`), 5.4, 0, { pre: 'b', w: 3, tone: k => hits.includes(k) ? 'done' : 'pivot' }), ...cards(out, 11, 0, { pre: 'o', w: 4.4, tone: () => 'done' })], links: hits.map(k => link('a' + i, 'b' + k, { tone: 'active' })) });
      yield { ...view(-1), at: 'FROM students s', say: tr('الرقم في orders هو رقم الطالب. نريد الاسم بجانب كل طلب.', 'The number in orders is the number of the student. We want the name next to every order.') };
      for (let i = 0; i < A.length; i++) {
        const hits = B.flatMap((b, k) => b[0] === i + 1 ? [k] : []), name = A[i].slice(2);
        for (const k of hits) out.push(`${name} ${B[k][1]}`); if (!hits.length && left) out.push(`${name} NULL`);
        yield { ...view(i, hits), at: 'JOIN orders o ON', say: hits.length ? tr(`${name}: وجدنا ${hits.length === 1 ? 'طلبًا واحدًا' : hits.length + ' طلبات'} بنفس الرقم، فيظهر في ${hits.length === 1 ? 'صف واحد' : hits.length + ' صفوف'}.`, `${name}: we found ${many(hits.length, 'order')} with the same number, so this student gets ${many(hits.length, 'row')} in the result.`) : left ? tr(`${name} بلا طلبات، لكن LEFT JOIN يبقيه مع NULL.`, `${name} has no orders, but LEFT JOIN keeps the row and fills it with NULL.`) : tr(`${name} بلا طلبات، فلا يظهر في النتيجة مع JOIN العادي.`, `${name} has no orders, so a plain JOIN leaves this student out.`) };
      }
      yield { ...view(-1), at: 'SELECT s.name', say: tr(`النتيجة ${out.length} صفوف. ${left ? '' : 'فعّل LEFT JOIN وشاهد الفرق.'}`, `The result has ${many(out.length, 'row')}. ${left ? '' : 'Turn on LEFT JOIN and see the difference.'}`) };
    },
  },
  'git-areas': {
    title: tr('محطات Git الثلاث', 'The three areas of Git'), group: 'data', lesson: 'git-basics', params: [],
    *make() {
      const X = [0, 4.4, 8.8], zones = [tr('مجلد العمل', 'working folder'), tr('التجهيز', 'staging area'), tr('المستودع', 'repository')].map((s, i) => item('z' + i, X[i], -2.2, { w: 3.6, h: 0.3, d: 2.4, tone: i === 2 ? 'wall' : 'dim', sub: s }));
      const file = (id, z, y, tone, label) => item(id, X[z], y, { w: 2.8, h: 0.8, label, tone });
      yield { items: [zones[0], file('f1', 0, -1.4, 'idle', 'app.py'), file('f2', 0, -0.4, 'idle', 'notes.txt')], at: 'git init', say: tr('مجلد عادي فيه ملفان. git init تبدأ المتابعة.', 'An ordinary folder with two files. git init starts tracking it.') };
      yield { items: [...zones, file('f1', 1, -1.4, 'active', 'app.py'), file('f2', 0, -1.4, 'idle', 'notes.txt')], at: 'git add app.py', say: tr('git add وضعت app.py في منطقة التجهيز. الملف الثاني لن يدخل في هذه اللقطة.', 'git add put app.py in the staging area. The other file will not be part of this snapshot.') };
      yield { items: [...zones, file('f1', 2, -1.4, 'done', 'app.py'), file('f2', 0, -1.4, 'idle', 'notes.txt'), ball('c', X[2], 0.1, { w: 1.1, h: 1.1, d: 1.1, label: 'C1', tone: 'done' })], at: 'git commit', say: tr('git commit حفظت اللقطة C1 مع رسالتها. تستطيع الرجوع إليها في أي وقت.', 'git commit saved snapshot C1 with its message. You can come back to it at any time.') };
      yield { items: [...zones, file('f1', 2, -1.4, 'done', 'app.py'), file('f2', 0, -1.4, 'idle', 'notes.txt'), ball('c', X[2], 0.1, { w: 1.1, h: 1.1, d: 1.1, label: 'C1', tone: 'active', cap: 'First version' })], at: 'git log', say: tr('git log تعرض اللقطات ورسائلها.', 'git log shows the snapshots and their messages.') };
    },
  },
  'git-merge': {
    title: tr('الفروع والدمج', 'Branches and merging'), group: 'data', lesson: 'git-branches', params: [],
    *make() {
      const c = (id, x, y, tone, cap) => ball(id, x, y, { w: 1.2, h: 1.2, d: 1.2, label: id, tone, ...(cap ? { cap } : {}) });
      const L = (a, b) => link(a, b, { arrow: true });
      yield { items: [c('C1', 0, 0, 'idle'), c('C2', 2.4, 0, 'active', 'main')], links: [L('C2', 'C1')], line: 0, say: tr('لقطتان على main. كل لقطة تشير إلى التي قبلها.', 'Two snapshots on main. Each snapshot points to the one before it.') };
      yield { items: [c('C1', 0, 0, 'idle'), c('C2', 2.4, 0, 'active', 'main · feature')], links: [L('C2', 'C1')], at: 'git switch -c', say: tr('فرع جديد: مجرد اسم ثانٍ على نفس اللقطة. لم يُنسخ أي ملف.', 'A new branch is just a second name for the same snapshot. No file was copied.') };
      yield { items: [c('C1', 0, 0, 'idle'), c('C2', 2.4, 0, 'idle', 'main'), c('C3', 4.8, 2, 'pivot', 'feature')], links: [L('C2', 'C1'), L('C3', 'C2')], at: 'git commit', say: tr('اللقطة الجديدة تحرّك feature وحده. النسخة على main بأمان.', 'The new snapshot moves only feature. The version on main is safe.') };
      yield { items: [c('C1', 0, 0, 'idle'), c('C2', 2.4, 0, 'active', 'main'), c('C3', 4.8, 2, 'pivot', 'feature')], links: [L('C2', 'C1'), L('C3', 'C2')], at: 'git switch main', say: tr('رجعنا إلى main، فعادت ملفات المجلد كما كانت قبل التجربة.', 'We are back on main, so the files in the folder look as they did before the experiment.') };
      yield { items: [c('C1', 0, 0, 'idle'), c('C2', 2.4, 0, 'idle'), c('C3', 4.8, 2, 'done', 'main · feature')], links: [L('C2', 'C1'), L('C3', 'C2')], at: 'git merge', say: tr('main لم يتقدم أثناء التجربة، فالدمج مجرد تحريك اسمه إلى C3. اسم هذا fast-forward.', 'main did not move during the experiment, so merging only moves its name to C3. This is called a fast-forward.') };
      yield { items: [c('C1', 0, 0, 'idle'), c('C2', 2.4, 0, 'idle'), c('C3', 4.8, 2, 'pivot', 'feature'), c('C4', 4.8, 0, 'idle'), c('C5', 7.2, 0, 'done', 'main')], links: [L('C2', 'C1'), L('C3', 'C2'), L('C4', 'C2'), L('C5', 'C4'), L('C5', 'C3')], at: 'git merge', say: tr('أما لو تقدم main أيضًا بلقطة C4، فالدمج ينشئ لقطة C5 لها أبوان.', 'But if main had also moved on, to C4, the merge would create a snapshot C5 with two parents.') };
    },
  },
  'web-layers': {
    title: tr('طبقات صفحة الويب', 'The layers of a web page'), group: 'concept', lesson: 'web-page', tilt: [0.75, 0.35], params: [],
    *make() {
      const layer = (n, z, tone, a) => a.map(([x, y, w, h, s], i) => item(n + i, x, y, { z, w, h, d: 0.16, label: s, tone, flat: true }));
      const html = layer('h', 0, 'dim', [[0, 2, 4.6, 0.9, 'h1'], [0, 0.7, 4.6, 1, 'p'], [0, -0.8, 2.6, 0.9, 'button']]);
      const css = layer('c', 1.7, 'pivot', [[0, 2, 4.6, 0.9, 'color'], [0, 0.7, 4.6, 1, 'font'], [0, -0.8, 2.6, 0.9, 'padding']]);
      const js = layer('j', 3.4, 'active', [[0, -0.8, 2.6, 0.9, 'onclick'], [0, 0.7, 4.6, 1, 'n = n + 1']]);
      yield { items: html, at: '<h1>', say: tr('HTML: العناصر نفسها. عنوان، ونص، وزر. بدون شكل.', 'HTML: the elements themselves. A heading, some text and a button, with no styling.') };
      yield { items: [...html, ...css], at: 'h1 { color', say: tr('CSS: طبقة فوقها تحدد اللون والحجم والمسافات، ولا تغيّر المحتوى.', 'CSS: a layer on top that sets colours, sizes and spacing without changing the content.') };
      yield { items: [...html, ...css, ...js], at: 'onclick', say: tr('JavaScript: طبقة السلوك. تراقب الضغط على الزر...', 'JavaScript: the behaviour layer. It waits for a click on the button...') };
      yield { items: [...html.map((x, i) => i === 1 ? { ...x, tone: 'done', label: '1' } : x), ...css, ...js.map((x, i) => i === 1 ? { ...x, tone: 'done' } : x)], at: 'count.textContent = n', say: tr('...وتغيّر النص في HTML. اسحب المشهد لترى الطبقات من الجانب.', '...and changes the text in the HTML. Drag the scene to see the layers from the side.') };
      yield { items: [...html.map((x, i) => i === 1 ? { ...x, tone: 'done', label: '1' } : x), ...css.map(x => ({ ...x, z: 0.2, tone: 'idle' })), ...js.map(x => ({ ...x, z: 0.4, tone: 'done' }))], line: 0, say: tr('المتصفح يدمج الطبقات الثلاث في صفحة واحدة تراها.', 'The browser merges the three layers into the one page you see.') };
    },
  },
};
