#!/usr/bin/env python3
"""The "under construction" curtain over the whole site (commish 12/16: up from the championship going final on
Monday night until the Tuesday morning switch, so nobody sees results, prizes or the new site before the wrap-up is done).

  python3 _ops/scripts/site_hold.py on       Every page owners can open jumps to hold/ (the 🚧 page). Commit + push.
  python3 _ops/scripts/site_hold.py off      Takes the curtain down everywhere (exactly the lines `on` added). Commit + push.
  python3 _ops/scripts/site_hold.py status   Which pages have the curtain. Run it after any robot push while it's up.

What it covers: every .html page at the site root (the classic home, Pulse, credits, rules, …, and classic.html after the
switch) and lab/index.html (so the root app built from it carries the curtain too). Not covered on purpose: privacy.html
(Google sign-in setup links to it) and hold/ itself.

What still works while it's up:
  - The app and the robots read the data pages (weekly.html, credits.html, …) as text, so a curtain on them changes nothing.
  - The commish: a phone where MAFFL HQ is signed in as the commish walks straight past it (desk, wrap-up jobs, the
    switch check). Any other browser: open any page once with ?hold=pass, or tap the 🚧 cone on the
    curtain 5 times (?hold=off forgets it on that phone).
It's a curtain, not a lock: the repo is public and ESPN shows the scores. It only keeps owners out of MAFFL HQ.
GitHub Pages lets phones keep a page up to 10 minutes, so give it ~10 minutes to reach everyone, both ways.
"""
import glob, os, sys

START = "<!-- HOLD: under construction curtain (_ops/scripts/site_hold.py). Remove with: python3 _ops/scripts/site_hold.py off -->"
END = "<!-- /HOLD -->"
SNIP = START + """
<script>(function () { try { var L = localStorage, q = location.search, c = L.getItem("maffl_lab_commish");
  if (/[?&]hold=pass\\b/.test(q)) L.setItem("maffl_hold_pass", "1"); if (/[?&]hold=off\\b/.test(q)) L.removeItem("maffl_hold_pass");
  if (L.getItem("maffl_hold_pass") === "1" || (c && c === L.getItem("maffl_lab_owner"))) return; } catch (e) {}
  var p = location.pathname, i = p.indexOf("/lab/"), b = i >= 0 ? p.slice(0, i + 1) : p.slice(0, p.lastIndexOf("/") + 1);
  location.replace(b + "hold/"); })();</script>
""" + END + "\n"
SKIP = {"privacy.html"}


def pages(root):
    out = [p for p in sorted(glob.glob(os.path.join(root, "*.html"))) if os.path.basename(p) not in SKIP]
    out.append(os.path.join(root, "lab", "index.html"))
    return out


def rd(p): return open(p, encoding="utf-8", newline="").read()      # keep each file's own line endings (some are CRLF)
def wr(p, s): open(p, "w", encoding="utf-8", newline="").write(s)


def has(s): return START in s


def put(s):
    if has(s): return s
    i = s.find("<head>")
    if i < 0: raise ValueError("no <head>")
    nl = "\r\n" if "\r\n" in s[:2000] else "\n"
    j = i + 6 + (len(nl) if s[i + 6:i + 6 + len(nl)] == nl else 0)
    return s[:j] + SNIP.replace("\n", nl) + s[j:]


def take(s):
    if not has(s): return s
    a = s.index(START); b = s.index(END, a) + len(END)
    if s[b:b + 2] == "\r\n": b += 2
    elif s[b:b + 1] == "\n": b += 1
    out = s[:a] + s[b:]
    return out


def main():
    cmd = (sys.argv[1:] or ["status"])[0]
    root = os.getcwd()
    if not os.path.exists(os.path.join(root, "hold", "index.html")): sys.exit("site_hold: run from the repo root (hold/index.html not found).")
    changed, missing = [], []
    for p in pages(root):
        if not os.path.exists(p): continue
        s = rd(p); rel = os.path.relpath(p, root)
        if cmd == "on":
            try: n = put(s)
            except ValueError: missing.append(rel); continue
            if n != s: wr(p, n); changed.append(rel)
        elif cmd == "off":
            n = take(s)
            if n != s: wr(p, n); changed.append(rel)
        elif cmd == "status":
            (changed if has(s) else missing).append(rel)
        else: sys.exit(__doc__)
    if cmd == "status":
        print("🚧 curtain on %d page(s)%s" % (len(changed), (": " + ", ".join(changed)) if changed and missing else ""))
        if changed and missing: print("⚠️ NOT on: " + ", ".join(missing) + "  (run `on` again to cover them)")
        elif not changed: print("   (curtain is down everywhere)")
        return 1 if changed and missing else 0
    print("site_hold %s: %d page(s) changed%s" % (cmd, len(changed), (": " + ", ".join(changed)) if changed else ""))
    if missing: print("⚠️ no <head> in: " + ", ".join(missing)); return 1
    if changed: print("Next: commit and push. Phones catch up within ~10 minutes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
