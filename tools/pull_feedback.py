#!/usr/bin/env python3
"""Pull the production feedback ledger into the local inbox (dedup by id).

Usage:
  python tools/pull_feedback.py [--host aliyun] [--remote /var/lib/overload-data/feedback.jsonl]
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(ROOT, "feedback", "inbox.jsonl")


def existing_ids(path):
    ids = set()
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                try:
                    ids.add(json.loads(line)["id"])
                except Exception:
                    pass
    except FileNotFoundError:
        pass
    return ids


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="aliyun")
    ap.add_argument("--remote", default="/var/lib/overload-data/feedback.jsonl")
    ap.add_argument("--dest", default=DEST)
    args = ap.parse_args()

    proc = subprocess.run(
        ["ssh", "-o", "BatchMode=yes", args.host, f"sudo cat {args.remote} 2>/dev/null"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if proc.returncode != 0:
        print(proc.stderr.strip() or "ssh failed", file=sys.stderr)
        sys.exit(1)

    os.makedirs(os.path.dirname(args.dest), exist_ok=True)
    seen = existing_ids(args.dest)
    added = 0
    with open(args.dest, "a", encoding="utf-8") as out:
        for line in proc.stdout.splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                item = json.loads(line)
                fid = item.get("id")
            except Exception:
                continue
            if not fid or fid in seen:
                continue
            seen.add(fid)
            out.write(json.dumps(item, ensure_ascii=False) + "\n")
            added += 1
    print(json.dumps({"pulled": added, "dest": args.dest}, ensure_ascii=False))


if __name__ == "__main__":
    main()
