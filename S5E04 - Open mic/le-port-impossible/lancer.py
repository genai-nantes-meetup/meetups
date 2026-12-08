#!/usr/bin/env python3
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import threading
import webbrowser

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def main():
    if not (ROOT / "index.html").is_file():
        raise SystemExit("index.html est introuvable à côté de lancer.py.")

    handler = partial(Handler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Le port impossible : {url}")
    print("Laisse cette fenêtre ouverte. Ctrl+C pour arrêter.")

    if "--no-open" not in sys.argv:
        threading.Timer(0.2, lambda: webbrowser.open(url, new=2)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nPrésentation arrêtée.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
