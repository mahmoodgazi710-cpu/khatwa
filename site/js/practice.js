// لوحة التمرين: محرر وفحص حسب نوع التمرين.
import { $, $$, esc, md, codeBlock, editor } from './util.js';
import { explainError, runPy, testPy, tracePy, warmUp } from './run/py.js';
import { runJs } from './run/js.js';
import { checkSql, runSql } from './run/sql.js';
import { Git } from './run/git.js';
import { canRun, runNative } from './run/native.js';
import { late, progress, shown, sizeNote } from './run/any.js';
import { svgOf } from './viz/scene.js';
import { traceFrames } from './viz/index.js';
import { player } from './player.js';
import { lesson as saved, save, act } from './store.js';
import { EN, t } from './lang.js';
import { ui } from './ui-icons.js';

const JS_HELP = {
  SyntaxError: t('الكتابة غير صحيحة. راجع الأقواس والفواصل.', 'The syntax is not valid. Check brackets and commas.'), ReferenceError: t('اسم غير معروف. راجع الإملاء أو عرّف المتغير أولًا.', 'Unknown name. Check the spelling or define the variable first.'),
  TypeError: t('نوع القيمة لا يناسب هذه العملية، أو القيمة undefined.', 'The value has the wrong type for this operation, or it is undefined.'), RangeError: t('قيمة خارج الحد، وغالبًا استدعاء ذاتي لا يتوقف.', 'A value is out of range, often recursion that never stops.'),
};
export const errorBox = (e, js) => { const x = 'help' in e ? e : js ? { type: e.type, help: JS_HELP[e.type] || '', msg: e.msg } : explainError(e); return `<div class="note bad"><b>${ui('bug')}${esc([x.where, x.type].filter(Boolean).join(' · '))}</b><p>${esc(x.help)}</p><pre dir="ltr">${esc(x.msg)}</pre></div>`; };
const count = n => EN ? `${n} ${n === 1 ? 'row' : 'rows'}` : `عدد الصفوف: ${n}`;
export const table = r => r.cols.length ? `<div class="scroll"><table dir="ltr"><thead><tr>${r.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.slice(0, 50).map(w => `<tr>${w.map(v => `<td>${v === null ? 'NULL' : esc(typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="quiet">${count(r.rows.length)}</p>` : `<p class="quiet">${t('نُفّذ الأمر، ولا توجد صفوف لعرضها.', 'Done. There are no rows to show.')}</p>`;
const checks = list => `<ul class="checks">${list.map(([s, ok, more = ''], i) => `<li class="${ok ? 'ok' : 'no'}" style="--i:${i}">${ui(ok ? 'check' : 'x')}<div><b>${ok ? t('صحيح', 'Correct') : t('ليس بعد', 'Not yet')}</b> <span>${s}</span>${more}</div></li>`).join('')}</ul>`;
export const screen = s => `<b class="lab">${t('الشاشة', 'Screen')}</b><pre class="screen" dir="ltr">${esc(s) || ' '}</pre>`;
export const crash = e => e.timeout
  ? `<div class="note bad"><b>${ui('timer')}${t('توقف التشغيل', 'Stopped')}</b><p>${t('استمر الكود وقتًا طويلًا. غالبًا توجد حلقة لا تنتهي، أو أن الحل بطيء جدًا.', 'The code ran for too long. There is probably a loop that never ends, or the solution is very slow.')}</p></div>`
  : `<div class="note bad"><b>${t('تعذر تشغيل الكود', 'The code could not run')}</b><p>${t('حدّث الصفحة وجرّب مرة أخرى.', 'Refresh the page and try again.')}</p></div>`;
export const waitMsg = `<p class="quiet wait"><i></i><i></i><i></i> ${t('نجهّز Python في متصفحك. أول مرة فقط قد تأخذ عدة ثوانٍ.', 'Getting Python ready in your browser. Only the first time takes a few seconds.')}</p>`;

/** x: تمرين من LESSON.tasks. onSolved تُستدعى عند كل حل صحيح. */
export function practice(host, x, onSolved) {
  const id = x.lesson.id, mem = saved(id), kids = []; let gone = false;
  const win = () => { if (!mem.t[x.n]) { mem.t[x.n] = 1; act(3); } onSolved(); };
  const btn = (cls, ic, label) => `<button type="button" class="${cls}">${ui(ic)}${label}</button>`;
  const shell = (body, buttons) => {
    host.innerHTML = `<div class="task">${md(x.task)}</div>${body}<div class="actions">${buttons}${x.hint ? btn('hint', 'lightbulb', t('تلميح', 'Hint')) : ''}${btn('answer', 'eye', t('الحل', 'Solution'))}</div><div class="aid"></div><div class="result" aria-live="polite"></div>`;
    $('.hint', host)?.addEventListener('click', () => { $('.aid', host).innerHTML = `<div class="note tip"><b>${ui('lightbulb')}${t('تلميح', 'Hint')}</b>${md(x.hint)}</div>`; });
    $('.answer', host).addEventListener('click', () => { $('.aid', host).innerHTML = `<div class="note"><b>${ui('eye')}${t('حل نموذجي', 'Model solution')}</b><p>${t('جرّب بنفسك أولًا، ثم قارن. قد يكون حلك مختلفًا وصحيحًا.', 'Try it yourself first, then compare. Yours may be different and still correct.')}</p>${codeBlock(x.solution ?? x.order ?? x.answer, x.kind === 'output' ? 'text' : x.lang)}</div>`; });
  };
  const out = () => $('.result', host), put = h => { if (!gone) out().innerHTML = h; };
  const make = (lang, onRun) => {
    const ed = editor($('.ed', host), { value: mem.c[x.n] ?? x.starter, lang, label: t('اكتب الكود هنا', 'Write your code here'), onRun, onChange: v => { mem.c[x.n] = v; mem.m = Date.now(); save(); } });
    $('.again', host).onclick = () => { ed.value = x.starter; delete mem.c[x.n]; save(); out().innerHTML = ''; }; return ed;
  };
  const again = btn('again', 'rotate-ccw', t('من جديد', 'Reset')), check = btn('main-btn check', 'check', t('افحص الحل', 'Check')), run = btn('run', 'play', t('شغّل', 'Run'));
  const rowsOf = (rows, help) => checks(rows.map(r => [`<code dir="ltr">${esc(r.name === 'out' ? t('الناتج على الشاشة', 'Screen output') : r.name.replace(/^in /, t('إدخال: ', 'Input: ')).replace(/\|/g, ' , '))}</code>`, r.ok, r.ok ? '' : `<dl dir="ltr"><dt>${t('المتوقع', 'Expected')}</dt><dd>${esc(r.want)}</dd><dt>${r.error ? t('الخطأ', 'Error') : t('ناتجك', 'Yours')}</dt><dd>${esc(r.error ? `${r.error.type}: ${help(r.error)}` : r.got || t('(فارغ)', '(empty)'))}</dd></dl>`]));
  /** يمنع التشغيل المزدوج ويعرض الانتظار والأعطال. */
  const guarded = () => { let busy = false; return fn => async () => {
    if (busy) return; busy = true; $$('.actions button', host).forEach(b => b.disabled = true);
    const slow = x.kind === 'py' && setTimeout(() => put(waitMsg), 350);
    try { await fn(); } catch (e) { put(crash(e)); }
    clearTimeout(slow); busy = false; if (!gone) $$('.actions button', host).forEach(b => b.disabled = false);
  }; };

  const kinds = {
    py() {
      const feed = x.tests.match(/^in (.*?) => /m)?.[1];
      shell(`<div class="ed"></div>${feed !== undefined ? `<label class="stdin" for="stdin">${t('الإدخال عند التجربة، كل قيمة في سطر', 'Input when you press Run, one value per line')}<textarea id="stdin" dir="ltr" rows="2">${esc(feed.replace(/\|/g, '\n'))}</textarea></label>` : ''}`,
        check + run + btn('trace', 'bug', t('تتبّع خطوة بخطوة', 'Step through it')) + again);
      const stdin = () => $('#stdin', host)?.value ?? '', guard = guarded(); let view; const clear = () => { view?.dispose(); view = null; };
      const test = guard(async () => {
        clear(); const r = await testPy(ed.value, x.tests); if (r.error) return put(errorBox(r.error));
        put(rowsOf(r.rows, e => explainError(e).help) + (r.out ? screen(r.out) : '')); if (r.rows.every(q => q.ok) && !gone) win();
      });
      const ed = make('python', test); $('.check', host).onclick = test;
      $('.run', host).onclick = guard(async () => { clear(); const r = await runPy(ed.value, stdin()); put(screen(r.out) + (r.out || r.error ? '' : `<p class="quiet">${t('لم يطبع البرنامج شيئًا. أضف print لترى قيمة، أو اضغط «افحص الحل».', 'The program printed nothing. Add print to see a value, or press Check.')}</p>`) + (r.error ? errorBox(r.error) : '')); });
      $('.trace', host).onclick = guard(async () => {
        clear(); let src = ed.value; const call = x.tests.split('\n')[0].split(' => ')[0];
        if (!/^(out$|in )/.test(call) && !/^\w+\(/m.test(src)) src += `\n\nprint(${call})`;
        const steps = await tracePy(src, stdin()); if (gone) return;
        put('<div></div>'); view = player(out().firstChild, { frames: traceFrames(steps, src), code: src, lang: 'python' });
      });
      kids.push({ dispose: clear }); warmUp().catch(() => {});
    },
    js() {
      shell('<div class="ed"></div>', check + run + again); const guard = guarded(), help = e => JS_HELP[e.type] || e.msg;
      const test = guard(async () => { const r = await runJs(ed.value, x.tests); if (r.error) return put(errorBox(r.error, true)); put(rowsOf(r.rows, help) + (r.out ? screen(r.out) : '')); if (r.rows.length && r.rows.every(q => q.ok)) win(); });
      const ed = make('js', test); $('.check', host).onclick = test;
      $('.run', host).onclick = guard(async () => { const r = await runJs(ed.value); put(screen(r.out) + (r.error ? errorBox(r.error, true) : '')); });
    },
    /* برنامج كامل بـ Java أو C++ أو C: يُفحص بما يطبعه */
    code() {
      const list = x.tests.split('\n').map(s => { const i = s.indexOf(' => '), k = s.slice(0, i); return { name: k, in: k === 'out' ? '' : k.slice(3).replace(/\|/g, '\n'), want: s.slice(i + 4).replace(/\|/g, '\n') }; }), feed = list[0].in;
      shell(`<div class="ed"></div>${feed ? `<label class="stdin" for="stdin">${t('الإدخال عند التجربة، كل قيمة في سطر', 'Input when you press Run, one value per line')}<textarea id="stdin" dir="ltr" rows="2">${esc(feed)}</textarea></label>` : ''}`, check + run + again + '<span class="quiet size"></span>');
      sizeNote($('.size', host), x.lang); const guard = guarded(), tell = () => { $('.size', host).textContent = ''; return progress(x.lang, put); };
      const test = guard(async () => {
        const rows = [], step = tell();
        for (const q of list) { let r; try { r = await runNative(x.lang, ed.value, q.in, step); } catch (e) { return put(late(e)); } if (r.error && (!rows.length || r.error.where)) return put(shown(r)); const got = r.out.replace(/[ \t]+$/gm, '').trimEnd(); rows.push({ ...q, got, ok: !r.error && got === q.want, error: r.error }); }
        put(rowsOf(rows, e => e.help)); if (rows.every(q => q.ok) && !gone) win();
      });
      const ed = make(x.lang, test); $('.check', host).onclick = test;
      $('.run', host).onclick = guard(async () => { try { put(shown(await runNative(x.lang, ed.value, $('#stdin', host)?.value ?? '', tell()))); } catch (e) { put(late(e)); } });
      if (!canRun(x.lang)) $$('.check, .run', host).forEach(b => { b.disabled = true; });
    },
    sql() {
      shell('<div class="ed"></div>', check + run + btn('tables', 'database', t('اعرض الجداول', 'Show the tables')) + again); const guard = guarded();
      const show = r => r.error ? `<div class="note bad"><b>${ui('bug')}${t('خطأ في الاستعلام', 'Query error')}</b><pre dir="ltr">${esc(r.error)}</pre></div>` : table(r);
      const test = guard(async () => { const r = await checkSql(ed.value, x.solution, x.verify); put(show(r.got) + (r.got.error ? '' : checks([[r.ok ? t('النتيجة مطابقة للمطلوب', 'The result matches') : esc(r.why), r.ok]]))); if (r.ok) win(); });
      const ed = make('sql', test); $('.check', host).onclick = test;
      $('.run', host).onclick = guard(async () => put(show(await runSql(ed.value))));
      $('.tables', host).onclick = guard(async () => { const a = await runSql('SELECT * FROM students'), b = await runSql('SELECT * FROM orders'); put(`<b dir="ltr">students</b>${table(a)}<b dir="ltr">orders</b>${table(b)}`); });
    },
    git() {
      let g = new Git(x.check);
      shell(`<div class="git"><div class="gitview"></div><div class="term" dir="ltr"><div class="log"></div><form><label for="cmd">$</label><input id="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${t('اكتب أمر Git', 'Type a Git command')}" placeholder="git status"></form></div></div>`, again);
      const draw = () => { $('.gitview', host).innerHTML = svgOf(g.frame()); const c = g.check(); put(checks(c)); if (c.every(q => q[1])) win(); };
      const log = $('.log', host), past = []; let up = 0;
      $('.term form', host).onsubmit = e => { e.preventDefault(); const i = $('#cmd', host), v = i.value.trim(); if (!v) return; i.value = ''; past.push(v); up = past.length; const r = g.run(v); log.insertAdjacentHTML('beforeend', `<p>$ ${esc(v)}</p>${r ? `<pre dir="auto">${esc(r)}</pre>` : ''}`); log.scrollTop = 1e6; draw(); };
      $('#cmd', host).onkeydown = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); up = Math.max(0, Math.min(past.length, up + (e.key === 'ArrowUp' ? -1 : 1))); e.target.value = past[up] ?? ''; } };
      $('.again', host).onclick = () => { g = new Git(x.check); log.innerHTML = ''; draw(); };
      draw();
    },
    web() {
      shell(`<div class="web"><div class="ed"></div><iframe title="${t('معاينة الصفحة', 'Page preview')}" sandbox="allow-scripts"></iframe></div>`, check + btn('run', 'play', t('حدّث المعاينة', 'Refresh preview')) + again);
      const tests = x.checks.split('\n').map(r => { const i = r.indexOf(' :: '), d = r.slice(0, i).split(' ¦ '); return [EN ? d.at(-1) : d[0], r.slice(i + 4)]; }), frame = $('iframe', host);
      const run = () => { frame.srcdoc = ed.value; }; let stop;
      // الفحص في إطار معزول منفصل، حتى لا يغيّر الضغط الآلي المعاينة
      const test = () => {
        stop?.(); const f = document.createElement('iframe'), key = Math.random().toString(36); f.setAttribute('sandbox', 'allow-scripts'); f.hidden = true;
        const finish = list => { stop(); put(checks(tests.map(([d], i) => [esc(d), list[i] === true]))); if (list.length && list.every(v => v === true)) win(); };
        const hear = e => { if (e.source === f.contentWindow && e.data?.key === key) finish(e.data.list); }, timer = setTimeout(() => finish([]), 4000);
        stop = () => { clearTimeout(timer); removeEventListener('message', hear); f.remove(); }; addEventListener('message', hear);
        f.srcdoc = `${ed.value}<script>addEventListener("load",()=>{const list=[${tests.map(q => `()=>${q[1]}`).join(',')}].map(f=>{try{return f()===true}catch{return false}});parent.postMessage({key:${JSON.stringify(key)},list},"*")})<\/script>`;
        host.append(f);
      };
      const ed = make('web', test); $('.check', host).onclick = test; $('.run', host).onclick = run; run(); kids.push({ dispose: () => stop?.() });
    },
    output() {
      shell(`${codeBlock(x.show, x.lang)}<label class="guess" for="guess">${t('ماذا سيظهر على الشاشة؟ كل سطر كما هو.', 'What will appear on the screen? Write each line exactly.')}<textarea id="guess" dir="ltr" rows="${Math.min(8, x.answer.split('\n').length + 1)}" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></label>`, check);
      const ta = $('#guess', host), norm = s => s.replace(/\r/g, '').split('\n').map(r => r.trimEnd()).join('\n').trim(); ta.value = mem.c[x.n] ?? ''; ta.oninput = () => { mem.c[x.n] = ta.value; mem.m = Date.now(); save(); };
      $('.check', host).onclick = () => {
        const mine = norm(ta.value).split('\n'), want = norm(x.answer).split('\n'), ok = mine.join('\n') === want.join('\n'), bad = want.findIndex((w, i) => w !== mine[i]);
        put(checks([[ok ? t('هذا هو الناتج بالضبط.', 'That is exactly the output.') : bad < 0 ? t('الأسطر الأولى صحيحة، لكن عندك أسطر زائدة.', 'The first lines are right, but you have extra lines.') : t(`أول سطر مختلف هو السطر ${bad + 1}. تتبّع الكود مرة أخرى.`, `The first difference is on line ${bad + 1}. Trace the code again.`), ok]])); if (ok) win();
      };
    },
    order() {
      const right = x.order.split('\n'); let rows = right.map(s => ({ s })); const same = (r, i) => r.s.trim() === right[i].trim();
      do { for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; } } while (rows.every((r, i) => same(r, i)));
      shell('<ol class="order" dir="ltr"></ol>', check); const list = $('.order', host);
      const draw = (marks, focus) => { list.innerHTML = rows.map((r, i) => `<li draggable="true" data-k="${i}" class="${marks ? (same(r, i) ? 'ok' : 'no') : ''}"><span aria-hidden="true">⠿</span><code>${esc(r.s.trim())}</code><button type="button" data-d="-1" data-i="${i}" aria-label="${t('ارفع السطر', 'Move line up')}" ${i ? '' : 'disabled'}>${ui('chevron-down', 'up')}</button><button type="button" data-d="1" data-i="${i}" aria-label="${t('أنزل السطر', 'Move line down')}" ${i < rows.length - 1 ? '' : 'disabled'}>${ui('chevron-down')}</button></li>`).join(''); if (focus) list.querySelector(focus)?.focus(); };
      const shift = (i, j) => { rows.splice(j, 0, rows.splice(i, 1)[0]); };
      list.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, j = i + +b.dataset.d; shift(i, j); draw(false, `[data-i="${j}"][data-d="${b.dataset.d}"]:not(:disabled)`); };
      let from = -1; const over = e => e.target.closest?.('li');
      list.ondragstart = e => { from = +over(e).dataset.k; over(e).classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; };
      list.ondragover = e => { e.preventDefault(); const li = over(e); if (li && +li.dataset.k !== from) { const k = +li.dataset.k, me = list.querySelector('.drag'); shift(from, k); k > from ? li.after(me) : li.before(me); from = k; [...list.children].forEach((el, q) => { el.dataset.k = q; }); } };
      list.ondragend = list.ondrop = e => { e.preventDefault(); draw(); };
      $('.check', host).onclick = () => { draw(true); const n = rows.filter(same).length, ok = n === right.length; put(checks([[ok ? t('الترتيب كامل.', 'Everything is in order.') : t(`الأسطر التي في مكانها: ${n} من ${right.length}.`, `Lines in the right place: ${n} of ${right.length}.`), ok]])); if (ok) win(); };
      draw();
    },
  };
  kinds[x.kind]();
  return { dispose() { gone = true; kids.forEach(k => k.dispose()); } };
}
