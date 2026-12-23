// الملعب: محرر حر بكل اللغات، مع مشاركة برابط.
import { $, $$, esc, editor, toast, copy } from '../util.js';
import { tracePy, warmUp } from '../run/py.js';
import { NATIVE, canRun } from '../run/native.js';
import { show, sizeNote } from '../run/any.js';
import { traceFrames } from '../viz/index.js';
import { player } from '../player.js';
import { crash } from '../practice.js';
import { own, page, head } from '../app.js';
import * as store from '../store.js';
import { t } from '../lang.js';
import { ui } from '../ui-icons.js';

const LANGS = { python: 'Python', js: 'JavaScript', java: 'Java', cpp: 'C++\u200e', c: 'C', sql: 'SQL', web: t('صفحة ويب', 'Web page') };
const SAMPLES = {
  python: [[t('جدول الضرب', 'Times table'), 'for i in range(1, 6):\n    row = [i * j for j in range(1, 6)]\n    print(row)'], [t('أعداد أولية', 'Prime numbers'), 'def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, int(n ** 0.5) + 1):\n        if n % d == 0:\n            return False\n    return True\n\nprint([n for n in range(50) if is_prime(n)])'], [t('عدّ الكلمات', 'Count words'), 'text = "to be or not to be"\ncount = {}\nfor word in text.split():\n    count[word] = count.get(word, 0) + 1\nfor word, n in sorted(count.items()):\n    print(word, "*" * n)'], [t('مثلث النجوم', 'Star triangle'), 'n = 5\nfor i in range(1, n + 1):\n    print(" " * (n - i) + "*" * (2 * i - 1))']],
  js: [[t('ترتيب كائنات', 'Sort objects'), 'const students = [\n  { name: "Sara", grade: 92 },\n  { name: "Omar", grade: 74 },\n  { name: "Lina", grade: 85 },\n];\nstudents.sort((a, b) => b.grade - a.grade);\nfor (const s of students) console.log(s.name, s.grade);'], [t('انتظار', 'Waiting'), 'const wait = ms => new Promise(done => setTimeout(done, ms));\nconsole.log("start");\nawait wait(300);\nconsole.log("after 300 ms");']],
  java: [[t('قائمة طلاب', 'A list of students'), 'import java.util.*;\n\npublic class Main {\n    record Student(String name, int grade) {}\n\n    public static void main(String[] args) {\n        List<Student> students = new ArrayList<>();\n        students.add(new Student("Sara", 92));\n        students.add(new Student("Omar", 74));\n        students.add(new Student("Lina", 85));\n        students.sort((a, b) -> b.grade() - a.grade());\n        for (Student s : students) {\n            System.out.println(s.name() + " " + s.grade());\n        }\n    }\n}'], [t('قراءة إدخال', 'Read input'), 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int sum = 0;\n        while (in.hasNextInt()) {\n            sum += in.nextInt();\n        }\n        System.out.println("Sum: " + sum);\n    }\n}']],
  cpp: [[t('عدّ الكلمات', 'Count words'), '#include <iostream>\n#include <map>\n#include <sstream>\n#include <string>\nusing namespace std;\n\nint main() {\n    stringstream text("to be or not to be");\n    map<string, int> count;\n    string word;\n    while (text >> word) {\n        count[word]++;\n    }\n    for (auto& [w, n] : count) {\n        cout << w << " " << n << "\\n";\n    }\n}'], [t('قراءة إدخال', 'Read input'), '#include <iostream>\nusing namespace std;\n\nint main() {\n    int x, sum = 0;\n    while (cin >> x) {\n        sum += x;\n    }\n    cout << "Sum: " << sum << endl;\n}']],
  c: [[t('مصفوفة ومؤشر', 'Array and pointer'), '#include <stdio.h>\n\nint main(void) {\n    int nums[] = {4, 9, 2, 7};\n    int max = nums[0];\n    for (int i = 1; i < 4; i++) {\n        if (nums[i] > max) max = nums[i];\n    }\n    printf("Max: %d\\n", max);\n    return 0;\n}'], [t('قراءة إدخال', 'Read input'), '#include <stdio.h>\n\nint main(void) {\n    int x, sum = 0;\n    while (scanf("%d", &x) == 1) {\n        sum += x;\n    }\n    printf("Sum: %d\\n", sum);\n    return 0;\n}']],
  sql: [[t('أعلى الطلاب', 'Top students'), 'SELECT name, grade\nFROM students\nORDER BY grade DESC\nLIMIT 3;'], [t('مجموع الطلبات', 'Order totals'), 'SELECT s.name, SUM(o.price) AS total\nFROM students s\nJOIN orders o ON o.student_id = s.id\nGROUP BY s.name\nORDER BY total DESC;']],
  web: [[t('بطاقة', 'Card'), '<style>\n  body { font-family: sans-serif; display: grid; place-items: center; height: 90vh; }\n  .card { padding: 24px 32px; border-radius: 16px; background: #0b7268; color: white; transition: transform .2s; }\n  .card:hover { transform: translateY(-8px); }\n</style>\n<div class="card">\n  <h1>Hello</h1>\n  <p>Edit me.</p>\n</div>']],
};
export async function play(lang, code) {
  const mem = store.state.play; let shared;
  if (lang && !LANGS[lang]) lang = '';
  if (code) { try { const d = await store.unpack(code); if (typeof d.c === 'string') shared = d.c.slice(0, 20000); } catch { toast(t('الرابط غير صالح.', 'This link is not valid.')); } }
  lang ||= mem.lang || 'python'; mem.lang = lang; store.save();
  page(`${head(t('الملعب', 'Playground'), t('اكتب أي كود وشغّله هنا. لا يخرج من متصفحك.', 'Write any code and run it here. It never leaves your browser.'), 'play')}
  ${shared !== undefined ? `<p class="note">${ui('share-2')}${t('هذا كود شاركه معك شخص. اقرأه قبل أن تشغّله.', 'Someone shared this code with you. Read it before you run it.')}</p>` : ''}
  <nav class="tabs">${Object.entries(LANGS).map(([k, n]) => `<a href="#/play/${k}" ${k === lang ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
  <div class="playground"><div><div class="ed"></div><div class="actions"><button type="button" class="main-btn run">${ui('play')}${t('شغّل', 'Run')}<kbd>Ctrl Enter</kbd></button>${lang === 'python' ? `<button type="button" class="trace">${ui('bug')}${t('تتبّع خطوة بخطوة', 'Step through it')}</button>` : ''}<button type="button" class="share">${ui('share-2')}${t('شارك', 'Share')}</button><label for="sm">${t('أمثلة', 'Examples')}<select id="sm"><option value="">${t('اختر مثالًا', 'Choose one')}</option>${SAMPLES[lang].map((s, i) => `<option value="${i}">${s[0]}</option>`).join('')}</select></label></div><p class="quiet size"></p>${lang === 'python' || NATIVE[lang] ? `<label class="stdin" for="pin">${t('الإدخال، كل قيمة في سطر', 'Input, one value per line')}<textarea id="pin" dir="ltr" rows="2"></textarea></label>` : ''}</div>
  <div class="result" aria-live="polite">${lang === 'web' ? '' : `<p class="empty">${t('الناتج يظهر هنا.', 'The output appears here.')}</p>`}</div></div><div id="steps"></div>`, 'play');
  const out = $('.result'), steps = $('#steps'); let busy = false, view, gone = false; own({ dispose() { gone = true; view?.dispose(); } });
  const guard = fn => async () => { if (busy) return; busy = true; try { await fn(); } catch (e) { put(crash(e)); } busy = false; };
  const put = h => { if (!gone) out.innerHTML = h; };
  const run = guard(async () => {
    view?.dispose(); view = null; steps.innerHTML = '';
    if (lang !== 'web') { $('.size').textContent = ''; await show(lang, ed.value, put, $('#pin')?.value); }
    else { put(`<iframe title="${t('معاينة الصفحة', 'Page preview')}" sandbox="allow-scripts"></iframe>`); $('iframe', out).srcdoc = ed.value; }
  });
  const ed = editor($('.ed'), { value: shared ?? mem[lang] ?? SAMPLES[lang][0][1], lang, label: t('الكود', 'Code'), onRun: run, onChange: v => { mem[lang] = v.slice(0, 20000); store.save(); } });
  sizeNote($('.size'), lang); if (NATIVE[lang] && !canRun(lang)) $('.run').disabled = true;
  $('.run').onclick = run; if (lang === 'web' && shared === undefined) run(); if (lang === 'python') warmUp().catch(() => {});
  $('.trace')?.addEventListener('click', guard(async () => { const src = ed.value, s = await tracePy(src, $('#pin').value); if (gone) return; out.innerHTML = `<p class="empty">${t('العرض في الأسفل.', 'The scene is below.')}</p>`; view?.dispose(); steps.innerHTML = '<div></div>'; view = player(steps.firstChild, { frames: traceFrames(s, src), code: src, lang: 'python' }); steps.scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
  $('#sm').onchange = e => { if (e.target.value !== '') { ed.value = SAMPLES[lang][+e.target.value][1]; e.target.value = ''; } };
  $('.share').onclick = async () => { const u = `${location.origin}${location.pathname}#/play/${lang}/${await store.pack({ c: ed.value })}`; toast(await copy(u) ? t('نُسخ الرابط. الكود كله داخل الرابط نفسه.', 'Link copied. The whole code is inside the link.') : u); };
}
