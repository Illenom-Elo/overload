#!/usr/bin/env python3
"""Serve the whole overload repo for local play/testing.

Usage:
  python tools/serve.py [--port 3880]

Serves the repository root; each game is reachable at /<dir>/ as declared
in games.json. One server covers every game, so new games need no new script.
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

for ext, mime in {
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".json": "application/json; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".wasm": "application/wasm",
}.items():
    mimetypes.add_type(mime, ext)


API_STUBS = ("/api/telemetry", "/api/save", "/api/stats", "/api/balance-board")


class Handler(SimpleHTTPRequestHandler):
    def _api(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length:
            self.rfile.read(length)
        if self.path.startswith(API_STUBS):
            body = b"{}" if not self.path.startswith("/api/telemetry") else b""
            self.send_response(204 if not body else 200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if body:
                self.wfile.write(body)
            return True
        return False

    def do_GET(self):
        if self._api():
            return
        super().do_GET()

    def do_POST(self):
        if self._api():
            return
        self.send_error(405)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        if args and str(args[0]).startswith("GET /") and " 404 " in str(args[1]):
            sys.stderr.write("[404] " + str(args[0]) + "\n")


def load_games():
    try:
        with open(os.path.join(ROOT, "games.json"), encoding="utf-8") as f:
            return json.load(f).get("games", {})
    except Exception:
        return {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=3880)
    ap.add_argument("--bind", default="127.0.0.1")
    args = ap.parse_args()

    httpd = ThreadingHTTPServer((args.bind, args.port), partial(Handler, directory=ROOT))
    base = f"http://{args.bind}:{args.port}"
    print(f"overload root: {ROOT}")
    print(f"lobby:  {base}/")
    for gid, g in load_games().items():
        if g.get("enabled", True):
            print(f"{gid}: {base}/{g.get('dir', gid)}/")
    print("Ctrl+C to stop")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
