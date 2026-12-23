"""يرسم أيقونات التطبيق وصورة المشاركة من الموقع نفسه: python tools/images.py"""
import json, time
from browser import Browser, ROOT
S = ROOT / "site"
with Browser() as b:
    p = b.page("#/nothing", 512, 512); svg = (S / "icon.svg").read_text("utf-8")
    for n in (512, 192):
        p.size(n, n); p.js(f"(()=>{{document.body.innerHTML={json.dumps(svg)};document.body.style.cssText='margin:0;padding:0;background:#0b5f5a;display:block;min-height:0';const s=document.querySelector('svg');s.style.cssText='width:100vw;height:100vh;display:block'}})()"); time.sleep(.2); p.shot(S / f"icon-{n}.png")
    p.js("import('/js/store.js').then(s=>{s.state.theme='light';s.save()})")
    q = b.page("?lang=ar#/", 1200, 630); q.wait("window.__field")
    q.js("""(()=>{const s=document.createElement('style');s.textContent='.top,.foot,main>:not(.hero),.pitch .actions,.live-sort{display:none!important}.hero{clip-path:none!important}.hero .wrap{min-height:630px!important;padding-block:0!important}';document.head.append(s);document.querySelector('.pitch h1').innerHTML='<span style="font-size:96px;color:#0b7268">خطوة</span><br>تعلّم البرمجة<br>خطوة خطوة';document.querySelector('.pitch p').textContent='Learn programming and algorithms, step by step'})()""")
    time.sleep(1.5); q.js("window.__field.skip(9.2)"); q.shot(S / "og.png")
