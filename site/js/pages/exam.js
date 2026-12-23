import { $, $$, esc, mdInline, ask, burst } from '../util.js';
import { STAGES, LESSONS } from '../content.js';
import { app, own, page, head, url, quiz, order, option, meter, ring, nQuestions, nMin } from '../app.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';
import { award } from './me.js';

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function exam(mode) {
  const qs = LESSONS.flatMap(l => l.quiz), map = new Map(qs.map(q => [q.id, q])), due = store.due().map(i => map.get(i)).filter(Boolean), later = Object.keys(store.state.review).filter(i => map.has(i)).length - due.length;
  if (mode === 'review') {
    page(`<nav class="crumb"><a href="#/exam">${t('المراجعة', 'Review')}</a></nav>${head(t('مراجعة أخطائي', 'Review my mistakes'), due.length ? t('السؤال الذي تجيبه من أول مرة يعود بعد يوم، ثم 3 أيام، ثم أسبوع، ثم 3 أسابيع. هكذا تثبت المعلومة.', 'A question you get right first time comes back after a day, then 3 days, a week, and 3 weeks. That is how it sticks.') : later ? t(`لا شيء مستحق اليوم. في الأيام القادمة: ${nQuestions(later)}.`, `Nothing is due today. Coming up: ${nQuestions(later)}.`) : t('لا توجد أخطاء للمراجعة. الأسئلة التي تخطئ فيها ستظهر هنا.', 'No mistakes to review. Questions you miss will appear here.'), 'cards')}<div id="body"></div>`);
    if (due.length) quiz($('#body'), due.slice(0, 15), all => { if (all) award(); }); return;
  }
  page(`${head(t('المراجعة', 'Review'), t('اختبر نفسك، وارجع إلى ما أخطأت فيه، واحفظ المهم.', 'Test yourself, go back over your mistakes, and keep the essentials.'), 'exam')}
  <div class="examgrid"><form class="setup"><fieldset><legend>${t('اختبار بوقت محدد. ماذا يشمل؟', 'Timed exam. What should it cover?')}</legend><div class="picks">${STAGES.map(s => `<label class="chip"><input type="checkbox" name="s" value="${s.i}" checked>${icon(s.icon)}${s.title}</label>`).join('')}</div></fieldset>
    <label for="en">${t('عدد الأسئلة', 'Questions')}<select id="en"><option>10</option><option>20</option><option>30</option><option>50</option></select></label><label for="et">${t('الوقت', 'Time')}<select id="et">${[10, 20, 30, 60].map(m => `<option value="${m}">${nMin(m)}</option>`).join('')}<option value="0">${t('بدون وقت', 'No limit')}</option></select></label><button class="main-btn">${ui('timer')}${t('ابدأ الاختبار', 'Start the exam')}</button><p class="bad" role="alert"></p></form>
    <section class="review">${icon('cards', 'huge')}<h2>${t('مراجعة أخطائي', 'Review my mistakes')}</h2><p>${due.length ? t(`مستحق اليوم: ${nQuestions(due.length)}.`, `Due today: ${nQuestions(due.length)}.`) : t('لا شيء مستحق اليوم.', 'Nothing is due today.')}${later > 0 ? t(` ولاحقًا: ${nQuestions(later)}.`, ` Later: ${nQuestions(later)}.`) : ''}</p>${due.length ? `<a class="go" href="#/exam/review">${t('ابدأ المراجعة', 'Start reviewing')}</a>` : ''}</section></div>
    <section><h2>${t('للحفظ السريع', 'Quick reference')}</h2><div class="twin four"><a class="c-active" href="#/ref/cards">${icon('cards')}<b>${t('بطاقات المصطلحات', 'Flashcards')}</b></a><a class="c-idle" href="#/ref/cost">${icon('big-o')}<b>${t('جدول السرعات', 'Speed table')}</b></a><a class="c-pivot" href="#/ref">${icon('java-oop')}<b>${t('مقارنة اللغات', 'Compare languages')}</b></a><a class="c-done" href="#/ref/terms">${icon('strings')}<b>${t('كل المصطلحات', 'All terms')}</b></a></div></section>
    ${store.state.exams.length ? `<section><h2>${t('نتائجك السابقة', 'Your past results')}</h2><ul class="scores">${store.state.exams.slice(-8).reverse().map(x => `<li><span>${new Date(x.at).toLocaleDateString(t('ar', 'en'), { day: 'numeric', month: 'long', numberingSystem: 'latn' })}</span>${meter(x.ok, x.of, t('النتيجة', 'Result'))}<b>${x.ok} / ${x.of}</b></li>`).join('')}</ul></section>` : ''}`);
  $('.setup').onsubmit = e => {
    e.preventDefault(); const st = $$('[name=s]:checked').map(i => +i.value); if (!st.length) { $('.setup .bad').textContent = t('اختر مرحلة واحدة على الأقل.', 'Choose at least one stage.'); return; }
    runExam(shuffle(qs.filter(q => st.includes(q.lesson.stage))).slice(0, +$('#en').value), +$('#et').value);
  };
}
function runExam(list, minutes) {
  const ans = {}, flags = new Set(), end = minutes ? Date.now() + minutes * 6e4 : 0; let i = 0, clock, over = false;
  const warn = e => e.preventDefault(), stop = own({ dispose() { clearInterval(clock); removeEventListener('beforeunload', warn); removeEventListener('keydown', keys); } }); addEventListener('beforeunload', warn);
  page(`<header class="examtop"><b id="pos"></b><time id="clock" role="timer"></time></header><div id="q"></div>`, 'exam');
  const draw = () => {
    const q = list[i], n = Object.keys(ans).length; $('#pos').textContent = t(`السؤال ${i + 1} من ${list.length}`, `Question ${i + 1} of ${list.length}`);
    $('#q').innerHTML = `<ol class="dotsnav">${list.map((_, k) => `<li><button type="button" data-g="${k}" class="${ans[k] !== undefined ? 'set' : ''} ${flags.has(k) ? 'flagged' : ''}" ${k === i ? 'aria-current="true"' : ''} aria-label="${t('السؤال', 'Question')} ${k + 1}">${k + 1}</button></li>`).join('')}</ol><fieldset class="big"><legend tabindex="-1">${mdInline(q.q)}</legend>${order(q).map((o, k) => option(q, o, k, `aria-pressed="${ans[i] === o}"`)).join('')}</fieldset><div class="actions"><button type="button" id="b" ${i ? '' : 'disabled'}>${t('السابق', 'Previous')}</button>${i < list.length - 1 ? `<button type="button" class="main-btn" id="n">${t('التالي', 'Next')}</button>` : ''}<button type="button" id="f" aria-pressed="${flags.has(i)}">${ui('flag')}${t('أرجع إليه', 'Come back later')}</button><button type="button" id="e" class="${i === list.length - 1 ? 'main-btn' : ''}">${t('سلّم', 'Submit')}${n < list.length ? t(` (بقي ${list.length - n})`, ` (${list.length - n} left)`) : ''}</button></div>`;
  };
  const go = k => { i = k; draw(); $('legend').focus({ preventScroll: true }); };
  function keys(e) { if (e.target.matches('input,textarea,select') || $('dialog[open]')) return; const o = $$('.big [data-o]')[+e.key - 1]; if (o) { o.click(); } }
  addEventListener('keydown', keys);
  $('#q').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.o) { ans[i] = +b.dataset.o; draw(); } else if (b.dataset.g) go(+b.dataset.g); else if (b.id === 'n') go(i + 1); else if (b.id === 'b') go(i - 1); else if (b.id === 'f') { flags.has(i) ? flags.delete(i) : flags.add(i); draw(); }
    else if (b.id === 'e') { const left = list.length - Object.keys(ans).length; if (!left || await ask(t(`بقي بلا جواب: ${nQuestions(left)}. هل تريد التسليم؟`, `${nQuestions(left)} without an answer. Submit anyway?`), t('سلّم', 'Submit'), t('ارجع', 'Go back'))) finish(); }
  };
  const tick = () => { if (!end) return; const s = Math.max(0, Math.round((end - Date.now()) / 1000)), c = $('#clock'); if (c) { c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; c.classList.toggle('hot', s < 60); } if (!s) finish(); };
  function finish() {
    if (over) return; over = true; stop.dispose(); const ok = list.filter((q, k) => ans[k] === q.right).length, pct = Math.round(ok / list.length * 100);
    list.forEach((q, k) => store.answered(q.id, ans[k] === q.right)); store.state.exams.push({ at: Date.now(), ok, of: list.length }); store.state.exams = store.state.exams.slice(-30); store.save();
    const weak = [...new Set(list.filter((q, k) => ans[k] !== q.right).map(q => q.lesson))];
    page(`<header class="scorehead">${ring(ok, list.length, t('النتيجة', 'Result'), `<b>${pct}%</b>`)}<div><h1>${t(`${ok} من ${list.length}`, `${ok} of ${list.length}`)}</h1><p>${ok === list.length ? t('كل الإجابات صحيحة.', 'Every answer is correct.') : t('أضفنا ما أخطأت فيه إلى المراجعة.', 'The ones you missed are now in your review list.')}</p></div></header>
      ${weak.length ? `<section><h2>${t('راجع هذه الدروس', 'Go back to these lessons')}</h2><ul class="weak">${weak.slice(0, 8).map(l => `<li><a href="${url(l)}">${icon(l.id)}${esc(l.title)}</a></li>`).join('')}</ul></section>` : ''}
      <ol class="marks">${list.map((q, k) => `<li class="${ans[k] === q.right ? 'ok' : 'no'}">${ui(ans[k] === q.right ? 'check' : 'x')}<div><b>${mdInline(q.q)}</b><p>${ans[k] === q.right ? '' : `${t('جوابك:', 'Yours:')} <bdi>${ans[k] === undefined ? t('بلا جواب', 'no answer') : mdInline(q.options[ans[k]])}</bdi>. `}${t('الصحيح:', 'Correct:')} <bdi>${mdInline(q.options[q.right])}</bdi></p><p>${mdInline(q.why)}</p></div></li>`).join('')}</ol><p><a class="go" href="#/exam" id="again">${t('اختبار جديد', 'New exam')}</a></p>`, 'exam');
    $('#again').onclick = e => { e.preventDefault(); exam(); scrollTo(0, 0); }; scrollTo(0, 0); if (pct >= 80) burst($('.ring'), 30); award();
  }
  clock = setInterval(tick, 500); tick(); draw(); scrollTo(0, 0);
}
