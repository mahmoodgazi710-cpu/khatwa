// «وجدت خطأ؟»: خانة واحدة. نضيف رقم الدرس فقط، ولا شيء عن الطالب.
import { $, esc, copy, toast } from './util.js';
import { ISSUES } from '../config.js';
import { on, call } from './cloud.js';
import { LANG, t } from './lang.js';
import { ui } from './ui-icons.js';
export function report(title, place) {
  const d = document.createElement('dialog'); d.className = 'report';
  d.innerHTML = `<form method="dialog"><h2>${t('ما الخطأ؟', 'What is wrong?')}</h2><p class="quiet">${esc(title)}</p><textarea rows="4" maxlength="2000" aria-label="${t('وصف الخطأ', 'Describe the mistake')}" placeholder="${t('مثال: الجواب الصحيح في السؤال الثاني غير دقيق.', 'For example: the right answer to question 2 is not accurate.')}"></textarea>
    <p class="bad" role="alert"></p><div class="actions"><button type="submit" value="send" class="main-btn">${ui('flag')}${on ? t('أرسل', 'Send') : t('أرسل عبر GitHub', 'Send with GitHub')}</button>${on ? '' : `<button type="button" class="cp">${ui('copy')}${t('انسخ النص', 'Copy the text')}</button>`}<button type="button" class="cancel">${t('إلغاء', 'Cancel')}</button></div></form>`;
  document.body.append(d); const ta = $('textarea', d), bad = $('.bad', d), text = () => ta.value.trim(), shut = () => { d.close(); };
  const need = () => { if (text().length > 4) return true; bad.textContent = t('اكتب الخطأ بجملة واحدة على الأقل.', 'Describe the mistake in at least one sentence.'); ta.focus(); return false; };
  $('.cancel', d).onclick = shut; d.onclose = () => d.remove();
  $('.cp', d)?.addEventListener('click', async () => { if (need()) toast(await copy(`${title} (${place})\n${text()}`) ? t('نُسخ النص.', 'Text copied.') : t('المتصفح منع النسخ.', 'The browser blocked copying.')); });
  $('form', d).onsubmit = async e => {
    e.preventDefault(); if (!need()) return;
    if (!on) { window.open(`${ISSUES}?title=${encodeURIComponent(`[${place}] ${title}`)}&body=${encodeURIComponent(`${text()}\n\n${place} · ${LANG}`)}`, '_blank', 'noopener'); return shut(); }
    const b = $('.main-btn', d); b.disabled = true;
    try { await call('POST', '/rest/v1/reports', { place, lang: LANG, body: text() }, '', { Prefer: 'return=minimal' }); shut(); toast(t('وصلت ملاحظتك. شكرًا لك.', 'We got your note. Thank you.')); } catch { b.disabled = false; bad.textContent = t('تعذر الإرسال. تأكد من الإنترنت وجرّب مرة أخرى.', 'It could not be sent. Check your connection and try again.'); }
  };
  d.showModal(); ta.focus();
}
