// حساب اختياري: التقدّم يُدمج مع نسخة الخادم ولا يُمسح. كل شيء يعمل بدونه.
import { $, ask, esc, toast } from './util.js';
import * as store from './store.js';
import { on, call } from './cloud.js';
import { t } from './lang.js';
import { ui } from './ui-icons.js';

const KEY = 'khatwa-account'; let me = null, timer, busy, last = '', hush = false, changed = () => {};
try { me = JSON.parse(localStorage.getItem(KEY)); } catch { }
const keep = s => { me = s && { access: s.access_token, refresh: s.refresh_token, end: Date.now() + (s.expires_in || 3600) * 1000, email: s.user?.email || me?.email || '' }; try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch { } };
async function token() {
  if (me.end - Date.now() > 60000) return me.access;
  try { keep(await call('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: me.refresh })); return me.access; } catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { keep(null); changed(); } throw e; }
}
/** اجلب، ادمج، ثم ارفع إذا تغيّر شيء. لا تتداخل مزامنتان. */
export async function sync() {
  if (!on || !me) return; if (busy) { await busy.catch(() => {}); if (!me) return; }
  busy = (async () => {
    const tok = await token(), rows = await call('GET', '/rest/v1/progress?select=data&limit=1', null, tok), old = rows[0] ? JSON.stringify(rows[0].data) : '', before = store.exportData();
    if (rows[0]) { store.merge(rows[0].data); hush = true; store.save(); hush = false; }
    const now = store.exportData(); if (now !== old) await call('POST', '/rest/v1/progress?on_conflict=user_id', { data: JSON.parse(now) }, tok, { Prefer: 'resolution=merge-duplicates,return=minimal' });
    last = new Date().toLocaleTimeString(t('ar', 'en'), { hour: '2-digit', minute: '2-digit', numberingSystem: 'latn' }); if (now !== before) changed();
  })();
  try { await busy; } finally { busy = null; }
}
const soon = ms => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; sync().catch(() => {}); }, ms); };
export const account = {
  start(redraw) {
    if (!on) return; changed = redraw; store.onSave(() => { if (me && !hush) soon(5000); });
    addEventListener('visibilitychange', () => { if (document.hidden && timer) soon(0); }); addEventListener('online', () => soon(500)); if (me) soon(800);
  },
};

const SAY = {
  invalid_credentials: t('البريد أو كلمة السر غير صحيحة.', 'The email or password is not right.'), user_already_exists: t('هذا البريد له حساب. اضغط «دخول».', 'This email already has an account. Press “Sign in”.'), weak_password: t('كلمة السر قصيرة. استخدم 8 أحرف على الأقل.', 'The password is too short. Use at least 8 characters.'),
  email_not_confirmed: t('افتح الرابط الذي وصل إلى بريدك أولًا.', 'Open the link we sent to your email first.'), over_request_rate_limit: t('محاولات كثيرة. انتظر دقيقة.', 'Too many tries. Wait a minute.'), email_address_invalid: t('البريد غير صالح.', 'This email is not valid.'), validation_failed: t('البريد غير صالح.', 'This email is not valid.'),
};
const why = e => SAY[e.code] || (e.status ? t('لم ينجح الطلب. جرّب بعد قليل.', 'That did not work. Try again shortly.') : t('لا يوجد اتصال بالإنترنت.', 'There is no internet connection.'));

/** قسم الحساب في صفحة التقدّم. فارغ ما دامت الخدمة غير مهيّأة. */
export const box = () => !on ? '' : `<details class="ex" id="acc"><summary>${ui(me ? 'check' : 'lock')}<span>${me ? t('حسابك متصل', 'Your account is connected') : t('احفظ تقدّمك بحساب', 'Keep your progress in an account')}</span>${ui('chevron-down')}</summary><div>${me
  ? `<p><bdi>${esc(me.email)}</bdi>${last ? ` · ${t('آخر حفظ', 'last saved')} ${last}` : ''}</p><div class="actions"><button type="button" id="acc-out">${t('خروج', 'Sign out')}</button><button type="button" id="acc-del">${ui('trash-2')}${t('احذف الحساب', 'Delete the account')}</button></div>`
  : `<p>${t('اختياري. ادخل من أي جهاز فتجد تقدّمك. نحفظ بريدك وتقدّمك فقط، وتقدّم هذا الجهاز يُضاف إلى حسابك.', 'Optional. Sign in on any device and your progress is there. We store only your email and your progress, and what you did on this device is added to your account.')}</p><form id="acc-form"><label>${t('البريد', 'Email')}<input type="email" name="email" required autocomplete="email" dir="ltr"></label><label>${t('كلمة السر', 'Password')}<input type="password" name="pass" required minlength="8" autocomplete="current-password" dir="ltr"></label><div class="actions"><button class="main-btn" value="in">${t('دخول', 'Sign in')}</button><button value="new">${t('حساب جديد', 'New account')}</button></div></form>`}<p class="bad" id="acc-msg" role="status"></p></div></details>`;
export function wire() {
  if (!on) return; const say = s => { const m = $('#acc-msg'); if (m) m.textContent = s; }, open = () => { changed(); const a = $('#acc'); if (a) a.open = true; };
  const form = $('#acc-form'); if (form) form.onsubmit = async e => {
    e.preventDefault(); const isNew = e.submitter?.value === 'new', buttons = form.querySelectorAll('button'), cred = { email: form.email.value.trim(), password: form.pass.value }; say(''); buttons.forEach(b => { b.disabled = true; });
    try {
      const s = await call('POST', isNew ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', cred); if (!s.access_token) { say(t('أرسلنا رابطًا إلى بريدك. افتحه ثم ارجع واضغط «دخول».', 'We sent a link to your email. Open it, then come back and press “Sign in”.')); return; }
      keep(s); await sync().catch(() => {}); open(); toast(t('تم. تقدّمك محفوظ في حسابك.', 'Done. Your progress is safe in your account.'));
    } catch (x) { say(why(x)); } finally { buttons.forEach(b => { b.disabled = false; }); }
  };
  const out = $('#acc-out'); if (out) out.onclick = async () => {
    try { await sync(); } catch { if (!await ask(t('لا يوجد اتصال، فقد يضيع آخر ما عملته. هل تريد الخروج؟', 'There is no connection, so your latest work may be lost. Sign out anyway?'), t('خروج', 'Sign out'), t('إلغاء', 'Cancel'))) return; }
    if (me) call('POST', '/auth/v1/logout', null, me.access).catch(() => {}); clearTimeout(timer); keep(null); hush = true; store.reset(); store.state.wiped = 0; store.save(); hush = false; open(); toast(t('خرجت. تقدّمك باقٍ في حسابك.', 'Signed out. Your progress stays in your account.'));
  };
  const del = $('#acc-del'); if (del) del.onclick = async () => {
    if (!await ask(t('سيُحذف حسابك وبريدك وتقدّمك من الخادم. ما على هذا الجهاز يبقى.', 'Your account, email and progress will be deleted from the server. What is on this device stays.'), t('احذف', 'Delete'), t('إلغاء', 'Cancel'))) return;
    try { await call('POST', '/rest/v1/rpc/delete_me', {}, await token()); clearTimeout(timer); keep(null); open(); toast(t('حُذف الحساب.', 'The account was deleted.')); } catch (x) { say(why(x)); }
  };
}
