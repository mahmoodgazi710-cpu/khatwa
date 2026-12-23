// أدوات مشتركة بين الصفحات.
import { esc, mdInline, $, $$ } from './util.js';
import { LESSONS, byId, stageLessons, STAGES } from './content.js';
import * as store from './store.js';
import { EN, t } from './lang.js';
import { ui } from './ui-icons.js';
import { icon } from './icons.js';

export const app = $('#app');
let live = [];
/** كل ما يعمل في الصفحة (رسم، مؤقت) يُسجَّل هنا ويتوقف عند مغادرتها. */
export const own = x => { live.push(x); return x; };
export const clear = () => { live.forEach(x => x.dispose()); live = []; };
export const page = (html, cls = '') => { app.innerHTML = `<div class="wrap page ${cls}">${html}</div>`; };
export const head = (title, about = '', ic = '', extra = '') => `<header class="head">${ic ? icon(ic, 'big') : ''}<div><h1>${title}</h1>${about ? `<p>${about}</p>` : ''}</div>${extra}</header>`;
export const url = (l, step, n) => `#/lesson/${l.id}${step ? '/' + step : ''}${n > 1 ? '/' + n : ''}`;
export const nextLesson = () => { const last = byId.get(store.state.last); return last && !store.isDone(last.id) ? last : LESSONS.find(l => !store.isDone(l.id)); };
export const doneIn = i => stageLessons(i).filter(l => store.isDone(l.id)).length;
export const doneAll = () => LESSONS.filter(l => store.isDone(l.id)).length;
export const meter = (a, b, label) => `<div class="meter" role="img" aria-label="${esc(label)}: ${a} / ${b}"><i style="--v:${b ? a / b : 0}"></i></div>`;
export const ring = (a, b, label, inner = '') => `<span class="ring" role="img" aria-label="${esc(label)}: ${a} / ${b}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18.5"/><circle class="v" cx="22" cy="22" r="18.5" pathLength="100" stroke-dasharray="${b ? a / b * 100 : 0} 100"/></svg>${inner}</span>`;
const forms = (one, two, few, many) => n => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
const en = (one, many) => n => `${n} ${n === 1 ? one : many}`;
export const nLessons = EN ? en('lesson', 'lessons') : forms('درس واحد', 'درسان', 'دروس', 'درسًا');
export const nQuestions = EN ? en('question', 'questions') : forms('سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا');
export const nTasks = EN ? en('exercise', 'exercises') : forms('تمرين واحد', 'تمرينان', 'تمارين', 'تمرينًا');
export const nDays = EN ? en('day', 'days') : forms('يوم واحد', 'يومان', 'أيام', 'يومًا');
export const nMin = EN ? n => `${n} min` : forms('دقيقة', 'دقيقتان', 'دقائق', 'دقيقة');
export const nHours = EN ? en('hour', 'hours') : forms('ساعة', 'ساعتان', 'ساعات', 'ساعة');
export const dots = n => `<span class="lv" title="${['', t('سهل', 'Easy'), t('متوسط', 'Medium'), t('متقدم', 'Hard')][n]}"><i></i><i class="${n > 1 ? '' : 'off'}"></i><i class="${n > 2 ? '' : 'off'}"></i></span>`;
export const fold = s => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(^|\s)ال/g, '$1');
export const missing = () => page(head(t('الصفحة غير موجودة', 'Page not found')) + `<p><a class="go" href="#/path">${t('اذهب إلى المسار', 'Go to the path')}</a></p>`);

/* ——— الأسئلة ——— */
/** خلط ثابت لكل سؤال: الجواب لا يبقى في نفس المكان، ولا يتغير عند إعادة الرسم. */
export function order(q) { let h = 7; for (const c of q.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = q.options.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const option = (q, i, k, extra = '') => `<button type="button" data-o="${i}" dir="auto" ${extra}><i>${k + 1}</i><span>${mdInline(q.options[i])}</span></button>`;
export function quiz(host, list, onAnswer) {
  const good = new Set(), first = new Set();
  host.innerHTML = `<div class="quiz">${list.map((q, n) => `<fieldset data-n="${n}"><legend>${mdInline(q.q)}</legend>${order(q).map((i, k) => option(q, i, k)).join('')}<p class="why" aria-live="polite"></p></fieldset>`).join('')}</div>`;
  host.onclick = e => {
    const b = e.target.closest('[data-o]'); if (!b) return; const f = b.closest('fieldset'), n = +f.dataset.n, q = list[n], ok = +b.dataset.o === q.right;
    if (good.has(n)) return; b.classList.add(ok ? 'ok' : 'no'); b.disabled = !ok; $('i', b).innerHTML = ui(ok ? 'check' : 'x');
    if (!first.has(n)) { first.add(n); store.answered(q.id, ok); }
    $('.why', f).innerHTML = ok ? `<b>${t('صحيح.', 'Correct.')}</b> ${mdInline(q.why)}` : `<b>${t('ليس هذا.', 'Not this one.')}</b> ${t('جرّب خيارًا آخر.', 'Try another option.')}`;
    if (ok) { good.add(n); f.classList.add('won'); $$('button', f).forEach(x => { if (x !== b) x.disabled = true; }); }
    onAnswer(good.size === list.length, good.size);
  };
}

/* ——— خطط الدراسة ——— */
export const PLANS = [
  { id: 'zero', icon: 'hello', days: 30, title: t('من الصفر إلى أول مشروع', 'From zero to your first project'), about: t('لم تكتب كودًا من قبل. تنتهي وأنت تكتب برامج Python كاملة.', 'You have never written code. You finish writing complete Python programs.'), pick: () => [...stageLessons(0), ...stageLessons(1).slice(0, 5), byId.get('project')] },
  { id: 'dsa', icon: 'bst', days: 14, title: t('امتحان هياكل البيانات', 'Data structures exam'), about: t('مادة الجامعة بالترتيب، من التعقيد الزمني حتى الرسوم البيانية.', 'The university course in order, from time complexity to graphs.'), pick: () => [...stageLessons(2), 'search', 'bubble-sort', 'selection-insertion', 'merge-sort', 'quick-sort', 'heap-sort', 'bfs', 'dfs'] },
  { id: 'algo', icon: 'dijkstra', days: 14, title: t('امتحان الخوارزميات', 'Algorithms exam'), about: t('الترتيب والرسوم البيانية والبرمجة الديناميكية.', 'Sorting, graphs and dynamic programming.'), pick: () => ['big-o', 'recursion', ...stageLessons(3)] },
  { id: 'job', icon: 'two-pointers', days: 21, title: t('مقابلة عمل', 'Job interview'), about: t('الأنماط التي تتكرر في أسئلة المقابلات.', 'The patterns that keep coming up in interview questions.'), pick: () => ['big-o', 'hash-table', 'two-pointers', 'sliding-window', 'stack', 'linked-list', 'search', 'recursion', 'bst', 'heap', 'trie', 'graph', 'bfs', 'dfs', 'topological', 'union-find', 'backtracking', 'dp', 'knapsack', 'lcs', 'sql-select', 'sql-join'] },
  { id: 'work', icon: 'git-branches', days: 7, title: t('أدوات العمل', 'Tools for work'), about: t('SQL وGit وصفحة ويب، لمن يعرف البرمجة.', 'SQL, Git and a web page, if you already program.'), pick: () => stageLessons(5) },
];
export const planLessons = p => p.pick().map(l => typeof l === 'string' ? byId.get(l) : l).filter(Boolean);
export const stageOf = l => STAGES[l.stage];
