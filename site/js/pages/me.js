// تقدّمي: إنجازات، نشاط، شهادات، نقل إلى جهاز آخر.
import { $, $$, esc, toast, ask, copy, burst } from '../util.js';
import { STAGES, LESSONS, TASKS, stageLessons } from '../content.js';
import { page, head, ring, doneIn, doneAll, nDays, nLessons, nTasks, nQuestions, planLessons, PLANS, meter } from '../app.js';
import * as store from '../store.js';
import { EN, LANG, t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';
import * as account from '../account.js';
import { on as cloud } from '../cloud.js';

const { state } = store, solved = () => TASKS.filter(x => store.isSolved(x.lesson.id, x.n)), has = (...ids) => ids.every(store.isDone);
const BADGES = [
  ['first', 'hello', t('أول درجة', 'First step'), t('أنهِ أول درس', 'Finish your first lesson'), () => doneAll() > 0], ['ten', 'project', t('عشر درجات', 'Ten steps'), t('أنهِ 10 دروس', 'Finish 10 lessons'), () => doneAll() >= 10],
  ['basics', 'functions', t('أساس متين', 'Solid base'), t('أكمل مرحلة الأساسيات', 'Complete the basics stage'), () => stageLessons(0).every(l => store.isDone(l.id))], ['sort', 'merge-sort', t('كل شيء في مكانه', 'All in order'), t('أنهِ دروس الترتيب السبعة', 'Finish all seven sorting lessons'), () => has('bubble-sort', 'selection-insertion', 'merge-sort', 'quick-sort', 'heap-sort', 'counting-sort', 'radix-sort')],
  ['tree', 'avl', t('حارس الغابة', 'Forest keeper'), t('أنهِ دروس الأشجار', 'Finish the tree lessons'), () => has('bst', 'avl', 'red-black', 'heap', 'trie', 'segment-tree')], ['road', 'dijkstra', t('أقصر طريق', 'Shortest path'), t('أنهِ خوارزميات الطرق الأربع', 'Finish the four path algorithms'), () => has('dijkstra', 'bellman-ford', 'floyd-warshall', 'a-star')],
  ['dp', 'dp', t('ذاكرة قوية', 'Good memory'), t('أنهِ البرمجة الديناميكية', 'Finish dynamic programming'), () => has('dp', 'knapsack', 'lcs', 'edit-distance')], ['poly', 'js-start', t('متعدد اللغات', 'Polyglot'), t('أكمل مرحلة اللغات', 'Complete the languages stage'), () => stageLessons(4).every(l => store.isDone(l.id))],
  ['solve', 'errors', t('حلّال', 'Problem solver'), t('حُلّ 25 تمرينًا', 'Solve 25 exercises'), () => solved().length >= 25], ['hard', 'red-black', t('لا يخاف الصعب', 'Unafraid'), t('حُلّ 10 تمارين متقدمة', 'Solve 10 hard exercises'), () => solved().filter(x => x.level === 3).length >= 10],
  ['week', 'flame', t('أسبوع كامل', 'A full week'), t('ادرس 7 أيام متتالية', 'Study 7 days in a row'), () => store.streak() >= 7], ['ace', 'exam', t('علامة كاملة', 'Perfect score'), t('أجب عن كل أسئلة اختبار من 20 سؤالًا أو أكثر', 'Get everything right in an exam of 20 or more'), () => state.exams.some(e => e.of >= 20 && e.ok === e.of)],
];
/** يفحص الإنجازات الجديدة ويعلن عنها. */
export function award() { for (const [id, ic, name, , ok] of BADGES) if (!state.badges[id] && ok()) { state.badges[id] = Date.now(); store.save(); toast(t(`إنجاز جديد: ${name}`, `New badge: ${name}`)); } }

const publicUrl = () => /^(localhost|127\.|\[)/.test(location.hostname) ? '' : `${location.origin}${location.pathname}`;
export async function progress(act, data) {
  if (act === 'import' && data) { try { await store.receive(data); toast(t('وصل تقدّمك ودُمج مع هذا الجهاز.', 'Your progress arrived and was merged with this device.')); } catch { toast(t('الرابط غير صالح. لم يتغير شيء.', 'This link is not valid. Nothing changed.')); } location.replace('#/me'); return; }
  award(); const days = [], d = new Date(); d.setDate(d.getDate() - 83 - d.getDay()); while (d <= new Date()) { const k = store.dayKey(d); days.push([k, state.days[k] || 0]); d.setDate(d.getDate() + 1); }
  const all = doneAll(), ok = solved().length, full = STAGES.filter(s => doneIn(s.i) === stageLessons(s.i).length), plan = PLANS.find(p => p.id === state.plan);
  page(`${head(state.name ? esc(state.name) : t('تقدّمي', 'My progress'), cloud ? '' : t('كل هذا محفوظ في متصفحك فقط، ولا يُرسل إلى أي مكان.', 'All of this is stored only in your browser and is never sent anywhere.'), 'project')}
  <ul class="stats"><li><b>${all}</b><span>${t(`درسًا من ${LESSONS.length}`, `of ${LESSONS.length} lessons`)}</span></li><li><b>${ok}</b><span>${t(`تمرينًا من ${TASKS.length}`, `of ${TASKS.length} exercises`)}</span></li><li><b>${store.streak()}</b><span>${t('أيام متتالية', 'days in a row')}</span></li><li><b>${Object.keys(state.days).length}</b><span>${t('أيام دراسة', 'study days')}</span></li></ul>
  ${plan ? `<section><h2>${t('خطتك:', 'Your plan:')} <a href="#/plans/${plan.id}">${plan.title}</a></h2>${meter(planLessons(plan).filter(l => store.isDone(l.id)).length, planLessons(plan).length, plan.title)}</section>` : ''}
  <section><h2>${t('المراحل', 'Stages')}</h2><ul class="rings">${STAGES.map(s => { const a = doneIn(s.i), n = stageLessons(s.i).length; return `<li class="c-${s.tone}"><a href="#/path/${s.n}">${ring(a, n, s.title, icon(s.icon))}<b>${s.title}</b></a><span>${a} / ${n}</span>${a === n ? `<button type="button" data-cert="${s.i}">${ui('award')}${t('الشهادة', 'Certificate')}</button>` : ''}</li>`; }).join('')}</ul></section>
  <section><h2>${t('نشاطك في آخر 12 أسبوعًا', 'Your last 12 weeks')}</h2><div class="heat" role="img" aria-label="${t('أيام النشاط', 'Active days')}: ${days.filter(x => x[1]).length}">${days.map(([k, n]) => `<i data-l="${n === 0 ? 0 : n < 6 ? 1 : n < 16 ? 2 : 3}" title="${k}: ${n}"></i>`).join('')}</div></section>
  <section><h2>${t('الإنجازات', 'Badges')} <small>${Object.keys(state.badges).length} / ${BADGES.length}</small></h2><ul class="badges">${BADGES.map(([id, ic, name, how]) => `<li class="${state.badges[id] ? 'got' : ''}">${icon(ic, 'huge')}<b>${name}</b><span>${how}</span></li>`).join('')}</ul></section>
  <section class="folds">${account.box()}<details class="ex"><summary>${ui('share-2')}<span>${t('انقل تقدّمك إلى جهاز آخر', 'Move your progress to another device')}</span>${ui('chevron-down')}</summary><div><p>${t('بلا حساب: كل تقدّمك داخل الرابط نفسه. افتحه على الجهاز الآخر فيُدمج معه. الأكواد والملاحظات لا تنتقل بالرابط، استخدم النسخة الكاملة لها.', 'No account needed: your progress is inside the link itself. Open it on the other device and it is merged there. Code and notes do not travel in the link, use a full copy for those.')}</p>
    <div class="actions"><button type="button" class="main-btn" id="qr">${ui('qr-code')}${t('أظهر رمز QR', 'Show a QR code')}</button><button type="button" id="ln">${ui('copy')}${t('انسخ الرابط', 'Copy the link')}</button></div><div id="qrbox"></div></div></details>
  <details class="ex"><summary>${ui('download')}<span>${t('الاسم والنسخ والإعدادات', 'Name, copies and settings')}</span>${ui('chevron-down')}</summary><div><label class="find" for="nm">${t('اسمك كما يظهر على الشهادة', 'Your name as it appears on certificates')}<input id="nm" maxlength="60" value="${esc(state.name)}" autocomplete="name"></label>
    <div class="actions"><button type="button" id="ex">${ui('download')}${t('نزّل نسخة كاملة', 'Download a full copy')}</button><label class="button" for="im">${ui('upload')}${t('استرجع نسخة', 'Restore a copy')}<input type="file" id="im" accept="application/json,.json"></label><button type="button" id="off">${ui('wifi-off')}${t('نزّل الموقع للعمل بدون إنترنت', 'Save the site for offline use')}</button><button type="button" id="rs">${ui('trash-2')}${t('امسح تقدّمي', 'Erase my progress')}</button></div><p id="msg" role="status"></p></div></details></section>`);
  account.wire();
  const msg = s => { $('#msg').textContent = s; };
  const down = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $('#nm').oninput = e => { state.name = e.target.value.trim(); store.save(); };
  $('#ex').onclick = () => down(new Blob([store.exportData()], { type: 'application/json' }), 'khatwa-progress.json');
  $('#im').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const s = await f.text(); JSON.parse(s); if (!await ask(t('ستحل النسخة محل تقدّمك الحالي. هل تريد المتابعة؟', 'This copy will replace your current progress. Continue?'), t('استبدل', 'Replace'), t('إلغاء', 'Cancel'))) return; store.importData(s); progress(); toast(t('تم الاسترجاع.', 'Restored.')); } catch { msg(t('هذا الملف ليس نسخة صالحة. لم يتغير شيء.', 'This file is not a valid copy. Nothing changed.')); } };
  $('#rs').onclick = async () => { if (await ask(t('سيُمسح تقدّمك وحلولك وملاحظاتك. لا يمكن التراجع.', 'Your progress, solutions and notes will be erased. This cannot be undone.'), t('امسح', 'Erase'), t('إلغاء', 'Cancel'))) { store.reset(); progress(); toast(t('تم المسح.', 'Erased.')); } };
  const link = async () => `${publicUrl() || location.origin + location.pathname}#/me/import/${await store.transfer()}`;
  $('#ln').onclick = async () => { const u = await link(); toast(await copy(u) ? t('نُسخ الرابط.', 'Link copied.') : t('المتصفح منع النسخ.', 'The browser blocked copying.')); };
  $('#qr').onclick = async () => {
    const box = $('#qrbox'); if (!publicUrl()) { box.innerHTML = `<p class="note">${t('أنت على نسخة محلية، فلا يستطيع جهاز آخر فتح الرابط. استخدم «نزّل نسخة كاملة».', 'You are on a local copy, so another device cannot open the link. Use “Download a full copy”.')}</p>`; return; }
    if (!window.qrcode) await new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'vendor/qr/qrcode.js'; s.onload = yes; s.onerror = no; document.head.append(s); });
    try { const q = window.qrcode(0, 'L'); q.addData(await link()); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }); } catch { box.innerHTML = `<p class="note">${t('تقدّمك كبير على رمز واحد. انسخ الرابط بدلًا من ذلك.', 'Your progress is too large for one code. Copy the link instead.')}</p>`; }
  };
  $('#off').onclick = async () => { msg(t('ننزّل الملفات (نحو 20MB)…', 'Downloading files (about 20 MB)…')); try { const r = await navigator.serviceWorker.ready; const c = new MessageChannel(); const n = await new Promise((yes, no) => { c.port1.onmessage = e => e.data.ok ? yes(e.data.n) : no(); r.active.postMessage('save-all', [c.port2]); setTimeout(no, 180000); }); msg(t(`جاهز. حُفظ ${n} ملفًا، ويعمل الموقع الآن بدون إنترنت.`, `Ready. ${n} files saved, the site now works offline.`)); } catch { msg(t('تعذر الحفظ على هذا المتصفح.', 'This browser could not save the site.')); } };
  $('.rings').onclick = async e => { const b = e.target.closest('[data-cert]'); if (!b) return; if (!state.name) { $('#nm').focus(); $('#nm').scrollIntoView({ block: 'center' }); msg(t('اكتب اسمك أولًا حتى يظهر على الشهادة.', 'Write your name first so it appears on the certificate.')); return; } certificate(STAGES[b.dataset.cert]).then(c => c.toBlob(x => down(x, `khatwa-${STAGES[b.dataset.cert].id}.png`))); burst(b); };
}
/** شهادة إنهاء مرحلة، تُرسم في المتصفح. */
export async function certificate(s) {
  await Promise.all(['700 60px Alexandria', '400 40px "Plex Arabic"'].map(f => document.fonts.load(f, 'خطوة Khatwa')));
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1130; const g = c.getContext('2d'), T = ['#2b7cbf', '#9b5a9e', '#ffbf3f', '#f26d4f', '#0f8f95', '#23996b'], x = EN ? 130 : 1470;
  g.direction = EN ? 'ltr' : 'rtl'; g.textAlign = 'start'; g.fillStyle = '#fff'; g.fillRect(0, 0, 1600, 1130); g.fillStyle = '#0b5f5a'; g.fillRect(0, 0, 1600, 250);
  T.forEach((k, i) => { const h = 60 + i * 46, w = 118, px = EN ? 1600 - (6 - i) * w : (5 - i) * w; g.fillStyle = k; g.fillRect(px, 1130 - h, w, h); }); g.fillStyle = '#ffbf3f'; g.beginPath(); g.arc(EN ? 1541 : 59, 1130 - 290 - 44, 44, 0, 7); g.fill();
  const w = (txt, y, font, col) => { g.font = font; g.fillStyle = col; g.fillText(txt, x, y); };
  w(t('شهادة إتمام مرحلة', 'Certificate of completion'), 152, '700 68px Alexandria', '#fff'); w(t('أنهى هذه المرحلة بكل دروسها', 'has finished every lesson of this stage'), 520, '400 38px "Plex Arabic"', '#4e6766');
  let size = 84; do { g.font = `700 ${size}px Alexandria`; size -= 4; } while (g.measureText(state.name).width > 1300 && size > 30); g.fillStyle = '#12302f'; g.fillText(state.name, x, 430);
  w(s.title, 640, '700 60px Alexandria', '#0b7268'); w(`${nLessons(stageLessons(s.i).length)} · ${new Date().toLocaleDateString(LANG, { year: 'numeric', month: 'long', day: 'numeric', numberingSystem: 'latn' })}`, 720, '400 36px "Plex Arabic"', '#12302f'); w(t('خطوة: تعلّم ذاتي، وليست شهادة أكاديمية معتمدة.', 'Khatwa: self-study, not an accredited qualification.'), 790, '400 27px "Plex Arabic"', '#4e6766');
  return c;
}
