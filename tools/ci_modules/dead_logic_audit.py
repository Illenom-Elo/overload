import subprocess as _c1_subprocess
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

def run_dead_logic_callgraph_audit(repo_root: Path) -> dict:
    if shutil.which("node") is None:
        return {"passed": False, "checks_ok": [], "failures": ["node_missing_fail_closed_m6"], "dead_exports": []}
    """Hard Gate: Scan exported combat/status/tick/rig/juice/tooltip/vfx functions across dd_*.js.
    Any exported runtime gameplay mechanic with 0 active call sites in index.html + dd_*.js = HARD FAIL.
    Explicitly excludes designated test/CI harnesses (createTestParty, simulateBattle, audit*Integrity).
    """
    import re as _re
    target_files = [
        "dd_combat_engine.js",
        "dd_dd_rig_engine.js",
        "dd_puppet_juice.js",
        "dd_combat_tooltip.js",
        "dd_vfx_perf_guard.js",
        "dd_sanctuary_ux.js",
        "dd_save_guard.js",
    ]
    harness_allow = {
        "createTestParty",
        "simulateBattle",
        "auditRigPartCoverage",
    }
    dd_dir = repo_root / "chibi-dungeon" / "dd_rpg"
    idx_html = (repo_root / "chibi-dungeon" / "index.html").read_text(encoding="utf-8", errors="replace")

    def _strip_comments(src: str) -> str:
        src = _re.sub(r"//[^\n]*", "", src)
        src = _re.sub(r"/\*[\s\S]*?\*/", "", src)
        return src

    sources = {"index.html": _strip_comments(idx_html)}
    for fp in sorted(dd_dir.glob("dd_*.js")):
        if fp.name.endswith(".bundle.js"):
            continue
        sources[fp.name] = _strip_comments(fp.read_text(encoding="utf-8", errors="replace"))

    node_probe = r"""
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = process.argv[1];
const dir = path.join(root, 'chibi-dungeon', 'dd_rpg');
const idxHtml = fs.readFileSync(path.join(root, 'chibi-dungeon', 'index.html'), 'utf8');
const files = [];
const scRe = /<script\s+[^>]*src=["']dd_rpg\/(dd_[a-z0-9_.]+\.js)(?:\?[^"']*)?["'][^>]*>/gi;
let _m;
while ((_m = scRe.exec(idxHtml)) !== null) {
  const sf = _m[1];
  if (sf.endsWith('.bundle.js')) {
    const bp = path.join(dir, sf);
    if (fs.existsSync(bp)) {
      const bTxt = fs.readFileSync(bp, 'utf8');
      const modRe = /\/\* === MODULE: dd_rpg\/(dd_[a-z0-9_]+\.js) === \*\//g;
      let _mm;
      while ((_mm = modRe.exec(bTxt)) !== null) {
        if (!files.includes(_mm[1])) files.push(_mm[1]);
      }
    }
  } else if (!files.includes(sf)) {
    files.push(sf);
  }
}
if (!files.length || files[0] !== 'dd_event_bus.js') {
  throw new Error('index.html script order violation: dd_event_bus.js must be 1st, got ' + files[0]);
}
const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, Set, Map, RegExp, parseInt, parseFloat, isNaN, isFinite,
  document: { readyState: 'complete', addEventListener(){}, createElement: () => ({ style: { setProperty(){} }, classList: { add(){}, remove(){}, contains(){ return false; } }, setAttribute(){}, getAttribute: () => null, appendChild(){}, remove(){}, addEventListener(){}, querySelector: () => null, querySelectorAll: () => [] }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], head: { appendChild(){} }, body: { appendChild(){} } },
  localStorage: { getItem: () => null, setItem(){}, removeItem(){} },
  navigator: { userAgent: 'node' }, location: { href: '', search: '' },
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, setTimeout: () => 0, clearTimeout: () => {},
  setInterval: () => 0, clearInterval: () => {},
  addEventListener(){}, removeEventListener(){}, matchMedia: () => ({ matches: false }),
  performance: { now: () => 0 }
};
ctx.globalThis = ctx; ctx.self = ctx; ctx.window = ctx;
const targetSet = new Set(['dd_reactions.js','dd_skill_evolution.js','dd_dd_systems.js','dd_retention_mechanics.js','dd_audio_sfx.js','dd_combat_engine.js','dd_dd_rig_engine.js','dd_puppet_juice.js','dd_combat_tooltip.js','dd_vfx_perf_guard.js','dd_sanctuary_ux.js','dd_save_guard.js']);
const prevKeys = new Set(Object.keys(ctx));
const exportsOut = [];
for (const f of files) {
  const p = path.join(dir, f);
  if (!fs.existsSync(p)) continue;
  vm.runInNewContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  for (const k of Object.keys(ctx)) {
    if (prevKeys.has(k)) continue;
    prevKeys.add(k);
    if (!targetSet.has(f)) continue;
    const v = ctx[k];
    if (typeof v === 'function') exportsOut.push({ file: f, ns: 'window', name: k });
    else if (v && typeof v === 'object' && !Array.isArray(v) && k.startsWith('DD')) {
      for (const mk of Object.keys(v)) {
        if (typeof v[mk] === 'function') exportsOut.push({ file: f, ns: k, name: mk });
      }
    }
  }
}
console.log(JSON.stringify(exportsOut));
"""
    proc = _c1_subprocess.run(
        ["node", "-", str(repo_root)],
        input="if (process.argv[1] === '-') process.argv.splice(1, 1);\n" + node_probe,
        capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=25,
    )
    if proc.returncode != 0:
        return {"passed": False, "checks_ok": [], "failures": [f"dead_logic_probe_error:{proc.stderr.strip()[:180]}"], "dead_exports": []}
    exported = json.loads(proc.stdout.strip() or "[]")
    dead = []
    scanned = 0
    for item in exported:
        fname, ns, name = item["file"], item["ns"], item["name"]
        if name in harness_allow or name.startswith("audit"):
            continue
        scanned += 1
        ext_calls = 0
        pat = _re.compile(r"\b" + _re.escape(name) + r"\s*(?:\(|\.(?:call|apply)\s*\()")
        for sf, txt in sources.items():
            if sf == fname:
                continue
            ext_calls += len(pat.findall(txt))
        own = sources.get(fname, "")
        all_own = len(_re.findall(r"\b" + _re.escape(name) + r"\s*\(", own))
        defs_own = len(_re.findall(r"(?:function\s+" + _re.escape(name) + r"\s*\(|" + _re.escape(name) + r"\s*:\s*function\s*\()", own))
        int_calls = max(0, all_own - defs_own)
        if ext_calls == 0 and int_calls == 0:
            dead.append(f"{fname}:{ns}.{name}")
    # Second-order dead logic: Bidirectional Event-Bus audit (on/once vs emit/emitThrottled)
    on_events = set()
    emit_events = set()
    for _sf, _txt in sources.items():
        for _m in _re.finditer(r"DDEvents\.(?:on|once)\(\s*['\"]([a-zA-Z0-9_:\-]+)['\"]", _txt):
            on_events.add(_m.group(1))
        for _m in _re.finditer(r"DDEvents\.(?:emit|emitThrottled)\(\s*['\"]([a-zA-Z0-9_:\-]+)['\"]", _txt):
            emit_events.add(_m.group(1))
    orphan_listeners = sorted(on_events - emit_events)
    orphan_emitters = sorted(emit_events - on_events)
    orphan_events = sorted(set(orphan_listeners) | set(orphan_emitters))

    failures_out = []
    checks_out = []
    if dead:
        failures_out.append(f"dead_logic_callgraph_failed(dead={len(dead)}/{scanned}:{','.join(dead[:8])})")
    else:
        checks_out.append(f"dead_logic_callgraph_ok(scanned={scanned},dead=0)")
    if orphan_listeners or orphan_emitters:
        failures_out.append(
            f"event_bus_bidirectional_failed(on_minus_emit={len(orphan_listeners)}:{','.join(orphan_listeners[:6])},"
            f"emit_minus_on={len(orphan_emitters)}:{','.join(orphan_emitters[:6])})"
        )
    else:
        checks_out.append(f"event_bus_bidirectional_ok(on={len(on_events)},emit={len(emit_events)},orphans=0)")

    # Third-order dead UI hook audit: every getElementById('X') in dd_*.js must exist in index.html or be dynamically created
    known_dom_ids = set(_re.findall(r'\bid=["\']([a-zA-Z0-9_\-]+)["\']', idx_html))
    known_dom_ids.update(_re.findall(r'\.id\s*=\s*["\']([a-zA-Z0-9_\-]+)["\']', idx_html))
    for _sf, _txt in sources.items():
        if _sf == "index.html":
            continue
        known_dom_ids.update(_re.findall(r'\bid=["\']([a-zA-Z0-9_\-]+)["\']', _txt))
        known_dom_ids.update(_re.findall(r'\.id\s*=\s*["\']([a-zA-Z0-9_\-]+)["\']', _txt))
    missing_dom_ids = sorted({
        f"{_sf}:{_m.group(1)}"
        for _sf, _txt in sources.items() if _sf != "index.html"
        for _m in _re.finditer(r"getElementById\(\s*['\"]([a-zA-Z0-9_\-]+)['\"]\s*\)", _txt)
        if _m.group(1) not in known_dom_ids
    })
    if missing_dom_ids:
        failures_out.append(f"dom_anchor_integrity_failed(missing={len(missing_dom_ids)}:{','.join(missing_dom_ids[:8])})")
    else:
        checks_out.append("dom_anchor_integrity_ok(missing=0)")
    return {
        "passed": len(failures_out) == 0,
        "scanned": scanned,
        "dead_count": len(dead),
        "dead_exports": dead,
        "event_bus_subscribed": len(on_events),
        "event_bus_emitted": len(emit_events),
        "event_bus_orphan_listeners": orphan_listeners,
        "event_bus_orphan_emitters": orphan_emitters,
        "event_bus_orphan_count": len(orphan_events),
        "event_bus_orphans": orphan_events,
        "checks_ok": checks_out,
        "failures": failures_out,
    }


