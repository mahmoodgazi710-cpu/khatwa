// المنهج كاملًا بلغة الواجهة. الملف يولّده tools/build.py.
import { VIZ } from './viz/index.js';
import { LANG, t } from './lang.js';

export const LEVELS = ['', t('سهل', 'Easy'), t('متوسط', 'Medium'), t('متقدم', 'Hard')];
export const KINDS = { py: 'Python', sql: 'SQL', git: 'Git', web: t('ويب', 'Web'), js: 'JavaScript', code: 'Java · C++\u200e · C', order: t('ترتيب أسطر', 'Order the lines'), output: t('توقّع الناتج', 'Predict the output') };
export const STAGES = [], LESSONS = [], TASKS = [], PROJECTS = [];
export const byId = new Map();

export async function loadContent() {
  // شبكات الجوال تقطع الطلب أحيانًا، فنعيد المحاولة قبل أن نظهر خطأ
  let data; for (let n = 0; !data; n++) try { const r = await fetch(`content/${LANG}.json`); if (!r.ok) throw Error('content'); data = await r.json(); } catch (e) { if (n > 2) throw e; await new Promise(f => setTimeout(f, 400 * (n + 1))); }
  data.stages.forEach((s, n) => STAGES.push({ ...s, n: n + 1, i: n, icon: ['hello', 'classes', 'bst', 'bubble-sort', 'js-start', 'git-branches'][n] }));
  data.lessons.forEach((l, i) => {
    l.i = i; l.st = STAGES[l.stage];
    l.quiz = l.quiz.map((q, n) => ({ id: l.id + ':' + n, lesson: l, q: q.q, options: q.o, right: q.r, why: q.w }));
    l.tasks.forEach((k, n) => { Object.assign(k, { n: n + 1, lesson: l, kind: k.kind || 'py', lang: k.lang || l.lang }); TASKS.push(k); });
    LESSONS.push(l); byId.set(l.id, l);
  });
  data.projects.forEach(p => { p.st = STAGES[p.stage]; p.steps.forEach((k, n) => Object.assign(k, { n: n + 1, lesson: p, level: 1 })); PROJECTS.push(p); });
  // كل عرض مرتبط بدرس، ويأخذ كوده منه إذا لم يكن له كود خاص
  for (const l of LESSONS) if (l.viz && VIZ[l.viz]) VIZ[l.viz].lesson ||= l.id;
  for (const [id, v] of Object.entries(VIZ)) { const l = byId.get(v.lesson); if (!l) { delete VIZ[id]; continue; } v.code ||= l.code; v.lang = l.lang; }
}
export const stageLessons = i => LESSONS.filter(l => l.stage === i);
export const unitLessons = (i, u) => LESSONS.filter(l => l.stage === i && l.unit === u);
