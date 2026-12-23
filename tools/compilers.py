"""يجهّز مترجمات C وC++ وJava للمتصفح: يحذف ما لا نحتاجه ويضغط الملفات.

الاستخدام: python tools/compilers.py <مجلد @yowasp/clang بعد فكّه> <مجلد ملفات TeaVM>
- C وC++:  npm pack @yowasp/clang  (LLVM وClang وwasi-libc)
- Java:    https://teavm.org/playground/4/ : compiler.wasm, compiler.wasm-runtime.js, *-classlib-teavm.bin
الناتج في site/vendor/clang وsite/vendor/java. يُشغَّل فقط عند ترقية المترجمات.
"""
import base64, gzip, pathlib, re, shutil, sys, tarfile

OUT = pathlib.Path(__file__).resolve().parent.parent / "site" / "vendor"
# ترويسات معالجات أخرى ومكتبات لا يستخدمها كود الدروس
KEEP_TOP = re.compile(r"/(__(std|float)\w+|std\w+|float|limits|inttypes|iso646|tgmath|unwind)\.h$")
DROP = re.compile(r"/include/(sanitizer|hlsl|\w+_wrappers|xray|profile|fuzzer|orc)(/|$)")


def pack(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    data = src if isinstance(src, bytes) else src.read_bytes()
    dst.write_bytes(gzip.compress(data, 9, mtime=0)); print(f"{len(data) / 1e6:7.1f} -> {dst.stat().st_size / 1e6:5.1f} MB  {dst.name}")


def slim(path):
    """ينسخ القيود كما هي بايتًا بايتًا، لأن قارئ الحزمة لا يقبل / في آخر أسماء المجلدات."""
    raw, new = path.read_bytes(), bytearray()
    for m in tarfile.open(path):
        n = "/" + m.name
        if m.isfile():
            if "/__cxx03/" in n or n.endswith((".so", ".modulemap", ".json", ".cppm")) or "rt.profile" in n: continue
            if n.count("/") == 2 and not KEEP_TOP.search(n): continue
        if DROP.match(n): continue
        new += raw[m.offset:m.offset_data + (m.size + 511) // 512 * 512]
    return bytes(new) + bytes(1024)


def main(clang, java):
    clang, java = pathlib.Path(clang) / "gen", pathlib.Path(java)
    for d in ("clang", "java"): (OUT / d).mkdir(parents=True, exist_ok=True)
    shutil.copy(clang / "bundle.js", OUT / "clang" / "bundle.js")
    for f in sorted(clang.glob("*.wasm")): pack(f, OUT / "clang" / (f.name + ".gz"))
    pack(slim(clang / "llvm-resources.tar"), OUT / "clang" / "llvm-resources.tar.gz")
    shutil.copy(java / "compiler.wasm-runtime.js", OUT / "java" / "runtime.js")
    for f in ("compiler.wasm", "compile-classlib-teavm.bin", "runtime-classlib-teavm.bin"): pack(java / f, OUT / "java" / (f + ".gz"))


def head():
    """ترويسات C++ مترجمة مسبقًا. نولّدها بالمترجم نفسه داخل متصفح مخفي."""
    from browser import Browser
    with Browser() as b:
        got = b.page().js("""new Promise((ok, no) => { const w = new Worker('/js/run/build-worker.js?for=cpp&head', { type: 'module' });
          w.onmessage = ({ data }) => { if (data.ready) w.postMessage({ id: 1, code: '' }); if (data.fatal) no(Error(data.fatal)); if (data.id) { if (!data.wasm) return no(Error(data.notes)); const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(new Blob([data.wasm])); } }; })""")
    pack(base64.b64decode(got), OUT / "clang" / "all.pch.gz")


if __name__ == "__main__":
    if sys.argv[1] != "head": main(*sys.argv[1:3])
    head()
