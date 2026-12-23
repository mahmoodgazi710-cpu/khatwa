"""يفحص العروض وحدها، باللغتين.   python tools/check_viz.py [id ...] [--shot out.png]

--shot يرسم 6 إطارات من كل عرض (2D) في صورة واحدة للمراجعة بالعين.
"""
import json, sys, time
sys.path.insert(0, __file__.rsplit("tools", 1)[0] + "tools")
from browser import Browser, Page
from build import blocks, SRC
sys.stdout.reconfigure(encoding="utf-8")

JS = r"""(async(ids,codes,shot)=>{
 const {VIZ,framesOf,GROUPS}=await import('/js/viz/index.js'),{lineOf,svgOf,boundsOf}=await import('/js/viz/scene.js');
 const bad=[],info=[],en=location.search.includes('en'); let html='';
 const code=v=>v.code||codes[v.lesson]||codes[Object.keys(codes).find(k=>codes['viz:'+k]===v.id)];
 const look=(name,frames,src)=>{ if(!frames?.length) return bad.push(name+': no frames');
  frames.forEach((f,i)=>{ const n=name+'#'+i, all=[f.say,f.vars||'',...f.items.flatMap(x=>[x.label,x.sub,x.cap]),...(f.links||[]).map(l=>l.label)].filter(x=>x!==undefined).join(' ');
   if(f.line===undefined&&!(lineOf(src,f.at)>0)) bad.push(`${n}: at not in code: ${f.at}`);
   if(!f.say||/undefined|NaN|\[object/.test(all)) bad.push(`${n}: text: ${all.slice(0,120)}`);
   if(en&&/[\u0600-\u06ff]/.test(all)) bad.push(`${n}: Arabic in English: ${all.match(/.{0,20}[\u0600-\u06ff]+.{0,20}/)[0]}`);
   if(!en&&!/[\u0600-\u06ff]/.test(f.say)) bad.push(`${n}: say has no Arabic`);
   const k=f.items.map(x=>x.id); if(new Set(k).size!==k.length) bad.push(`${n}: duplicate item id ${k.filter((x,q)=>k.indexOf(x)!==q)}`);
   for(const l of f.links||[]) if(!k.includes(l.a)||!k.includes(l.b)) bad.push(`${n}: link without item ${l.a}>${l.b}`);
   for(const x of f.items) if(![x.x,x.y,x.z,x.w,x.h,x.d].every(Number.isFinite)) bad.push(`${n}: bad position ${x.id}`); }); };
 for(const v of Object.values(VIZ)){ if(ids.length&&!ids.includes(v.id)) continue; const src=code(v); if(!src){bad.push(v.id+': no code (lesson?)');continue}
  if(!GROUPS[v.group]) bad.push(v.id+': unknown group '+v.group); if(en&&/[\u0600-\u06ff]/.test(v.title+v.params.map(p=>p.label))) bad.push(v.id+': Arabic title/label in English');
  let r; try{r=framesOf(v)}catch(e){bad.push(v.id+': '+e.stack.slice(0,300));continue} if(r.error){bad.push(v.id+': '+r.error);continue}
  info.push(v.id+':'+r.frames.length); look(v.id,r.frames,src); if(r.frames.length>60) bad.push(v.id+': too long, '+r.frames.length+' frames');
  if(shot){const b=boundsOf(r.frames),n=r.frames.length; html+=`<h3 style="grid-column:1/-1;margin:4px">${v.id} (${n})</h3>`+[0,.2,.4,.6,.8,1].map(q=>{const i=Math.round(q*(n-1)),f=r.frames[i];return `<div style="background:#f5f5f2;padding:6px"><div style="height:190px">${svgOf(f,b).replace('<svg','<svg style="width:100%;height:100%"')}</div><p dir="auto" style="margin:4px 0;font-size:13px">${i}: ${f.say.replace(/</g,'&lt;')}</p></div>`}).join('')}
  const base=Object.fromEntries(v.params.map(p=>[p.key,p.type==='bool'?false:String(p.def)]));
  for(const p of v.params){ const list=p.type==='nums'?['4, 4, 4','7','1, 2, 3, 4','99, 0, 99, 0','9 8 7 6 5 4 3 2']:p.type==='num'?['0','1','200']:p.type==='bool'?[true]:p.type==='node'?['F']:['a','aaaa','ababab','z y'];
   for(const val of list){ try{const q=framesOf(v,{...base,[p.key]:val}); if(!q.error){ if(q.frames.length>400) bad.push(`${v.id} ${p.key}=${val}: ${q.frames.length} frames`); look(`${v.id}[${p.key}=${val}]`,q.frames,src);} }catch(e){bad.push(`${v.id} ${p.key}=${val}: ${e.stack.slice(0,250)}`)} } } }
 return {bad:[...new Set(bad)],info,html};})"""

def main():
    args = sys.argv[1:]; shot = args[args.index("--shot") + 1] if "--shot" in args else None
    ids = [a for a in args if not a.startswith("--") and a != shot]
    codes = {}
    for f in (SRC / "ar").glob("*.txt"):
        for b in blocks(f):
            codes[b["head"][0]] = b.get("code", "")
            if b.get("viz"): codes["viz:" + b["head"][0]] = b["viz"]
    fail = 0
    with Browser() as b:
        for lang in ("ar", "en"):
            p = Page(b.port); p.size(1500, 900); p.cmd("Page.navigate", url=f"{b.url}icon.svg?lang={lang}"); time.sleep(.3)
            p.cmd("Page.navigate", url=f"{b.url}vendor/LICENSES.txt?lang={lang}"); p.wait("document.readyState==='complete'&&location.href.includes('LICENSES')")
            r = p.js(f"{JS}({json.dumps(ids)},{json.dumps(codes)},{json.dumps(bool(shot))})")
            print(lang, " ".join(r["info"])); print("\n".join(r["bad"][:40]) or "سليم"); fail += len(r["bad"])
            if shot:
                name = shot.replace(".png", f"-{lang}.png"); rows = len(r["info"])
                p.size(1500, max(300, rows * 300)); p.cmd("Page.setDocumentContent", frameId=p.cmd("Page.getFrameTree")["frameTree"]["frame"]["id"], html="<style>body{margin:8px;display:grid;grid-template-columns:repeat(6,1fr);gap:8px;font-family:Arial;--stage-ink:#17233a;--stage-line:#7d879a}</style>" + r["html"])
                time.sleep(.3); p.shot(name); print("صورة:", name)
    sys.exit(bool(fail))
main()
