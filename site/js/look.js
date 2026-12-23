// المظهر: ثلاثة ألوان للصفحة وثلاثة أحجام للخط، في نافذة صغيرة واحدة.
import { $, $$ } from './util.js';
import { state, save } from './store.js';
import { t } from './lang.js';
const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
const THEMES = [['light', t('فاتح', 'Light')], ['warm', t('دافئ', 'Warm')], ['dark', t('غامق', 'Dark')]], SIZES = [t('عادي', 'Normal'), t('كبير', 'Large'), t('أكبر', 'Larger')];
const paint = () => {
  root.dataset.theme = state.theme || (night.matches ? 'dark' : 'light'); root.dataset.size = state.size || 0;
  $$('#lookbox [data-theme-is]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeIs === root.dataset.theme)); $$('#lookbox [data-size-is]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sizeIs === (state.size || 0)));
};
/** redraw تُستدعى عند تغيير اللون، لأن الرسوم ثلاثية الأبعاد تأخذ ألوانها عند إنشائها. */
export function look(redraw) {
  document.body.insertAdjacentHTML('beforeend', `<div id="lookbox" popover><b>${t('لون الصفحة', 'Page colour')}</b><div class="swatches">${THEMES.map(([k, n]) => `<button type="button" data-theme-is="${k}"><i></i>${n}</button>`).join('')}</div><b>${t('حجم الخط', 'Text size')}</b><div class="swatches sizes">${SIZES.map((n, i) => `<button type="button" data-size-is="${i}"><span aria-hidden="true">${t('أ', 'A')}</span>${n}</button>`).join('')}</div></div>`);
  $('#lookbox').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.themeIs) state.theme = b.dataset.themeIs; else state.size = +b.dataset.sizeIs; save(); paint(); if (b.dataset.themeIs) redraw(); };
  night.addEventListener('change', () => { if (!state.theme) { paint(); redraw(); } }); paint();
}
