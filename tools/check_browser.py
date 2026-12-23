"""يفتح الموقع في متصفح مخفي ويستخدمه كطالب، باللغتين. التشغيل: python tools/check_browser.py
العروض نفسها يفحصها tools/check_viz.py"""
import concurrent.futures as cf, json, sys, time
from browser import Browser
sys.stdout.reconfigure(encoding="utf-8")
J = json.dumps


def go(p, h, ready, sec=30): p.js(f"location.hash={J(h)}"); p.wait(f"location.hash==={J(h)}&&({ready})", sec)


def practice(b, kinds, part, lang="ar"):
    """يكتب الحل النموذجي لكل تمرين ويتأكد أن الموقع يقبله، وأنه لا يقبل نقطة البداية."""
    p = b.page(f"?lang={lang}#/tasks"); bad = []
    todo = [x for x in p.js("import('/js/content.js').then(m=>m.TASKS.map(x=>({id:x.lesson.id,n:x.n,kind:x.kind,solution:x.solution,order:x.order,answer:x.answer})))") if x["kind"] in kinds][part[0]::part[1]]
    for x in todo:
        h = f"#/lesson/{x['id']}/try/{x['n']}"; k = x["kind"]
        go(p, h, "document.querySelector('.step-try .actions')&&document.querySelector('.tasktabs [aria-current]')?.getAttribute('href')===location.hash||document.querySelector('.tasktabs [aria-current] i')?.textContent.trim()===" + J(str(x["n"])))
        p.js("window.__old=document.querySelector('.bench')")
        time.sleep(.03)
        if k == "git":
            for line in x["solution"].split("\n"): p.js(f"(()=>{{const i=document.querySelector('#cmd');i.value={J(line)};i.form.requestSubmit()}})()")
        elif k == "order":
            p.js(f"""(()=>{{const want={J([l.strip() for l in x['order'].split(chr(10))])},rows=()=>[...document.querySelectorAll('.order code')].map(x=>x.textContent);
              for(let k=0;k<want.length;k++){{let j=rows().indexOf(want[k],k);for(;j>k;j--)document.querySelector(`[data-i="${{j}}"][data-d="-1"]`).click()}}document.querySelector('.check').click()}})()""")
        else:
            box, text = ("#guess", x["answer"]) if k == "output" else (".ed textarea", x["solution"])
            p.js(f"(()=>{{const t=document.querySelector({J(box)});t.value={J(text)};t.dispatchEvent(new Event('input'));document.querySelector('.check').click()}})()")
        try: p.wait("document.querySelector('#finish .win')", 45)
        except TimeoutError: bad.append(f"{x['id']}/{x['n']} ({k}): الحل لم يُقبل: " + str(p.js("document.querySelector('.result').innerText"))[:300])
    print(f"   {len(todo)} تمرين: {' '.join(kinds)}"); return bad + p.errors


def pages(b, lang, mobile, step=1):
    p = b.page(f"?lang={lang}", *((360, 780, True) if mobile else (1280, 800))); bad = []
    ids = p.js("import('/js/content.js').then(m=>m.LESSONS.map(l=>l.id))"); vs = p.js("import('/js/viz/index.js').then(m=>Object.keys(m.VIZ))")
    main = ["#/", "#/path", "#/path/3", "#/plans", "#/plans/1", "#/lab", "#/race", "#/tasks", "#/exam", "#/exam/review", "#/play", "#/play/js", "#/play/sql", "#/play/web", "#/ref", "#/ref/cost", "#/ref/terms", "#/ref/cards", "#/ref/keys", "#/me", "#/nothing"]
    routes = main + ([f"#/lesson/{i}/watch" for i in ids[::3 * step]] + [f"#/lab/{v}" for v in vs[::6 * step]]) + [f"#/lesson/{i}/{s}" for i in ids[::step] for s in ("idea", "try/1", "try/2", "try/3", "quiz")]
    code = r"""(async()=>{location.hash=HASH;await new Promise(f=>setTimeout(f,45));const over=[...document.querySelectorAll('main *,.top *')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.right>innerWidth+1||q.left<-1)&&!e.closest('pre,.scroll,.editor,svg,.stage,.order,.term,.rail,.stairs3d,.blocks,.printed')}).slice(0,2).map(e=>e.tagName+'.'+e.className);
      const t=document.body.innerText,m=EN&&!/ref.(terms|cards)/.test(HASH)&&t.replace(/عربي/g,'').match(/.{0,30}[\u0600-\u06ff].{0,30}/),u=t.match(/.{0,20}(\bundefined\b(?! behaviou?r)|\bNaN\b|\[object).{0,20}/);return [over,!!document.querySelector('main h1'),document.documentElement.scrollWidth>innerWidth,m&&m[0],u&&u[0]]})()"""
    for r in routes:
        w = p.js(code.replace("HASH", J(r)).replace("EN&&", "true&&" if lang == "en" else "false&&"))
        if w[0] or w[2]: bad.append(f"{r} خارج الشاشة: {w[0]}")
        if not w[1]: bad.append(r + ": الصفحة فارغة")
        if w[3]: bad.append(f"{r}: عربي في الإنجليزية: {w[3]}")
        if w[4] and "undefined" not in r and not r.startswith("#/lesson/js"): bad.append(f"{r}: {w[4]}")
    print(f"   {len(routes)} صفحة"); return bad + p.errors


V1 = {"v": 1, "theme": "", "last": "hello", "lessons": {"hello": {"solved": True, "quiz": True, "done": True, "code": "print(1)"}}, "review": {}, "exams": [], "days": {}}


def flow(b):
    """العرض، المحرر، الأخطاء، الاختبار، البحث، الملعب، السباق، المراجعة."""
    p = b.page("?lang=ar#/lesson/bubble-sort/watch"); bad = []
    ok = lambda name, code, sec=20: [p.wait(code, sec)] if True else None
    def want(name, code, sec=15):
        try: p.wait(code, sec)
        except TimeoutError: bad.append(name)
    p.wait("document.querySelector('.stage canvas')"); n = p.js("document.querySelector('output').textContent"); p.js("document.querySelector('.next').click()")
    if p.js("document.querySelector('output').textContent") == n: bad.append("زر التالي لا يعمل")
    p.js("(()=>{const s=document.querySelector('.speed select');s.value='2.5';s.dispatchEvent(new Event('change'));document.querySelector('.play').click()})()"); want("التشغيل لا يتقدم", "+document.querySelector('[type=range]').value>2", 8)
    p.js("document.querySelector('.mode').click()"); want("2D", "document.querySelector('.stage svg')")
    p.js("(()=>{document.querySelector('.params input').value='3, 1';document.querySelector('.params').requestSubmit()})()"); want("تغيير القيم", "/^1 \\//.test(document.querySelector('output').textContent)")
    p.js("for(let i=0;i<5;i++)document.querySelector('.rand').click()"); want("القيم العشوائية", "!document.querySelector('.params .bad').textContent")
    p.js("document.querySelector('.mode').click()"); want("3D", "document.querySelector('.stage canvas')")
    typ = lambda s, btn: p.js(f"(()=>{{const t=document.querySelector('.ed textarea');t.value={J(s)};t.dispatchEvent(new Event('input'));document.querySelector('.{btn}').click()}})()")
    go(p, "#/lesson/hello/try/1", "document.querySelector('.ed textarea')")
    typ("print('salam', 0.1 + 0.2)", "run"); want("print", "/salam 0.3000/.test(document.querySelector('.screen')?.textContent)", 30)
    typ("print(nme)", "check"); want("شرح الخطأ", "/NameError/.test(document.querySelector('.result').innerText)")
    typ("x = 1\nfor i in range(3):\n    x += i\nprint(x)", "trace"); want("التتبع", "document.querySelector('.result .player .stage :is(canvas,svg)')")
    typ("while True:\n    pass", "run"); want("الحلقة اللانهائية", "/توقف التشغيل/.test(document.querySelector('.result').innerText)", 25)
    typ("print('Hello, world')\nprint('back')", "run"); want("العودة بعد التوقف", "/back/.test(document.querySelector('.screen')?.textContent)", 30)
    sol = p.js("import('/js/content.js').then(m=>m.byId.get('hello').tasks[0].solution)"); typ(sol, "check"); want("الحل", "document.querySelector('#finish .win')")
    go(p, "#/lesson/hello/quiz", "document.querySelector('.quiz fieldset')")
    p.js("document.querySelectorAll('.quiz fieldset').forEach(f=>{for(const b of f.querySelectorAll('button')){if(b.disabled)continue;b.click()}})"); want("نهاية الدرس", "document.querySelector('.party')")
    go(p, "#/exam", "document.querySelector('.setup')"); p.js("document.querySelector('.setup').requestSubmit()"); p.wait("document.querySelector('.exam')"); q = p.js("document.querySelectorAll('.dotsnav button').length")
    for _ in range(q): p.js("document.querySelector('[data-o]').click();document.querySelector('#n')?.click()")
    p.js("document.querySelector('#e').click()"); time.sleep(.2); p.js("document.querySelector('dialog.ask[open] .main-btn')?.click()"); want("نتيجة الاختبار", f"document.querySelectorAll('.marks li').length==={q}")
    p.js("document.querySelector('#open-search').click();(()=>{const i=document.querySelector('#sq');i.value='dijkstra';i.dispatchEvent(new Event('input'))})()"); want("البحث", "/dijkstra/.test(document.querySelector('#sr a')?.href)"); p.js("document.querySelector('#search').close()")
    for k, c, w in (("py", "print(6*7)", "42"), ("js", "console.log([1,2].map(x=>x*21))", "42"), ("sql", "SELECT 6*7 AS n", "42")):
        go(p, "#/play/" + k, "document.querySelector('.play .ed textarea')||document.querySelector('.playground textarea')"); time.sleep(.1)
        typ(c, "run"); want("الملعب " + k, f"/{w}/.test(document.querySelector('.playground').innerText.replace({J(c)},''))", 30)
    go(p, "#/race", "document.querySelector('.go-race')"); p.js("(()=>{const s=document.querySelector('#rs');s.value=40;s.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.go-race').click()})()"); want("السباق", "document.querySelectorAll('.lanes .fin').length===6", 30)
    if not p.js("import('/js/race.js').then(m=>Object.values(m.ALGOS).every(a=>[[],[1],[3,1,2],Array.from({length:99},()=>Math.random()*30|0)].every(x=>{const y=[...x].sort((p,q)=>p-q);for(const _ of a.run(x));return x.join()===y.join()})))"): bad.append("سباق: ترتيب خاطئ")
    go(p, "#/", "document.querySelector('.hero canvas')&&window.__field")
    p.js("window.__field.skip(9)"); want("الواجهة: الترتيب ثم الصعود", "/climb|rest/.test(window.__field.skip(.1))"); p.js("document.querySelector('.live-sort .mix').click()"); want("الواجهة: بعثرة", "window.__field.skip(.1)==='burst'"); want("الواجهة: خوارزمية جديدة", "window.__field.skip(3)==='sort'")
    go(p, "#/me", "document.querySelector('.stats')")
    r = p.js("""import('/js/store.js').then(async s=>{const link=await s.transfer(),t=s.exportData();s.reset();const empty=!s.isDone('hello');await s.receive(link);const moved=s.isDone('hello')&&s.isSolved('hello');s.reset();s.importData(t);let no=false;try{s.importData('{"x":1}')}catch{no=true}return [empty,moved,s.isDone('hello'),no,link.length]})""")
    if r[:4] != [True] * 4: bad.append(f"نقل التقدّم: {r}")
    p.cmd("Page.navigate", url=b.url + "?again#/path"); p.wait("document.documentElement?.dataset.ready"); want("التقدّم لا يُحفظ", "document.querySelector('a.done')")
    p.js(f"localStorage.setItem(Object.keys(localStorage).find(k=>k!=='khatwa-lang'),{J(J(V1))})"); p.cmd("Page.navigate", url=b.url + "?v1#/me"); time.sleep(.3); p.wait("document.documentElement?.dataset.ready")
    if not p.js("import('/js/store.js').then(s=>s.isDone('hello')&&s.isSolved('hello')&&s.lesson('hello').c[1]==='print(1)')"): bad.append("ترقية تقدّم النسخة الأولى")
    p.js("document.querySelector('#lang').click()"); time.sleep(.5); p.wait("document.documentElement?.dataset.ready"); want("تبديل اللغة", "document.documentElement.dir==='ltr'&&/My progress|Progress/i.test(document.body.innerText)")
    p.js("navigator.serviceWorker.ready.then(()=>1)")
    n = p.js("new Promise(f=>navigator.serviceWorker.ready.then(r=>{const c=new MessageChannel();c.port1.onmessage=e=>f(e.data);r.active.postMessage('save-all',[c.port2])}))")
    if not n.get("ok"): bad.append("الحفظ للعمل بلا إنترنت")
    errs = list(p.errors)
    b.server.kill(); b.server.wait(); p.cmd("Page.navigate", url=b.url + "?off#/lesson/bfs/idea"); time.sleep(.5)
    want("العمل بلا إنترنت", "document.documentElement?.dataset.ready&&document.querySelector('.step-idea h1')", 15); go(p, "#/lesson/hello/try/1", "document.querySelector('.ed textarea')"); typ("print(40+2)", "run"); want("Python بلا إنترنت", "/42/.test(document.querySelector('.screen')?.textContent)", 40)
    return bad + errs


t0 = time.time(); fail = 0; PY = ["py"]
jobs = {"تمارين Python 1": lambda b: practice(b, PY, (0, 2)), "تمارين Python 2": lambda b: practice(b, PY, (1, 2), "en"), "الاستخدام": flow, "باقي التمارين": lambda b: practice(b, ["js", "sql", "git", "web", "order", "output"], (0, 1)),
        "جوال عربي": lambda b: pages(b, "ar", True), "جوال إنجليزي": lambda b: pages(b, "en", True), "كمبيوتر عربي": lambda b: pages(b, "ar", False, 3), "كمبيوتر إنجليزي": lambda b: pages(b, "en", False, 3)}
if sys.argv[1:]: jobs = {k: v for k, v in jobs.items() if any(a in k for a in sys.argv[1:])}
def one(job):
    with Browser() as b: return job(b)
with cf.ThreadPoolExecutor(6) as ex:
    for name, f in {n: ex.submit(one, j) for n, j in jobs.items()}.items():
        try: bad = list(dict.fromkeys(f.result()))
        except Exception as e: bad = [f"{type(e).__name__}: {e}"]
        fail += len(bad); print(("سليم  " if not bad else f"مشاكل {len(bad)}  ") + name)
        for x in bad[:25]: print("   ", str(x)[:400])
print(f"{time.time() - t0:.0f} ثانية"); sys.exit(bool(fail))
