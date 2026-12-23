import { $, $$, esc, md, mdInline, codeBlock, burst } from '../util.js';
import { LESSONS, byId, stageLessons } from '../content.js';
import { VIZ, traceFrames } from '../viz/index.js';
import { player } from '../player.js';
import { practice } from '../practice.js';
import { attachRun } from '../run/any.js';
import { COST } from '../reference.js';
import { app, own, url, missing, quiz, dots, nMin } from '../app.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';
import { report } from '../report.js';
import { projectOf, projectUrl } from './project.js';
import { award } from './me.js';

export const STEPS = [['idea', t('افهم', 'Understand'), 'book-open'], ['watch', t('شاهد', 'Watch'), 'eye'], ['try', t('طبّق', 'Practise'), 'pencil-line'], ['quiz', t('اختبر نفسك', 'Test yourself'), 'circle-help']];

const more = (ic, title, html, open) => `<details class="ex" ${open ? 'open' : ''}><summary>${ui(ic)}<span>${title}</span>${ui('chevron-down')}</summary><div>${html}</div></details>`;

export function lessonPage(id, step = 'idea', num = 1) {
  const l = byId.get(id); if (!l) return missing(); if (!STEPS.some(s => s[0] === step)) step = 'idea';
  const mem = store.lesson(id), k = STEPS.findIndex(s => s[0] === step), prev = LESSONS[l.i - 1], next = LESSONS[l.i + 1], st = l.st; num = l.tasks[num - 1] ? +num : 1;
  store.state.last = id; mem.step = step; (mem.seen ||= {})[step] = true; store.save();
  const solved = () => l.tasks.filter(x => mem.t[x.n]).length, ticks = { idea: k > 0 || mem.done || mem.seen.idea, watch: mem.seen.watch, try: solved() > 0, quiz: mem.quiz };
  app.innerHTML = `<div class="wrap lessonwrap c-${st.tone}">
  <article class="lesson step-${step}"><header>
    <div class="title">${icon(l.id, 'huge loop live')}<div><nav class="crumb" aria-label="${t('مكانك', 'Where you are')}"><a href="#/path/${st.n}">${st.title}</a><span>${t('الدرس', 'Lesson')} ${stageLessons(l.stage).indexOf(l) + 1} / ${stageLessons(l.stage).length}</span></nav><h1>${esc(l.title)}</h1><p class="goal">${mdInline(l.goal)}</p></div></div>
    <ol class="steps">${STEPS.map(([s, name, ic], i) => `<li><a href="${url(l, s)}" ${s === step ? 'aria-current="step"' : ''} class="${ticks[s] ? 'ok' : ''}"><i>${ticks[s] && s !== step ? ui('check') : ui(ic)}</i><span>${name}</span></a></li>`).join('')}</ol></header>
    <div id="body"></div>
    <footer class="after"><div id="finish"></div><nav>
      ${k > 0 ? `<a href="${url(l, STEPS[k - 1][0])}">${ui('arrow-left', 'flip')}${STEPS[k - 1][1]}</a>` : prev ? `<a href="${url(prev)}">${ui('arrow-left', 'flip')}${esc(prev.title)}</a>` : '<span></span>'}
      ${k < 3 ? `<a class="go" href="${url(l, STEPS[k + 1][0])}">${t('التالي:', 'Next:')} ${STEPS[k + 1][1]}${ui('arrow-right', 'flip')}</a>` : next ? `<a class="${mem.done ? 'go' : ''}" href="${url(next)}">${t('الدرس التالي:', 'Next lesson:')} ${esc(next.title)}${ui('arrow-right', 'flip')}</a>` : `<a href="#/path">${t('المسار', 'The path')}</a>`}
    </nav><p class="oops"><button type="button" id="oops">${t('وجدت خطأ في هذا الدرس؟', 'Found a mistake in this lesson?')}</button></p></footer></article></div>`;
  $('#oops').onclick = () => report(l.title, `${l.id}/${step}${step === 'try' ? '/' + num : ''}`);
  const body = $('#body');
  const update = () => {
    if (mem.quiz && solved() && !mem.done) { finish(l, next); return; }
    if (mem.done) return;
    if (step === 'quiz' && mem.quiz && !solved()) { $('#finish').innerHTML = `<div class="note"><b>${ui('check')}${t('أجبت عن كل الأسئلة', 'You answered every question')}</b><p>${t('بقي تمرين واحد على الأقل من «طبّق» لإنهاء الدرس.', 'Solve at least one exercise in Practise to finish the lesson.')}</p><div class="actions"><a class="button" href="${url(l, 'try')}">${t('اذهب إلى التمرين', 'Go to the exercise')}</a><button type="button" id="skip">${t('أنهِ الدرس بدونه', 'Finish without it')}</button></div></div>`; $('#skip').onclick = () => finish(l, next); }
  };
  ({
    idea() {
      const cost = COST.filter(c => c[1] === id);
      body.innerHTML = `<div class="read"><div class="prose">${md(l.idea)}</div>
        <aside class="note tip"><b>${ui('triangle-alert')}${t('انتبه', 'Watch out')}</b>${md(l.tip)}</aside>
        ${l.points.length ? `<section class="recap"><h2>${t('الخلاصة', 'In short')}</h2><ul>${l.points.map(p => `<li>${mdInline(p)}</li>`).join('')}</ul></section>` : ''}
        <div class="folds">
        ${more('code', t('كود الدرس', 'The code for this lesson'), `<div class="lessoncode">${codeBlock(l.code, l.lang)}</div>`)}
        ${cost.length ? more('timer', t('السرعة والذاكرة', 'Speed and memory'), `<dl class="cost-chips">${cost.map(c => `<div><dt>${c[0]}</dt><dd><code dir="ltr">${c[2]}</code>${t('متوسط', 'average')}</dd><dd><code dir="ltr">${c[3]}</code>${t('أسوأ حالة', 'worst case')}</dd><dd><code dir="ltr">${c[4]}</code>${t('ذاكرة', 'memory')}</dd></div>`).join('')}</dl>`) : ''}
        ${l.use ? more('briefcase', t('أين يُستخدم هذا؟', 'Where is this used?'), `<p>${mdInline(l.use)}</p>`) : ''}
        ${more('sticky-note', t('ملاحظاتي', 'My notes'), `<textarea id="mynote" rows="4" aria-label="${t('ملاحظاتي', 'My notes')}" placeholder="${t('اكتب ما تريد تذكّره. يُحفظ تلقائيًا.', 'Write what you want to remember. It saves by itself.')}">${esc(mem.note || '')}</textarea>`, mem.note)}
        </div></div>`;
      attachRun($('.lessoncode'), l.lang, l.code);
      $('#mynote').oninput = e => { mem.note = e.target.value.slice(0, 4000); mem.m = Date.now(); store.save(); };
    },
    watch() { const v = VIZ[l.viz]; own(player(body, v ? { viz: v } : { frames: traceFrames(l.trace, l.code), code: l.code, lang: l.lang })); },
    try() {
      const x = l.tasks[num - 1];
      body.innerHTML = `<nav class="tasktabs" aria-label="${t('التمارين', 'Exercises')}">${l.tasks.map(q => `<a href="${url(l, 'try', q.n)}" ${q === x ? 'aria-current="true"' : ''} class="${mem.t[q.n] ? 'done' : ''}"><i>${mem.t[q.n] ? ui('check') : q.n}</i><span>${esc(q.title || t('التمرين الأساسي', 'Main exercise'))}</span>${dots(q.level)}</a>`).join('')}</nav><div class="bench"></div>`;
      own(practice($('.bench'), x, () => {
        const more = l.tasks.find(q => !mem.t[q.n]), tab = $$('.tasktabs a')[num - 1]; tab.classList.add('done'); $('i', tab).innerHTML = ui('check'); award(); if (mem.quiz && !mem.done) return update();
        if ($('#finish .win')) return;
        $('#finish').innerHTML = `<div class="note win"><b>${ui('check')}${t('حل صحيح!', 'Solved!')}</b><p>${more ? t('التمرين التالي أصعب قليلًا.', 'The next one is a little harder.') : t('حللت كل تمارين الدرس.', 'You solved every exercise in this lesson.')}</p><div class="actions">${more ? `<a class="button" href="${url(l, 'try', more.n)}">${esc(more.title || t('التمرين الأساسي', 'Main exercise'))}</a>` : ''}${mem.quiz ? '' : `<a class="button" href="${url(l, 'quiz')}">${STEPS[3][1]}</a>`}</div></div>`; burst($('#finish .win'), 16);
      }));
    },
    quiz() { quiz(body, l.quiz, all => { if (all) { mem.quiz = true; store.save(); } update(); }); update(); },
  })[step]();
}
function finish(l, next) {
  const mem = store.lesson(l.id); mem.done = true; mem.at = Date.now(); store.act(5);
  const box = $('#finish'); if (!box) return; const last = !next || next.stage !== l.stage, whole = stageLessons(l.stage).every(x => store.isDone(x.id));
  box.innerHTML = `<div class="note win party"><div class="blocks" aria-hidden="true">${'<i></i>'.repeat(6)}<b></b></div><div><b>${whole ? t(`أكملت مرحلة «${l.st.title}»`, `You completed the stage “${l.st.title}”`) : t('انتهى الدرس', 'Lesson finished')}</b><p>${whole ? `<a href="#/me">${t('شهادتك جاهزة', 'Your certificate is ready')}</a>${projectOf(l.stage) ? ` · <a href="${projectUrl(projectOf(l.stage))}">${t('جرّب مشروع المرحلة', 'Try the stage project')}</a>` : ''}` : next ? `${t('الدرس التالي:', 'Next lesson:')} ${esc(next.title)}` : t('هذا آخر درس في المسار.', 'This is the last lesson of the path.')}</p></div>${next ? `<a class="go" href="${url(next)}">${icon(next.id)}${t('تابع', 'Continue')}</a>` : `<a class="go" href="#/exam">${t('اختبار شامل', 'Full exam')}</a>`}</div>`;
  box.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => burst($('.blocks', box)), 500); award();
}
