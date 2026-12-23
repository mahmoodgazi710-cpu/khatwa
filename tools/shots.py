"""صور للمراجعة بالعين: python tools/shots.py <مجلد> صفحة[:خيارات] ...
الخيارات: m جوال، d غامق، e إنجليزي، mid منتصف العرض، full الصفحة كاملة، p تقدّم وهمي. مثال: "path:m,d" """
import concurrent.futures as cf, pathlib, sys, time
from browser import Browser
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
SEED = "import('/js/store.js').then(async s=>{const c=await import('/js/content.js');s.state.name='Sara';c.LESSONS.slice(0,16).forEach(l=>{const m=s.lesson(l.id);m.done=m.quiz=true;m.t[1]=1;if(l.i%2)m.t[2]=1});s.state.last=c.LESSONS[16].id;for(let i=0;i<40;i++){if(i%4===3)continue;const d=new Date();d.setDate(d.getDate()-i);s.state.days[s.dayKey(d)]=1+i*7%22}s.answered('hello:0',false);s.save()})"
def work(part):
    with Browser() as b:
        for spec in part:
            page, _, o = spec.partition(":"); o = set(o.split(",")); m = "m" in o; name = page.replace("/", "-"); page = "" if page == "home" else page
            p = b.page("#/nothing", *((390, 844, True) if m else (1366, 820)))
            p.js(f"localStorage.setItem('khatwa-lang','{'en' if 'e' in o else 'ar'}')")
            p.js("import('/js/store.js').then(s=>{s.reset();s.state.theme='%s';s.save()})" % ("dark" if "d" in o else "light"))
            if "p" in o: p.js(SEED)
            p.cmd("Page.navigate", url=f"{b.url}?{time.time()}#/{page}"); 
            try: p.wait("document.documentElement?.dataset.ready", 15)
            except TimeoutError: print(spec, "لم تجهز", p.errors[:3])
            time.sleep(1.2)
            if "mid" in o: p.js("(()=>{const r=document.querySelector('.bar input');r.value=Math.round(r.max*.55);r.dispatchEvent(new Event('input'))})()"); time.sleep(1.4)
            if "full" in o: p.js("document.querySelectorAll('.top,.rail').forEach(e=>e.style.position='static');new Promise(async f=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0);setTimeout(f,400)})")
            p.shot(out / f"{name}{'-' + '-'.join(sorted(o)) if o - {''} else ''}.png", "full" in o)
            if p.errors: print(spec, p.errors[:3])
            p.s.close()
S = sys.argv[2:]
with cf.ThreadPoolExecutor(3) as ex: list(ex.map(work, [S[i::3] for i in range(min(3, len(S)))]))
