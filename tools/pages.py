"""صفحة ثابتة لكل درس بكل لغة، حتى تجدها محركات البحث: site/learn وsite/en/learn، ومعها sitemap.xml.
التشغيل: python tools/pages.py   (يعمل بعد tools/build.py، ويشغّله GitHub وحده عند النشر)"""
import datetime, html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent; SITE = ROOT / "site"; HOME = "https://mahmoodgazi710-cpu.github.io/khatwa/"
E = lambda s: html.escape(s, quote=True)
T = {"ar": dict(brand="خطوة", home="الصفحة الرئيسية", all="كل الدروس", watch="انتبه", short="الخلاصة", code="الكود", use="أين يُستخدم هذا؟", ask="اسأل نفسك", open="افتح الدرس التفاعلي", why="شاهد الفكرة تتحرك خطوة خطوة، وحُلّ {n} تمارين تُفحص فورًا. مجانًا وبلا تسجيل.", prev="السابق", next="التالي", other="Read this lesson in English", title="دروس البرمجة والخوارزميات", about="{n} درسًا في البرمجة وهياكل البيانات والخوارزميات واللغات، بالترتيب من الصفر. مجانًا.", tail="شرح بالعربي مع كود"),
     "en": dict(brand="Khatwa", home="Home", all="All lessons", watch="Watch out", short="In short", code="The code", use="Where is this used?", ask="Ask yourself", open="Open the interactive lesson", why="Watch the idea move step by step, and solve {n} exercises that are checked instantly. Free, no sign-up.", prev="Previous", next="Next", other="اقرأ هذا الدرس بالعربية", title="Programming and algorithms lessons", about="{n} lessons on programming, data structures, algorithms and languages, in order from zero. Free.", tail="explained with code")}
LANGS = {"python": "Python", "js": "JavaScript", "java": "Java", "cpp": "C++", "c": "C", "sql": "SQL", "web": "HTML", "git": "Git"}


def inline(s):
    keep = []
    s = re.sub(r"`([^`]+)`", lambda m: keep.append(m[1]) or f"\x01{len(keep) - 1}\x01", s).replace(r"\*", "\x02")
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", E(s)).replace("\x02", "*")
    return re.sub(r"\x01(\d+)\x01", lambda m: f'<code dir="ltr">{E(keep[int(m[1])])}</code>', s)


def prose(src):
    out, items = [], []
    for line in src.split("\n") + [""]:
        if line.startswith("- "): items.append(f"<li>{inline(line[2:])}</li>"); continue
        if items: out.append(f"<ul>{''.join(items)}</ul>"); items = []
        if line.strip(): out.append(f"<p>{inline(line)}</p>")
    return "".join(out)


plain = lambda s: re.sub(r"\s+", " ", re.sub(r"[`*\\]", "", s)).strip()
path = lambda lang, i="": ("en/" if lang == "en" else "") + "learn/" + (i + "/" if i else "")


def shell(lang, i, title, about, body, data):
    t = T[lang]; up = "../" * path(lang, i).count("/"); other = "en" if lang == "ar" else "ar"
    return f"""<!DOCTYPE html>
<html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)} | {t['brand']}</title>
<meta name="description" content="{E(about)}">
<link rel="canonical" href="{HOME}{path(lang, i)}">
<link rel="alternate" hreflang="ar" href="{HOME}{path('ar', i)}"><link rel="alternate" hreflang="en" href="{HOME}{path('en', i)}"><link rel="alternate" hreflang="x-default" href="{HOME}{path('ar', i)}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(about)}"><meta property="og:type" content="article"><meta property="og:url" content="{HOME}{path(lang, i)}"><meta property="og:image" content="{HOME}og.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b5f5a"><link rel="icon" href="{up}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="{up}css/style.css">
<script>try{{const m=JSON.parse(localStorage.getItem('khatwa-v1')||'{{}}');document.documentElement.dataset.theme=m.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}}catch{{}}</script>
<script type="application/ld+json">{json.dumps(data, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="{up}?lang={lang}#/"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 30V22H11V14H20V6H30V30Z" fill="currentColor"/><circle cx="25" cy="3" r="3" fill="var(--c-active)"/></svg><span>{t['brand']}</span></a><nav class="plainnav"><a href="{up}{path(lang)}">{t['all']}</a></nav><a class="button" lang="{other}" href="{up}{path(other, i)}">{'English' if lang == 'ar' else 'عربي'}</a></div></header>
<main><div class="wrap lessonwrap">{body}</div></main>
</body>
</html>
"""


def lesson(lang, d, l, prev, next):
    t = T[lang]; up = "../" * path(lang, l["id"]).count("/"); st = d["stages"][l["stage"]]; url = f"{up}?lang={lang}#/lesson/{l['id']}"; about = f"{plain(l['goal'])} {plain(l['points'][0])}."[:300].replace("..", ".")
    title = f"{plain(l['title'])}: {t['tail']}" + (f" {LANGS[l['lang']]}" if l["lang"] in LANGS and LANGS[l["lang"]].lower() not in l["title"].lower() else "")
    side = lambda x, w: f'<a href="../{x["id"]}/">{w}: {E(x["title"])}</a>' if x else "<span></span>"
    body = f"""<article class="lesson step-idea c-{st['tone']}"><nav class="crumb"><a href="{up}{path(lang)}">{t['all']}</a><span>{E(st['title'])}</span></nav><h1>{E(l['title'])}</h1><p class="goal">{inline(l['goal'])}</p>
<div class="read"><div class="prose">{prose(l['idea'])}</div>
<div class="note win"><p>{t['why'].format(n=len(l['tasks']))}</p><p><a class="go" href="{url}">{t['open']}</a></p></div>
<section class="recap"><h2>{t['code']}</h2><pre class="code" dir="ltr"><code>{E(l['code'])}</code></pre></section>
<aside class="note tip"><b>{t['watch']}</b>{prose(l['tip'])}</aside>
<section class="recap"><h2>{t['short']}</h2><ul>{''.join(f'<li>{inline(p)}</li>' for p in l['points'])}</ul></section>
<section class="recap"><h2>{t['use']}</h2><p>{inline(l['use'])}</p></section>
<section class="recap folds"><h2>{t['ask']}</h2>{''.join(f'<details class="ex"><summary><span>{inline(q["q"])}</span></summary><div><p><strong>{inline(q["o"][q["r"]])}</strong></p><p>{inline(q["w"])}</p></div></details>' for q in l['quiz'][:4])}</section></div>
<footer class="after"><nav>{side(prev, t['prev'])}{side(next, t['next'])}</nav></footer></article>"""
    data = {"@context": "https://schema.org", "@type": "LearningResource", "name": l["title"], "description": about, "inLanguage": lang, "isAccessibleForFree": True, "learningResourceType": "Lesson", "timeRequired": f"PT{l['min']}M", "url": HOME + path(lang, l["id"]), "isPartOf": {"@type": "Course", "name": f"{t['brand']}: {t['title']}", "url": HOME + path(lang)}}
    return shell(lang, l["id"], title, about, body, data)


def index(lang, d):
    t = T[lang]; about = t["about"].format(n=len(d["lessons"])); body = f'<article class="lesson step-try"><h1>{t["title"]}</h1><p class="goal">{about}</p>'
    for s, st in enumerate(d["stages"]):
        body += f'<section class="unit"><h2>{E(st["title"])}</h2><ol class="rows">' + "".join(f'<li><a href="{l["id"]}/"><span><b>{E(l["title"])}</b><small>{inline(l["goal"])}</small></span></a></li>' for l in d["lessons"] if l["stage"] == s) + "</ol></section>"
    data = {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": n, "url": HOME + path(lang, l["id"]), "name": l["title"]} for n, l in enumerate(d["lessons"], 1)]}
    return shell(lang, "", t["title"], about, body + "</article>", data)


def main():
    sys.stdout.reconfigure(encoding="utf-8"); n, rows = 0, []
    D = {k: json.loads((SITE / f"content/{k}.json").read_text("utf-8")) for k in ("ar", "en")}
    def put(p, s): nonlocal n; f = SITE / p / "index.html"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(s, "utf-8", newline="\n"); n += 1
    for lang, d in D.items():
        L = d["lessons"]; put(path(lang), index(lang, d))
        for k, l in enumerate(L): put(path(lang, l["id"]), lesson(lang, d, l, L[k - 1] if k else None, L[k + 1] if k + 1 < len(L) else None))
    day = datetime.date.today().isoformat(); alt = lambda i: "".join(f'<xhtml:link rel="alternate" hreflang="{k}" href="{HOME}{path(k, i)}"/>' for k in ("ar", "en"))
    rows = [f"<url><loc>{HOME}</loc><lastmod>{day}</lastmod></url>"] + [f"<url><loc>{HOME}{path(k, i)}</loc><lastmod>{day}</lastmod>{alt(i)}</url>" for i in [""] + [l["id"] for l in D["ar"]["lessons"]] for k in ("ar", "en")]
    (SITE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(rows) + "\n</urlset>\n", "utf-8", newline="\n")
    print(n, "صفحة ثابتة، و", len(rows), "رابطًا في sitemap.xml")


if __name__ == "__main__": main()
