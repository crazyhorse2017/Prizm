import functools
import http.server
import sys
import threading
import urllib.parse
from pathlib import Path

from chrome_cdp import ChromeCdpSession
from ts_strip import strip_typescript

ROOT = Path(__file__).resolve().parent.parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".ts": "application/javascript; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def log_message(self, format, *args):
        pass

    def do_GET(self):
        clean_path = self.path.split("?", 1)[0].lstrip("/")
        decoded = urllib.parse.unquote(clean_path)
        file_path = ROOT / decoded
        if file_path.suffix == ".ts" and file_path.exists() and file_path.is_file():
            try:
                raw = file_path.read_text(encoding="utf-8")
                stripped = strip_typescript(raw)
                encoded = stripped.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/javascript; charset=utf-8")
                self.send_header("Content-Length", str(len(encoded)))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(encoded)
                return
            except Exception as e:
                self.send_error(500, f"Error stripping TypeScript: {e}")
                return
        # Pages CMS content (content/*.json) is imported as a module, as Vite does; fetch() still gets raw JSON.
        if file_path.suffix == ".json" and self.headers.get("Sec-Fetch-Dest") == "script" and file_path.is_file():
            encoded = ("export default " + file_path.read_text(encoding="utf-8") + ";\n").encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(encoded)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(encoded)
            return
        return super().do_GET()


def main():
    suite = sys.argv[1] if len(sys.argv) > 1 else "all"
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    session = None
    try:
        session = ChromeCdpSession()
        session.navigate(f"http://127.0.0.1:{port}/tests/js_tests.html?suite={suite}", wait_ms=100)
        # marketplaceTemplates runs fifteen live previews (React from jsDelivr), so it needs more than 30 s
        session.wait_for("window.__PRIZM_TEST_REPORT__", timeout_s=180)
        report = session.evaluate("window.__PRIZM_TEST_REPORT__")
    finally:
        if session:
            session.close()
        server.shutdown()
        server.server_close()

    for line in report["logs"]:
        print(line)
    if session and session.console_errors:
        print("\nBrowser console/page errors:")
        for e in session.console_errors:
            print(" ", e)

    print(f"\nJS Tests: {report['passed']}/{report['total']} passed, {report['failed']} failed.")
    if report["failed"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
