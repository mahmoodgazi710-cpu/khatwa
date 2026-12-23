"""يشغّل الموقع محليًا ويفتحه بالمتصفح:  python serve.py"""
import functools, http.server, pathlib, socketserver, sys, threading, webbrowser

ROOT = pathlib.Path(__file__).parent / "site"

class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"  # اتصال واحد لعدة ملفات، فالفتح أسرع
    # Windows قد يعطي أنواعًا خاطئة لملفات js، فنحددها هنا.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
        ".css": "text/css", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".json": "application/json"}
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()
    def log_message(self, *a): pass

class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    request_queue_size = 128  # المتصفح يفتح اتصالات كثيرة معًا
    allow_reuse_address = False

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = functools.partial(Handler, directory=str(ROOT))
    while True:
        try: server = Server(("127.0.0.1", port), handler); break
        except OSError: port += 1
    url = f"http://localhost:{port}/"
    print("الموقع شغال على", url, "\nلإيقافه اضغط Ctrl+C") if sys.stdout.encoding.lower().startswith("utf") else print(url)
    if "--no-open" not in sys.argv: threading.Timer(.5, webbrowser.open, [url]).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
