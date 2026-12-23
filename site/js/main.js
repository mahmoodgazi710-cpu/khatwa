import { $, $$, esc, toast } from './util.js';
import { LESSONS, TASKS, loadContent } from './content.js';
import { VIZ, GROUPS } from './viz/index.js';
import { TERMS } from './reference.js';
import * as store from './store.js';
import { app, clear, page, head, url, fold, missing } from './app.js';
import { EN, LANG, setLang, t } from './lang.js';
import { ui } from './ui-icons.js';
import { icon, wake } from './icons.js';
import { home } from './pages/home.js';
import { path, plans } from './pages/path.js';
import { lessonPage } from './pages/lesson.js';
import { lab, racePage } from './pages/lab.js';
import { tasks } from './pages/tasks.js';
import { exam } from './pages/exam.js';
import { play } from './pages/play.js';
import { reference } from './pages/ref.js';
import { progress } from './pages/me.js';
import { project } from './pages/project.js';
import { sheet } from './pages/sheet.js';
import { look } from './look.js';
import { account } from './account.js';

const root = document.documentElement;
const NAV = [['path', 'map', t('المسار', 'Path')], ['tasks', 'dumbbell', t('التمارين', 'Exercises')], ['lab', 'flask-conical', t('المختبر', 'Lab')], ['exam', 'timer', t('المراجعة', 'Review')]];
root.lang = LANG; root.dir = EN ? 'ltr' : 'rtl';
$('.top nav').innerHTML = NAV.map(([k, i, n]) => `<a href="#/${k}">${ui(i)}<span>${n}</span></a>`).join('');
$('.tools').innerHTML = `<button type="button" id="open-search" aria-label="${t('بحث', 'Search')}">${ui('search')}</button><button type="button" id="lang" lang="${EN ? 'ar' : 'en'}">${EN ? 'عربي' : 'English'}</button><button type="button" id="look" popovertarget="lookbox" aria-label="${t('المظهر وحجم الخط', 'Appearance and text size')}"><b>Aa</b></button><a class="button me" href="#/me" aria-label="${t('تقدّمي', 'My progress')}">${ui('flame')}<b></b></a>`;
$('.brand span').textContent = t('خطوة', 'Khatwa'); $('.skip').textContent = t('انتقل إلى المحتوى', 'Skip to content'); $('.top nav').setAttribute('aria-label', t('الأقسام', 'Sections'));
$('#unsaved').textContent = t('المتصفح لا يسمح بالحفظ الآن، فلن يبقى تقدّمك بعد الإغلاق. اسمح بالتخزين أو اخرج من التصفح الخاص.', 'Your browser is not letting us save, so your progress will be lost when you close it. Allow storage or leave private browsing.');
$('.foot').innerHTML = `<div class="wrap"><p>${t('خطوة: برمجة وخوارزميات، خطوة خطوة.', 'Khatwa: programming and algorithms, step by step.')}</p><nav><a href="#/plans">${t('خطط الدراسة', 'Study plans')}</a><a href="#/play">${t('ملعب الأكواد', 'Playground')}</a><a href="#/ref">${t('المرجع', 'Reference')}</a><a href="${EN ? 'en/' : ''}learn/">${t('كل الدروس', 'All lessons')}</a><a href="vendor/LICENSES.txt">${t('رخص المكتبات', 'Licences')}</a></nav></div>`;
$('#search').setAttribute('aria-label', t('بحث', 'Search')); $('#search label').firstChild.textContent = t('ابحث عن درس أو تمرين أو مصطلح', 'Search lessons, exercises and terms');

function search() {
  const box = $('#search'), i = $('#sq'), list = $('#sr');
  const pool = [...LESSONS.map(l => ({ t: l.title, k: t('درس', 'Lesson'), h: url(l), s: l.id + ' ' + l.goal, i: l.id, w: 2 })), ...Object.values(VIZ).map(v => ({ t: v.title, k: t('عرض', 'Scene'), h: '#/lab/' + v.id, s: v.id + ' ' + GROUPS[v.group], i: v.lesson, w: 1 })), ...TASKS.filter(x => x.title).map(x => ({ t: x.title, k: t('تمرين', 'Exercise'), h: url(x.lesson, 'try', x.n), s: x.lesson.title, i: x.lesson.id, w: 0 })), ...TERMS.map(x => ({ t: `${EN ? x[0] : x[1]} (${EN ? x[1] : x[0]})`, k: t('مصطلح', 'Term'), h: '#/ref/terms', s: EN ? x[3] : x[2], i: 'dicts', w: 0 }))].map(x => ({ ...x, a: fold(x.t), b: fold(x.s) }));
  const draw = () => { const q = fold(i.value.trim()); list.innerHTML = (q ? pool.map(x => [(x.a.startsWith(q) ? 9 : x.a.includes(q) ? 6 : x.b.includes(q) ? 3 : 0) && (x.a.startsWith(q) ? 9 : x.a.includes(q) ? 6 : 3) + x.w, x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 9).map(x => x[1]) : pool.slice(0, 5)).map(x => `<li><a href="${x.h}">${icon(x.i)}<b>${esc(x.t)}</b><em>${x.k}</em></a></li>`).join('') || `<li class="quiet">${t('لا توجد نتائج. جرّب كلمة أخرى.', 'No results. Try another word.')}</li>`; };
  const open = () => { i.value = ''; draw(); box.showModal(); i.focus(); };
  $('#open-search').onclick = open; i.oninput = draw; $('#search form').onsubmit = e => { e.preventDefault(); $('a', list)?.click(); };
  list.onclick = e => { if (e.target.closest('a')) box.close(); }; box.onclick = e => { if (e.target === box) box.close(); };
  box.onkeydown = e => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const a = [i, ...$$('a', list)], k = a.indexOf(document.activeElement); a[(k + (e.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length].focus(); };
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.open ? box.close() : open(); } });
}
let was = '';
function render(first) {
  clear(); const [, name = '', a, b, c] = location.hash.split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  ({ '': home, path: () => path(a), plans: () => plans(a), lesson: () => lessonPage(a, b, c), lab: () => lab(a), race: racePage, tasks, exam: () => exam(a), play: () => play(a, b), ref: () => reference(a), me: () => progress(a, b), project: () => project(a, b), sheet: () => sheet(a) }[name] || missing)();
  const nav = { lesson: 'path', plans: 'path', project: 'path', sheet: 'path', race: 'lab', play: 'lab', ref: 'exam' }[name] || name; $$('.top nav a').forEach(x => x.getAttribute('href') === '#/' + nav ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  root.dataset.page = name || 'home'; const h = $('h1', app), brand = t('خطوة', 'Khatwa'); document.title = name && h ? `${h.textContent} | ${brand}` : t('خطوة | تعلّم البرمجة والخوارزميات', 'Khatwa | Learn programming and algorithms');
  $('#unsaved').hidden = !store.saveFailed; const s = store.streak(); $('.me b').textContent = s || ''; $('.me').classList.toggle('on', !!store.today()); wake(app);
  const place = name + (name === 'lesson' || name === 'project' ? '/' + a : ''); if (first !== true) { if (!(name === 'path' && a)) scrollTo(0, 0); if (h && place !== was) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } was = place;
}
function route() {
  if (!document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return render();
  const v = document.startViewTransition(() => render()); for (const p of [v.ready, v.finished]) p.catch(() => {});
}

look(() => render(true));
$('#lang').onclick = () => setLang(EN ? 'ar' : 'en');
try { await loadContent(); search(); account.start(() => { if (/^#\/(path|me)?(\/|$)|^$/.test(location.hash)) render(true); }); addEventListener('hashchange', route); render(true); root.dataset.ready = '1'; try { sessionStorage.removeItem('khatwa-retry'); } catch { } }
catch (e) { console.error(e); page(head(t('تعذر تحميل الدروس', 'The lessons could not load'), t('إذا فتحت الملف مباشرة فلن يعمل. شغّل start.bat من مجلد المشروع. وإذا كنت على الإنترنت فحدّث الصفحة.', 'Opening the file directly does not work. Run start.bat in the project folder. If you are online, refresh the page.'))); }
// بعد أن تهدأ الصفحة، حتى لا يزاحم التخزين أول فتح
if ('serviceWorker' in navigator) setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 1500);
