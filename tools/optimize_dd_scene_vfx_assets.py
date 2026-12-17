#!/usr/bin/env python3
"""
Portable WebP optimizer & reference auditor for Overload Chibi-Dungeon
scene backgrounds, equipment backdrops, and combat VFX sprites:
  - assets/dd_bg/     (max 1280px, WebP quality=82)
  - assets/dd_eq_bg/  (max 768px,  WebP quality=80)
  - assets/dd_vfx/    (max 384px,  WebP quality=80)

Strictly excludes assets/dd_heroes/4k/ and survivor assets.
Zero hardcoded sandbox paths (M8 portable).
"""
from __future__ import annotations

import argparse
import io
import json
import re
import sys
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[1]

ASSET_RULES = [
    ("assets/dd_bg", 1280, 82),
    ("assets/dd_eq_bg", 768, 80),
    ("assets/dd_vfx", 384, 80),
]


def verify_refs(repo_root: Path) -> dict:
    dd_dir = repo_root / "chibi-dungeon"
    pat = re.compile(r"(?:assets/)(dd_bg|dd_eq_bg|dd_vfx)/([A-Za-z0-9_.\-]+\.webp)")
    refs: set[tuple[str, str]] = set()
    for p in dd_dir.rglob("*"):
        if p.suffix not in (".js", ".html", ".css", ".json"):
            continue
        try:
            txt = p.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        for m in pat.finditer(txt):
            refs.add((m.group(1), m.group(2)))
    broken = []
    for folder, fname in sorted(refs):
        target = repo_root / "assets" / folder / fname
        if not target.is_file() or target.stat().st_size == 0:
            broken.append(f"assets/{folder}/{fname}")
    return {"ok": len(broken) == 0, "totalRefs": len(refs), "brokenRefs": broken}


def optimize_assets(repo_root: Path, apply: bool = False) -> dict:
    summary_by_dir = {}
    total_orig = 0
    total_new = 0
    total_files = 0
    total_opt = 0

    for rel_dir, max_dim, qual in ASSET_RULES:
        dpath = repo_root / rel_dir
        if not dpath.is_dir():
            continue
        orig_b = 0
        new_b = 0
        f_cnt = 0
        opt_cnt = 0
        for fp in sorted(dpath.glob("*.webp")):
            raw = fp.read_bytes()
            orig_b += len(raw)
            f_cnt += 1
            im = Image.open(io.BytesIO(raw))
            w, h = im.size
            if max(w, h) > max_dim:
                scale = max_dim / float(max(w, h))
                im = im.resize(
                    (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
                    Image.LANCZOS,
                )
            buf = io.BytesIO()
            im.save(buf, format="WEBP", quality=qual, method=4)
            cand = buf.getvalue()
            if len(cand) < int(len(raw) * 0.92):
                new_b += len(cand)
                opt_cnt += 1
                if apply:
                    fp.write_bytes(cand)
            else:
                new_b += len(raw)
        total_orig += orig_b
        total_new += new_b
        total_files += f_cnt
        total_opt += opt_cnt
        summary_by_dir[rel_dir] = {
            "files": f_cnt,
            "optimized": opt_cnt,
            "origMB": round(orig_b / 1048576, 2),
            "newMB": round(new_b / 1048576, 2),
            "savedMB": round((orig_b - new_b) / 1048576, 2),
        }

    saved = total_orig - total_new
    return {
        "mode": "apply" if apply else "dry_run",
        "filesScanned": total_files,
        "filesOptimized": total_opt,
        "origMB": round(total_orig / 1048576, 2),
        "newMB": round(total_new / 1048576, 2),
        "savedMB": round(saved / 1048576, 2),
        "savedPct": round((saved / total_orig * 100) if total_orig else 0.0, 1),
        "byDir": summary_by_dir,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Optimize Chibi-Dungeon scene/eq_bg/vfx WebP assets.")
    ap.add_argument("--repo-root", type=str, default=str(REPO_ROOT))
    ap.add_argument("--apply", action="store_true", help="Write optimized WebPs in place.")
    ap.add_argument("--verify-refs", action="store_true", help="Verify all chibi-dungeon references exist.")
    args = ap.parse_args()

    root = Path(args.repo_root).resolve()
    res = optimize_assets(root, apply=args.apply)
    if args.verify_refs:
        res["refAudit"] = verify_refs(root)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    if args.verify_refs and not res["refAudit"]["ok"]:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
