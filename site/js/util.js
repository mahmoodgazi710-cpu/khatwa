export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const inline = s => {
  const codes = [];
  return esc(s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0001' + (codes.length - 1) + '\u0001'; }).replace(/\\\*/g, '\u0002'))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\u0002/g, '*')
    .replace(/\u0001(\d+)\u0001/g, (_, i) => `<code dir="ltr">${esc(codes[i])}</code>`);
};
/** نص الدروس: فقرة لكل سطر، و"- " لعنصر قائمة. */
export function md(src) {
  let out = '', list = false;
  for (const line of src.split('\n')) {
    if (!line.trim()) continue;
    if (line.startsWith('- ')) { if (!list) out += '<ul>'; list = true; out += `<li>${inline(line.slice(2))}</li>`; }
    else { if (list) out += '</ul>'; list = false; out += `<p>${inline(line)}</p>`; }
  }
  return out + (list ? '</ul>' : '');
}
export const mdInline = inline;

const WORDS = {
  python: 'def class return if elif else for while in not and or is import from as with try except finally raise break continue pass lambda yield True False None self',
  java: 'public private static void int String class return if else for while new this extends implements interface final default abstract super import package char throw throws try catch true false null boolean double',
  cpp: 'include int void return if else for while std const auto new delete nullptr true false',
  sql: 'SELECT FROM WHERE ORDER BY GROUP HAVING JOIN LEFT ON AS DESC ASC LIMIT AND OR NOT NULL IS COUNT SUM AVG MIN MAX INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE PRIMARY KEY FOREIGN REFERENCES UNIQUE DEFAULT INTEGER TEXT REAL BEGIN COMMIT ROLLBACK DISTINCT LIKE IN BETWEEN OFFSET CASE WHEN THEN ELSE END',
  git: 'git init add commit log status switch merge branch push pull fetch clone remote',
  c: 'include int char float double void return if else for while struct sizeof const NULL malloc free printf',
  js: 'let const var function return if else for while of in new class extends async await true false null undefined this try catch throw typeof',
  web: 'let const function return if else document h1 p button style script body',
};
/** تلوين بسيط للكود. يرجع HTML آمنًا. */
export function paint(code, lang = 'python') {
  const words = new Set((WORDS[lang] || '').split(' ')), up = lang === 'sql';
  const note = lang === 'python' || lang === 'git' ? '#[^\\n]*' : lang === 'c' || lang === 'cpp' ? '//[^\\n]*' : lang === 'sql' ? '--[^\\n]*' : '//[^\\n]*';
  const re = new RegExp(`(${note})|("(?:[^"\\\\\\n]|\\\\.)*"?|'(?:[^'\\\\\\n]|\\\\.)*'?)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_]\\w*)`, 'g');
  let out = '', at = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(at, m.index)); at = m.index + m[0].length;
    const kind = m[1] ? 'n' : m[2] ? 's' : m[3] ? 'd' : words.has(up ? m[4].toUpperCase() : m[4]) ? 'k' : code[at] === '(' ? 'f' : '';
    out += kind ? `<i class="${kind}">${esc(m[0])}</i>` : esc(m[0]);
  }
  return out + esc(code.slice(at));
}
export const codeBlock = (code, lang) => `<pre class="code" dir="ltr" tabindex="0"><code>${paint(code, lang)}</code></pre>`;

/** محرر صغير: textarea شفافة فوق كود ملوّن. */
export function editor(host, { value, lang, label, onRun, onChange }) {
  host.classList.add('editor'); host.dir = 'ltr'; const uid = 'ed-' + Math.random().toString(36).slice(2, 7);
  host.innerHTML = `<pre aria-hidden="true"></pre><textarea id="${uid}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${esc(label)}"></textarea>`;
  const pre = $('pre', host), ta = $('textarea', host);
  const draw = () => { pre.innerHTML = paint(ta.value, lang) + '\n'; ta.style.height = 'auto'; ta.style.height = Math.max(150, ta.scrollHeight + 4) + 'px'; };
  const insert = (a, b, s) => { ta.setSelectionRange(a, b); if (!document.execCommand('insertText', false, s)) ta.setRangeText(s, a, b, 'end'); ta.dispatchEvent(new Event('input')); };
  let leave = false;
  ta.addEventListener('input', () => { draw(); onChange?.(ta.value); });
  ta.addEventListener('scroll', () => { pre.scrollLeft = ta.scrollLeft; });
  ta.addEventListener('keydown', e => {
    const { selectionStart: a, selectionEnd: b, value: v } = ta, from = v.lastIndexOf('\n', a - 1) + 1;
    if (e.key === 'Escape') { leave = true; return; } // Esc ثم Tab يخرج من المحرر
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); }
    else if (e.key === 'Tab' && !leave) {
      e.preventDefault();
      if (a !== b && v.slice(a, b).includes('\n') || e.shiftKey) {
        const block = v.slice(from, b), next = block.split('\n').map(l => e.shiftKey ? l.replace(/^ {1,4}/, '') : '    ' + l).join('\n');
        insert(from, b, next); ta.setSelectionRange(from, from + next.length);
      } else insert(a, b, '    ');
    } else if (e.key === 'Enter') { e.preventDefault(); const row = v.slice(from, a), pad = row.match(/^ */)[0]; insert(a, b, '\n' + pad + (/[:{]\s*$/.test(row) ? '    ' : '')); }
    else if (e.key === 'Backspace' && a === b && a > from && /^ +$/.test(v.slice(from, a)) && (a - from) % 4 === 0) { e.preventDefault(); insert(a - 4, a, ''); }
    if (e.key !== 'Shift') leave = false;
  });
  ta.value = value; requestAnimationFrame(draw);
  return { get value() { return ta.value; }, set value(v) { ta.value = v; draw(); onChange?.(v); }, focus: () => ta.focus() };
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** رسالة قصيرة أسفل الشاشة. */
export function toast(msg) { let el = $('#toast'); if (!el) { el = document.createElement('p'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); } el.textContent = msg; el.classList.add('on'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('on'), 3200); }
/** سؤال نعم/لا داخل الصفحة. */
export function ask(msg, yes, no) {
  return new Promise(ok => {
    const d = document.createElement('dialog'); d.className = 'ask'; d.innerHTML = `<p>${esc(msg)}</p><form method="dialog" class="actions"><button value="y" class="main-btn">${esc(yes)}</button><button value="n">${esc(no)}</button></form>`;
    document.body.append(d); d.onclose = () => { d.remove(); ok(d.returnValue === 'y'); }; d.showModal();
  });
}
export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
/** تصغير شجرة مكعبات تنفجر من عنصر: احتفال قصير. */
export function burst(el, n = 26) {
  if (reduced() || !el) return; const b = el.getBoundingClientRect(), box = document.createElement('div'); box.className = 'burst'; box.style.cssText = `left:${b.left + b.width / 2}px;top:${b.top + b.height / 2}px`;
  const tones = ['idle', 'active', 'compare', 'done', 'pivot', 'teal'];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 90 + Math.random() * 190, s = 7 + Math.random() * 11; box.insertAdjacentHTML('beforeend', `<i style="--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 90}px;--r:${Math.random() * 540 - 270}deg;width:${s}px;height:${s}px;background:var(--c-${tones[i % 6]})"></i>`); }
  document.body.append(box); setTimeout(() => box.remove(), 1500);
}
