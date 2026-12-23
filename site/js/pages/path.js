import { $, esc, mdInline } from '../util.js';
import { STAGES, stageLessons, unitLessons } from '../content.js';
import { page, head, url, nextLesson, doneIn, ring, meter, nLessons, nMin, nDays, PLANS, planLessons } from '../app.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';
import { projectOf, projectUrl, solvedSteps } from './project.js';

const row = (l, now, n) => `<li><a href="${url(l)}" class="${store.isDone(l.id) ? 'done' : ''} ${now ? 'now' : ''}"><i>${store.isDone(l.id) ? ui('check') : n}</i>${icon(l.id, now ? 'loop live' : '')}<span><b>${esc(l.title)}</b><small>${mdInline(l.goal)}</small></span><em>${now ? t('أنت هنا', 'You are here') : nMin(l.min)}</em></a></li>`;

/** المشروع آخر سطر في قائمة المرحلة. */
const finale = (s, n) => { const p = projectOf(s.i); if (!p) return ''; const d = solvedSteps(p), all = d === p.steps.length;
  return `<section class="unit"><h2>${t('مشروع المرحلة', 'Stage project')}</h2><ol class="rows"><li><a href="${projectUrl(p)}" class="${all ? 'done' : ''}"><i>${all ? ui('check') : n}</i>${icon('project')}<span><b>${esc(p.title)}</b><small>${esc(p.about)}</small></span><em>${d ? `${d} / ${p.steps.length}` : t(p.steps.length === 5 ? '5 خطوات' : '4 خطوات', `${p.steps.length} steps`)}</em></a></li></ol></section>`; };
/** مرحلة واحدة في كل مرة، ودروسها قائمة مرقّمة */
export function path(open) {
  const next = nextLesson(), s = STAGES[open - 1] || STAGES[next ? next.stage : 0], list = stageLessons(s.i), d = doneIn(s.i), here = next && next.stage === s.i ? next : list.find(l => !store.isDone(l.id)), after = STAGES[s.i + 1]; let n = 0;
  page(`<div class="path"><nav class="rail" aria-label="${t('المراحل', 'Stages')}">${STAGES.map(x => `<a href="#/path/${x.n}" class="c-${x.tone}" ${x === s ? 'aria-current="true"' : ''}>${ring(doneIn(x.i), stageLessons(x.i).length, x.title, icon(x.icon))}<span>${x.title}</span></a>`).join('')}</nav>
  <div class="stage-box c-${s.tone}"><header><div><small>${t(`المرحلة ${s.n} من ${STAGES.length}`, `Stage ${s.n} of ${STAGES.length}`)}</small><h1>${s.title}</h1><p>${s.about}</p></div>${here ? `<a class="go" href="${url(here)}">${d ? t('أكمل', 'Continue') : t('ابدأ', 'Start')}${ui('arrow-right', 'flip')}</a>` : `<a class="button" href="#/me">${ui('award')}${t('الشهادة', 'Certificate')}</a>`}</header>${d ? meter(d, list.length, s.title) : ''}
  ${s.units.map((u, i) => { const part = unitLessons(s.i, i); return part.length ? `<section class="unit"><h2>${u}</h2><ol class="rows">${part.map(l => row(l, l === next, ++n)).join('')}</ol></section>` : ''; }).join('')}
  ${finale(s, ++n)}
  <p class="onward">${after ? `<a href="#/path/${after.n}">${t('المرحلة التالية:', 'Next stage:')} ${after.title}${ui('arrow-right', 'flip')}</a>` : ''}<a class="soft" href="#/sheet/${s.n}">${ui('sticky-note')}${t('خلاصة المرحلة في صفحة', 'The stage on one page')}</a></p></div></div>`);
}

export function plans(id) {
  const p = PLANS.find(x => x.id === id);
  if (!p) return page(`${head(t('خطط الدراسة', 'Study plans'), t('اختر هدفك. كل خطة توزّع الدروس على أيام، ويمكنك أن تسير أسرع أو أبطأ.', 'Choose your goal. Each plan spreads the lessons over days, and you can go faster or slower.'), 'exam')}<ul class="planlist">${PLANS.map(q => { const l = planLessons(q), d = l.filter(x => store.isDone(x.id)).length; return `<li><a href="#/plans/${q.id}">${icon(q.icon, 'huge')}<div><b>${q.title}</b><span>${q.about}</span><em>${ui('calendar-days')}${nDays(q.days)} · ${nLessons(l.length)}${store.state.plan === q.id ? ` · <strong>${t('خطتك الحالية', 'Your current plan')}</strong>` : ''}</em>${d ? meter(d, l.length, q.title) : ''}</div></a></li>`; }).join('')}</ul>`);
  const list = planLessons(p), total = list.reduce((n, l) => n + l.min + 12, 0), per = total / p.days, days = []; let sum = 0;
  for (const l of list) { const k = Math.min(p.days - 1, Math.floor((sum + (l.min + 12) / 2) / per)); (days[k] ||= []).push(l); sum += l.min + 12; }
  const next = list.find(l => !store.isDone(l.id)), mine = store.state.plan === p.id; let n = 0, k = 0;
  page(`<nav class="crumb"><a href="#/plans">${t('خطط الدراسة', 'Study plans')}</a></nav>${head(p.title, `${p.about} ${t(`نحو ${nMin(Math.round(per))} في اليوم مع التمارين.`, `About ${nMin(Math.round(per))} a day, with exercises.`)}`, p.icon, `<button type="button" class="${mine ? '' : 'main-btn'}" id="mine">${ui(mine ? 'check' : 'flag')}${mine ? t('خطتك الحالية', 'Your plan') : t('اعتمد هذه الخطة', 'Follow this plan')}</button>`)}${meter(list.filter(l => store.isDone(l.id)).length, list.length, p.title)}
  <ol class="days">${days.filter(Boolean).map(d => `<li class="${d.every(l => store.isDone(l.id)) ? 'done' : ''}"><h3>${t('اليوم', 'Day')} ${++n}</h3><ol class="rows">${d.map(l => row(l, l === next, ++k)).join('')}</ol></li>`).join('')}</ol>`);
  $('#mine').onclick = () => { store.state.plan = mine ? '' : p.id; store.save(); plans(id); };
}
