#!/usr/bin/env python3
r"""
Jukebox4 DJ Watcher — hands-free, no browser extension, no Discord bot.
======================================================================
You DJ as a guest in servers you don't own and can't install anything into your
Discord account. This standalone watcher runs on YOUR PC, looks at the Discord
window you already have open, pulls out the Suno links people post, and hands
them to the jukebox over localhost. Leave it running and walk away.

HOW IT READS DISCORD (hardened, two routes — accuracy first):
  1. ACCESSIBILITY (primary): Discord is a Chromium/Electron app, so it exposes an
     accessibility tree. We read the REAL link text + URLs from it via Windows UI
     Automation — exact characters, no OCR guessing. (pip install uiautomation)
  2. OCR (fallback): if the tree is unavailable, we screenshot the Discord window
     and OCR it. UUID reads are lossy, so every OCR'd link is VALIDATED against
     Suno (via the jukebox's /resolve) and a bounded, polite self-heal fixes the
     odd misread character before it's forwarded. (pip install pytesseract pillow
     + install the Tesseract binary)

It is READ-ONLY: it never types, clicks, sends, or touches your account — it only
reads what's already on your screen, exactly like you reading the chat.

SETUP
  python -m pip install uiautomation pytesseract pillow     (pytesseract/pillow only needed for OCR fallback)
  Install Tesseract (OCR fallback only): https://github.com/UB-Mannheim/tesseract/wiki
  Launch the jukebox (start-jukebox4.bat) and turn ON Discord DJ mode.
  Run this:  start-dj-watcher.bat   (or: python dj-watcher.py)
"""
import json
import os
import re
import shutil
import sys
import time
import urllib.request
import urllib.parse

# ---- config -----------------------------------------------------------------
PORT_LO, PORT_HI = 8753, 8772       # serve.py's roll range — we probe to find it
POLL_SECONDS = 4.0                  # how often we look at Discord
SUNO_MIN_GAP = 1.5                  # min seconds between calls that hit suno.com (polite)
SELFHEAL_MAX_TRIES = 10             # bounded self-heal attempts per misread OCR link
DISCORD_HINTS = ("discord",)        # window title/name substrings that identify Discord

_SUNO_RE = re.compile(
    r"https?://(?:suno\.com/(?:song|s|playlist)/[A-Za-z0-9\-]+"
    r"|cdn\d*\.suno(?:\.ai)?/[A-Za-z0-9\-]+\.mp3)", re.I)
_UUID_RE = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)


# ---- link cleanup (mirrors the jukebox's djRepairUrls) ----------------------
def repair_urls(s):
    """Re-glue links that OCR fractured, WITHOUT swallowing trailing words.
    Handles 'https : / /', 'suno . com', spaces around the path slashes, and a
    space/hyphen-fractured UUID — but never strips spaces past the id itself."""
    s = re.sub(r"(https?)\s*:\s*/\s*/\s*", r"\1://", s, flags=re.I)        # https : / / -> https://
    s = re.sub(r"suno\s*\.\s*(com|ai)", lambda m: "suno." + m.group(1).lower(), s, flags=re.I)
    s = re.sub(r"cdn\s*(\d*)\s*\.\s*suno", lambda m: "cdn" + m.group(1) + ".suno", s, flags=re.I)
    # collapse spaces only around the slashes right after the suno domain ("suno.com / song / ")
    s = re.sub(r"(suno\.(?:com|ai))\s*/\s*(song|s|playlist)\s*/\s*",
               lambda m: m.group(1) + "/" + m.group(2).lower() + "/", s, flags=re.I)
    # glue a uuid whose hex groups got spaced/hyphen-split, bounded to the uuid shape
    s = re.sub(r"[0-9a-f]{8}[\s\-]+[0-9a-f]{4}[\s\-]+[0-9a-f]{4}[\s\-]+[0-9a-f]{4}[\s\-]+[0-9a-f]{12}",
               lambda m: re.sub(r"\s+", "", m.group(0)), s, flags=re.I)
    return s


def extract_links(text):
    """Pull every Suno link out of a blob of text (after gluing OCR fractures)."""
    return _SUNO_RE.findall(repair_urls(text or ""))


# ---- author attribution -----------------------------------------------------
# Discord renders each message as "Username, Today at 3:45 PM, <content>" (accessibility
# aria-label) or, in OCR, the username sits on its own line just above the link. So the author
# is the short label before the first timestamp/separator. We track the last-seen author so a
# user's RAPID 2ND post (which Discord shows with no repeated name) is still attributed to them
# — that's the "same person counted as different people" fix.
_AUTHOR_STOP = re.compile(
    r"(?:,|—|–|\s-\s|•|Today at|Yesterday at|\d{1,2}/\d{1,2}/\d{2,4}|\d{1,2}:\d{2})", re.I)


def guess_author(s):
    """Best-effort username from a message string, or '' if it doesn't look like a name."""
    s = re.split(r"https?://", s, 1)[0]                 # cut anything from the URL onward
    m = _AUTHOR_STOP.search(s)
    cand = (s[:m.start()] if m else s)
    cand = re.sub(r"[^\w .\-]", " ", cand)              # drop emoji/symbols
    cand = re.sub(r"\s+", " ", cand).strip()
    if not re.search(r"[A-Za-z]", cand) or len(cand) > 32:
        return ""                                       # no letters or too long to be a handle
    al = sum(c.isalnum() for c in cand)
    if al < 2 or al / max(1, len(cand)) < 0.55:
        return ""                                       # mostly punctuation — not a name
    return cand[:32]


def pair_authors(strings):
    """Turn ordered message strings into [{url, author}], carrying the last-seen author across
    bare-link lines so rapid same-user posts share one author."""
    pairs, last = [], ""
    for s in strings:
        a = guess_author(s)
        if a:
            last = a
        for url in extract_links(s):
            pairs.append({"url": url, "author": a or last})
    return pairs


# ---- find the Tesseract ENGINE binary (not the pip package) -----------------
def find_tesseract():
    """The Tesseract OCR engine is a native .exe, not a pip package. Locate it even
    when it isn't on PATH (UB-Mannheim installer's default dirs)."""
    cands = [shutil.which("tesseract")]
    pf = os.environ.get("ProgramFiles", r"C:\Program Files")
    pfx = os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")
    la = os.environ.get("LOCALAPPDATA", "")
    cands += [os.path.join(pf, "Tesseract-OCR", "tesseract.exe"),
              os.path.join(pfx, "Tesseract-OCR", "tesseract.exe")]
    if la:
        cands += [os.path.join(la, "Programs", "Tesseract-OCR", "tesseract.exe"),
                  os.path.join(la, "Tesseract-OCR", "tesseract.exe")]
    for c in cands:
        if c and os.path.isfile(c):
            return c
    return None


# ---- HTTP to the local jukebox ----------------------------------------------
class Juke:
    """Talks to serve.py: finds its rolled port, validates links, posts them."""
    def __init__(self):
        self.port = None
        self._last_suno = 0.0
        self._resolve_cache = {}   # code -> True/False (avoid re-hitting suno)

    def _url(self, path):
        return "http://127.0.0.1:%d%s" % (self.port, path)

    def find_port(self):
        for p in range(PORT_LO, PORT_HI + 1):
            try:
                with urllib.request.urlopen("http://127.0.0.1:%d/dj-inbox" % p, timeout=2) as r:
                    if r.status == 200:
                        self.port = p
                        return p
            except Exception:
                continue
        self.port = None
        return None

    def ensure_port(self):
        if self.port is not None:
            return True
        return self.find_port() is not None

    def resolve_found(self, code):
        """Ask the jukebox (which reads Suno's song page) whether this id is REAL.
        Returns True (real), False (404/misread), or None (couldn't check). Cached + rate-limited."""
        if code in self._resolve_cache:
            return self._resolve_cache[code]
        if not self.ensure_port():
            return None
        gap = SUNO_MIN_GAP - (time.time() - self._last_suno)   # be polite to suno.com
        if gap > 0:
            time.sleep(gap)
        self._last_suno = time.time()
        try:
            u = self._url("/resolve?code=" + urllib.parse.quote(code))
            with urllib.request.urlopen(u, timeout=12) as r:
                j = json.loads(r.read().decode("utf-8", "replace"))
            found = bool(j.get("found"))
            self._resolve_cache[code] = found
            return found
        except Exception:
            return None

    def _post_body(self, body):
        req = urllib.request.Request(self._url("/dj-inbox"), data=body, method="POST",
                                     headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=6) as r:
                j = json.loads(r.read().decode("utf-8", "replace"))
            return int(j.get("added") or 0)
        except Exception:
            self.port = None   # server moved/closed — re-probe next round
            return 0

    def post(self, links):
        if not links or not self.ensure_port():
            return 0
        return self._post_body(json.dumps({"links": links}).encode("utf-8"))

    def post_items(self, items):
        """items = [{"url":..., "author":...}] — carries who posted each link."""
        if not items or not self.ensure_port():
            return 0
        return self._post_body(json.dumps({"items": items}).encode("utf-8"))


# ---- self-heal an OCR'd uuid by validating bounded single-char fixes --------
# Plausible OCR confusions WITHIN the hex alphabet [0-9a-f] (each char -> likely misreads).
_CONFUSE = {
    "0": "8d", "1": "7", "3": "8", "4": "a", "6": "8b", "7": "1f",
    "8": "06b3", "9": "8", "a": "4e", "b": "68", "c": "e0", "d": "0a", "e": "ac", "f": "e7",
}


def selfheal_uuid(uuid, juke):
    """If a uuid doesn't resolve, try a few single-character corrections at OCR-confusable
    positions, validating each. Bounded + polite (Juke.resolve_found is cached/rate-limited).
    Returns a corrected uuid that Suno confirms, or None."""
    if juke.resolve_found(uuid) is True:
        return uuid
    tries = 0
    low = uuid.lower()
    for i, ch in enumerate(low):
        for alt in _CONFUSE.get(ch, ""):
            cand = low[:i] + alt + low[i + 1:]
            if not _UUID_RE.fullmatch(cand):
                continue
            tries += 1
            if tries > SELFHEAL_MAX_TRIES:
                return None
            if juke.resolve_found(cand) is True:
                return cand
    return None


# ---- accessibility reader (primary): Windows UI Automation ------------------
def read_via_uia():
    """Read Discord's real on-screen text/links via the accessibility tree.
    Returns (links:list, ok:bool). ok=False means UIA wasn't usable (import/win missing)."""
    try:
        import uiautomation as auto
    except Exception:
        return [], False
    try:
        names = []
        # Discord's top window is a Chromium widget whose Name ends with 'Discord'.
        root = auto.GetRootControl()
        win = None
        for w in root.GetChildren():
            try:
                nm = (w.Name or "")
            except Exception:
                nm = ""
            if any(h in nm.lower() for h in DISCORD_HINTS):
                win = w
                break
        if win is None:
            return [], True   # UIA works, just no Discord window open right now
        # Walk a bounded slice of the tree collecting Name strings (link text shows the URL).
        stack, seen, budget = [(win, 0)], 0, 6000
        while stack and budget > 0:
            ctrl, depth = stack.pop()
            budget -= 1
            try:
                nm = ctrl.Name or ""
                if nm:
                    names.append(nm)
                # Hyperlink controls may carry the URL in their value pattern.
                try:
                    vp = ctrl.GetLegacyIAccessiblePattern()
                    if vp and vp.Value:
                        names.append(vp.Value)
                except Exception:
                    pass
            except Exception:
                pass
            if depth < 40:
                try:
                    # push reversed so pop() yields children in document (top-to-bottom) order —
                    # keeps each author ahead of its link for pair_authors()
                    for c in reversed(ctrl.GetChildren()):
                        stack.append((c, depth + 1))
                except Exception:
                    pass
        return names, True          # ordered message strings — caller pairs author + link
    except Exception:
        return [], False


# ---- OCR reader (fallback): screenshot the Discord window + OCR -------------
_ocr_warned = [False]
_tess_set = [False]


def read_via_ocr():
    """Screenshot Discord and OCR it. Returns (links:list, ok:bool). Lossy — caller validates."""
    try:
        from PIL import ImageGrab
        import pytesseract
    except Exception:
        if not _ocr_warned[0]:
            _ocr_warned[0] = True
            print("  [ocr] fallback unavailable — pip install pillow pytesseract  (and the Tesseract engine)")
        return [], False
    if not _tess_set[0]:                     # point pytesseract at the engine even if not on PATH
        _tess_set[0] = True
        t = find_tesseract()
        if t:
            pytesseract.pytesseract.tesseract_cmd = t
    try:
        bbox = _discord_bbox()                  # tight crop if we can find the window
        img = ImageGrab.grab(bbox=bbox) if bbox else ImageGrab.grab()
        img = img.convert("L")                  # grayscale helps glyph OCR
        # No char-whitelist here: we need usernames (mixed case + spaces) AND links. Link accuracy
        # is recovered downstream by repair + Suno validation + self-heal, not by restricting OCR.
        text = pytesseract.image_to_string(img, config="--psm 6")
        return text.splitlines(), True          # ordered lines — caller pairs author + link
    except Exception as e:
        if not _ocr_warned[0]:
            _ocr_warned[0] = True
            print("  [ocr] error: %s" % e)
        return [], False


def _discord_bbox():
    """Best-effort (left, top, right, bottom) of the Discord window, or None for full screen."""
    try:
        import uiautomation as auto
        root = auto.GetRootControl()
        for w in root.GetChildren():
            nm = (w.Name or "").lower()
            if any(h in nm for h in DISCORD_HINTS):
                r = w.BoundingRectangle
                if r and r.right > r.left and r.bottom > r.top:
                    return (r.left, r.top, r.right, r.bottom)
    except Exception:
        pass
    return None


# ---- startup diagnostics: show which readers are actually available ---------
def diagnose():
    print("  Readers:")
    try:
        import uiautomation  # noqa: F401
        ua = "OK"
    except Exception:
        ua = "MISSING  ->  pip install uiautomation"
    print("    - accessibility (accurate): %s" % ua)
    try:
        import PIL  # noqa: F401
        import pytesseract  # noqa: F401
        t = find_tesseract()
        ocr = ("pytesseract OK + engine at %s" % t) if t else \
              "pytesseract OK, but Tesseract ENGINE missing  ->  winget install UB-Mannheim.TesseractOCR"
    except Exception:
        ocr = "MISSING  ->  pip install pillow pytesseract  (+ the Tesseract engine)"
    print("    - ocr fallback            : %s" % ocr)
    try:
        import uiautomation as auto
        root = auto.GetRootControl()
        win = ""
        for w in root.GetChildren():
            nm = (w.Name or "")
            if any(h in nm.lower() for h in DISCORD_HINTS):
                win = nm
                break
        print("    - discord window          : %s" % (("found — '%s'" % win[:48]) if win else "NOT found (open Discord first)"))
    except Exception:
        print("    - discord window          : (can't check until uiautomation is installed)")


# ---- main loop --------------------------------------------------------------
def main():
    juke = Juke()
    seen = set()        # links already forwarded this run
    print("Jukebox4 DJ Watcher — reading Discord, feeding the jukebox. Ctrl+C to stop.")
    diagnose()
    if juke.find_port():
        print("  Connected to jukebox on port %d." % juke.port)
    else:
        print("  Jukebox not found yet (launch start-jukebox4.bat + turn on DJ mode) — will keep trying.")

    while True:
        try:
            strings, _ = read_via_uia()         # ordered message strings from the a11y tree
            source = "accessibility"
            if not any(extract_links(s) for s in strings):   # tree gave no links → try OCR
                ocr_strings, _ = read_via_ocr()
                if any(extract_links(s) for s in ocr_strings):
                    strings, source = ocr_strings, "ocr"

            pairs = pair_authors(strings)        # [{url, author}] in document order
            fresh = [p for p in pairs if p["url"] not in seen]
            for p in fresh:
                seen.add(p["url"])
            if fresh:
                out = []
                for p in fresh:
                    if source == "accessibility":
                        out.append(p)               # real text — trust it
                        continue
                    # OCR path: validate, and self-heal a misread before forwarding
                    m = _UUID_RE.search(p["url"])
                    if not m:                        # /s/ short code — let the jukebox resolve it
                        out.append(p)
                        continue
                    uuid = m.group(0)
                    found = juke.resolve_found(uuid)
                    if found is True or found is None:
                        out.append(p)                # confirmed, or can't check (don't lose it)
                    else:
                        fixed = selfheal_uuid(uuid, juke)
                        if fixed:
                            out.append({"url": p["url"].replace(uuid, fixed), "author": p["author"]})
                            print("  [heal] fixed a misread link → %s" % fixed[:8])
                        else:
                            print("  [skip] couldn't verify an OCR'd link (likely misread): ...%s" % uuid[-6:])
                if out:
                    added = juke.post_items(out)
                    who = ", ".join(sorted({p["author"] for p in out if p["author"]})) or "unknown"
                    print("  [%s] +%d link(s) from %s → jukebox" % (source, added or len(out), who))
        except KeyboardInterrupt:
            print("\nStopped.")
            return
        except Exception as e:
            print("  [warn] %s" % e)
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nStopped.")
