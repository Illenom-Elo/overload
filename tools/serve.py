#!/usr/bin/env python3
"""Serve the whole overload repo for local play/testing.

Usage:
  python tools/serve.py [--port 3880]

Serves the repository root; each game is reachable at /<dir>/ as declared
in games.json. One server covers every game, so new games need no new script.
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import sys
import time
import uuid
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


FEEDBACK_DIR = os.path.join(ROOT, "feedback")
FEEDBACK_INBOX = os.path.join(FEEDBACK_DIR, "inbox.jsonl")


def read_feedback(limit=300):
    try:
        with open(FEEDBACK_INBOX, encoding="utf-8") as f:
            rows = [json.loads(line) for line in f if line.strip()]
    except Exception:
        rows = []
    return rows[-limit:]


def save_feedback(data):
    os.makedirs(os.path.join(FEEDBACK_DIR, "shots"), exist_ok=True)
    item = {
        "id": "fb_" + uuid.uuid4().hex[:10],
        "game": str(data.get("game") or "unknown")[:40],
        "receivedAt": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "category": str(data.get("category") or "other")[:24],
        "severity": max(1, min(3, int(data.get("severity") or 2))),
        "text": str(data.get("text") or "")[:2000],
        "url": str(data.get("url") or "")[:300],
        "viewport": str(data.get("viewport") or "")[:30],
        "ua": str(data.get("ua") or "")[:200],
        "fps": data.get("fps"),
        "state": data.get("state") if isinstance(data.get("state"), dict) else {},
        "consoleErrors": list(data.get("consoleErrors") or [])[:20],
        "screenshot": "",
    }
    shot = str(data.get("screenshot") or "")
    if shot.startswith("data:image/") and len(shot) <= 700000:
        b64 = shot.split(",", 1)[1]
        name = item["id"] + ".jpg"
        with open(os.path.join(FEEDBACK_DIR, "shots", name), "wb") as f:
            f.write(base64.b64decode(b64))
        item["screenshot"] = "shots/" + name
    with open(FEEDBACK_INBOX, "a", encoding="utf-8") as f:
        f.write(json.dumps(item, ensure_ascii=False) + "\n")
    return item


class Handler(SimpleHTTPRequestHandler):
    def _feedback(self):
        if self.path.split("?")[0] != "/api/feedback":
            return False
        if self.command == "POST":
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length else b"{}"
            try:
                data = json.loads(raw.decode("utf-8"))
                item = save_feedback(data)
                body = json.dumps({"ok": True, "id": item["id"]}).encode()
                self.send_response(200)
            except Exception as e:
                body = json.dumps({"ok": False, "error": str(e)}).encode()
                self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return True
        if self.command == "GET":
            game = ""
            if "?" in self.path:
                import urllib.parse
                game = urllib.parse.parse_qs(self.path.split("?", 1)[1]).get("game", [""])[0]
            items = read_feedback()
            if game:
                items = [x for x in items if x.get("game") == game]
            body = json.dumps({"ok": True, "count": len(items), "items": items}, ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return True
        return False

    def _api(self):
        if self._feedback():
            return True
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
