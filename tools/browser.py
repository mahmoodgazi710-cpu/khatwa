"""متصفح مخفي للتجربة، بدون أي مكتبة: خادم محلي + Chrome DevTools Protocol."""
import base64, json, os, pathlib, random, shutil, socket, struct, subprocess, sys, tempfile, threading, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BROWSERS = [r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]


def free_port():
    """منفذ عشوائي بعيد عن منافذ النظام المؤقتة، حتى لا يختار متصفحان المنفذ نفسه عند التشغيل المتوازي."""
    while True:
        n = random.SystemRandom().randrange(20000, 45000)
        with socket.socket() as s:
            try: s.bind(("127.0.0.1", n)); return n
            except OSError: pass


class Page:
    """تبويب واحد. cmd يرسل أمرًا وينتظر جوابه، والأخطاء تتجمع في errors."""
    def __init__(self, port):
        req = urllib.request.Request(f"http://127.0.0.1:{port}/json/new?about:blank", method="PUT")
        path = json.load(urllib.request.urlopen(req))["webSocketDebuggerUrl"].split(str(port), 1)[1]
        self.s = socket.create_connection(("127.0.0.1", port), 60); self.buf = b""; self.n = 0; self.errors = []; self.net = []
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(f"GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
        while b"\r\n\r\n" not in self.buf: self.buf += self.s.recv(4096)
        self.buf = self.buf.split(b"\r\n\r\n", 1)[1]
        for d in ("Page", "Runtime", "Log", "Network"): self.cmd(d + ".enable")

    def _take(self, n):
        while len(self.buf) < n:
            d = self.s.recv(1 << 20)
            if not d: raise ConnectionError("أغلق المتصفح")
            self.buf += d
        out, self.buf = self.buf[:n], self.buf[n:]; return out

    def _read(self):
        data = b""
        while True:
            a, b = self._take(2); n = b & 127
            if n == 126: n = struct.unpack(">H", self._take(2))[0]
            elif n == 127: n = struct.unpack(">Q", self._take(8))[0]
            data += self._take(n)
            if a & 128: return json.loads(data)

    def cmd(self, method, **params):
        self.n += 1; me = self.n; raw = json.dumps({"id": me, "method": method, "params": params}).encode(); mask = os.urandom(4); n = len(raw)
        head = bytes([129]) + (bytes([128 | n]) if n < 126 else bytes([254]) + struct.pack(">H", n) if n < 65536 else bytes([255]) + struct.pack(">Q", n))
        self.s.sendall(head + mask + bytes(c ^ mask[i & 3] for i, c in enumerate(raw)))
        while True:
            m = self._read(); p = m.get("params", {})
            if m.get("id") == me:
                if "error" in m: raise RuntimeError(m["error"])
                return m["result"]
            if m.get("method") == "Runtime.exceptionThrown":
                d = p["exceptionDetails"]; self.errors.append((d.get("exception") or {}).get("description") or d["text"])
            elif m.get("method") == "Runtime.consoleAPICalled" and p["type"] in ("error", "warning"):
                self.errors.append(" ".join(str(a.get("value", a.get("description"))) for a in p["args"]))
            elif m.get("method") == "Network.loadingFailed" and not p.get("canceled"): self.net.append(p["errorText"])
            elif m.get("method") == "Log.entryAdded" and p["entry"]["level"] == "error": self.errors.append(p["entry"]["text"] + " " + p["entry"].get("url", ""))

    def js(self, code):
        r = self.cmd("Runtime.evaluate", expression=code, awaitPromise=True, returnByValue=True, userGesture=True)
        if "exceptionDetails" in r: raise RuntimeError((r["exceptionDetails"].get("exception") or {}).get("description") or r["exceptionDetails"]["text"])
        return r["result"].get("value")

    def wait(self, code, seconds=20):
        end = time.time() + seconds
        while time.time() < end:
            if self.js(f"!!({code})"): return
            time.sleep(0.05)
        raise TimeoutError(f"{code[:200]} | {self.errors[-3:]} {self.net[-3:]} | " + str(self.js("JSON.stringify([document.readyState,location.href,!!navigator.serviceWorker?.controller,performance.getEntriesByType('resource').filter(e=>!e.responseEnd||e.duration>3000).map(e=>e.name.slice(-30))])")))

    def size(self, w, h, mobile=False): self.cmd("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=mobile)

    def shot(self, path, full=False):
        r = self.cmd("Page.captureScreenshot", format="png", captureBeyondViewport=full)
        pathlib.Path(path).write_bytes(base64.b64decode(r["data"]))


class Browser:
    def __enter__(self):
        self.port, self.web = free_port(), free_port(); self.dir = tempfile.mkdtemp(prefix="khatwa-check-")
        exe = next(b for b in BROWSERS if os.path.exists(b))
        self.server = subprocess.Popen([sys.executable, str(ROOT / "serve.py"), str(self.web), "--no-open"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.proc = subprocess.Popen([exe, "--headless=new", f"--remote-debugging-port={self.port}", f"--user-data-dir={self.dir}", "--no-first-run", "--enable-unsafe-swiftshader", "--hide-scrollbars", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for url in (f"http://127.0.0.1:{self.port}/json/version", f"http://127.0.0.1:{self.web}/"):
            for _ in range(200):
                try: urllib.request.urlopen(url, timeout=2).close(); break
                except OSError: time.sleep(0.05)
        self.url = f"http://127.0.0.1:{self.web}/"
        return self

    def page(self, hash="", w=1280, h=800, mobile=False):
        p = Page(self.port); p.size(w, h, mobile); p.cmd("Page.navigate", url=self.url + hash); p.wait("document.documentElement?.dataset.ready"); return p

    def __exit__(self, *_):
        self.proc.kill(); self.server.kill(); self.proc.wait(); time.sleep(0.3); shutil.rmtree(self.dir, ignore_errors=True)
