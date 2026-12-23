// خلاصة مرحلة كاملة في صفحة واحدة، للقراءة السريعة أو الطباعة.
import { $, esc, mdInline } from '../util.js';
import { STAGES, unitLessons } from '../content.js';
import { page, head, missing, url } from '../app.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';

export function sheet(n) {
  const s = STAGES[n - 1]; if (!s) return missing();
  page(`<nav class="crumb"><a href="#/path/${s.n}">${s.title}</a></nav>${head(t(`خلاصة: ${s.title}`, `In short: ${s.title}`), '', '', `<button type="button" id="print">${ui('download')}${t('اطبع أو احفظ PDF', 'Print or save as PDF')}</button>`)}
  ${s.units.map((u, i) => `<section class="sheet"><h2>${u}</h2><div>${unitLessons(s.i, i).map(l => `<article><h3><a href="${url(l)}">${esc(l.title)}</a></h3><ul>${l.points.map(p => `<li>${mdInline(p)}</li>`).join('')}</ul></article>`).join('')}</div></section>`).join('')}`);
  $('#print').onclick = () => window.print();
}
