import { t } from '../lang.js';
let ready;
function load() {
  return ready ||= (async () => {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/sqljs/sql-wasm.js'; s.onload = ok; s.onerror = () => no(Error('sql')); document.head.append(s); });
    const [SQL, seed] = await Promise.all([window.initSqlJs({ locateFile: f => 'vendor/sqljs/' + f }), fetch('content/school.sql').then(r => r.text())]);
    return { SQL, seed };
  })().catch(e => { ready = null; throw e; });
}
/** ينفّذ على نسخة جديدة من القاعدة كل مرة، فلا يستطيع الطالب إفسادها. */
export async function runSql(code) {
  const { SQL, seed } = await load(); const db = new SQL.Database();
  try { db.run(seed); const r = db.exec(code); const last = r.at(-1); return { cols: last?.columns || [], rows: last?.values || [] }; }
  catch (e) { return { error: e.message }; } finally { db.close(); }
}
export async function checkSql(code, solution, verify) {
  if (verify) { // تمارين التعديل: ننفّذ كل حل على نسخة جديدة، ثم نقارن حالة الجداول
    const seen = await runSql(code); if (seen.error) return { got: seen, ok: false };
    const [got, want] = [await runSql(`${code};\n${verify}`), await runSql(`${solution};\n${verify}`)];
    const ok = !got.error && JSON.stringify(got.rows) === JSON.stringify(want.rows);
    return { got: got.error ? seen : got, ok, why: ok ? '' : t('حالة الجدول بعد أوامرك ليست المطلوبة. انظر إلى الصفوف في الأسفل.', 'The table is not in the required state after your commands. Look at the rows below.') };
  }
  const [got, want] = [await runSql(code), await runSql(solution)];
  if (got.error) return { got, ok: false };
  let why = '';
  if (got.cols.length !== want.cols.length) why = t(`المطلوب ${want.cols.length} أعمدة، وعندك ${got.cols.length}.`, `Expected ${want.cols.length} columns, you have ${got.cols.length}.`);
  else if (want.cols.some((c, i) => c.toLowerCase() !== got.cols[i].toLowerCase())) why = t(`أسماء الأعمدة المطلوبة: ${want.cols.join('، ')}.`, `Expected column names: ${want.cols.join(', ')}.`);
  else if (got.rows.length !== want.rows.length) why = t(`المطلوب ${want.rows.length} صفوف، وعندك ${got.rows.length}. راجع الشرط.`, `Expected ${want.rows.length} rows, you have ${got.rows.length}. Check your condition.`);
  else if (JSON.stringify(got.rows) !== JSON.stringify(want.rows)) why = t('عدد الصفوف صحيح، لكن القيم أو الترتيب مختلف.', 'Right number of rows, but the values or their order differ.');
  return { got, ok: !why, why };
}
