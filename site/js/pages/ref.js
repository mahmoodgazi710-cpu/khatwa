import { $, $$, esc, codeBlock } from '../util.js';
import { byId } from '../content.js';
import { COMPARE, COST, TERMS } from '../reference.js';
import { page, head, fold } from '../app.js';
import { EN, t } from '../lang.js';
import { ui } from '../ui-icons.js';
import { icon } from '../icons.js';

export function reference(tab = 'languages') {
  const tabs = [['languages', t('مقارنة اللغات', 'Compare languages')], ['cost', t('سرعة الخوارزميات', 'Algorithm speed')], ['terms', t('المصطلحات', 'Glossary')], ['cards', t('بطاقات', 'Flashcards')], ['keys', t('اختصارات', 'Shortcuts')]]; if (!tabs.some(x => x[0] === tab)) tab = 'languages';
  page(`${head(t('المرجع', 'Reference'), '', 'dicts')}<nav class="tabs">${tabs.map(([k, n]) => `<a href="#/ref/${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div id="body"></div>`);
  const b = $('#body');
  ({
    languages() {
      const L = [['Java', 'java'], ['C++', 'cpp'], ['JavaScript', 'js'], ['C', 'c']];
      b.innerHTML = `<div class="pick" role="group"><span>${t('قارن Python مع', 'Compare Python with')}</span>${L.map(([n], i) => `<button type="button" data-l="${i}" aria-pressed="${!i}"><bdi>${n}</bdi></button>`).join('')}</div><div id="cmp"></div>`;
      const draw = i => { $('#cmp').innerHTML = COMPARE.map(r => `<section class="cmp"><h2>${r[0]}</h2><div><span>Python</span>${codeBlock(r[1], 'python')}</div><div><span><bdi>${L[i][0]}</bdi></span>${codeBlock(r[i + 2], L[i][1])}</div></section>`).join(''); };
      $('.pick').onclick = e => { const x = e.target.closest('button'); if (!x) return; $$('.pick button').forEach(y => y.setAttribute('aria-pressed', y === x)); draw(+x.dataset.l); }; draw(0);
    },
    cost() {
      const cls = c => /²|³|V × E|n × m/.test(c) ? 'hi' : /log|V \+ E|O\(n|O\(d/.test(c) && !/^O\(log/.test(c) && c !== 'O(log n)' ? 'mid' : 'lo';
      b.innerHTML = `<div class="scroll"><table class="cost"><thead><tr><th>${t('الخوارزمية', 'Algorithm')}</th><th>${t('المتوسط', 'Average')}</th><th>${t('أسوأ حالة', 'Worst case')}</th><th>${t('الذاكرة', 'Memory')}</th><th>${t('متى؟', 'When?')}</th></tr></thead><tbody>${COST.map(r => `<tr><th><a href="#/lesson/${r[1]}">${icon(r[1])}${r[0]}</a></th>${r.slice(2, 5).map((c, i) => `<td><code dir="ltr" class="${i < 2 ? cls(c) : ''}">${c}</code></td>`).join('')}<td>${r[5]}</td></tr>`).join('')}</tbody></table></div><p class="quiet">${t('n حجم البيانات، وV عدد العقد، وE عدد الحواف، وm طول الكلمة، وb عدد القيم الممكنة للخانة (10 في العشري). في الهياكل: الذاكرة هي حجم الهيكل نفسه، وN في Trie مجموع حروف الكلمات.', 'n is the data size, V the nodes, E the edges, m the word length, b the possible values of a digit (10 in decimal). For structures, memory is the size of the structure itself, and N in a trie is the total number of letters.')}</p>`;
    },
    terms() {
      b.innerHTML = `<label class="find" for="gq">${t('ابحث بالعربي أو الإنجليزي', 'Search in English or Arabic')}<input id="gq" type="search"></label><dl class="terms"></dl>`;
      const draw = q => { $('.terms').innerHTML = TERMS.filter(x => fold(x.join(' ')).includes(fold(q))).map(x => `<div><dt>${EN ? x[0] : x[1]} <span lang="${EN ? 'ar' : 'en'}" dir="auto">${EN ? x[1] : x[0]}</span></dt><dd>${EN ? x[3] : x[2]}</dd></div>`).join('') || `<p class="quiet">${t('لا يوجد مصطلح مطابق.', 'No matching term.')}</p>`; }; $('#gq').oninput = e => draw(e.target.value.trim()); draw('');
    },
    cards() {
      const deck = [...TERMS].sort(() => Math.random() - 0.5); let i = 0, know = 0;
      const draw = () => {
        if (i >= deck.length) { b.innerHTML = `<div class="deck"><h2>${t(`عرفت ${know} من ${deck.length}`, `You knew ${know} of ${deck.length}`)}</h2><button type="button" class="main-btn" id="re">${ui('rotate-ccw')}${t('مرة أخرى', 'Again')}</button></div>`; $('#re').onclick = () => reference('cards'); return; }
        const x = deck[i]; b.innerHTML = `<div class="deck"><p class="quiet">${i + 1} / ${deck.length}</p><button type="button" class="flip-card" aria-live="polite"><span class="front"><b>${EN ? x[0] : x[1]}</b><small dir="auto">${EN ? x[1] : x[0]}</small></span><span class="rear">${EN ? x[3] : x[2]}</span></button><div class="actions"><button type="button" data-k="0">${ui('x')}${t('لم أعرفه', 'I did not know it')}</button><button type="button" data-k="1" class="main-btn">${ui('check')}${t('عرفته', 'I knew it')}</button></div></div>`;
        $('.flip-card').onclick = e => e.currentTarget.classList.toggle('turned'); $('.deck .actions').onclick = e => { const k = e.target.closest('button'); if (!k) return; know += +k.dataset.k; if (k.dataset.k === '0' && deck.length < TERMS.length * 1.5) deck.push(x); i++; draw(); };
      }; draw();
    },
    keys() { b.innerHTML = `<table class="keys"><tbody>${[['Ctrl K', t('بحث في كل الموقع', 'Search the whole site')], ['Ctrl Enter', t('افحص الكود أو شغّله', 'Check or run your code')], ['← →', t('خطوة للأمام أو للخلف في العرض', 'Step forward or back in a scene')], ['1 2 3', t('اختر جوابًا في الاختبار', 'Choose an answer in an exam')], ['Tab', t('إزاحة داخل المحرر', 'Indent in the editor')], ['Esc, Tab', t('اخرج من المحرر بلوحة المفاتيح', 'Leave the editor with the keyboard')]].map(([k, s]) => `<tr><th>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ')}</th><td>${s}</td></tr>`).join('')}</tbody></table>`; },
  })[tab]();
}
