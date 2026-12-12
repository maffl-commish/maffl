#!/usr/bin/env python3
"""REEL go-live switch: the app moves from /maffl/lab/ to the site root (/maffl/), same address owners already have.

Plan: _ops/docs/REEL_OPERATIONS.md §6. lab/index.html stays the ONE file people edit; the root index.html becomes a
generated copy of it (paths rewritten for the root), rebuilt by the "App at root" workflow whenever lab/ changes.

Commands (run from the repo root):
  python3 _ops/scripts/reel_cutover.py check     Dry run: build everything into a temp copy of the repo, check that every
                                                 file the root page loads exists, print what `switch` would change. Writes nothing.
  python3 _ops/scripts/reel_cutover.py switch    The Jan 6 switch, in this working tree (commit + push it yourself, one commit):
                                                   index.html → classic.html (the old home, still reachable)
                                                   index.html, sw.js   built from lab/ for the root
                                                   manifest.json       192 px icon added
                                                   lab/index.html      LIVE_AT_ROOT = true (opened at /lab/, it forwards to the root)
                                                   logic.js            APP_URL → root, VERSION bumped
                                                 Tag the commit before it as classic-final first (printed).
  python3 _ops/scripts/reel_cutover.py build     Rebuild the root index.html + sw.js from lab/. Only after the switch
                                                 (root index.html carries the BUILT marker); otherwise does nothing.
  python3 _ops/scripts/reel_cutover.py rollback  Undo the switch: classic.html back to index.html, root sw.js removed,
                                                 LIVE_AT_ROOT = false, APP_URL back to /lab/, VERSION bumped. Commit + push.

Nothing here emails, texts or alerts anyone. Backend switches (OWNER_EMAILS, CREDIT_SYNC, old passphrases on the desk)
stay separate go-live steps; `switch` prints them as a reminder.
"""
import os, re, shutil, subprocess, sys, tempfile

SITE = "https://maffl-commish.github.io/maffl/"
MARK = "<!-- BUILT from lab/index.html by _ops/scripts/reel_cutover.py. Don't edit this file: edit lab/index.html. -->"
GA = """<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-5Q57008B9Y"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-5Q57008B9Y');
</script>"""


HEAD_EXTRA = """<meta name="theme-color" content="#1a2e50">
<meta name="description" content="MAFFL HQ: the league's home for matchups, trades, credits and chat.">
"""


def rd(p): return open(p, encoding="utf-8").read()
def wr(p, s): open(p, "w", encoding="utf-8", newline="\n").write(s)


def one(s, old, new, what):
    n = s.count(old)
    if n != 1: sys.exit("reel_cutover: expected 1 '%s' (%s), found %d. Nothing written." % (old[:60], what, n))
    return s.replace(old, new)


def build_root_html(lab):
    """lab/index.html text → root index.html text."""
    s = lab
    s = one(s, '<meta name="robots" content="noindex, nofollow">\n', "", "noindex meta")
    s = one(s, "<head>\n", "<head>\n" + MARK + "\n" + GA + "\n" + HEAD_EXTRA, "<head>")
    s = one(s, 'var STAGE = "beta";', 'var STAGE = "live";', "STAGE")
    s = one(s, 'var APP_LINK = "%slab/";' % SITE, 'var APP_LINK = "%s";' % SITE, "APP_LINK")
    s = s.replace('"../', '"').replace("'../", "'")            # league pages, data scripts, logos: one level up → same level
    s = one(s, '<script src="weekfacts-data.js">', '<script src="lab/weekfacts-data.js">', "weekfacts-data.js")
    s = one(s, '<script src="vault-data.js">', '<script src="lab/vault-data.js">', "vault-data.js")
    s = one(s, '<script src="playoff-engine.js">', '<script src="lab/playoff-engine.js">', "playoff-engine.js")
    left = re.findall(r"""["']\.\./""", s)
    if left: sys.exit("reel_cutover: %d '../' references left after the rewrite. Nothing written." % len(left))
    return s


def build_root_sw(sw):
    s = sw.replace('"../maffl-logo-192.png"', '"maffl-logo-192.png"')
    if "../" in s: sys.exit("reel_cutover: lab/sw.js has a ../ path the root copy can't use. Nothing written.")
    return "/* BUILT from lab/sw.js by _ops/scripts/reel_cutover.py (the root app's service worker). Edit lab/sw.js. */\n" + s


def set_live_at_root(lab, on):
    return one(lab, "var LIVE_AT_ROOT = %s;" % ("false" if on else "true"), "var LIVE_AT_ROOT = %s;" % ("true" if on else "false"), "LIVE_AT_ROOT")


def bump(logic, to_root):
    a, b = ('var APP_URL = "%slab/";' % SITE, 'var APP_URL = "%s";' % SITE)
    logic = one(logic, a, b, "APP_URL") if to_root else one(logic, b, a, "APP_URL")
    m = re.search(r'var VERSION = "(\d+)\.(\d+)";', logic)
    if not m: sys.exit("reel_cutover: VERSION not found in logic.js. Nothing written.")
    nv = "%s.%02d" % (m.group(1), int(m.group(2)) + 1)
    return logic.replace(m.group(0), 'var VERSION = "%s";' % nv), nv


def manifest_with_192(s):
    if "maffl-logo-192.png" in s: return s
    return one(s, '"icons": [\n', '"icons": [\n    { "src": "maffl-logo-192.png", "sizes": "192x192", "type": "image/png" },\n', "manifest icons")


def is_live(root): return os.path.exists(os.path.join(root, "index.html")) and MARK in rd(os.path.join(root, "index.html"))


def do_build(root):
    lab = rd(os.path.join(root, "lab/index.html"))
    if "var LIVE_AT_ROOT = true;" not in lab: sys.exit("reel_cutover: lab/index.html isn't switched (LIVE_AT_ROOT = false).")
    html, sw = build_root_html(lab), build_root_sw(rd(os.path.join(root, "lab/sw.js")))
    changed = []
    for name, text in (("index.html", html), ("sw.js", sw)):
        p = os.path.join(root, name)
        if not os.path.exists(p) or rd(p) != text: wr(p, text); changed.append(name)
    return changed


def do_switch(root):
    if is_live(root): sys.exit("reel_cutover: already switched (root index.html is the built app).")
    if os.path.exists(os.path.join(root, "classic.html")): sys.exit("reel_cutover: classic.html already exists. Nothing written.")
    lab_p, logic_p, man_p = (os.path.join(root, x) for x in ("lab/index.html", "_ops/apps-script/logic.js", "manifest.json"))
    lab2 = set_live_at_root(rd(lab_p), True)
    build_root_html(lab2); build_root_sw(rd(os.path.join(root, "lab/sw.js")))   # fail before writing anything
    logic2, nv = bump(rd(logic_p), True)
    man2 = manifest_with_192(rd(man_p))
    os.rename(os.path.join(root, "index.html"), os.path.join(root, "classic.html"))
    wr(lab_p, lab2); wr(logic_p, logic2); wr(man_p, man2)
    do_build(root)
    return nv


def do_rollback(root):
    if not os.path.exists(os.path.join(root, "classic.html")): sys.exit("reel_cutover: no classic.html to put back.")
    lab_p, logic_p = os.path.join(root, "lab/index.html"), os.path.join(root, "_ops/apps-script/logic.js")
    lab2 = set_live_at_root(rd(lab_p), False); logic2, nv = bump(rd(logic_p), False)
    os.replace(os.path.join(root, "classic.html"), os.path.join(root, "index.html"))
    if os.path.exists(os.path.join(root, "sw.js")): os.remove(os.path.join(root, "sw.js"))
    wr(lab_p, lab2); wr(logic_p, logic2)
    return nv


# ---------------------------------------------------------------- check: every local file the root page asks for exists
def local_refs(html):
    refs = set()
    for m in re.finditer(r"""(?:src|href)\s*=\s*["']([^"'#?]+)""", html): refs.add(m.group(1))
    for m in re.finditer(r"""(?:getText|fetch|register|fetchText|loadCsv|getCsv)\(\s*["']([^"'#?]+)""", html): refs.add(m.group(1))
    # quoted paths in scripts ("../weekly.html"), not CSS selector text like a[href*='rivalry.html#vs=']
    for m in re.finditer(r"""(?<!\*=)["']((?:\.\./)?[A-Za-z0-9_\-/]+\.(?:html|js|csv|png|json))(?:[#?][^"']*)?["']""", html): refs.add(m.group(1))
    return sorted(r for r in refs if not re.match(r"^(https?:|mailto:|tel:|sms:|data:|javascript:|/)", r) and "{" not in r)


def do_check(root):
    tmp = tempfile.mkdtemp(prefix="reel_cutover_")
    try:
        work = os.path.join(tmp, "maffl")
        shutil.copytree(root, work, ignore=shutil.ignore_patterns(".git", "node_modules", "__pycache__"))
        nv = do_switch(work)
        html = rd(os.path.join(work, "index.html"))
        missing = [r for r in local_refs(html) if not os.path.exists(os.path.join(work, r))]
        # the lab copy keeps working from /lab/ (commish ?stay=1)
        lab_missing = [r for r in local_refs(rd(os.path.join(work, "lab/index.html")))
                       if not os.path.exists(os.path.normpath(os.path.join(work, "lab", r)))]
        problems = []
        if re.search(r"""["'`]\.\./""", html): problems.append("root index.html still has ../ paths")
        if 'var STAGE = "live";' not in html: problems.append("STAGE isn't live")
        if "noindex" in html: problems.append("noindex still there")
        if not os.path.exists(os.path.join(work, "sw.js")): problems.append("no root sw.js")
        if do_build(work): problems.append("build isn't stable (a second build changed files)")
        do_rollback(work)
        if rd(os.path.join(work, "index.html")) != rd(os.path.join(root, "index.html")): problems.append("rollback didn't restore the classic home")
        if os.path.exists(os.path.join(work, "sw.js")): problems.append("rollback left sw.js")
        print("reel_cutover check (on a temp copy, nothing in this repo was changed)")
        print("  root page loads %d local files: %s" % (len(local_refs(html)), "all present" if not missing else "MISSING " + ", ".join(missing)))
        print("  lab copy (/lab/, ?stay=1): %s" % ("all present" if not lab_missing else "MISSING " + ", ".join(lab_missing)))
        print("  backend after switch: v%s, APP_URL %s" % (nv, SITE))
        print("  rollback: %s" % ("restores the classic home exactly" if not problems else "see problems"))
        for p in problems: print("  PROBLEM:", p)
        return 1 if (missing or lab_missing or problems) else 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    root = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip() or os.getcwd()
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "check": sys.exit(do_check(root))
    if cmd == "build":
        if not is_live(root): print("Root index.html is still the classic home: nothing to build."); return
        ch = do_build(root); print("Rebuilt: " + ", ".join(ch) if ch else "Root app already current."); return
    if cmd == "switch":
        nv = do_switch(root)
        print("Switched in this working tree (backend v%s). Next:" % nv)
        print("  1. git tag classic-final HEAD   (before committing; push the tag too)")
        print("  2. node --check _ops/apps-script/logic.js; regress diff (version + APP_URL lines only); commit; push")
        print("  3. Open %s on a phone: the app, signed in. Open %slab/: forwards to the root." % (SITE, SITE))
        print("  Separate go-live steps (not done here): owner texts, desk → Old passphrases → Turn off, OWNER_EMAILS,")
        print("  CREDIT_SYNC, Pulse robot's Claude step. Lab Home Screen icons (Mike, beta crew) need re-adding from the root.")
        return
    if cmd == "rollback":
        nv = do_rollback(root); print("Rolled back in this working tree (backend v%s). Commit + push; the classic home is back in ~2 min." % nv); return
    sys.exit(__doc__)


if __name__ == "__main__":
    main()
