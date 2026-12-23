// تشغيل أي لغة وعرض ناتجها، للدرس والملعب والتمارين.
import { esc } from '../util.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { runPy } from './py.js';
import { runJs } from './js.js';
import { runSql } from './sql.js';
import { NATIVE, SIZE, canRun, runNative, saved } from './native.js';
import { crash, errorBox, screen, table, waitMsg } from '../practice.js';

export const RUNS = { python: 'Python', js: 'JavaScript', sql: 'SQL', ...NATIVE };
/** شريط تقدّم للتنزيل الأول، وجملة قصيرة بعده. */
export const progress = (lang, put) => { let was = ''; return (state, v) => {
  if (state !== was) { was = state; put(state === 'get' ? `<div class="getting"><p>${t(`نجهّز ${NATIVE[lang]} في متصفحك…`, `Getting ${NATIVE[lang]} ready in your browser…`)}</p><div class="meter"><i style="--v:0"></i></div></div>` : `<p class="quiet wait"><i></i><i></i><i></i> ${state === 'build' ? t('نترجم الكود…', 'Compiling…') : t('نشغّله…', 'Running…')}</p>`); }
  if (state === 'get') document.querySelectorAll('.getting .meter i').forEach(i => i.style.setProperty('--v', v));
}; };
export const shown = r => `${r.out || !r.error ? screen(r.out) : ''}${r.error ? errorBox(r.error) : ''}${r.warn ? `<div class="note tip"><b>${ui('triangle-alert')}${t('المترجم ينبّهك', 'The compiler warns you')}</b><pre dir="ltr">${esc(r.warn)}</pre></div>` : ''}`;
export const late = e => (e.out ? screen(e.out) : '') + crash(e);

/** يشغّل ويضع الناتج في put. */
export async function show(lang, code, put, stdin = '') {
  const slow = lang === 'python' && setTimeout(() => put(waitMsg), 300);
  try {
    if (lang === 'python') { const r = await runPy(code, stdin); clearTimeout(slow); put(screen(r.out) + (r.error ? errorBox(r.error) : '')); }
    else if (lang === 'js') { const r = await runJs(code); put(screen(r.out) + (r.error ? errorBox(r.error, true) : '')); }
    else if (lang === 'sql') { const r = await runSql(code); put(r.error ? `<div class="note bad"><pre dir="ltr">${esc(r.error)}</pre></div>` : table(r)); }
    else put(shown(await runNative(lang, code, stdin, progress(lang, put))));
  } catch (e) { clearTimeout(slow); put(late(e)); }
}
/** سطر هادئ قبل أول تشغيل: كم سينزل. يختفي عندما يكون المترجم محفوظًا. */
export async function sizeNote(el, lang) {
  if (!NATIVE[lang]) return; if (!canRun(lang)) { el.textContent = t(`هذا المتصفح لا يستطيع تشغيل ${NATIVE[lang]}. حدّثه أو جرّب Chrome.`, `This browser cannot run ${NATIVE[lang]}. Update it or try Chrome.`); return; }
  if (!await saved(lang)) el.textContent = t(`أول مرة فقط: تنزيل ${SIZE[lang]} ميغابايت.`, `First time only: a ${SIZE[lang]} MB download.`);
}
/** زر «شغّل» تحت كود الدرس. */
export function attachRun(host, lang, code) {
  if (!RUNS[lang]) return; host.insertAdjacentHTML('beforeend', `<div class="actions"><button type="button" class="runit">${ui('play')}${t('شغّل', 'Run')}</button><span class="quiet"></span></div><div class="result" aria-live="polite"></div>`);
  const b = host.querySelector('.runit'), note = host.querySelector('.actions .quiet'), out = host.querySelector('.result'); sizeNote(note, lang); if (NATIVE[lang] && !canRun(lang)) b.disabled = true;
  b.onclick = async () => { b.disabled = true; note.textContent = ''; await show(lang, code, h => { out.innerHTML = h; }); b.disabled = false; };
}
