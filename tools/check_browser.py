"""يفتح الموقع في متصفح مخفي ويستخدمه كطالب، باللغتين. التشغيل: python tools/check_browser.py
العروض نفسها يفحصها tools/check_viz.py"""
import concurrent.futures as cf, http.server, json, os, re, sys, threading, time, urllib.request
from browser import Browser
sys.stdout.reconfigure(encoding="utf-8")
J = json.dumps


def go(p, h, ready, sec=30): p.js(f"location.hash={J(h)}"); p.wait(f"location.hash==={J(h)}&&({ready})", sec)


def practice(b, kinds, part, lang="ar"):
    """يكتب الحل النموذجي لكل تمرين ويتأكد أن الموقع يقبله، وأنه لا يقبل نقطة البداية."""
    p = b.page(f"?lang={lang}#/tasks"); bad = []
    pro = kinds == ["project"]; src = "m.PROJECTS.flatMap(p=>p.steps)" if pro else "m.TASKS"
    todo = [x for x in p.js(f"import('/js/content.js').then(m=>{src}.map(x=>({{id:x.lesson.id,n:x.n,kind:x.kind,lang:x.lang,solution:x.solution,order:x.order,answer:x.answer}})))") if pro or (x["lang"] if x["kind"] == "code" else x["kind"]) in kinds][part[0]::part[1]]
    for x in todo:
        h = f"#/project/{x['id']}/{x['n']}" if pro else f"#/lesson/{x['id']}/try/{x['n']}"; k = x["kind"]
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
    main = ["#/", "#/path", "#/path/3", "#/plans", "#/plans/1", "#/lab", "#/race", "#/tasks", "#/exam", "#/exam/review", "#/play", "#/play/js", "#/play/sql", "#/play/web", "#/ref", "#/ref/cost", "#/ref/terms", "#/ref/cards", "#/ref/keys", "#/me", "#/nothing", "#/play/java", "#/play/cpp", "#/sheet/1", "#/sheet/5"] + [f"#/project/{i}" for i in p.js("import('/js/content.js').then(m=>m.PROJECTS.map(x=>x.id))")]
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


class Cloud(http.server.BaseHTTPRequestHandler):
    """خادم حسابات تجريبي يرد مثل Supabase، بما يكفي لفحص الموقع. قواعد server/schema.sql نفسها لا يفحصها."""
    protocol_version = "HTTP/1.1"; users, rows, reports = {}, {}, []
    def log_message(self, *a): pass
    def out(self, code, body=None):
        raw = b"" if body is None else J(body).encode(); self.send_response(code)
        for k, v in {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*, authorization, apikey, content-type, prefer", "Access-Control-Allow-Methods": "*", "Content-Length": str(len(raw)), "Content-Type": "application/json"}.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(raw)
    def do_OPTIONS(self): self.out(204)
    def me(self): return next((u for u in self.users if self.headers.get("Authorization") == "Bearer t-" + u), None)
    def do_GET(self): u = self.me(); self.out(200, [{"data": self.rows[u]}] if u in self.rows else []) if u else self.out(401, {"message": "no"})
    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or "{}"); p = self.path; ok = lambda u: self.out(200, {"access_token": "t-" + u, "refresh_token": "r-" + u, "expires_in": 3600, "user": {"email": u}})
        if "signup" in p:
            if b["email"] in self.users: return self.out(422, {"error_code": "user_already_exists", "msg": "x"})
            self.users[b["email"]] = b["password"]; return ok(b["email"])
        if "grant_type=password" in p: return ok(b["email"]) if self.users.get(b["email"]) == b["password"] else self.out(400, {"error_code": "invalid_credentials", "msg": "x"})
        if "refresh_token" in p: return ok(b["refresh_token"][2:]) if b["refresh_token"][2:] in self.users else self.out(400, {"msg": "x"})
        if "logout" in p: return self.out(204)
        if p.endswith("/reports"): self.reports.append(b); return self.out(201)
        u = self.me()
        if not u: return self.out(401, {"message": "no"})
        if "delete_me" in p: self.users.pop(u); self.rows.pop(u, None); return self.out(204)
        self.rows[u] = b["data"]; self.out(201)


def accounts(b):
    """جهازان بحساب واحد: دمج، ومسح، وخروج، وحذف. ثم إرسال بلاغ."""
    bad = []; srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Cloud); srv.handle_error = lambda *a: None; threading.Thread(target=srv.serve_forever, daemon=True).start()
    hook = f"globalThis.KHATWA_CLOUD={{url:'http://127.0.0.1:{srv.server_address[1]}',key:'k'}}"
    def want(p, name, code, sec=10):
        try: p.wait(code, sec)
        except TimeoutError: bad.append(name)
    def device(br):
        p = br.page("?lang=ar#/nothing"); p.cmd("Page.addScriptToEvaluateOnNewDocument", source=hook); p.cmd("Page.navigate", url=br.url + "?x#/me"); time.sleep(.3); p.wait("document.documentElement?.dataset.ready&&document.querySelector('#acc-form')"); return p
    def sign(p, how, pw="secret-123"): p.js(f"(()=>{{const f=document.querySelector('#acc-form');f.email.value='a@b.co';f.pass.value={J(pw)};f.requestSubmit(f.querySelector('[value={how}]'))}})()")
    learn = lambda p, i, code: p.js(f"import('/js/store.js').then(s=>{{const l=s.lesson({J(i)});l.done=true;l.t[1]=1;l.c[1]={J(code)};l.m=Date.now();s.save()}})")
    has = lambda i: f"JSON.parse(localStorage.getItem('khatwa-v1')).lessons[{J(i)}]?.done"
    with Browser() as b2:
        one, two = device(b), device(b2)
        learn(one, "hello", "print(1)"); sign(one, "new"); want(one, "حساب جديد", "document.querySelector('#acc-out')"); want(one, "رفع التقدّم", "1", 1)
        if "hello" not in Cloud.rows.get("a@b.co", {}).get("lessons", {}): bad.append("التقدّم لم يصل إلى الخادم")
        learn(two, "variables", "x = 2"); sign(two, "in", "wrong-pass"); want(two, "كلمة سر خاطئة", "/غير صحيحة/.test(document.querySelector('#acc-msg').textContent)")
        sign(two, "in"); want(two, "دخول من جهاز ثانٍ", "document.querySelector('#acc-out')"); want(two, "الدمج: درس الجهاز الأول", has("hello")); want(two, "الدمج: درس الجهاز الثاني", has("variables"))
        one.js("import('/js/account.js').then(a=>a.sync())"); want(one, "الدمج يرجع إلى الأول", has("variables"))
        time.sleep(.02); learn(two, "hello", "print(2)"); two.js("import('/js/account.js').then(a=>a.sync())"); one.js("import('/js/account.js').then(a=>a.sync())"); want(one, "الكود الأحدث يفوز", "JSON.parse(localStorage.getItem('khatwa-v1')).lessons.hello.c[1]==='print(2)'")
        one.js("import('/js/store.js').then(s=>{s.reset();return import('/js/account.js')}).then(a=>a.sync())"); two.js("import('/js/account.js').then(a=>a.sync())"); want(two, "المسح يصل إلى كل الأجهزة", "!" + has("hello") + "&&!" + has("variables"))
        learn(two, "lists", "[]"); two.js("document.querySelector('#acc-out').click()"); want(two, "الخروج", "document.querySelector('#acc-form')&&!" + has("lists"))
        one.js("import('/js/account.js').then(a=>a.sync())"); want(one, "آخر عمل يُحفظ قبل الخروج", has("lists"))
        one.js("document.querySelector('#acc-del').click()"); one.wait("document.querySelector('dialog.ask[open]')"); one.js("document.querySelector('dialog.ask .main-btn').click()"); want(one, "حذف الحساب", "document.querySelector('#acc-form')")
        if Cloud.users or Cloud.rows: bad.append("الحساب لم يُحذف من الخادم")
        go(one, "#/lesson/bfs/quiz", "document.querySelector('#oops')"); one.js("document.querySelector('#oops').click();document.querySelector('.report .main-btn').click()"); want(one, "بلاغ فارغ", "document.querySelector('.report .bad').textContent")
        one.js("document.querySelector('.report textarea').value='Wrong answer in question 2';document.querySelector('.report .main-btn').click()"); want(one, "إرسال البلاغ", "!document.querySelector('.report')")
        if Cloud.reports != [{"place": "bfs/quiz", "lang": "ar", "body": "Wrong answer in question 2"}]: bad.append(f"محتوى البلاغ: {Cloud.reports}")
        errs = [e for e in one.errors + two.errors if "400" not in e]  # رد كلمة السر الخاطئة متوقع
    srv.shutdown(); return bad + errs


def native(b, lang):
    """Java وC++ وC: كل التمارين، وكود الدروس، والملعب، والأخطاء، والحلقة التي لا تنتهي."""
    bad = practice(b, [lang], (0, 1)); p = b.page("?lang=ar#/play/" + lang); done = "document.querySelector('.playground .result :is(.screen,.note)')"
    main = {"java": "public class Main { public static void main(String[] a) { %s } }", "cpp": "#include <iostream>\n#include <vector>\nint main() { %s }", "c": "#include <stdio.h>\nint main(void) { %s }"}[lang]
    talk = {"java": 'System.out.println("hi");', "cpp": 'std::cout << "hi" << std::endl;', "c": 'puts("hi");'}[lang]
    crash = {"java": ("int[] x = new int[2]; x[5] = 1;", "خارج المصفوفة"), "cpp": ("std::vector<int> v; std::cout << v.at(3);", "out_of_range"), "c": ("int *p = NULL; *p = 1; printf(\"%d\", *p);", "مؤشر NULL")}[lang]
    def run(body, test, name):
        p.js(f"(()=>{{const t=document.querySelector('.ed textarea');t.value={J(main % body)};t.dispatchEvent(new Event('input'));document.querySelector('.playground .result').innerHTML='';document.querySelector('.run').click()}})()"); p.wait(done, 30); got = p.js("document.querySelector('.playground .result').innerText")
        if not re.search(test, got): bad.append(f"{lang} {name}: {got[:200]!r}")
    p.wait("document.querySelector('.run')"); run(talk, "hi", "طباعة"); run(talk + " int x = ", "السطر", "خطأ في الكتابة"); run(talk + crash[0], "hi(.|\n)*" + crash[1], "خطأ أثناء التشغيل"); run(talk + " while (true) { }" if lang != "c" else talk + " while (1) { }", "hi(.|\n)*توقف التشغيل", "حلقة لا تنتهي"); run(talk, "hi", "العودة بعد التوقف")
    if lang == "cpp":
        p.js("(()=>{const t=document.querySelector('.ed textarea');t.value='#include <iostream>\\nint main(){ std::vector<int> v; }';t.dispatchEvent(new Event('input'));document.querySelector('.run').click()})()"); time.sleep(.3); p.wait("/include <vector>/.test(document.querySelector('.playground .result').innerText)", 10)
    for i in p.js(f"import('/js/content.js').then(m=>m.LESSONS.filter(l=>l.lang==='{lang}').map(l=>l.id))"):
        go(p, f"#/lesson/{i}/idea", f"document.querySelector('#oops')&&document.querySelector('.steps a')?.getAttribute('href').includes('/{i}/')&&document.querySelector('.runit')"); p.js("document.querySelector('.runit').click()")
        try: p.wait("document.querySelector('.lessoncode .result .screen')?.textContent.trim()&&!document.querySelector('.lessoncode .note.bad')", 20)
        except TimeoutError: bad.append(f"كود الدرس {i} لا يعمل")
    return bad + p.errors


def static(b):
    """صفحات محركات البحث: كل رابط داخلي موجود، وكل صفحة لها عنوان ووصف وحيدان، والأزرار تفتح الدرس الصحيح."""
    from browser import ROOT; site, bad, seen, heads = ROOT / "site", [], set(), set(); files = [*site.glob("learn/**/*.html"), *site.glob("en/**/*.html")]
    for f in files:
        s = f.read_text("utf-8"); key = (re.search("<title>(.*?)</title>", s)[1], re.search('name="description" content="(.*?)"', s)[1])
        if key in heads or not all(key): bad.append(f"عنوان أو وصف مكرر: {f.parent.name}")
        heads.add(key)
        for h in re.findall(r'href="([^"#?]+)', s):
            if not h.startswith("http"): seen.add((f.parent / h).resolve())
        if f.is_relative_to(site / "en") and re.search("[\u0600-\u06ff]", s.replace("عربي", "")): bad.append(f"عربي في الإنجليزية: {f.parent.name}")
    bad += [f"رابط مكسور: {x}" for x in seen if not (x.is_file() or (x / "index.html").is_file())]
    p = b.page("?lang=ar#/nothing"); n = len(re.findall("<loc>", (site / "sitemap.xml").read_text("utf-8")))
    if n != len(files) + 1: bad.append(f"sitemap فيه {n} رابطًا، والصفحات {len(files)}")
    for u, d in (("learn/bfs/", "rtl"), ("en/learn/c-memory/", "ltr")):
        p.size(360, 780, True); p.cmd("Page.navigate", url=b.url + u); p.wait("document.querySelector('.go')&&document.readyState==='complete'")
        if p.js("document.documentElement.scrollWidth>innerWidth"): bad.append(u + " خارج الشاشة")
        p.js("document.querySelector('.go').click()"); p.wait("document.documentElement?.dataset.ready&&document.querySelector('.step-idea h1')")
        if p.js("document.documentElement.dir") != d or u.split("/")[-2] not in p.js("location.hash"): bad.append(u + ": الزر يفتح صفحة أخرى")
    print(f"   {len(files)} صفحة ثابتة"); return bad + p.errors


def looks(b):
    """المظهر والحجم يُحفظان، ولا يخرج شيء عن الشاشة بأكبر خط على أصغر جوال."""
    p = b.page("?lang=ar#/lesson/bfs/idea", 360, 780, True); bad = []
    p.js("document.querySelector('#look').click();document.querySelector('[data-theme-is=warm]').click();document.querySelector('[data-size-is=\"2\"]').click()"); p.cmd("Page.navigate", url=b.url + "?again#/lesson/bfs/idea"); time.sleep(.3); p.wait("document.documentElement?.dataset.ready")
    if p.js("[document.documentElement.dataset.theme,document.documentElement.dataset.size].join()") != "warm,2": bad.append("المظهر لا يُحفظ")
    for h in ("#/lesson/bfs/idea", "#/lesson/cpp-stl/idea", "#/lesson/hello/try/1", "#/lesson/hello/quiz", "#/lesson/bfs/watch", "#/sheet/3", "#/project/p-basics/3", "#/path", "#/me", "#/exam", "#/"):
        p.js(f"location.hash={J(h)}"); time.sleep(.25)
        if p.js("document.documentElement.scrollWidth>innerWidth"): bad.append(f"{h}: خارج الشاشة بأكبر خط")
    return bad + p.errors


t0 = time.time(); fail = 0; PY = ["py"]
jobs = {"تمارين Python 1": lambda b: practice(b, PY, (0, 2)), "تمارين Python 2": lambda b: practice(b, PY, (1, 2), "en"), "الاستخدام": flow, "المشاريع": lambda b: practice(b, ["project"], (0, 1)), "الحسابات والبلاغ": accounts, "Java": lambda b: native(b, "java"), "لغة C++": lambda b: native(b, "cpp"), "لغة C": lambda b: native(b, "c"), "صفحات Google": static, "المظهر": looks,
        "باقي التمارين": lambda b: practice(b, ["js", "sql", "git", "web", "order", "output"], (0, 1)),
        "جوال عربي": lambda b: pages(b, "ar", True), "جوال إنجليزي": lambda b: pages(b, "en", True), "كمبيوتر عربي": lambda b: pages(b, "ar", False, 3), "كمبيوتر إنجليزي": lambda b: pages(b, "en", False, 3)}
if sys.argv[1:]: jobs = {k: v for k, v in jobs.items() if any(a in k for a in sys.argv[1:])}
def one(job):
    t = time.time()
    with Browser() as b: return job(b), time.time() - t
with cf.ThreadPoolExecutor(min(6, (os.cpu_count() or 4) // 2 + 1)) as ex:
    for name, f in {n: ex.submit(one, j) for n, j in jobs.items()}.items():
        sec = 0
        try: bad, sec = f.result(); bad = list(dict.fromkeys(bad))
        except Exception as e: bad = [f"{type(e).__name__}: {e}"]
        fail += len(bad); print(("سليم  " if not bad else f"مشاكل {len(bad)}  ") + f"{name}  ({sec:.0f} ث)")
        for x in bad[:25]: print("   ", str(x)[:400])
print(f"{time.time() - t0:.0f} ثانية"); sys.exit(bool(fail))
