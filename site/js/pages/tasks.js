import { $, $$, esc, mdInline } from '../util.js';
import { STAGES, TASKS, LEVELS, KINDS } from '../content.js';
import { page, head, url, fold, dots, nTasks, meter } from '../app.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';
import { NATIVE } from '../run/native.js';

const f = { q: '', stage: '', level: '', kind: '', left: false }; let shown = 40;
export function tasks() {
  const n = TASKS.filter(x => store.isSolved(x.lesson.id, x.n)).length;
  const sel = (id, label, all, list) => `<label for="${id}">${label}<select id="${id}"><option value="">${all}</option>${list.map(([v, s]) => `<option value="${v}">${s}</option>`).join('')}</select></label>`;
  page(`${head(t('التمارين', 'Exercises'), t(`حللت ${n} من ${TASKS.length}. كل تمرين يُفحص فورًا.`, `You have solved ${n} of ${TASKS.length}. Every exercise is checked instantly.`), 'project', `<button type="button" id="luck">${ui('shuffle')}${t('اختر لي تمرينًا', 'Pick one for me')}</button>`)}${meter(n, TASKS.length, t('التمارين المحلولة', 'Solved exercises'))}
  <form class="filters"><label for="tq">${t('بحث', 'Search')}<input id="tq" type="search" value="${esc(f.q)}"></label>${sel('ts', t('المرحلة', 'Stage'), t('كل المراحل', 'All stages'), STAGES.map(s => [s.i, s.title]))}<label class="check"><input type="checkbox" id="tx" ${f.left ? 'checked' : ''}> ${t('غير المحلولة فقط', 'Unsolved only')}</label><details class="morefilters" ${f.level || f.kind ? 'open' : ''}><summary>${t('المستوى والنوع', 'Level and type')}${ui('chevron-down')}</summary><div>${sel('tl', t('المستوى', 'Level'), t('كل المستويات', 'All levels'), [1, 2, 3].map(i => [i, LEVELS[i]]))}${sel('tk', t('النوع', 'Type'), t('كل الأنواع', 'All types'), Object.entries(KINDS))}</div></details></form><p class="quiet" id="count" role="status"></p><ul class="tasks"></ul><button type="button" id="more">${t('اعرض المزيد', 'Show more')}</button>`);
  $('#ts').value = f.stage; $('#tl').value = f.level; $('#tk').value = f.kind; let list = [];
  const draw = () => {
    list = TASKS.filter(x => (f.stage === '' || x.lesson.stage === +f.stage) && (!f.level || x.level === +f.level) && (!f.kind || x.kind === f.kind) && (!f.left || !store.isSolved(x.lesson.id, x.n)) && (!f.q || fold(x.title + ' ' + x.lesson.title + ' ' + x.task + ' ' + x.lesson.id).includes(fold(f.q))));
    $('#count').textContent = nTasks(list.length); $('#more').hidden = list.length <= shown;
    $('.tasks').innerHTML = list.slice(0, shown).map(x => { const ok = store.isSolved(x.lesson.id, x.n); return `<li><a href="${url(x.lesson, 'try', x.n)}" class="${ok ? 'done' : ''}">${icon(x.lesson.id)}<span><b>${esc(x.title || x.lesson.title)}</b><small>${mdInline(x.task.split('\n')[0])}</small></span><em>${x.kind === 'code' ? NATIVE[x.lang] : KINDS[x.kind]}</em>${dots(x.level)}<i>${ok ? ui('check') : ''}</i></a></li>`; }).join('') || `<li class="quiet">${t('لا توجد تمارين بهذه الشروط.', 'No exercises match these filters.')}</li>`;
  };
  $('.filters').onsubmit = e => e.preventDefault(); $('#more').onclick = () => { shown += 60; draw(); };
  $('.filters').oninput = () => { Object.assign(f, { q: $('#tq').value.trim(), stage: $('#ts').value, level: $('#tl').value, kind: $('#tk').value, left: $('#tx').checked }); shown = 40; draw(); }; draw();
  $('#luck').onclick = () => { const p = list.filter(x => !store.isSolved(x.lesson.id, x.n)), x = (p.length ? p : list)[Math.floor(Math.random() * (p.length || list.length))]; if (x) location.hash = url(x.lesson, 'try', x.n); };
}
