#!/usr/bin/env python3
"""Tiny static server for the Jukebox that DISABLES browser caching.

Python's built-in `python -m http.server` only sends Last-Modified, so
Firefox/Edge will happily serve a stale cached copy of jukebox.html /
jukebox.js even after the files change on disk. That makes edits look like
they "didn't take." This server sends no-store headers on every response so
each load is always fresh. Serves its own folder on 127.0.0.1:8733.
"""
import http.server
import json
import os
import re
import sys
import urllib.request
from urllib.parse import urlparse, parse_qs

PORT = 8753  # jukebox4 owns its own port range (8753-8772) so it never shares a
HOST = "127.0.0.1"  # browser origin/localStorage with jukebox3 (which uses 8733-8752).

_UUID_RE = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)


def _resolve_suno_short(code):
    """Server-side hop: read the 307 Location off a suno /s/<code> short link and
    pull the song uuid out of it. The browser can't do this (Suno's redirect has
    no CORS headers), but we can from here. Returns the uuid string or None."""
    url = "https://suno.com/s/" + code

    class _NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            # Stop on the first redirect so we can read its Location.
            raise _Redirected(headers.get("Location", "") or newurl)

    class _Redirected(Exception):
        def __init__(self, location):
            self.location = location

    opener = urllib.request.build_opener(_NoRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 JukeboxResolver"})
    try:
        resp = opener.open(req, timeout=8)
        body_loc = resp.geturl()  # no redirect happened
    except _Redirected as r:
        body_loc = r.location
    except Exception:
        return None
    m = _UUID_RE.search(body_loc or "")
    return m.group(0) if m else None


def _meta(html, prop):
    """Pull a <meta property="..." content="..."> value (either attribute order)."""
    pat1 = r'<meta[^>]+property=["\']%s["\'][^>]+content=["\']([^"\']+)' % re.escape(prop)
    pat2 = r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']%s["\']' % re.escape(prop)
    m = re.search(pat1, html, re.I) or re.search(pat2, html, re.I)
    return m.group(1) if m else ""


def _resolve_suno_meta(code):
    """Resolve a Suno /s/<code> share link OR a bare uuid into the REAL playable
    track: {uuid, src(audio), title, artist, img}. We read the song page's Open
    Graph tags server-side (no CORS), so DJ-pasted links get the same real title +
    reachable audio as the explore feed — instead of a guessed cdn url + 'Track'."""
    code = (code or "").strip()
    uuid = code if _UUID_RE.fullmatch(code) else _resolve_suno_short(code)
    if not uuid:
        m = _UUID_RE.search(code)
        uuid = m.group(0) if m else None
    if not uuid:
        return {"uuid": None}
    # "found" stays False until the song page proves the uuid is REAL (returns og tags).
    # A misread OCR'd uuid 404s here, so found=False is the client's signal to REJECT the
    # link instead of queuing a dead "Track / unreachable" row.
    info = {"uuid": uuid, "src": "https://cdn1.suno.ai/%s.mp3" % uuid,
            "title": "", "artist": "", "img": "", "found": False}
    try:
        req = urllib.request.Request("https://suno.com/song/" + uuid,
            headers={"User-Agent": "Mozilla/5.0 JukeboxResolver"})
        html = urllib.request.urlopen(req, timeout=10).read().decode("utf-8", "replace")
        au = _meta(html, "og:audio")
        if au.startswith("http"):
            info["src"] = au
            info["found"] = True  # real, playable audio url → uuid confirmed
        ti = _meta(html, "og:title")
        if ti:
            ti = re.sub(r"\s*[|•\-]\s*Suno\s*$", "", ti).strip()
            mm = re.match(r"^(.*?)\s+by\s+(.+)$", ti, re.I)
            if mm:
                info["title"], info["artist"] = mm.group(1).strip(), mm.group(2).strip()
            else:
                info["title"] = ti
            info["found"] = True  # real song title → uuid confirmed
        im = _meta(html, "og:image")
        if im.startswith("http"):
            info["img"] = im
    except Exception:
        pass  # 404 / network — found stays False (client treats as an unreadable link)
    return info


# ---- Discord DJ inbox -------------------------------------------------------
# A guest DJ can't add a bot to someone else's server, but they CAN run a browser
# userscript in their own Discord-web tab that scrapes the real Suno link text
# (the actual <a href>, not OCR'd pixels) and POSTs it here. The jukebox polls
# GET /dj-inbox and drains it into the DJ queue. Hands-free, accurate, no admin.
import threading
_dj_inbox = []          # buffered link strings waiting for the jukebox to drain
_dj_lock = threading.Lock()
_DJ_INBOX_CAP = 300     # keep only the most recent links if the jukebox is closed
# Match a Suno song/share/cdn link anywhere in posted text (non-capturing so
# findall returns the WHOLE url, not a group).
_SUNO_LINK_RE = re.compile(
    r"https?://(?:suno\.com/(?:song|s|playlist)/[A-Za-z0-9\-]+"
    r"|cdn\d*\.suno(?:\.ai)?/[A-Za-z0-9\-]+\.mp3)", re.I)


# Suno's public explore feeds (no auth needed) come from this endpoint. The web
# app POSTs {feed_id, cursor, page_size}; CORS blocks the browser, so we proxy it.
_FEED_API = "https://studio-api-prod.suno.com/api/unified/feed"
# Allow-list of public synthetic feeds we'll proxy (avoids being an open proxy).
_FEEDS = {"new_songs", "trending_songs", "user_mixes", "top_shorts", "staff_picks"}


def _fetch_feed(feed_id, cursor, page_size):
    """Fetch a public Suno explore feed and normalise it to a small track list the
    Jukebox understands. `cursor` is a STRING (Suno's next_cursor) or "" for page 1.
    Returns {"items":[...], "next_cursor":...} or {"error":...}."""
    if feed_id not in _FEEDS:
        feed_id = "new_songs"
    spec = {"feed_id": feed_id, "page_size": page_size}
    if cursor:  # Suno wants cursor as a string; omit it for the first page.
        spec["cursor"] = str(cursor)
    body = json.dumps(spec).encode("utf-8")
    req = urllib.request.Request(_FEED_API, data=body, method="POST", headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Content-Type": "application/json", "Accept": "application/json",
        "Origin": "https://suno.com", "Referer": "https://suno.com/explore/feed/" + feed_id})
    try:
        resp = urllib.request.urlopen(req, timeout=15)
        data = json.loads(resp.read().decode("utf-8", "replace"))
    except Exception as e:
        return {"error": str(e), "items": []}
    feed = data.get("feed") or {}
    out = []
    for it in feed.get("items", []):
        c = it.get("content_item") or {}
        audio = c.get("audio_url")
        if not audio:
            continue
        tags = ((c.get("metadata") or {}).get("tags")) or ""
        if isinstance(tags, list):
            tags = ", ".join(str(x) for x in tags)
        out.append({
            "id": c.get("id"),
            "title": c.get("title") or "Untitled",
            "artist": c.get("display_name") or c.get("handle") or "",
            "handle": c.get("handle") or "",
            "src": audio,
            "img": c.get("image_large_url") or c.get("image_url") or "",
            "mood": (tags or "")[:80],
            "plays": c.get("play_count") or 0,
        })
    return {"items": out, "next_cursor": feed.get("next_cursor"), "feed_title": feed.get("feed_title")}


# Always serve the folder this script lives in (sunoalpha/), no matter where
# it's launched from.
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/resolve":
            code = (parse_qs(parsed.query).get("code") or [""])[0]
            info = _resolve_suno_meta(code) if code else {"uuid": None}
            return self._send_json(info)
        if parsed.path == "/feed":
            q = parse_qs(parsed.query)
            feed_id = (q.get("feed") or ["new_songs"])[0]
            cursor = (q.get("cursor") or [""])[0]  # string cursor; "" = first page
            if cursor in ("0", "null", "undefined"):
                cursor = ""
            try:
                n = max(1, min(50, int((q.get("n") or ["20"])[0])))
            except ValueError:
                n = 20
            return self._send_json(_fetch_feed(feed_id, cursor, n))
        if parsed.path == "/dj-inbox":
            # Drain: hand the jukebox every link buffered since the last poll.
            with _dj_lock:
                items = _dj_inbox[:]
                _dj_inbox.clear()
            return self._send_json({"items": items})
        return super().do_GET()

    def do_OPTIONS(self):
        # CORS preflight for the Discord userscript POST.
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/dj-inbox":
            length = int(self.headers.get("Content-Length") or 0)
            body = self.rfile.read(length).decode("utf-8", "replace") if length else ""
            items = []          # normalised to [{"url":..., "author":...}]
            text = body
            try:    # accept {"items":[{url,author}]}, {"links":[...]}, {"text":"..."}, or raw text
                obj = json.loads(body)
                if isinstance(obj, dict):
                    if isinstance(obj.get("items"), list):
                        for it in obj["items"]:
                            if isinstance(it, dict) and it.get("url"):
                                items.append({"url": str(it["url"]),
                                              "author": str(it.get("author") or "")})
                            elif isinstance(it, str):
                                items.append({"url": it, "author": ""})
                    elif isinstance(obj.get("links"), list):
                        items = [{"url": str(x), "author": ""} for x in obj["links"]]
                    elif obj.get("text"):
                        text = str(obj["text"])
            except Exception:
                pass
            if not items:       # fell through to raw text — extract links, no author known
                items = [{"url": u, "author": ""} for u in _SUNO_LINK_RE.findall(text)]
            if items:
                with _dj_lock:
                    _dj_inbox.extend(items)
                    if len(_dj_inbox) > _DJ_INBOX_CAP:
                        del _dj_inbox[:-_DJ_INBOX_CAP]
            return self._send_json({"ok": True, "added": len(items)})
        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _send_json(self, obj):
        payload = json.dumps(obj).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        # Allow the Discord-web userscript (origin https://discord.com) to POST links here.
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    # Quieter, friendlier log line. Defensive: under pythonw (windowless) the
    # standard streams can be None, and an unguarded write here would crash the
    # per-request handler thread (browser then sees an EMPTY response).
    def log_message(self, fmt, *args):
        try:
            stream = sys.stderr
            if stream is not None:
                stream.write("  %s - %s\n" % (self.address_string(), fmt % args))
        except Exception:
            pass


# Don't reuse a busy port silently — we WANT bind to fail so we can roll to the
# next one. (allow_reuse_address can let two servers share a port on some OSes.)
http.server.ThreadingHTTPServer.allow_reuse_address = False

PORT_TRIES = 20  # try 8733, 8734, ... up to 8733+19


def bind_server():
    """Try PORT, then the next PORT_TRIES-1 ports, returning (httpd, port).
    Rolls forward when a port is already in use so a second launch (or a
    leftover server) doesn't kill the script."""
    last_err = None
    for port in range(PORT, PORT + PORT_TRIES):
        try:
            return http.server.ThreadingHTTPServer((HOST, port), NoCacheHandler), port
        except OSError as e:
            last_err = e  # in use / not available — try the next one
    raise SystemExit("\n  Could not bind any port in %d-%d  (%s)\n"
                     % (PORT, PORT + PORT_TRIES - 1, last_err))


def main():
    # Under pythonw (windowless launch) sys.stdout/stderr are None. Redirect them
    # to a log file so our print()/logging never hit None (which would crash the
    # request handler and produce empty responses), and so errors are diagnosable.
    here = os.path.dirname(os.path.abspath(__file__))
    if sys.stdout is None or sys.stderr is None:
        try:
            logf = open(os.path.join(here, "jukebox-server.log"), "a", encoding="utf-8", buffering=1)
            if sys.stdout is None:
                sys.stdout = logf
            if sys.stderr is None:
                sys.stderr = logf
        except Exception:
            pass

    # Optional: page to open in the browser (so the .bat can pick jukebox.html
    # vs jukebox-hq.html). "-" or "none" means don't open a browser.
    page = sys.argv[1] if len(sys.argv) > 1 else "jukebox4.html"
    httpd, port = bind_server()
    url = "http://%s:%d/%s" % (HOST, port, page)
    if port != PORT:
        print("\n  Port %d was busy - rolled to %d." % (PORT, port))
    print("\n  Jukebox server (no-cache) running at  %s" % url)
    print("  Serving folder: %s" % os.getcwd())
    print("  Leave this window open. Close it (or run stop-jukebox.bat) to stop.\n")
    # Record the chosen port so a windowless (pythonw) launch still leaves a
    # trace, and stop-jukebox.bat can target the exact port.
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".jukebox-port"), "w") as f:
            f.write(str(port))
    except Exception:
        pass
    if page not in ("-", "none", ""):
        try:
            import webbrowser
            webbrowser.open(url)
        except Exception:
            pass
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  Stopped.")
    finally:
        try:
            os.remove(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".jukebox-port"))
        except OSError:
            pass


if __name__ == "__main__":
    main()
