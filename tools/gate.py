#!/usr/bin/env python3
"""gate.py — quality gates for the 无限超载 (Overload) multi-game repo.

Runs against ``git diff BASE..HEAD`` of the current worktree:
  G1 whitelist  : every changed path must match games.json[game].whitelist
  G2 budget     : adds/dels churn + net add + entry-file line cap
  G3 art lock   : chibi SVG rig size/4K refs, ../assets/ refs never decrease,
                  inline <svg> node count per changed HTML
  G4 syntax     : node --check on changed *.js and inline <script> of changed HTML
  G5 runtime    : local http.server + Playwright(msedge) smoke (errors, canvas,
                  mobile overflow, minimal state advance)
  G6 visual     : optional Pillow pixel diff against baselines/<game>/<viewport>/*.png

Exit code 0 = all PASS/SKIP; 1 = at least one FAIL.

CLI:
    python tools/gate.py --game survivor --base origin/main
"""
from __future__ import annotations

import argparse
import fnmatch
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))

DIFF_REF = "../assets/"
INLINE_SVG = re.compile(r"<svg[\s>]", re.I)
SCRIPT_RE = re.compile(r"<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>", re.I | re.S)
TYPE_RE = re.compile(r"""type\s*=\s*["']([^"']+)["']""", re.I)
SRC_RE = re.compile(r"""\bsrc\s*=""", re.I)


def _reconfigure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def run(cmd, cwd=None, timeout=120):
    try:
        cp = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True,
                            encoding="utf-8", errors="replace", timeout=timeout)
        return cp.returncode, cp.stdout, cp.stderr
    except FileNotFoundError as e:
        return 127, "", str(e)
    except subprocess.TimeoutExpired:
        return 124, "", "timeout"


def repo_root(cwd: str) -> str:
    rc, out, _ = run(["git", "rev-parse", "--show-toplevel"], cwd=cwd)
    if rc != 0:
        raise SystemExit("not inside a git worktree")
    return out.strip()


def git_show(root: str, spec: str):
    """Return file content at <rev>:<path>, or None."""
    rc, out, _ = run(["git", "show", spec], cwd=root)
    return out if rc == 0 else None


def count_lines(text: str) -> int:
    if not text:
        return 0
    n = text.count("\n")
    if not text.endswith("\n"):
        n += 1
    return n


def find_node() -> str | None:
    node = shutil.which("node")
    if node:
        return node
    candidates = [
        r"C:\Program Files\nodejs\node.exe",
        r"C:\Program Files (x86)\nodejs\node.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\nodejs\node.exe"),
        os.path.expandvars(r"%APPDATA%\npm\node.exe"),
    ]
    try:
        import playwright
        candidates.append(os.path.join(os.path.dirname(playwright.__file__),
                                       "driver", "node.exe"))
    except Exception:
        pass
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    return None


class Gate:
    def __init__(self, name: str, status: str, detail: str, evidence=None):
        self.name = name
        self.status = status
        self.detail = detail
        self.evidence = evidence or {}

    def line(self) -> str:
        return f"[{self.status}] {self.name}: {self.detail}"

    def as_dict(self) -> dict:
        return {"gate": self.name, "status": self.status,
                "detail": self.detail, "evidence": self.evidence}


def match_whitelist(path: str, patterns) -> bool:
    p = path.lower()
    for pat in patterns:
        pat = pat.lower()
        if pat.endswith("/*"):
            prefix = pat[:-1]  # keep trailing slash
            if p.startswith(prefix) and len(p) > len(prefix):
                return True
        elif fnmatch.fnmatchcase(p, pat):
            return True
    return False


# --------------------------------------------------------------------------- G1
def gate_whitelist(root: str, base: str, game: str, cfg: dict, all_games: dict) -> Gate:
    rc, out, err = run(["git", "diff", "--name-only", "--no-renames", f"{base}..HEAD"], cwd=root)
    if rc != 0:
        return Gate("G1 whitelist", "FAIL", f"git diff failed: {err.strip()[:200]}")
    names = [n.strip() for n in out.splitlines() if n.strip()]
    if not names:
        return Gate("G1 whitelist", "FAIL", f"no changes between {base}..HEAD")

    deny_prefix = ["assets/", "baselines/", "tools/", "shared/"]
    deny_exact = {"games.json", "server_telemetry.js", "index.html", "dd_mode.html"}
    for g, gcfg in all_games.items():
        if g != game:
            deny_prefix.append(str(gcfg.get("dir", g)).strip("/") + "/")
    patterns = cfg.get("whitelist", [])

    offenders = []
    for n in names:
        low = n.lower()
        if any(low.startswith(p) for p in deny_prefix) or low in deny_exact:
            offenders.append((n, "readonly/denylisted"))
        elif not match_whitelist(n, patterns):
            offenders.append((n, "not in whitelist"))
    if offenders:
        detail = "; ".join(f"{n} ({why})" for n, why in offenders[:8])
        return Gate("G1 whitelist", "FAIL", f"{len(offenders)} path(s) rejected: {detail}",
                    {"files": names, "offenders": offenders})
    return Gate("G1 whitelist", "PASS", f"{len(names)} file(s) all inside whitelist {patterns}",
                {"files": names})


# --------------------------------------------------------------------------- G2
def gate_budget(root: str, base: str, cfg: dict) -> Gate:
    rc, out, err = run(["git", "diff", "--numstat", "--no-renames", f"{base}..HEAD"], cwd=root)
    if rc != 0:
        return Gate("G2 budget", "FAIL", f"git diff --numstat failed: {err.strip()[:200]}")
    adds = dels = 0
    binary = []
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) < 3:
            continue
        a, d = parts[0], parts[1]
        if a == "-" or d == "-":
            binary.append(parts[-1])
            continue
        adds += int(a)
        dels += int(d)
    b = cfg["budget"]
    entry = f"{cfg.get('dir', '')}/{cfg.get('entry', 'index.html')}".strip("/")
    entry_text = git_show(root, f"HEAD:{entry}")
    entry_lines = count_lines(entry_text) if entry_text is not None else -1

    records = {
        "adds": adds, "dels": dels, "churn": adds + dels,
        "net_add": adds - dels, "binary": binary,
        "entry": entry, "entry_lines": entry_lines,
        "limits": b,
    }
    problems = []
    if adds + dels > b["addsDels"]:
        problems.append(f"churn {adds + dels} > {b['addsDels']}")
    if adds - dels > b["netAdd"]:
        problems.append(f"net add {adds - dels} > {b['netAdd']}")
    if entry_lines < 0:
        problems.append(f"entry file missing: {entry}")
    elif entry_lines > b["entryLines"]:
        problems.append(f"entry {entry} has {entry_lines} lines > {b['entryLines']}")
    if problems:
        return Gate("G2 budget", "FAIL", "; ".join(problems), records)
    return Gate("G2 budget", "PASS",
                f"churn {adds + dels}/{b['addsDels']}, net +{adds - dels}/{b['netAdd']}, "
                f"entry {entry_lines}/{b['entryLines']}", records)


# --------------------------------------------------------------------------- G3
def gate_art(root: str, base: str, cfg: dict) -> Gate:
    problems, evidence = [], {}
    rig_path = "chibi-dungeon/dd_rpg/dd_chibi_svg.js"
    rig = git_show(root, f"HEAD:{rig_path}")
    if rig is None:
        problems.append(f"missing {rig_path}")
    else:
        rig_lines = count_lines(rig)
        evidence["rig_lines"] = rig_lines
        if rig_lines > 200:
            problems.append(f"{rig_path} has {rig_lines} lines > 200")
        if DIFF_REF + "dd_heroes/4k/" not in rig:
            problems.append(f"{rig_path} lost the {DIFF_REF}dd_heroes/4k/ reference")

    rc, out, _ = run(["git", "diff", "--name-only", "--no-renames", f"{base}..HEAD"], cwd=root)
    changed = [n.strip() for n in out.splitlines() if n.strip()] if rc == 0 else []

    ref_evidence = {}
    max_svg = int(cfg.get("artPolicy", {}).get("maxInlineSvgNode", 20))
    svg_evidence = {}
    for name in changed:
        head_text = git_show(root, f"HEAD:{name}")
        if head_text is None:
            continue
        if "\x00" in head_text:
            continue  # binary
        base_text = git_show(root, f"{base}:{name}") or ""
        head_refs = head_text.count(DIFF_REF)
        base_refs = base_text.count(DIFF_REF)
        if head_refs < base_refs:
            ref_evidence[name] = {"base": base_refs, "head": head_refs}
            problems.append(f"{name}: {DIFF_REF} refs dropped {base_refs} -> {head_refs}")
        if name.lower().endswith((".html", ".htm")):
            svg_nodes = len(INLINE_SVG.findall(head_text))
            svg_evidence[name] = svg_nodes
            if svg_nodes > max_svg:
                problems.append(f"{name}: {svg_nodes} inline <svg> nodes > {max_svg}")
    evidence["assets_refs"] = ref_evidence
    evidence["inline_svg_nodes"] = svg_evidence
    if problems:
        return Gate("G3 art lock", "FAIL", "; ".join(problems), evidence)
    return Gate("G3 art lock", "PASS",
                f"rig {evidence.get('rig_lines')} lines, 4K ref present, "
                f"assets refs preserved on {len(changed)} changed file(s)", evidence)


# --------------------------------------------------------------------------- G4
def _node_check(node: str, source: str, suffix: str, label: str, tmpdir: str):
    fd, path = tempfile.mkstemp(dir=tmpdir, suffix=suffix)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(source)
        rc, out, err = run([node, "--check", path], timeout=120)
        if rc != 0:
            return None, f"{label}: {err.strip()[:400] or out.strip()[:400]}"
        return True, None
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


def gate_syntax(root: str, base: str) -> Gate:
    node = find_node()
    if not node:
        return Gate("G4 syntax", "FAIL", "node executable not found; cannot verify JS syntax")
    rc, out, _ = run(["git", "diff", "--name-only", "--no-renames", f"{base}..HEAD"], cwd=root)
    changed = [n.strip() for n in out.splitlines() if n.strip()] if rc == 0 else []
    checked_js, checked_inline, problems = [], {}, []
    tmpdir = tempfile.mkdtemp(prefix="gate_syntax_")
    try:
        for name in changed:
            low = name.lower()
            if low.endswith(".js") or low.endswith(".mjs"):
                src = git_show(root, f"HEAD:{name}")
                if src is None:
                    continue
                ok, err = _node_check(node, src, ".mjs" if low.endswith(".mjs") else ".js", name, tmpdir)
                if not ok:
                    problems.append(err)
                checked_js.append(name)
            elif low.endswith((".html", ".htm")):
                src = git_show(root, f"HEAD:{name}")
                if src is None:
                    continue
                n_inline = 0
                for m in SCRIPT_RE.finditer(src):
                    attrs, body = m.group("attrs"), m.group("body")
                    if SRC_RE.search(attrs):
                        continue
                    tm = TYPE_RE.search(attrs)
                    typ = (tm.group(1).strip().lower() if tm else "")
                    if "json" in typ or "template" in typ or typ in ("text/plain", "text/html"):
                        continue
                    if not body.strip():
                        continue
                    suffix = ".mjs" if "module" in typ else ".js"
                    n_inline += 1
                    ok, err = _node_check(node, body, suffix, f"{name} inline#<script {typ or 'classic'}>", tmpdir)
                    if not ok:
                        problems.append(err)
                checked_inline[name] = n_inline
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    ev = {"node": node, "js": checked_js, "inline_scripts": checked_inline}
    if problems:
        return Gate("G4 syntax", "FAIL", "; ".join(problems[:4]), ev)
    return Gate("G4 syntax", "PASS",
                f"node --check ok on {len(checked_js)} js file(s) and "
                f"{sum(checked_inline.values())} inline script(s)", ev)


# --------------------------------------------------------------------------- G5
def free_port(start: int) -> int:
    for port in range(start, start + 60):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError(f"no free port near {start}")


def wait_http(url: str, timeout: float = 15.0) -> bool:
    end = time.time() + timeout
    while time.time() < end:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status < 500:
                    return True
        except Exception:
            time.sleep(0.3)
    return False


CANVAS_SIG_JS = """() => {
  const cs = [...document.querySelectorAll('canvas')];
  if (!cs.length) return null;
  const c = cs.map(c => ({w: c.width, h: c.height})).filter(x => x.w > 0 && x.h > 0)[0];
  if (!c) return null;
  const cv = cs.find(x => x.width === c.w && x.height === c.h);
  try {
    const ctx = cv.getContext('2d');
    if (!ctx) return 'no2d';
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 997) s = (s * 31 + d[i]) >>> 0;
    return s;
  } catch (e) {
    return 'err:' + String(e).slice(0, 40);
  }
}"""


class E2E:
    def __init__(self):
        self.errors = {"pageerror": [], "console_error": [], "http": []}
        self.notes = []

    def attach(self, page, tag: str):
        page.on("pageerror", lambda e: self.errors["pageerror"].append(f"[{tag}] {e}"))

        def on_console(m):
            if m.type != "error":
                return
            url = ""
            try:
                url = (m.location or {}).get("url", "") or ""
            except Exception:
                pass
            if "/api/" in url:  # telemetry / save endpoints are out of scope
                return
            self.errors["console_error"].append(f"[{tag}] {m.text[:300]}")

        page.on("console", on_console)

        def on_response(resp):
            try:
                st = resp.status
                url = resp.url
            except Exception:
                return
            if st < 400:
                return
            if "/api/" in url or url.rstrip("/").endswith("favicon.ico"):
                return
            self.errors["http"].append(f"[{tag}] {st} {url}")

        page.on("response", on_response)


def _click_js(page, selector: str) -> bool:
    try:
        return bool(page.evaluate("""(sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          el.click();
          return true;
        }""", selector))
    except Exception:
        return False


def _launch(p):
    try:
        return p.chromium.launch(channel="msedge", headless=True, args=["--disable-gpu"]), "msedge"
    except Exception:
        return p.chromium.launch(headless=True, args=["--disable-gpu"]), "chromium"


def gate_runtime(root: str, game: str, cfg: dict, outdir: str) -> Gate:
    from playwright.sync_api import sync_playwright

    dev_port = int(cfg.get("devPort", 8000))
    port = free_port(dev_port)
    entry_url = f"http://127.0.0.1:{port}/{cfg.get('dir', game)}/{cfg.get('entry', 'index.html')}"
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
        cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.makedirs(outdir, exist_ok=True)
    try:
        if not wait_http(f"http://127.0.0.1:{port}/"):
            return Gate("G5 runtime", "FAIL", f"local http.server did not answer on port {port}")
        e2e = E2E()
        problems = []
        evidence = {"port": port, "url": entry_url}
        with sync_playwright() as p:
            browser, channel = _launch(p)
            evidence["channel"] = channel
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            e2e.attach(page, "desktop")
            page.goto(entry_url, wait_until="domcontentloaded", timeout=45000)
            page.wait_for_timeout(3500)

            canvases = page.evaluate("""() => [...document.querySelectorAll('canvas')]
                .map(c => ({w: c.width, h: c.height}))""")
            evidence["canvases"] = canvases
            live = [c for c in canvases if c["w"] > 0 and c["h"] > 0]
            if not live:
                problems.append("no canvas with w/h > 0")

            if game == "survivor":
                before = page.evaluate(CANVAS_SIG_JS)
                clicked = False
                for sel in ("#btnStartGame", "button:has-text('启动超载协议')"):
                    try:
                        el = page.locator(sel).first
                        if el.count() and el.is_visible():
                            el.click(timeout=4000)
                            clicked = True
                            break
                    except Exception:
                        continue
                if not clicked:
                    clicked = _click_js(page, "#btnStartGame")
                evidence["start_clicked"] = clicked
                if not clicked:
                    problems.append("survivor start button (#btnStartGame) not clickable")
                page.wait_for_timeout(1800)
                sigs = []
                for _ in range(3):
                    sigs.append(page.evaluate(CANVAS_SIG_JS))
                    page.wait_for_timeout(700)
                evidence["canvas_signatures"] = sigs
                if before is not None and sigs and before == sigs[0] == sigs[1] == sigs[2]:
                    evidence["possibly_frozen"] = True
                    problems.append("possibly_frozen: canvas never changed after start")
                elif before is not None and all(s == before for s in sigs):
                    evidence["possibly_frozen"] = True
                    problems.append("canvas unchanged after start (state did not advance)")
                else:
                    evidence["possibly_frozen"] = False
            elif game == "chibi-dungeon":
                _click_js(page, "#btnQuickLaunch")
                page.wait_for_timeout(700)
                _click_js(page, "#regionMapGrid [data-launch]")
                page.wait_for_timeout(1800)
                skill_btns = page.locator(".dd-skill-btn").count()
                enemies = page.evaluate("""() => {
                    const f = document.getElementById('enemyFormation');
                    return f ? f.children.length : 0;
                }""")
                evidence["skill_buttons"] = skill_btns
                evidence["enemy_nodes"] = enemies
                if skill_btns == 0 and enemies == 0:
                    problems.append("chibi dungeon did not expose skill buttons or enemies after launch")
                progress_before = page.evaluate("""() => {
                    const el = document.getElementById('mapProgressLabel');
                    return el ? el.textContent : '';
                }""")
                advanced = _click_js(page, "#btnWalkFwd") or _click_js(page, "#btnMobWalkFwd")
                page.wait_for_timeout(1200)
                progress_after = page.evaluate("""() => {
                    const el = document.getElementById('mapProgressLabel');
                    return el ? el.textContent : '';
                }""")
                evidence["advance_clicked"] = advanced
                evidence["progress"] = [progress_before, progress_after]
                if not advanced:
                    problems.append("chibi forward button not found/clickable")
                canvases2 = page.evaluate("""() => [...document.querySelectorAll('canvas')]
                    .map(c => ({w: c.width, h: c.height}))""")
                evidence["canvases_after_launch"] = canvases2
                if not any(c["w"] > 0 and c["h"] > 0 for c in canvases2):
                    problems.append("no visible canvas after entering dungeon")
                evidence["possibly_frozen"] = None  # not evaluated (static scenes) - not fabricated
            else:
                problems.append(f"no runtime script defined for game {game}")

            page.screenshot(path=os.path.join(outdir, "desktop.png"))

            mobile = browser.new_context(viewport={"width": 390, "height": 844},
                                         is_mobile=True, has_touch=True)
            mpage = mobile.new_page()
            e2e.attach(mpage, "mobile")
            mpage.goto(entry_url, wait_until="domcontentloaded", timeout=45000)
            mpage.wait_for_timeout(3000)
            metrics = mpage.evaluate("""() => ({
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            })""")
            evidence["mobile_metrics"] = metrics
            if metrics["sw"] > metrics["iw"] + 2:
                problems.append(f"mobile overflow: scrollWidth {metrics['sw']} > innerWidth {metrics['iw']} + 2")
            mpage.screenshot(path=os.path.join(outdir, "mobile.png"))
            mobile.close()
            ctx.close()
            browser.close()

        evidence["errors"] = {k: v[:10] for k, v in e2e.errors.items()}
        if e2e.errors["pageerror"]:
            problems.append(f"{len(e2e.errors['pageerror'])} pageerror(s): {e2e.errors['pageerror'][0]}")
        if e2e.errors["console_error"]:
            problems.append(f"{len(e2e.errors['console_error'])} console.error(s): {e2e.errors['console_error'][0]}")
        if e2e.errors["http"]:
            problems.append(f"{len(e2e.errors['http'])} non-/api 4xx/5xx: {e2e.errors['http'][0]}")
        if problems:
            return Gate("G5 runtime", "FAIL", "; ".join(problems[:5]), evidence)
        return Gate("G5 runtime", "PASS",
                    f"0 pageerror, 0 console.error, 0 bad HTTP; canvas ok; mobile {metrics['iw']}px no overflow",
                    evidence)
    except Exception as e:
        return Gate("G5 runtime", "FAIL", f"E2E crashed: {type(e).__name__}: {str(e)[:400]}")
    finally:
        try:
            server.terminate()
            server.wait(timeout=5)
        except Exception:
            try:
                server.kill()
            except Exception:
                pass


# --------------------------------------------------------------------------- G6
def gate_visual(root: str, game: str, outdir: str) -> Gate:
    try:
        from PIL import Image, ImageChops
    except Exception:
        return Gate("G6 visual", "SKIP", "Pillow not installed")
    base_dir = os.path.join(root, "baselines", game)
    if not os.path.isdir(base_dir):
        return Gate("G6 visual", "SKIP", f"no baselines at baselines/{game}/")
    shots = {"desktop": os.path.join(outdir, "desktop.png"),
             "mobile": os.path.join(outdir, "mobile.png")}
    results, problems, warns = {}, [], []
    for name in sorted(os.listdir(base_dir)):
        vdir = os.path.join(base_dir, name)
        if not os.path.isdir(vdir):
            continue
        viewport = "mobile" if "mobile" in name.lower() else "desktop"
        shot = shots.get(viewport)
        pngs = [f for f in os.listdir(vdir) if f.lower().endswith(".png")]
        if not shot or not os.path.isfile(shot) or not pngs:
            continue
        try:
            cur = Image.open(shot).convert("RGB")
            diffs = []
            for png in pngs:
                ref = Image.open(os.path.join(vdir, png)).convert("RGB")
                c = cur.resize(ref.size)
                diff = ImageChops.difference(c, ref)
                hist = diff.convert("L").histogram()
                total = ref.size[0] * ref.size[1]
                differing = sum(hist[25:])
                ratio = differing / total if total else 0.0
                diffs.append((png, round(ratio * 100, 2)))
            results[name] = diffs
            worst = max(r for _, r in diffs)
            if worst > 15:
                problems.append(f"{name}: pixel diff {worst}% > 15%")
            elif worst > 5:
                warns.append(f"{name}: pixel diff {worst}% (5-15% WARN)")
        except Exception as e:
            problems.append(f"{name}: compare failed {e}")
    if problems:
        return Gate("G6 visual", "FAIL", "; ".join(problems), {"baselines": results})
    if warns:
        return Gate("G6 visual", "WARN", "; ".join(warns), {"baselines": results})
    return Gate("G6 visual", "PASS", f"pixel diff within 5% ({len(results)} viewport folder(s))",
                {"baselines": results})


# --------------------------------------------------------------------------- main
def main() -> int:
    _reconfigure_stdio()
    ap = argparse.ArgumentParser(description="Quality gates for the Overload multi-game repo.")
    ap.add_argument("--game", required=True, help="game key in games.json (survivor / chibi-dungeon)")
    ap.add_argument("--base", default="origin/main", help="BASE revision (default origin/main)")
    ap.add_argument("--json", default="", help="optional path to write JSON summary")
    ap.add_argument("--out", default="", help="artifact dir for screenshots (default temp)")
    args = ap.parse_args()

    root = repo_root(os.getcwd())
    games_path = os.path.join(root, "games.json")
    with open(games_path, encoding="utf-8") as f:
        registry = json.load(f)
    games = registry.get("games", {})
    if args.game not in games:
        print(f"[FAIL] unknown game {args.game}; known: {list(games)}")
        return 1
    cfg = games[args.game]

    rc, base_sha, err = run(["git", "rev-parse", "--verify", args.base + "^{commit}"], cwd=root)
    if rc != 0:
        print(f"[FAIL] cannot resolve base {args.base}: {err.strip()[:200]}")
        return 1
    base_sha = base_sha.strip()
    rc, head_sha, _ = run(["git", "rev-parse", "HEAD"], cwd=root)
    head_sha = head_sha.strip()

    outdir = args.out or tempfile.mkdtemp(prefix=f"gate_{args.game}_")
    os.makedirs(outdir, exist_ok=True)

    print(f"gate: game={args.game} base={base_sha[:12]} head={head_sha[:12]} root={root}")
    gates = [
        gate_whitelist(root, base_sha, args.game, cfg, games),
        gate_budget(root, base_sha, cfg),
        gate_art(root, base_sha, cfg),
        gate_syntax(root, base_sha),
        gate_runtime(root, args.game, cfg, outdir),
        gate_visual(root, args.game, outdir),
    ]
    for g in gates:
        print(g.line())

    failed = [g for g in gates if g.status == "FAIL"]
    summary = {
        "game": args.game, "base": base_sha, "head": head_sha,
        "root": root, "out": outdir,
        "passed": all(g.status != "FAIL" for g in gates),
        "gates": [g.as_dict() for g in gates],
    }
    print(json.dumps({"game": args.game, "passed": summary["passed"],
                      "failed": [g.name for g in failed],
                      "warn": [g.name for g in gates if g.status == "WARN"]},
                     ensure_ascii=False))
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(summary, f, ensure_ascii=False, indent=2)
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
