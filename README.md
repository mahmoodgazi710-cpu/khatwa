<img src="site/icon-192.png" width="72" height="72" alt="">

# خطوة | Khatwa

موقع لتعلّم البرمجة وهياكل البيانات والخوارزميات بالعربي والإنجليزي: 79 درسًا في 6 مراحل، ومشروع في نهاية كل مرحلة، و243 تمرينًا تُفحص داخل المتصفح، و521 سؤالًا، و64 عرضًا تفاعليًا بالـ 3D. يشغّل Python وJavaScript وJava وC++ وC وSQL بلا خادم.

A free site for learning programming, data structures and algorithms, in Arabic and English.

## التشغيل

انقر مرتين على `start.bat`، أو نفّذ `python serve.py`. لا يعمل بفتح `index.html` مباشرة لأن المتصفح يمنع ذلك. لا يحتاج إلى إنترنت ولا تثبيت غير Python.

## النشر

كل `git push` إلى `main` ينشر مجلد `site` على GitHub Pages من خلال `.github/workflows/pages.yml`. لربط دومين خاص: Settings ثم Pages ثم Custom domain.

## الملفات

- `PROMPT.md`: البرومبت الذي بُني عليه الموقع.
- `content/plan.json`: ترتيب المراحل والوحدات والدروس.
- `content/ar` و`content/en`: نص الدروس. `content/exercises`: التمارين الإضافية. `content/extras`: الأسئلة والخلاصات. الصيغة مشروحة في `content/AUTHORING.md`.
- `site/js/field.js`: واجهة الصفحة الرئيسية، الأعمدة التي ترتّب نفسها.
- `content/projects`: مشاريع المراحل.
- `site/js/viz`: العروض. كل عرض دالة تعطي إطارات، ويرسمها 2D أو 3D.
- `site/js/run`: تشغيل كل اللغات ومحاكي Git. مترجمات Java وC++ وC في `site/vendor` تنزل عند أول تشغيل فقط، ويجهّزها `tools/compilers.py`.
- `site/learn` و`site/en` و`site/sitemap.xml`: صفحات ثابتة لمحركات البحث، يولّدها `tools/pages.py` ولا تُحفظ في Git.
- `site/config.js` و`server`: الحسابات والبلاغات. متوقفة حتى تُفعَّل بالخطوات في `server/README.md`.

لا تعدّل `site/content/*.json` باليد، فأداة البناء تكتبها.

## الظهور في Google

افتح [Search Console](https://search.google.com/search-console)، وأضف الموقع بنوع URL prefix، ثم أرسل `sitemap.xml` من قسم Sitemaps. الظهور يأخذ أيامًا إلى أسابيع.

## الفحص بعد أي تعديل

```
python tools/build.py          # يفحص المحتوى ويشغّل الحلول، ثم يكتب ملفات site/content
python tools/pages.py          # الصفحات الثابتة
python tools/check_viz.py      # كل العروض باللغتين وبقيم صعبة
python tools/check_browser.py  # كل الصفحات والتمارين في متصفح مخفي (Chrome أو Edge)
```
