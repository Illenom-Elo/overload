#!/usr/bin/env python3
"""M6_MOTION_ART_OVERHAUL: Validate & ingest Banana 512x512 RGBA WebP wave dirs into assets/dd_vfx/."""
import argparse
import json
import shutil
import sys
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
VFX_DIR = REPO_ROOT / "assets" / "dd_vfx"


def audit_webp(fp: Path) -> dict:
    im = Image.open(fp)
    w, h = im.size
    mode = im.mode
    rgba = im.convert("RGBA")
    px = rgba.load()
    corners = [px[0, 0][3], px[w - 1, 0][3], px[0, h - 1][3], px[w - 1, h - 1][3]]
    corner_max = max(corners)
    edge_gt20 = 0
    for x in range(w):
        if px[x, 0][3] > 20:
            edge_gt20 += 1
        if px[x, h - 1][3] > 20:
            edge_gt20 += 1
    for y in range(1, h - 1):
        if px[0, y][3] > 20:
            edge_gt20 += 1
        if px[w - 1, y][3] > 20:
            edge_gt20 += 1
    size_kb = round(fp.stat().st_size / 1024.0, 2)
    ok = (w == 512 and h == 512 and mode == "RGBA" and corner_max == 0 and edge_gt20 == 0)
    return {
        "file": fp.name,
        "w": w,
        "h": h,
        "mode": mode,
        "size_kb": size_kb,
        "corner_max_alpha": corner_max,
        "edge_alpha_gt20": edge_gt20,
        "ok": ok,
    }


def main():
    ap = argparse.ArgumentParser(description="Validate and ingest vfx_wave_* WebP directory into assets/dd_vfx/")
    ap.add_argument("wave_dir", help="Path to directory containing 512x512 RGBA .webp files")
    ap.add_argument("--dry-run", action="store_true", help="Audit only without copying into assets/dd_vfx/")
    ap.add_argument("--max-wave-mb", type=float, default=2.0, help="Max allowed total wave size in MB")
    args = ap.parse_args()

    src_dir = Path(args.wave_dir).expanduser().resolve()
    if not src_dir.is_dir():
        print(json.dumps({"ok": False, "error": f"wave_dir not found: {src_dir}"}))
        sys.exit(1)

    webps = sorted(src_dir.glob("*.webp"))
    if not webps:
        print(json.dumps({"ok": False, "error": f"no .webp files in {src_dir}"}))
        sys.exit(1)

    results = [audit_webp(fp) for fp in webps]
    failed = [r for r in results if not r["ok"]]
    total_mb = round(sum(fp.stat().st_size for fp in webps) / (1024.0 * 1024.0), 3)
    size_ok = total_mb <= args.max_wave_mb
    all_ok = (len(failed) == 0) and size_ok

    copied = []
    if all_ok and not args.dry_run:
        VFX_DIR.mkdir(parents=True, exist_ok=True)
        for fp in webps:
            dst = VFX_DIR / fp.name
            shutil.copy2(fp, dst)
            copied.append(fp.name)

    report = {
        "ok": all_ok,
        "wave_dir": str(src_dir),
        "count": len(webps),
        "total_mb": total_mb,
        "max_wave_mb": args.max_wave_mb,
        "size_ok": size_ok,
        "failed_count": len(failed),
        "failed": failed,
        "copied_count": len(copied),
        "copied": copied,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
