// مشروع نهاية المرحلة: خطوات، وكل خطوة تكمل على كود التي قبلها.
import { $, $$, esc, burst, toast } from '../util.js';
import { PROJECTS } from '../content.js';
import { app, own, missing } from '../app.js';
import { practice } from '../practice.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';

export const projectOf = stage => PROJECTS.find(p => p.stage === stage);
export const solvedSteps = p => p.steps.filter(s => store.isSolved(p.id, s.n)).length;
export const projectUrl = (p, n) => `#/project/${p.id}${n ? '/' + n : ''}`;
const nextStep = p => (p.steps.find(s => !store.isSolved(p.id, s.n)) || p.steps[0]).n;
const FILE = { python: ['py', 'text/x-python'], js: ['js', 'text/javascript'], web: ['html', 'text/html'] };

export function project(id, num) {
  const p = PROJECTS.find(x => x.id === id); if (!p) return missing();
  const mem = store.lesson(id), x = p.steps[num - 1] || p.steps[nextStep(p) - 1], before = p.steps[x.n - 2];
  // نبدأ من كود الطالب نفسه إذا نجح في الخطوة السابقة
  const mine = before && mem.t[before.n] && mem.c[before.n], step = mine ? { ...x, starter: x.add ? `${mine.trimEnd()}\n\n\n${x.add}` : mine } : x;
  app.innerHTML = `<div class="wrap lessonwrap c-${p.st.tone}"><article class="lesson step-try projectpage"><header>
    <div class="title">${icon('project', 'huge')}<div><nav class="crumb"><a href="#/path/${p.st.n}">${p.st.title}</a><span>${t('مشروع المرحلة', 'Stage project')}</span></nav><h1>${esc(p.title)}</h1></div></div></header>
    <nav class="tasktabs stepper" aria-label="${t('خطوات المشروع', 'Project steps')}">${p.steps.map(s => `<a href="${projectUrl(p, s.n)}" ${s === x ? 'aria-current="true"' : ''} class="${mem.t[s.n] ? 'done' : ''}"><i>${mem.t[s.n] ? ui('check') : s.n}</i><span>${esc(s.title)}</span></a>`).join('')}</nav>
    ${x.n === 1 ? `<p class="quiet">${esc(p.about)}</p>` : ''}<h2>${esc(x.title)}</h2><div class="bench"></div><div id="finish"></div></article></div>`;
  own(practice($('.bench'), step, () => {
    const tab = $$('.stepper a')[x.n - 1]; tab.classList.add('done'); $('i', tab).innerHTML = ui('check'); if ($('#finish .win')) return;
    const all = p.steps.every(s => mem.t[s.n]), go = p.steps[x.n] || p.steps[nextStep(p) - 1];
    $('#finish').innerHTML = `<div class="note win"><b>${ui('check')}${all ? t('اكتمل مشروعك', 'Your project is complete') : t('الخطوة تعمل', 'This step works')}</b><p>${all ? t('نزّله، وأضف إليه ما تريد على جهازك.', 'Download it, and add whatever you like on your own computer.') : t('كودك ينتقل معك إلى الخطوة التالية.', 'Your code moves with you to the next step.')}</p><div class="actions">${all ? `<button type="button" class="main-btn" id="take">${ui('download')}${t('نزّل المشروع', 'Download the project')}</button><a class="button" href="#/path/${p.st.n}">${t('ارجع إلى المرحلة', 'Back to the stage')}</a>` : `<a class="go" href="${projectUrl(p, go.n)}">${t('الخطوة التالية', 'Next step')}${ui('arrow-right', 'flip')}</a>`}</div></div>`;
    burst($('#finish .win'), all ? 40 : 14); const take = $('#take'); if (take) take.onclick = () => download(p, mem);
  }));
}
function download(p, mem) {
  const last = p.steps.at(-1), [ext, type] = FILE[last.lang], a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([mem.c[last.n] || last.solution], { type })); a.download = `${p.id.slice(2)}-project.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast(t('نزل ملف المشروع.', 'Your project file was downloaded.'));
}
