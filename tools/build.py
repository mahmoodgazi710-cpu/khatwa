"""يفحص كل المحتوى ويجمعه في site/content/{ar,en}.json.

python tools/build.py                 كل شيء
python tools/build.py trie heap-sort  دروس معيّنة فقط (فحص بدون كتابة)
python tools/build.py --part exercises/dsa.txt   ملف واحد (فحص بدون كتابة)
"""
import concurrent.futures, contextlib, faulthandler, io, json, os, pathlib, re, sqlite3, sys, tempfile

sys.stdout.reconfigure(encoding="utf-8")
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE, SRC = ROOT / "site", ROOT / "content"
sys.path.insert(0, str(SITE / "js/run"))
from tracer import trace

ARABIC = re.compile("[\u0600-\u06ff]")
QUIZ_SPLIT = " ¦ "

def blocks(path):
    """=== رأس، ثم key: value، ثم أقسام --- name."""
    out, cur, sec = [], None, None
    for line in path.read_text("utf-8").replace("\r", "").split("\n"):
        if line.startswith("=== "):
            cur = {"head": [x.strip() for x in line[4:].split("|")], "file": f"{path.parent.name}/{path.name}"}; sec = None; out.append(cur)
        elif line.startswith("--- "): sec = line[4:].strip(); cur[sec] = []
        elif cur is not None:
            if sec: cur[sec].append(line)
            elif ":" in line and not line.startswith(("?", "+", "-", "!", "*")): k, v = line.split(":", 1); cur[k.strip()] = v.strip()
            elif line.strip(): cur.setdefault("body", []).append(line)
    for b in out:
        for k, v in b.items():
            if isinstance(v, list) and k != "head": b[k] = "\n".join(v).strip("\n")
    return out

def questions(text):
    res = []
    for q in ("\n" + text).split("\n? ")[1:]:
        rows = [r for r in q.split("\n") if r.strip()]; opts = [r for r in rows[1:] if r[:2] in ("+ ", "- ")]
        res.append({"q": rows[0], "o": [r[2:] for r in opts], "r": next((i for i, r in enumerate(opts) if r[0] == "+"), -1), "n": sum(r[0] == "+" for r in opts), "w": next((r[2:] for r in rows if r.startswith("! ")), "")})
    return res

def split(s, lang):
    parts = s.split(QUIZ_SPLIT)
    return parts[0 if lang == "ar" else -1].strip()

class TooLong(BaseException):  # حتى لا يلتقطها except Exception
    pass

def run_tests(code, tests, max_lines=0):
    """يرجع الفحوص الفاشلة. max_lines يوقف حلقات كود البداية التي لا تنتهي."""
    if max_lines:
        left_lines = [max_lines]
        def guard(frame, event, arg):
            left_lines[0] -= 1
            if left_lines[0] < 0: raise TooLong
            return guard
        sys.settrace(guard)
        try: return run_tests(code, tests)
        except TooLong: return ["لا ينتهي"]
        finally: sys.settrace(None)
    bad, env = [], None
    for t in tests.split("\n"):
        left, _, want = t.partition(" => ")
        try:
            if left == "out" or left.startswith("in "):
                feed = iter([] if left == "out" else left[3:].split("|")); out = io.StringIO()
                with contextlib.redirect_stdout(out): exec(compile(code, "x", "exec"), {"__name__": "__main__", "input": lambda p="": next(feed)})
                got, want = out.getvalue().rstrip("\n"), want.replace("|", "\n")
            else:
                if env is None:
                    env = {"__name__": "__main__"}
                    with contextlib.redirect_stdout(io.StringIO()): exec(compile(code, "x", "exec"), env)
                got, want = eval(left, env), eval(want)
            if got != want or type(got) is not type(want): bad.append(f"{t}   وصل {got!r}")
        except Exception as e: bad.append(f"{t}   {type(e).__name__}: {e}")
    return bad

def sql(code, verify=None):
    db = sqlite3.connect(":memory:"); db.executescript((SITE / "content/school.sql").read_text("utf-8"))
    if verify: db.executescript(code); return db.execute(verify).fetchall()
    return db.execute(code).fetchall()

def check_task(name, x):
    """يفحص تمرينًا واحدًا (تمرين الدرس أو تمرينًا إضافيًا)."""
    bad, kind = [], x.get("kind", "py")
    if kind not in ("py", "sql", "git", "web", "order", "js", "output", "code"): return [f"نوع غير معروف {kind}"]
    need = {"py": ("starter", "tests", "solution"), "js": ("starter", "tests", "solution"), "code": ("starter", "tests", "solution"), "sql": ("starter", "solution"), "git": ("check", "solution"), "web": ("starter", "checks", "solution"), "order": ("order",), "output": ("show", "answer")}[kind]
    miss = [k for k in need if not x.get(k)]
    if miss: return [f"ناقص {miss}"]
    if kind == "py":
        bad += ["الحل فشل: " + b for b in run_tests(x["solution"], x["tests"])]
        if not run_tests(x["starter"], x["tests"], 200_000): bad.append("كود البداية ينجح دون حل")
    if kind in ("js", "code") and any(" => " not in t for t in x["tests"].split("\n")): bad.append("سطر فحص بلا =>")
    if kind == "sql":
        v = x.get("verify")
        try:
            good = sql(x["solution"], v)
            if not good: bad.append("الحل لا يرجع صفوفًا")
            try:
                if sql(x["starter"], v) == good: bad.append("كود البداية ينجح دون حل")
            except sqlite3.Error: pass
        except sqlite3.Error as e: bad.append(f"SQL: {e}")
    if kind == "output" and x.get("lang", "python") == "python":
        out = io.StringIO()
        with contextlib.redirect_stdout(out): exec(compile(x["show"], "x", "exec"), {"__name__": "__main__"})
        if out.getvalue().rstrip() != x["answer"].rstrip(): bad.append(f"الناتج الحقيقي {out.getvalue()!r}")
    return bad

def check(job):
    name, kind, x = job
    faulthandler.dump_traceback_later(25, exit=True); os.chdir(tempfile.mkdtemp()); steps = None; bad = []
    try:
        bad = check_task(name, x)
        if kind == "lesson" and x.get("lang", "python") == "python" and x.get("kind", "py") == "py":
            compile(x["code"], name, "exec")
            if "viz" not in x:
                steps = trace(x["code"], x.get("stdin", "").replace("|", "\n"))
                if steps[-1]["error"]: bad.append("المثال فشل: " + steps[-1]["error"])
    except Exception as e: bad.append(f"{type(e).__name__}: {e}")
    faulthandler.cancel_dump_traceback_later()
    return name, bad, steps

def load():
    """يقرأ كل المصادر ويرجع (دروس، تمارين، إضافات، مشاكل الشكل)."""
    bad = []; ar, en, ex, extra = {}, {}, {}, {}
    for f in sorted((SRC / "ar").glob("*.txt")):
        for b in blocks(f):
            if len(b["head"]) != 4: bad.append(f"{b['file']} {b['head'][0]}: الرأس يحتاج 4 أجزاء"); continue
            ar[b["head"][0]] = b
    for f in sorted((SRC / "en").glob("*.txt")):
        for b in blocks(f): en[b["head"][0]] = b
    for f in sorted((SRC / "exercises").glob("*.txt")):
        for b in blocks(f): ex[b["head"][0]] = b
    for f in sorted((SRC / "extras").glob("*.txt")):
        for b in blocks(f): extra[b["head"][0]] = b
    for i, l in ar.items():
        for k in ("goal", "idea", "code", "tip", "task", "quiz"):
            if not l.get(k): bad.append(f"{i}: ناقص {k}")
        if l.get("kind", "py") != "order" and not l.get("hint"): bad.append(f"{i}: ناقص hint")
        e = en.get(i)
        if not e: bad.append(f"{i}: لا توجد نسخة إنجليزية"); continue
        for k in ("goal", "idea", "tip", "task", "quiz") + (("hint",) if l.get("hint") else ()) + (("checks",) if l.get("checks") else ()):
            if not e.get(k): bad.append(f"en {i}: ناقص {k}")
        a, b = questions(l.get("quiz", "")), questions(e.get("quiz", ""))
        if [(len(q["o"]), q["r"]) for q in a] != [(len(q["o"]), q["r"]) for q in b]: bad.append(f"en {i}: الأسئلة لا تطابق العربية بالعدد أو مكان الجواب")
        for k, v in e.items():
            if k != "file" and ARABIC.search(" ".join(v) if isinstance(v, list) else v): bad.append(f"en {i}: عربي في {k}")
        for k in ("code", "starter", "solution", "order"):
            if ARABIC.search(l.get(k, "")) and k not in e: bad.append(f"en {i}: {k} فيه عربي ويحتاج نسخة")
        for q in a + b:
            if q["n"] != 1 or not q["w"] or len(q["o"]) < 3: bad.append(f"{i}: سؤال غير صالح: {q['q']}")
    for i, x in ex.items():
        if len(x["head"]) != 4 or not re.fullmatch(r"[a-z0-9-]+/\d", i): bad.append(f"{x['file']} {i}: الرأس = id/n | level | عنوان | Title"); continue
        for k in ("ar", "en") + (() if x.get("kind") in ("order", "output") else ("hint-ar", "hint-en")):
            if not x.get(k): bad.append(f"{i}: ناقص {k}")
        if ARABIC.search(x.get("en", "") + x.get("hint-en", "") + x["head"][3]): bad.append(f"{i}: عربي في النص الإنجليزي")
        if any(ARABIC.search(x.get(k, "")) for k in ("starter", "tests", "solution", "order", "show")): bad.append(f"{i}: الكود مشترك، فلا يكتب فيه عربي")
    for i, x in extra.items():
        body = x.get("body", "")
        if QUIZ_SPLIT not in x.get("use", ""): bad.append(f"extras {i}: ناقص use: عربي ¦ English")
        pts = [r for r in body.split("\n") if r.startswith("* ")]
        if len(pts) != 3 or any(QUIZ_SPLIT not in p for p in pts): bad.append(f"extras {i}: يحتاج 3 نقاط * عربي ¦ English")
        qs = questions(body)
        if len(qs) < 3: bad.append(f"extras {i}: {len(qs)} أسئلة، نحتاج 3")
        for q in qs:
            if q["n"] != 1 or not q["w"] or len(q["o"]) < 3: bad.append(f"extras {i}: سؤال غير صالح: {q['q']}")
            for s in [q["q"], q["w"]] + q["o"]:
                if ARABIC.search(s) and (s.count(QUIZ_SPLIT) != 1 or ARABIC.search(split(s, "en"))): bad.append(f"extras {i}: يحتاج عربي ¦ English: {s}")
    return ar, en, ex, extra, bad

def projects():
    """مشروع لكل مرحلة. كود كل خطوة = حل الخطوات السابقة + ما تضيفه الخطوة، إلا الويب فكل خطوة صفحة كاملة."""
    out, bad = [], []
    for f in sorted((SRC / "projects").glob("*.txt")):
        for b in blocks(f):
            i = b["head"][0]
            if "/" not in i:
                out.append({"id": i, "stage": int(b["head"][1]) - 1, "title": b["head"][2:4], "about": b["about"], "kind": b["kind"], "lang": b.get("lang", "python"), "steps": []}); continue
            p = out[-1]; prev = p["steps"][-1]["solution"] if p["steps"] else ""; web = p["kind"] == "web"; join = lambda s: f"{prev}\n\n\n{s}" if prev else s
            miss = [k for k in ("ar", "en", "hint-ar", "hint-en", "solution", "checks" if web else "tests") if not b.get(k)]
            if miss or i != f"{p['id']}/{len(p['steps']) + 1}": bad.append(f"{i}: ناقص {miss} أو رقم الخطوة خاطئ"); continue
            step = {"kind": p["kind"], "lang": p["lang"], "title": b["head"][1:3], "ar": b["ar"], "en": b["en"], "hint": [b["hint-ar"], b["hint-en"]], "add": b.get("add", ""), "starter": b.get("starter", prev) if web else join(b.get("add", "")), "solution": b["solution"] if web else join(b["solution"]), **({"checks": b["checks"]} if web else {"tests": b["tests"]})}
            if ARABIC.search(b["en"] + b["hint-en"] + b["head"][2] + step["starter"] + step["solution"]): bad.append(f"{i}: عربي في النص الإنجليزي أو الكود")
            p["steps"].append(step)
    return sorted(out, key=lambda p: p["stage"]), bad

def steady(x, key=""):
    """علامتا ++ تقفزان إلى الجهة الأخرى داخل النص العربي. علامة اتجاه غير مرئية بعدهما تثبّتهما، خارج الكود فقط."""
    if isinstance(x, dict): return {k: steady(v, k) for k, v in x.items()}
    if isinstance(x, list): return [steady(v, key) for v in x]
    if not isinstance(x, str) or key in ("code", "starter", "tests", "solution", "order", "checks", "check", "verify", "show", "answer", "add", "id", "lang", "kind"): return x
    return "".join(p if n % 2 else p.replace("C++", "C++\u200e") for n, p in enumerate(re.split(r"(`[^`]*`)", x)))

def bundle(lang, plan, ar, en, ex, extra, traces, pro):
    lessons, k = [], 0 if lang == "ar" else 1
    for s, st in enumerate(plan):
        for u, un in enumerate(st["units"]):
            for i in un["lessons"]:
                l, e = ar[i], en.get(i, {}); g = {**l, **{k: v for k, v in e.items() if k not in ("head", "file")}} if lang == "en" else l
                x = extra.get(i, {}); body = x.get("body", "")
                qs = [{"q": q["q"], "o": q["o"], "r": q["r"], "w": q["w"]} for q in questions(g["quiz"])]
                qs += [{"q": split(q["q"], lang), "o": [split(o, lang) for o in q["o"]], "r": q["r"], "w": split(q["w"], lang)} for q in questions(body)]
                keep = ("kind", "lang", "starter", "tests", "solution", "order", "checks", "check", "verify", "show", "answer")
                tasks = [{"level": int(l["head"][3]), "title": "", "task": g["task"], "hint": g.get("hint", ""), **{q: g[q] for q in keep if q in g}}]
                for n in range(2, 7):
                    t = ex.get(f"{i}/{n}")
                    if t: tasks.append({"level": int(t["head"][1]), "title": t["head"][2 if lang == "ar" else 3], "task": t[lang], "hint": t.get("hint-" + lang, ""), "lang": l.get("lang", "python"), **{q: t[q] for q in keep if q in t}})
                lessons.append({"id": i, "stage": s, "unit": u, "title": (e if lang == "en" else l)["head"][1] if lang == "ar" or e else l["head"][1], "min": int(l["head"][2]), "level": int(l["head"][3]), "goal": g["goal"], "viz": l.get("viz"), "lang": l.get("lang", "python"), "idea": g["idea"], "code": g["code"], "tip": g["tip"], "use": split(x["use"], lang) if x.get("use") else "", "points": [split(r[2:], lang) for r in body.split("\n") if r.startswith("* ")], "tasks": tasks, "quiz": qs, **({"trace": traces[i]} if i in traces else {})})
    return {"stages": [{"id": st["id"], "tone": st["tone"], "title": st[lang][0], "about": st[lang][1], "units": [un[lang] for un in st["units"]]} for st in plan], "lessons": lessons, "projects": [{"id": p["id"], "stage": p["stage"], "title": p["title"][k], "about": split(p["about"], lang), "steps": [{**{q: s[q] for q in ("kind", "lang", "starter", "solution", "tests", "checks") if q in s}, "add": s["add"], "title": s["title"][k], "task": s[lang], "hint": s["hint"][k]} for s in p["steps"]]} for p in pro]}

if __name__ == "__main__":
    args = sys.argv[1:]; part = args[1] if args[:1] == ["--part"] else None; only = set() if part else set(args)
    plan = json.loads((SRC / "plan.json").read_text("utf-8")); ar, en, ex, extra, bad = load(); pro, more = projects(); bad += more
    mine = lambda i, b: (not part or b["file"] == part) and (not only or i.split("/")[0] in only)
    jobs = [(i, "lesson", l) for i, l in ar.items() if mine(i, l)] + [(i, "exercise", x) for i, x in ex.items() if mine(i, x)]
    if not part and not only: jobs += [(f"{p['id']}/{n}", "exercise", s) for p in pro for n, s in enumerate(p["steps"], 1)]
    with concurrent.futures.ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool: done = list(pool.map(check, jobs, timeout=150, chunksize=4))
    bad += [f"{n}: {b}" for n, bs, _ in done for b in bs]
    if part or only:
        ids = {i for i, b in [*ar.items(), *en.items(), *ex.items(), *extra.items()] if mine(i, b)}
        bad = [b for b in bad if any(re.search(rf"(^|\s){re.escape(i)}(:|\s)", b) for i in ids)]
        print(len(ids), "عنصر"); print("\n".join(bad) or "سليم"); sys.exit(bool(bad))
    want = [i for s in plan for u in s["units"] for i in u["lessons"]]
    bad += [f"{i}: في الخطة بلا درس" for i in want if i not in ar] + [f"{i}: درس خارج الخطة" for i in ar if i not in want]
    bad += [f"{i}: بلا إضافات (extras)" for i in want if i not in extra] + [f"{i}: أقل من 3 تمارين" for i in want if f"{i}/3" not in ex]
    for i in [i for i in want if i not in ar]:
        for s in plan:
            for u in s["units"]: u["lessons"] = [x for x in u["lessons"] if x != i]
    traces = {n: s for n, _, s in done if s}
    for lang in ("ar", "en"): (SITE / f"content/{lang}.json").write_text(json.dumps((steady if lang == "ar" else lambda x: x)({**bundle(lang, plan, ar, en, ex, extra, traces, pro)}), ensure_ascii=False, separators=(",", ":")), "utf-8")
    # تحميل مبكر لكل وحدات الصفحة الأولى، بدل أن يكتشفها المتصفح واحدة بعد الأخرى
    todo, seen = [SITE / "js/main.js"], []
    while todo:
        f = todo.pop(0)
        if f in seen: continue
        seen.append(f); todo += [(f.parent / m).resolve() for m in re.findall(r"^import [^;]*?from '(\.[^']+)'", f.read_text("utf-8"), re.M)]
    links = "".join(f'<link rel="modulepreload" href="{f.relative_to(SITE).as_posix()}">' for f in seen[1:])
    page = SITE / "index.html"; page.write_text(re.sub(r"<!--mods-->.*?<!--/mods-->", f"<!--mods-->{links}<!--/mods-->", page.read_text("utf-8"), flags=re.S), "utf-8", newline="\n")
    # قائمة ملفات الموقع لزر «احفظ للعمل بلا إنترنت»
    files = ["./"] + sorted(f.relative_to(SITE).as_posix() for f in SITE.rglob("*") if f.is_file() and f.name not in ("files.json", "sw.js", "index.html", "404.html", "og.png", "robots.txt", "sitemap.xml") and not f.name.startswith(".") and "__pycache__" not in f.parts and not {"clang", "java", "learn", "en"} & set(f.relative_to(SITE).parts))  # المترجمات كبيرة وتُحفظ عند أول تشغيل
    (SITE / "files.json").write_text(json.dumps(files), "utf-8")
    print(len(ar), "درس،", len(ar) + len(ex), "تمرين،", len(pro), "مشاريع،", sum(len(questions(l["quiz"])) for l in ar.values()) + sum(len(questions(x.get("body", ""))) for x in extra.values()), "سؤال")
    print("\n".join(bad[:60]) + (f"\n… و{len(bad) - 60}" if len(bad) > 60 else "") if bad else "كل المحتوى سليم"); sys.exit(bool(bad))
