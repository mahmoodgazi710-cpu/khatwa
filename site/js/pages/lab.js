import { $, $$, esc } from '../util.js';
import { byId, LESSONS } from '../content.js';
import { VIZ, GROUPS } from '../viz/index.js';
import { player } from '../player.js';
import { race } from '../race.js';
import { app, own, page, head, url, missing, fold } from '../app.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';

// العروض التي تشترك في درس واحد تأخذ أيقونة خاصة بها
const PIC = { linear: 'queue', 'web-layers': 'web-page', compile: 'java-start', insertion: 'selection-insertion' };
const pic = v => PIC[v.id] || (byId.get(v.lesson) ? v.lesson : 'graph');
export function lab(id) {
  if (id) {
    const v = VIZ[id]; if (!v) return missing(); const l = byId.get(v.lesson), list = Object.values(VIZ).filter(x => x.group === v.group && x !== v);
    page(`<nav class="crumb"><a href="#/lab">${t('المختبر', 'Lab')}</a><span>${GROUPS[v.group]}</span></nav>${head(v.title, '', pic(v), `<a class="button" href="${url(l)}">${ui('book-open')}${t('الدرس', 'Lesson')}</a>`)}<div id="body"></div>
      ${list.length ? `<section class="more"><h2>${t('عروض قريبة', 'Related scenes')}</h2><div class="tiles">${list.map(tile).join('')}</div></section>` : ''}`, 'labpage');
    own(player($('#body'), { viz: v })); return;
  }
  const all = Object.values(VIZ);
  page(`${head(t('المختبر', 'Lab'), t(`${all.length} عرضًا تفاعليًا. غيّر القيم وتقدّم خطوة خطوة.`, `${all.length} interactive scenes. Change the values and move one step at a time.`), 'graph')}
  <div class="twin"><a class="c-compare" href="#/race">${icon('race', 'big')}<span><b>${t('سباق الترتيب', 'The sorting race')}</b><small>${t('ست خوارزميات على نفس البيانات.', 'Six algorithms on the same data.')}</small></span></a><a class="c-teal" href="#/play">${icon('play', 'big')}<span><b>${t('ملعب الأكواد', 'Playground')}</b><small>${t('اكتب أي كود وشغّله.', 'Write any code and run it.')}</small></span></a></div>
  <label class="find" for="lq">${t('ابحث عن عرض', 'Find a scene')}<input id="lq" type="search"></label><div class="pick" role="group" aria-label="${t('المجموعات', 'Groups')}">${Object.entries(GROUPS).filter(([g]) => all.some(v => v.group === g)).map(([g, name]) => `<button type="button" data-g="${g}">${name}</button>`).join('')}</div><div class="tiles" id="shelves"></div>`);
  let group = shown;
  const draw = () => { const q = fold($('#lq').value.trim()), list = all.filter(v => q ? fold(v.title + ' ' + v.id + ' ' + GROUPS[v.group]).includes(q) : v.group === group); $$('.pick button').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.g === group)); $('#shelves').innerHTML = list.map(tile).join('') || `<p class="quiet">${t('لا يوجد عرض بهذا الاسم.', 'No scene with that name.')}</p>`; };
  $('#lq').oninput = draw; $('.pick').onclick = e => { const b = e.target.closest('button'); if (b) { shown = group = b.dataset.g; $('#lq').value = ''; draw(); } }; draw();
}
let shown = 'sort';
const tile = v => `<a class="tile" href="#/lab/${v.id}">${icon(pic(v), 'huge')}<b>${v.title}</b></a>`;
export function racePage() {
  page(`<nav class="crumb"><a href="#/lab">${t('المختبر', 'Lab')}</a></nav>${head(t('سباق الترتيب', 'The sorting race'), t('كل مقارنة أو كتابة تُحسب خطوة واحدة، فالعدّ عادل بين الجميع.', 'Every comparison or write counts as one step, so the count is fair to everyone.'), 'race')}<div id="race"></div>
  <section class="prose thin"><h2>${t('جرّب هذه التجارب', 'Try these experiments')}</h2><ul><li>${t('اختر «شبه مرتبة»: لماذا يفوز الإدراج على خوارزميات أسرع منه عادة؟', 'Choose “Nearly sorted”: why does insertion beat algorithms that are usually faster?')}</li><li>${t('ضاعف عدد العناصر: خطوات الفقاعات تصبح نحو أربعة أضعاف، والدمج أكثر من الضعف بقليل.', 'Double the number of items: bubble sort needs about four times the steps, merge sort a little over twice.')}</li><li>${t('اختر «قيم مكررة كثيرًا»: ماذا يحدث للترتيب السريع؟', 'Choose “Many duplicates”: what happens to quick sort?')}</li></ul></section>`);
  own(race($('#race')));
}
