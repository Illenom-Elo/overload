#!/usr/bin/env python3
"""M5_R40 build script:
1. Recompress 5 >450KB background WebPs to <=220KB (never touching 4k/ or survivor/).
2. Pack 446 loose icon WebPs (dd_equipment, dd_equipment_q, dd_slot_icons, dd_class_relics)
   into 10 crisp 128x128-tile WebP sprite sheets under assets/dd_atlases/ + dd_icon_atlas.js,
   removing the 446 loose files so total deploy files drop below 1,200.
3. Bundle 52 sync scripts (+ dd_icon_atlas.js) into 2 sync bundles and 10 defer scripts into
   1 defer bundle, updating chibi-dungeon/index.html (<=5 sync requests) and chibi-dungeon/sw.js.
"""
import json
import math
import os
import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image

REPO = Path(__file__).resolve().parent.parent
CHIBI = REPO / "chibi-dungeon"
DD_RPG = CHIBI / "dd_rpg"
ATLAS_DIR = REPO / "assets" / "dd_atlases"


def recompress_large_backgrounds():
    targets = [
        (REPO / "assets/dd_bg/bg_abyss.webp", 2240, 210),
        (REPO / "assets/dd_eq_bg/eq_bg_european_hearth.webp", 1920, 210),
        (REPO / "assets/dd_eq_bg/eq_bg_star_moon.webp", 1920, 210),
        (REPO / "assets/dd_eq_bg/eq_bg_emerald_wild.webp", 1920, 210),
        (REPO / "assets/dd_eq_bg/eq_bg_dragon_flame.webp", 1920, 210),
    ]
    report = []
    for path, max_w, target_kb in targets:
        if not path.exists():
            continue
        before_kb = path.stat().st_size / 1024
        im = Image.open(path)
        w, h = im.size
        if w > max_w:
            nh = max(1, round(h * (max_w / w)))
            im = im.resize((max_w, nh), Image.Resampling.LANCZOS)
        # Binary search highest WebP quality <= target_kb
        lo, hi = 45, 88
        best_bytes = None
        best_q = lo
        import io
        while lo <= hi:
            mid = (lo + hi) // 2
            buf = io.BytesIO()
            im.save(buf, format="WEBP", quality=mid, method=6)
            data = buf.getvalue()
            if len(data) <= target_kb * 1024:
                best_bytes = data
                best_q = mid
                lo = mid + 1
            else:
                hi = mid - 1
        if best_bytes is None:
            buf = io.BytesIO()
            im.save(buf, format="WEBP", quality=42, method=6)
            best_bytes = buf.getvalue()
            best_q = 42
        path.write_bytes(best_bytes)
        after_kb = len(best_bytes) / 1024
        report.append((str(path.relative_to(REPO)), round(before_kb, 1), round(after_kb, 1), im.size, best_q))
    return report


def pack_atlas(files, out_path, cols, tile_size=128, quality=84):
    files = sorted(files)
    rows = math.ceil(len(files) / cols)
    sheet = Image.new("RGBA", (cols * tile_size, rows * tile_size), (0, 0, 0, 0))
    mapping = {}
    sheet_rel = "../" + out_path.relative_to(REPO).as_posix()
    for idx, f in enumerate(files):
        col = idx % cols
        row = idx // cols
        im = Image.open(f).convert("RGBA")
        if im.size != (tile_size, tile_size):
            im = im.resize((tile_size, tile_size), Image.Resampling.LANCZOS)
        sheet.paste(im, (col * tile_size, row * tile_size))
        orig_rel = "../" + f.relative_to(REPO).as_posix()
        mapping[orig_rel] = f"{sheet_rel}#dd_tile={cols}x{rows}:{col},{row}"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="WEBP", quality=quality, method=6)
    return mapping, len(files), out_path.stat().st_size / 1024


def build_icon_atlases():
    ATLAS_DIR.mkdir(parents=True, exist_ok=True)
    full_map = {}
    removed_files = []
    sheets_meta = []

    # 1. Regional dd_equipment (7 regions x 50 = 350 icons -> 7 sheets of 10x5)
    eq_root = REPO / "assets" / "dd_equipment"
    if eq_root.exists():
        for region_dir in sorted(d for d in eq_root.iterdir() if d.is_dir()):
            icons = sorted(region_dir.glob("*.webp"))
            if not icons:
                continue
            out = ATLAS_DIR / f"atlas_eq_{region_dir.name}.webp"
            m, cnt, kb = pack_atlas(icons, out, cols=10, tile_size=128, quality=80)
            full_map.update(m)
            sheets_meta.append((out.name, cnt, round(kb, 1)))
            for f in icons:
                removed_files.append(f.relative_to(REPO).as_posix())
                f.unlink()
            try:
                region_dir.rmdir()
            except OSError:
                pass

    # 2. dd_equipment_q (70 icons -> 1 sheet of 10x7)
    eq_q_root = REPO / "assets" / "dd_equipment_q"
    if eq_q_root.exists():
        icons = sorted(eq_q_root.rglob("*.webp"))
        if icons:
            out = ATLAS_DIR / "atlas_eq_q.webp"
            m, cnt, kb = pack_atlas(icons, out, cols=10, tile_size=128, quality=80)
            full_map.update(m)
            sheets_meta.append((out.name, cnt, round(kb, 1)))
            for f in icons:
                removed_files.append(f.relative_to(REPO).as_posix())
                f.unlink()
            for d in sorted(eq_q_root.rglob("*"), reverse=True):
                if d.is_dir():
                    try:
                        d.rmdir()
                    except OSError:
                        pass

    # 3. dd_slot_icons (10 icons -> 1 sheet of 5x2)
    slot_root = REPO / "assets" / "dd_slot_icons"
    if slot_root.exists():
        icons = sorted(slot_root.glob("*.webp"))
        if icons:
            out = ATLAS_DIR / "atlas_slot_icons.webp"
            m, cnt, kb = pack_atlas(icons, out, cols=5, tile_size=128, quality=86)
            full_map.update(m)
            sheets_meta.append((out.name, cnt, round(kb, 1)))
            for f in icons:
                removed_files.append(f.relative_to(REPO).as_posix())
                f.unlink()

    # 4. dd_class_relics (16 icons -> 1 sheet of 4x4)
    relic_root = REPO / "assets" / "dd_class_relics"
    if relic_root.exists():
        icons = sorted(relic_root.glob("*.webp"))
        if icons:
            out = ATLAS_DIR / "atlas_class_relics.webp"
            m, cnt, kb = pack_atlas(icons, out, cols=4, tile_size=128, quality=86)
            full_map.update(m)
            sheets_meta.append((out.name, cnt, round(kb, 1)))
            for f in icons:
                removed_files.append(f.relative_to(REPO).as_posix())
                f.unlink()

    # Write dd_icon_atlas.js
    atlas_js = f"""/* M5_R40 Icon Sprite-Sheet Atlas Resolver (446 loose icons -> 10 WebP sheets) */
(function () {{
  'use strict';
  const TRANSPARENT_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const ATLAS_MAP = {json.dumps(full_map, ensure_ascii=False, separators=(',', ':'))};
  const TILE_RE = /^([^#]+)#dd_tile=(\\d+)x(\\d+):(\\d+),(\\d+)$/;

  function resolveAtlasUrl(path) {{
    if (typeof path !== 'string' || !path) return path;
    if (path.indexOf('#dd_tile=') !== -1) return path;
    const hit = ATLAS_MAP[path];
    return hit || path;
  }}

  function applyTileToImg(img) {{
    if (!img || img.tagName !== 'IMG') return;
    const rawAttr = img.getAttribute('src') || '';
    if (!rawAttr || rawAttr === TRANSPARENT_GIF) return;
    const mapped = resolveAtlasUrl(rawAttr);
    const m = TILE_RE.exec(mapped);
    if (!m) return;
    const sheet = m[1];
    const cols = parseInt(m[2], 10);
    const rows = parseInt(m[3], 10);
    const col = parseInt(m[4], 10);
    const row = parseInt(m[5], 10);
    const posX = cols > 1 ? ((col / (cols - 1)) * 100).toFixed(4) : '0';
    const posY = rows > 1 ? ((row / (rows - 1)) * 100).toFixed(4) : '0';
    img.dataset.ddAtlasSrc = mapped;
    img.style.backgroundImage = 'url("' + sheet + '")';
    img.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
    img.style.backgroundPosition = posX + '% ' + posY + '%';
    img.style.backgroundRepeat = 'no-repeat';
    img.style.objectFit = 'fill';
    img.setAttribute('src', TRANSPARENT_GIF);
  }}

  function scanTree(root) {{
    if (!root) return;
    if (root.tagName === 'IMG') {{
      applyTileToImg(root);
      return;
    }}
    if (typeof root.querySelectorAll === 'function') {{
      const imgs = root.querySelectorAll('img[src*="#dd_tile="], img[src*="dd_equipment"], img[src*="dd_slot_icons"], img[src*="dd_class_relics"]');
      for (let i = 0; i < imgs.length; i++) applyTileToImg(imgs[i]);
    }}
  }}

  if (typeof window !== 'undefined') {{
    window.__DD_ICON_ATLAS_MAP__ = ATLAS_MAP;
    window.__DD_ATLAS_URL__ = resolveAtlasUrl;
    const prevResolve = window.__DD_RESOLVE_ASSET__;
    window.__DD_RESOLVE_ASSET__ = function (p) {{
      const step1 = resolveAtlasUrl(p);
      return typeof prevResolve === 'function' ? prevResolve(step1) : step1;
    }};
  }}

  if (typeof document !== 'undefined') {{
    if (typeof MutationObserver === 'function') {{
      const mo = new MutationObserver(function (mutations) {{
        for (let i = 0; i < mutations.length; i++) {{
          const mu = mutations[i];
          if (mu.type === 'attributes' && mu.target) {{
            applyTileToImg(mu.target);
          }} else if (mu.addedNodes) {{
            for (let j = 0; j < mu.addedNodes.length; j++) {{
              const n = mu.addedNodes[j];
              if (n && n.nodeType === 1) scanTree(n);
            }}
          }}
        }}
      }});
      const startObs = function () {{
        if (document.documentElement) {{
          mo.observe(document.documentElement, {{
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['src']
          }});
          scanTree(document.documentElement);
        }}
      }};
      if (document.readyState === 'loading') {{
        document.addEventListener('DOMContentLoaded', startObs, {{ once: true }});
      }}
      startObs();
    }}
  }}
}})();
"""
    (DD_RPG / "dd_icon_atlas.js").write_text(atlas_js, encoding="utf-8")

    # Patch dd_equipment_db.js static and dynamic icon paths
    db_path = DD_RPG / "dd_equipment_db.js"
    db_txt = db_path.read_text(encoding="utf-8")
    replaced_static = 0
    for orig_rel, atlas_url in full_map.items():
        if orig_rel in db_txt:
            db_txt = db_txt.replace(orig_rel, atlas_url)
            replaced_static += 1
    # Wrap dynamic return lines in dd_equipment_db.js
    db_txt = db_txt.replace(
        "return `../assets/dd_class_relics/relic_${item.heroRestrict}.webp`;",
        "return (typeof window !== 'undefined' && window.__DD_ATLAS_URL__) ? window.__DD_ATLAS_URL__(`../assets/dd_class_relics/relic_${item.heroRestrict}.webp`) : `../assets/dd_class_relics/relic_${item.heroRestrict}.webp`;",
    )
    db_txt = db_txt.replace(
        "return `../assets/dd_equipment_q/${item.region}/${item.slot}.webp`;",
        "return (typeof window !== 'undefined' && window.__DD_ATLAS_URL__) ? window.__DD_ATLAS_URL__(`../assets/dd_equipment_q/${item.region}/${item.slot}.webp`) : `../assets/dd_equipment_q/${item.region}/${item.slot}.webp`;",
    )
    db_txt = db_txt.replace(
        "return `../assets/dd_equipment_q/${th.region}/${sKey}.webp`;",
        "return (typeof window !== 'undefined' && window.__DD_ATLAS_URL__) ? window.__DD_ATLAS_URL__(`../assets/dd_equipment_q/${th.region}/${sKey}.webp`) : `../assets/dd_equipment_q/${th.region}/${sKey}.webp`;",
    )
    db_path.write_text(db_txt, encoding="utf-8")
    return sheets_meta, removed_files, replaced_static


def bundle_scripts_and_patch_html():
    idx_path = CHIBI / "index.html"
    html = idx_path.read_text(encoding="utf-8")

    sync_files = []
    defer_files = []
    script_re = re.compile(r'<script\b([^>]*)src="(dd_rpg/[^"?]+)(?:\?[^"]*)?"([^>]*)></script>')

    matches = list(script_re.finditer(html))
    for m in matches:
        attrs = m.group(1) + m.group(3)
        rel = m.group(2)
        if rel.endswith(".bundle.js"):
            continue
        if "defer" in attrs or "async" in attrs:
            defer_files.append(rel)
        else:
            sync_files.append(rel)

    assert len(sync_files) == 52, f"Expected 52 sync scripts, found {len(sync_files)}"
    assert len(defer_files) == 10, f"Expected 10 defer scripts, found {len(defer_files)}"

    # Split 52 sync scripts (+ dd_icon_atlas.js prepended) into 2 bundles
    core_list = ["dd_rpg/dd_icon_atlas.js"] + sync_files[:27]
    combat_list = sync_files[27:]
    ui_list = defer_files

    def concat_bundle(file_list, out_name):
        parts = [f"/* M5_R40 Auto-generated bundle: {out_name} ({len(file_list)} modules) */\n"]
        for rel in file_list:
            p = CHIBI / rel
            code = p.read_text(encoding="utf-8")
            parts.append(f"\n/* === MODULE: {rel} === */\n{code}\n;\n")
        out_path = DD_RPG / out_name
        out_path.write_text("".join(parts), encoding="utf-8")
        subprocess.run(["node", "--check", str(out_path)], check=True)
        return out_path, out_path.stat().st_size / 1024

    b1_path, b1_kb = concat_bundle(core_list, "dd_core_data.bundle.js")
    b2_path, b2_kb = concat_bundle(combat_list, "dd_combat_systems.bundle.js")
    b3_path, b3_kb = concat_bundle(ui_list, "dd_ui_polish.bundle.js")

    # Replace sync/defer script block in index.html cleanly
    first_m = matches[0]
    last_m = matches[-1]
    manifest_names = ", ".join(Path(x).name for x in (core_list + combat_list + ui_list))
    replacement = (
        f"<!-- M5_R40 bundled modules ({len(core_list) + len(combat_list) + len(ui_list)}): {manifest_names} -->\n"
        f"<script src=\"dd_rpg/dd_core_data.bundle.js?v=m5r40\"></script>\n"
        f"<script src=\"dd_rpg/dd_combat_systems.bundle.js?v=m5r40\"></script>\n"
        f"<script defer src=\"dd_rpg/dd_ui_polish.bundle.js?v=m5r40\"></script>"
    )
    # Verify nothing non-script/non-comment sits between first_m and last_m
    between = html[first_m.start():last_m.end()]
    non_script_lines = []
    for ln in between.splitlines():
        s = ln.strip()
        if not s or s.startswith("<script") or s.startswith("<!--"):
            continue
        non_script_lines.append(ln)
    if non_script_lines:
        raise RuntimeError(f"Unexpected non-script lines inside script block: {non_script_lines[:5]}")

    new_html = html[:first_m.start()] + replacement + html[last_m.end():]
    idx_path.write_text(new_html, encoding="utf-8")

    # Update sw.js cache version and CORE_SHELL
    sw_path = CHIBI / "sw.js"
    if sw_path.exists():
        sw_txt = sw_path.read_text(encoding="utf-8")
        sw_txt = re.sub(r"overload-chibi-dungeon-m5r\d+-v\d+", "overload-chibi-dungeon-m5r40-v1", sw_txt)
        if "dd_core_data.bundle.js" not in sw_txt:
            sw_txt = sw_txt.replace(
                "'./dd_rpg/dd_save_guard.js?v=m5r38',",
                "'./dd_rpg/dd_core_data.bundle.js?v=m5r40',\n  './dd_rpg/dd_combat_systems.bundle.js?v=m5r40',\n  './dd_rpg/dd_ui_polish.bundle.js?v=m5r40',",
            )
        sw_path.write_text(sw_txt, encoding="utf-8")

    return {
        "core_bundle_kb": round(b1_kb, 1),
        "combat_bundle_kb": round(b2_kb, 1),
        "ui_bundle_kb": round(b3_kb, 1),
        "index_lines": len(new_html.splitlines()),
        "sync_scripts_before": len(sync_files),
        "defer_scripts_before": len(defer_files),
    }


def count_runtime_files():
    total = 0
    over_450 = []
    for root_name in ["assets", "chibi-dungeon"]:
        for dirpath, dirnames, filenames in os.walk(REPO / root_name):
            norm = dirpath.replace("\\", "/")
            if "/4k" in norm or norm.endswith("/4k") or "qa_baseline" in norm:
                dirnames[:] = []
                continue
            for fn in filenames:
                p = Path(dirpath) / fn
                total += 1
                if p.suffix.lower() in {".webp", ".png", ".jpg", ".jpeg"}:
                    kb = p.stat().st_size / 1024
                    if kb > 450:
                        over_450.append((p.relative_to(REPO).as_posix(), round(kb, 1)))
    return total, over_450


if __name__ == "__main__":
    bg_rep = recompress_large_backgrounds()
    print("=== 1. Recompressed BGs (target <=220KB) ===")
    for row in bg_rep:
        print(f"  {row[0]}: {row[1]}KB -> {row[2]}KB {row[3]} q={row[4]}")

    sheets_meta, removed_files, replaced_static = build_icon_atlases()
    print(f"\n=== 2. Icon Atlases ({len(sheets_meta)} sheets, {len(removed_files)} loose icons removed, {replaced_static} static refs mapped) ===")
    for s in sheets_meta:
        print(f"  assets/dd_atlases/{s[0]}: {s[1]} tiles, {s[2]}KB")

    b_rep = bundle_scripts_and_patch_html()
    print(f"\n=== 3. Script Bundles ===")
    print(f"  sync: {b_rep['sync_scripts_before']} -> 2 (core={b_rep['core_bundle_kb']}KB, combat={b_rep['combat_bundle_kb']}KB)")
    print(f"  defer: {b_rep['defer_scripts_before']} -> 1 (ui={b_rep['ui_bundle_kb']}KB)")
    print(f"  index.html lines: {b_rep['index_lines']}")

    total_files, over_450 = count_runtime_files()
    print(f"\n=== 4. Budget Audit ===")
    print(f"  Total runtime files (excl 4k & qa_baseline): {total_files} (target < 1200)")
    print(f"  Images > 450KB: {len(over_450)} -> {over_450}")
    # Save removed_files list for MANIFEST handoff
    (REPO / "tools" / "m5_r40_removed_files.json").write_text(
        json.dumps(removed_files, ensure_ascii=False, indent=2), encoding="utf-8"
    )
