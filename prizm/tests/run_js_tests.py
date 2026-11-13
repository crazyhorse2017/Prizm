import functools
import http.server
import sys
import threading
from pathlib import Path

from chrome_cdp import ChromeCdpSession

ROOT = Path(__file__).resolve().parent.parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def log_message(self, format, *args):
        pass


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
        session.wait_for("window.__PRIZM_TEST_REPORT__", timeout_s=12)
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
