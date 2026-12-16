#!/usr/bin/env python3
"""
Portable WebP optimizer & reference integrity auditor for Overload Chibi-Dungeon
monster sprites (`assets/dd_monsters/`).

- Regular monsters (*_01..40.webp): max 384x384 RGBA WebP (quality=82)
- Boss monsters (*_b01..b10.webp):  max 512x512 RGBA WebP (quality=82)
- Only overwrites when the optimized file is strictly smaller than original.
- Preserves exact `.webp` filenames so zero sprite paths break.
- Verifies 100% of `../assets/dd_monsters/...` references in `dd_monsters_db.js`.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ProcessPoolExecutor
import io
import json
import os
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parents[1]
MONSTERS_DIR = REPO_ROOT / "assets" / "dd_monsters"
MONSTERS_DB = REPO_ROOT / "chibi-dungeon" / "dd_rpg" / "dd_monsters_db.js"
BOSS_RE = re.compile(r"_b\d+\.webp$", re.IGNORECASE)
SPRITE_REF_RE = re.compile(r"\.\./(assets/dd_monsters/[a-zA-Z0-9_./-]+\.webp)")


def optimize_bytes(raw: bytes, max_dim: int, quality: int = 82, method: int = 4) -> tuple[bytes, tuple[int, int], tuple[int, int]]:
    im = Image.open(io.BytesIO(raw))
    orig_size = im.size
    if im.mode not in ("RGBA", "RGB"):
        im = im.convert("RGBA")
    if max(im.size) > max_dim:
        im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    new_size = im.size
    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=quality, method=method)
    return buf.getvalue(), orig_size, new_size


def _process_one(task: tuple[str, int, int, int, bool, bool]) -> tuple[str, int, int, bool, bool]:
    path_str, max_dim, quality, method, apply_flag, want_sample = task
    p = Path(path_str)
    raw = p.read_bytes()
    with Image.open(io.BytesIO(raw)) as im0:
        w0, h0 = im0.size
    if max(w0, h0) <= max_dim and not want_sample:
        return (p.name, len(raw), len(raw), False, False)
    opt, _, _ = optimize_bytes(raw, max_dim=max_dim, quality=quality, method=method)
    if len(opt) < len(raw):
        if apply_flag:
            p.write_bytes(opt)
        return (p.name, len(raw), len(opt), True, want_sample)
    return (p.name, len(raw), len(raw), False, want_sample)


def verify_references(repo_root: Path) -> dict:
    db_path = repo_root / "chibi-dungeon" / "dd_rpg" / "dd_monsters_db.js"
    if not db_path.exists():
        return {"ok": False, "error": f"Missing {db_path.name}", "totalRefs": 0, "brokenRefs": []}
    text = db_path.read_text(encoding="utf-8")
    refs = sorted(set(SPRITE_REF_RE.findall(text)))
    broken = []
    for rel in refs:
        p = repo_root / rel
        if not p.exists() or p.stat().st_size == 0:
            broken.append(rel)
            continue
        try:
            with Image.open(p) as im:
                im.verify()
        except Exception:
            broken.append(rel)
    return {"ok": len(broken) == 0 and len(refs) > 0, "totalRefs": len(refs), "brokenRefs": broken}


def build_sample_compare(samples: list[tuple[str, bytes, bytes]], out_path: Path) -> None:
    if not samples:
        return
    tile = 256
    pad = 16
    header = 34
    cols = 2
    rows = len(samples)
    w = cols * tile + (cols + 1) * pad
    h = rows * (tile + header) + pad
    canvas = Image.new("RGBA", (w, h), (18, 14, 30, 255))
    draw = ImageDraw.Draw(canvas)
    for r, (label, orig_b, opt_b) in enumerate(samples):
        y0 = pad + r * (tile + header)
        im_orig = Image.open(io.BytesIO(orig_b)).convert("RGBA")
        im_opt = Image.open(io.BytesIO(opt_b)).convert("RGBA")
        im_orig.thumbnail((tile, tile), Image.Resampling.LANCZOS)
        im_opt.thumbnail((tile, tile), Image.Resampling.LANCZOS)
        x_left = pad
        x_right = pad * 2 + tile
        draw.text((x_left, y0), f"ORIG {label} ({len(orig_b)/1024:.1f}KB)", fill=(235, 228, 255, 255))
        draw.text((x_right, y0), f"OPT  {label} ({len(opt_b)/1024:.1f}KB, -{100*(1-len(opt_b)/max(1,len(orig_b))):.0f}%)", fill=(126, 245, 184, 255))
        canvas.alpha_composite(im_orig, (x_left + (tile - im_orig.width) // 2, y0 + header))
        canvas.alpha_composite(im_opt, (x_right + (tile - im_opt.width) // 2, y0 + header))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="PNG")


def main() -> int:
    ap = argparse.ArgumentParser(description="Optimize dd_monsters WebP sprites and audit refs.")
    ap.add_argument("--dry-run", action="store_true", help="Compute savings without modifying files")
    ap.add_argument("--apply", action="store_true", help="Write optimized WebP files in place")
    ap.add_argument("--verify-refs", action="store_true", help="Verify all dd_monsters_db.js sprite refs")
    ap.add_argument("--regular-max", type=int, default=384)
    ap.add_argument("--boss-max", type=int, default=512)
    ap.add_argument("--quality", type=int, default=82)
    ap.add_argument("--method", type=int, default=4)
    ap.add_argument("--workers", type=int, default=max(1, min(4, os.cpu_count() or 2)))
    ap.add_argument("--limit", type=int, default=0, help="Optional limit for fast dry-run sampling")
    ap.add_argument("--sample-compare", type=str, default="", help="Optional PNG path for before/after visual compare")
    args = ap.parse_args()

    if not args.dry_run and not args.apply and not args.verify_refs:
        args.dry_run = True

    webp_files = sorted(
        p for p in MONSTERS_DIR.rglob("*.webp")
        if "rig_parts" not in p.parts
    )
    if args.limit > 0:
        webp_files = webp_files[: args.limit]

    samples: list[tuple[str, bytes, bytes]] = []
    if args.sample_compare:
        for p in webp_files:
            if len(samples) >= 4:
                break
            raw = p.read_bytes()
            with Image.open(io.BytesIO(raw)) as im0:
                if max(im0.size) <= (args.boss_max if BOSS_RE.search(p.name) else args.regular_max):
                    continue
            max_dim = args.boss_max if BOSS_RE.search(p.name) else args.regular_max
            opt, _, _ = optimize_bytes(raw, max_dim=max_dim, quality=args.quality, method=args.method)
            samples.append((p.name, raw, opt))
        if samples:
            build_sample_compare(samples, Path(args.sample_compare))

    tasks = [
        (
            str(p),
            args.boss_max if BOSS_RE.search(p.name) else args.regular_max,
            args.quality,
            args.method,
            bool(args.apply),
            False,
        )
        for p in webp_files
    ]

    orig_total = 0
    new_total = 0
    changed = 0
    kept = 0
    if args.workers > 1 and len(tasks) > 4:
        with ProcessPoolExecutor(max_workers=args.workers) as ex:
            results = list(ex.map(_process_one, tasks, chunksize=8))
    else:
        results = [_process_one(t) for t in tasks]

    for _, o_len, n_len, was_changed, _ in results:
        orig_total += o_len
        new_total += n_len
        if was_changed:
            changed += 1
        else:
            kept += 1

    ref_report = verify_references(REPO_ROOT) if args.verify_refs else None
    saved_bytes = orig_total - new_total
    result = {
        "mode": "apply" if args.apply else "dry_run",
        "filesScanned": len(webp_files),
        "filesOptimized": changed,
        "filesKeptAsIs": kept,
        "origMB": round(orig_total / 1048576, 2),
        "newMB": round(new_total / 1048576, 2),
        "savedMB": round(saved_bytes / 1048576, 2),
        "savedPct": round(100.0 * saved_bytes / max(1, orig_total), 1),
        "refAudit": ref_report,
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if ref_report is not None and not ref_report.get("ok"):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
