# كتابة المحتوى / Authoring guide

Site "خطوة / Khatwa": teaches programming in Arabic (default) and English. Everything the student reads exists in both languages.

## Voice
- **Arabic:** one simple standard style (light MSA), short sentences, speak to one student ("اكتب", "لاحظ"). No dialect, no hype, no emoji, no em dashes. English technical term in brackets at first mention. Read `content/ar/4.txt` for the tone.
- **English:** plain, warm, direct. Written natively, not word-for-word. No hype, no emoji, no em dashes.
- Explain *why*, with one concrete everyday comparison. Every fact must be correct: complexity, language rules, outputs.
- Code uses English identifiers and strings, 4 spaces, no Arabic, comments only if essential (English).

## Inline markup (idea, tip, task, hint, quiz)
`` `code` ``, `**bold**`, lines starting `- ` are list items, `\*` is a literal star. Each line is a paragraph.

## 1. Lessons: `content/ar/*.txt` and `content/en/*.txt`
Arabic file holds everything; the English file holds only the translated parts (same id, code is inherited).
```
=== id | العنوان | minutes | level(1-3)          (English file: === id | Title)
goal: one sentence, what the student will be able to do (both files)
viz: viz-id            (Arabic file only. Omit only for plain Python code: then a real execution trace is shown)
kind: py | sql | git | web | order | js | output   (Arabic only, default py)
lang: python | java | cpp | c | web | sql | git | js   (Arabic only)
--- idea
--- code          (Arabic file only)
--- tip           common mistake or practical advice
--- task          the lesson's exercise
--- starter / tests / solution / order / checks / show / answer    (Arabic only, see kinds)
--- hint          (both; not for order)
--- quiz          (both, same number and order of questions and options)
? question
+ right answer      exactly one, position varies between questions
- wrong
- wrong
! why (one sentence)
```
2 or 3 questions in the lesson; idea about 90-150 words.

## 2. Extra exercises: `content/exercises/*.txt` (bilingual, shared code)
Every lesson needs `/2` and `/3` (exercise 1 is in the lesson). `/2` is a step up from exercise 1, `/3` is a real challenge. They must practise the lesson's idea and differ clearly from each other and from exercise 1.
```
=== bubble-sort/2 | 2 | عدد المقارنات | Count the comparisons
kind: py
--- ar
--- en
--- hint-ar
--- hint-en
--- starter
--- tests
--- solution
```
## Exercise kinds
- **py**: `starter`, `tests`, `solution`. Function is always `solve(...)` unless the task is about a class. 4 or more tests incl. edge cases. Each test line: `solve([3, 1]) => [1, 3]` (Python expressions both sides, types must match), or `out => line1|line2` (whole program's output), or `in 4|5 => 20` (stdin lines => output). Starter runs but must fail; use `...` where the student writes. Standard library only, no input-heavy performance.
- **js**: same, JavaScript. `solve(3) => 9`, compared by JSON; tests may use `await`: `await solve(2) => 4`. `out => a|b` compares console.log lines.
- **sql**: `starter`, `solution` (one SELECT on `site/content/school.sql`). For INSERT/UPDATE/CREATE exercises add header `verify: SELECT ... ORDER BY ...`: both solutions run on a fresh copy, then the verify query's rows are compared.
- **output**: `show` (code, any `lang:` header) and `answer` (exact printed output, one line per line). The student predicts the output. No hint needed. Python answers are verified by the build; for Java/C/C++/JS work it out twice.
- **code**: a complete Java, C++ or C program (`lang` comes from the lesson). `starter`, `tests`, `solution`. Tests are only `in 4|5 => 20` or `out => a|b`: input lines, then the exact printed lines. Java reads with `Scanner`. C++ has no exceptions here. Checked by `tools/check_browser.py`.
- **order**: `order` = the correct lines; the student gets them shuffled. 6-10 lines, only one sensible order. No hint. Needs `lang:`.
- **git**: `check:` header = mode name in `site/js/run/git.js`, `solution` = commands.
- **web**: `starter`, `solution` = full HTML; `checks` lines `description :: JS expression that is true`, run in order in the page. In exercises write the description as `عربي ¦ English`.

## 3. Extras: `content/extras/*.txt` (bilingual, one block for every lesson)
```
=== bubble-sort
use: أين يُستخدم هذا فعلًا، جملة واحدة محددة ¦ Where this is really used, one specific sentence
* خلاصة 1 ¦ Takeaway 1
* خلاصة 2 ¦ Takeaway 2
* خلاصة 3 ¦ Takeaway 3
? سؤال ¦ Question
+ ...
- ...
- ...
! ... ¦ ...
```
Separator is ` ¦ ` (space, U+00A6, space). Text that is only code/numbers can be written once without it. Exactly 3 takeaways, at least 3 questions that are new (not in the lesson) and test understanding: predict output, choose a structure, find the bug. Right answer position must vary; wrong answers plausible and similar in length.

## Stage projects: `content/projects/*.txt`
One per stage, 4 or 5 steps. First block: `=== p-id | stage | العنوان | Title` with `kind:` (py, js or web), `lang:`, `about: عربي ¦ English`. Then one block per step: `=== p-id/1 | عنوان | Title` with `ar`, `en`, `hint-ar`, `hint-en`, `tests`, `solution`, and `add` (what the student gets).
Each step's code is put **after** the student's code from the previous step, so every step must add only new top-level functions or classes. For `web`, `solution` is the whole page and there is no `add`; step 1 has a `starter`.

## 4. Visualisations: `site/js/viz/*.js`
Read `scene.js`, then a few entries of `arrays.js` and `graphs.js` as models. A viz: `{ title: t('ar','en'), group: 'sort', lesson: 'id', code?: '...', params: [{key,label:t(..),type:'nums'|'num'|'text'|'bool'|'node',def,max?}], *make(values) { yield frame } }` with `import { t } from '../lang.js'`.
Groups: search sort tech struct tree graph dp concept data. `code` defaults to the lesson's code.
Frame: `{ items, links?, at: 'substring of the code line now running' (or 'text~2' for the 2nd match), vars?: 'i = 2 · j = 3', say: t(`...`, `...`) }`.
- Items from `item(id,x,y,{w,h,d,label,sub,cap,tone,z})`, `ball(...)`, `text(...)`, `link(a,b,{tone,label,arrow})`. y is up. Keep ids stable between frames: the same id glides to its new place, which is the animation. Values that move must be the same item.
- `tone` has one meaning everywhere: idle, active (current), compare (comparing/warning), done (finished), pivot (special/waiting), dim (excluded).
- `say` explains *why* this step happens, one or two short sentences. Labels inside the drawing are short, and also `t()` when they are words.
- 8-40 frames with the default values, about 6-9 elements, scene roughly between 6×3.5 and 14×8 units (wider than tall). Labels must not overlap links or each other. Any allowed parameter value must work.

## Checks (run only on your own parts; others are working in this folder at the same time)
```
python tools/build.py id1 id2            lessons by id (content, exercises, extras)
python tools/build.py --part exercises/dsa.txt
python tools/check_viz.py id1 id2 --shot C:/path/out.png     then look at the image
```
