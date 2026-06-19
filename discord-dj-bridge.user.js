// ==UserScript==
// @name         Jukebox4 Discord DJ Bridge
// @namespace    jukebox4
// @version      1.0
// @description  Reads Suno links from the Discord-web channel you're viewing and feeds them to your local Jukebox4 DJ queue. No OCR, no bot, read-only.
// @author       jukebox4
// @match        https://discord.com/*
// @match        https://*.discord.com/*
// @grant        GM_xmlhttpRequest
// @connect      127.0.0.1
// @connect      localhost
// @run-at       document-idle
// @noframes
// ==/UserScript==

/*
  WHY THIS EXISTS
  ---------------
  You DJ as a guest in servers you don't own, so you can't invite a bot, and
  screen-share OCR can't read a 32-char Suno UUID reliably. This userscript runs
  in YOUR Discord-web tab and reads the REAL link text (the actual <a href>) out
  of the channel you're already looking at, then hands it to the jukebox running
  on http://127.0.0.1:8753 (serve.py's /dj-inbox). It is READ-ONLY: it never
  types, sends, clicks, or touches your account — it only reads links already on
  your screen, exactly like you reading the chat yourself.

  SETUP
  -----
  1. Install Violentmonkey or Tampermonkey (browser extension).
  2. Add this file as a new userscript.
  3. Launch the jukebox via start-jukebox4.bat and turn ON Discord DJ mode.
  4. Open the Discord CHANNEL (in the browser, discord.com) where people drop
     Suno links. Leave both tabs open. Links flow in automatically.
*/

(function () {
  "use strict";

  // serve.py rolls its port 8753..8772, so probe the range and remember the live one.
  var PORTS = [];
  for (var p = 8753; p <= 8772; p++) PORTS.push(p);
  var basePort = null;

  // Suno song / share / playlist / cdn links anywhere in the text or an href.
  var SUNO = /https?:\/\/(?:suno\.com\/(?:song|s|playlist)\/[A-Za-z0-9\-]+|cdn\d*\.suno(?:\.ai)?\/[A-Za-z0-9\-]+\.mp3)/ig;

  var seen = new Set();   // links we've already forwarded this session

  function gm(method, url, data) {
    return new Promise(function (res, rej) {
      GM_xmlhttpRequest({
        method: method, url: url, data: data,
        headers: { "Content-Type": "application/json" },
        timeout: 6000,
        onload: res, onerror: rej, ontimeout: rej
      });
    });
  }

  // Find which port the jukebox server is actually on (GET /dj-inbox → 200).
  function findPort() {
    var i = 0;
    function tryNext() {
      if (i >= PORTS.length) return Promise.resolve(null);
      var port = PORTS[i++];
      return gm("GET", "http://127.0.0.1:" + port + "/dj-inbox")
        .then(function (r) { if (r.status === 200) { basePort = port; return port; } return tryNext(); })
        .catch(tryNext);
    }
    return tryNext();
  }

  function send(links) {
    if (!links.length) return;
    var go = basePort !== null ? Promise.resolve(basePort) : findPort();
    go.then(function (port) {
      if (port === null) return;   // jukebox not running yet — keep these for next time
      gm("POST", "http://127.0.0.1:" + port + "/dj-inbox", JSON.stringify({ links: links }))
        .catch(function () { basePort = null; });  // server moved/closed → re-probe next time
    });
  }

  // Pull Suno links out of a DOM node: real anchor hrefs first (most accurate),
  // then any link that appears as plain text.
  function harvest(root) {
    var found = [];
    if (root.querySelectorAll) {
      root.querySelectorAll("a[href]").forEach(function (a) {
        var mm = (a.href || "").match(SUNO);
        if (mm) found.push.apply(found, mm);
      });
    }
    var tm = (root.textContent || "").match(SUNO);
    if (tm) found.push.apply(found, tm);
    return found;
  }

  function pushNew(links) {
    var fresh = [];
    for (var k = 0; k < links.length; k++) {
      if (!seen.has(links[k])) { seen.add(links[k]); fresh.push(links[k]); }
    }
    if (fresh.length) send(fresh);
  }

  // Initial sweep of whatever's already on screen when you open the channel.
  setTimeout(function () { pushNew(harvest(document.body)); }, 1500);

  // Then watch for new messages as they arrive.
  var obs = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var added = muts[i].addedNodes;
      for (var j = 0; j < added.length; j++) {
        if (added[j].nodeType === 1) pushNew(harvest(added[j]));
      }
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });

  console.log("[Jukebox4 DJ Bridge] watching Discord for Suno links → local jukebox");
})();
