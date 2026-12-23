import { $, esc } from '../util.js';
import { STAGES, LESSONS, TASKS, byId, stageLessons } from '../content.js';
import { app, own, url, nextLesson, doneIn, doneAll, ring, nLessons, nQuestions, nDays } from '../app.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';
import { ALGOS } from '../race.js';

const started = () => Object.values(store.state.lessons).some(l => l.done || l.quiz || Object.keys(l.t || {}).length || l.step);

export function weekDays() {
  const d = new Date(); return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() - 6 + i); return { k: store.dayKey(x), name: x.toLocaleDateString(t('ar', 'en'), { weekday: 'narrow' }), now: i === 6 }; });
}
function dashboard(next) {
  const due = store.due().length, s = store.streak(), l = next || LESSONS.at(-1), mem = store.lesson(l.id), step = { idea: 0, watch: 1, try: 2, quiz: 3 }[mem.step] || 0, names = [t('افهم', 'Understand'), t('شاهد', 'Watch'), t('طبّق', 'Practise'), t('اختبر نفسك', 'Test yourself')];
  const hot = TASKS.find(x => store.isDone(x.lesson.id) && !store.isSolved(x.lesson.id, x.n)) || TASKS.find(x => x.lesson === l && !store.isSolved(l.id, x.n));
  return `<div class="pitch dash">
    <h1>${store.state.name ? t(`أهلًا ${esc(store.state.name)}`, `Welcome back, ${esc(store.state.name)}`) : t('أكمل من حيث توقفت', 'Pick up where you left off')}</h1>
    ${next ? `<a class="resume" href="${url(l, mem.step)}">${icon(l.id, 'big loop live')}<span><small>${l.st.title}</small><b>${esc(l.title)}</b><em>${names[step]}</em></span>${ui('arrow-right', 'flip')}</a>` : `<a class="resume" href="#/exam">${icon('exam', 'big loop live')}<span><small>${t('أنهيت كل الدروس', 'You finished every lesson')}</small><b>${t('اختبار شامل', 'Take a full exam')}</b></span>${ui('arrow-right', 'flip')}</a>`}
    <ul class="today">
      <li><a href="#/me">${icon('flame')}<b>${s ? nDays(s) : t('ابدأ سلسلة', 'Start a streak')}</b><span class="week">${weekDays().map(d => `<i class="${store.state.days[d.k] ? 'on' : ''} ${d.now ? 'now' : ''}">${d.name}</i>`).join('')}</span></a></li>
      <li><a href="#/exam/review">${icon('cards')}<b>${t('مراجعة اليوم', "Today's review")}</b><span>${due ? nQuestions(due) : t('لا شيء مستحق', 'Nothing due')}</span></a></li>
      ${hot ? `<li><a href="${url(hot.lesson, 'try', hot.n)}">${icon(hot.lesson.id)}<b>${t('تمرين لك', 'An exercise for you')}</b><span>${esc(hot.title || hot.lesson.title)}</span></a></li>` : ''}
    </ul></div>`;
}
export function home() {
  const next = nextLesson(), back = started();
  app.innerHTML = `
  <section class="hero ${back ? 'back' : ''}"><div class="wrap">
    ${back ? dashboard(next) : `<div class="pitch"><h1>${t('كل خوارزمية تحوّل الفوضى إلى خطوات', 'Turn chaos into steps. Learn to code.')}</h1>
      <p>${t('هذه الأعمدة ترتّبها خوارزمية حقيقية أمامك الآن. ابدأ من أول سطر كود، وستكتبها بنفسك.', 'A real algorithm is sorting these columns right now. Start from your first line of code, and you will write it yourself.')}</p>
      <div class="actions"><a class="go" href="${url(LESSONS[0])}">${t('ابدأ من أول درس', 'Start the first lesson')}</a><a class="ghost" href="#/path">${t('شاهد المسار كاملًا', 'See the whole path')}</a></div></div>`}
    <div class="live-sort"><p><span class="what">&nbsp;</span> <b></b></p><button type="button" class="mix">${ui('shuffle')}${t('بعثِرها', 'Shuffle')}</button><button type="button" class="hold"></button></div></div></section>
  <section class="wrap start"><h2>${t('ست مراحل، بالترتيب', 'Six stages, in order')}</h2>
    <ol class="stagelist">${STAGES.map(s => { const n = stageLessons(s.i).length, d = doneIn(s.i); return `<li><a class="c-${s.tone}" href="#/path/${s.n}">${ring(d, n, s.title, icon(s.icon))}<span><b>${s.title}</b><small>${s.about}</small></span><em>${d ? `${d} / ${n}` : nLessons(n)}</em></a></li>`; }).join('')}</ol>
    <p class="hint-line">${ui('calendar-days')}${t('عندك امتحان أو مقابلة قريبة؟', 'Exam or interview coming up?')} <a href="#/plans">${t('اختر خطة جاهزة بالأيام', 'Pick a ready day-by-day plan')}</a></p></section>`;
  const hero = $('.hero'), say = $('.live-sort .what'), num = $('.live-sort b'); let was = '';
  import('../field.js').then(({ field }) => { if (!hero.isConnected) return; const n = doneAll(), f = window.__field = field(hero, { reach: back ? Math.max(0.04, n / LESSONS.length) : 1, badge: back && n ? t(`${n} من ${LESSONS.length}`, `${n} of ${LESSONS.length}`) : '', onStep(name, ops, phase) {
    if (name + phase !== was) { was = name + phase; const l = ALGOS[name] && byId.get(ALGOS[name].lesson); say.innerHTML = !l ? t('درج مرتّب، خطوة خطوة', 'A sorted staircase, step by step') : `${phase === 'sort' || phase === 'burst' ? '' : ui('check')}${t('الخوارزمية:', 'Algorithm:')} <a href="${url(l)}">${ALGOS[name].title}${t('', ' sort')}</a>`; }
    num.textContent = ops ? t(`${ops.toLocaleString('en')} عملية`, `${ops.toLocaleString('en')} operations`) : '';
  } }); own(f);
    $('.live-sort .mix').onclick = () => { f.shuffle(); mark(false); }; const p = $('.live-sort .hold'), mark = on => { p.innerHTML = ui(on ? 'play' : 'pause'); p.setAttribute('aria-label', on ? t('أكمل الحركة', 'Resume animation') : t('أوقف الحركة', 'Pause animation')); }; p.onclick = () => mark(f.pause()); mark(false);
  }).catch(() => $('.live-sort')?.remove());
}
