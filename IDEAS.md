# Jukebox3 — Cooler Ideas Backlog (120)

A living backlog. Four categories × 30. Items get checked off as rounds land.
"Implement 30, verify, repeat ×20" is the north star — realistically delivered as
honest rounds of ~5–12 fully-built, syntax-verified features each (a literal 600
features in one sitting isn't real engineering). Each round picks the highest
bang-for-buck items, builds them out, and ticks them here.

Status legend: `[ ]` backlog · `[~]` partial · `[x]` shipped & syntax-verified

---

## A. Make it cooler (overall feel / UX / polish) — 30

1. [x] Beat-synced UI flourishes (transport + pills pulse subtly on kick). — R1
2. [ ] "Now Playing" lower-third that slides in for the first 8s of each track.
3. [ ] Crossfade between tracks (gain ramp on swap) instead of hard cut.
4. [ ] Auto-DJ commentary line generated from title/mood ("Spinning something dark…").
5. [ ] Per-track accent theme: whole UI tints toward the current track's hue.
6. [ ] Screenshot / "postcard" export of the current frame with title baked in.
7. [ ] Shareable permalink that encodes queue + look in the URL hash.
8. [ ] Idle "attract mode" — slow auto cycling of party modes when nobody interacts.
9. [x] Keyboard cheat-sheet overlay (press ?). — R1
10. [x] Mini spectrum ribbon along the bottom edge, always-on. — R2
11. [x] Fullscreen toggle (F) + wake-lock so the screen never sleeps during a set. — R1
12. [ ] Track history drawer (recently played, click to requeue).
13. [x] "Vibe presets" — one tap sets mode+bg+viz+border+border colour as a combo. — R2 (8 vibes)
14. [ ] Smooth camera "establishing shot" dolly on first play.
15. [ ] Confetti/burst on a detected drop (big energy jump after a quiet section).
16. [ ] Per-DJ colour echoed into the centerpiece accent while their track plays.
17. [ ] Voice/sound cue when a new DJ joins the booth.
18. [ ] Queue "up next" peek card above the transport.
19. [ ] Tempo readout (estimated BPM) shown subtly.
20. [ ] Color-blind-safe palette toggle.
21. [ ] Reduced-motion mode (respects prefers-reduced-motion).
22. [ ] Per-track loudness normalization target (perceived-loudness EQ).
23. [ ] Gesture: double-tap centre to cycle shape, swipe to skip (touch).
24. [ ] "Focus" mode that dims everything but the centerpiece.
25. [ ] Save/Load named "rooms" (full look + queue snapshots).
26. [ ] On-screen QR code linking to the share permalink (for parties).
27. [ ] Subtle film-grain + chromatic vignette toggle for a cinematic look.
28. [x] Auto-hide cursor after inactivity. — R1
29. [x] Sleep timer (fade out + stop after N minutes). — R1
30. [ ] Per-track notes/rating saved with favourites.

## B. Background effects — trippy — 30

1. [x] Kaleidoscope mirror-fold of the whole backdrop (N-fold, bass widens it). — R2 (4/6/8-fold)
2. [ ] Feedback/echo trails (previous frame blended back, decaying).
3. [x] Domain-warp the noise field by bass for liquid-marble flow. — R2 (Bass warp)
4. [x] Radial zoom-pulse on the beat (backdrop breathes outward). — R2 (Beat zoom)
5. [ ] Plasma interference rings driven by mid energy.
6. [ ] Starfield warp-drive on high-energy sections.
7. [ ] Voronoi cell shimmer that subdivides with treble.
8. [ ] Aurora curtains (vertical flowing ribbons) reacting to bass.
9. [ ] Hue-cycling oil-slick iridescence over the gradient.
10. [ ] Tunnel/wormhole mode — texture scrolls toward camera.
11. [ ] Fractal (Julia/Mandelbrot) zoom that drifts with the music.
12. [ ] Reaction-diffusion (Gray-Scott) pattern seeded by beats.
13. [ ] Lightning/branching crackle on hard transients.
14. [ ] Ink-in-water bloom that releases a plume on each kick.
15. [ ] Moiré grid that shears with stereo/mid balance.
16. [ ] Scanline + CRT curvature retro mode.
17. [ ] Cloud/smoke fbm with parallax layers.
18. [ ] Caustics (underwater light ripples) over the floor.
19. [ ] Polar coordinate flip of an existing pattern.
20. [ ] Posterize/quantize bands that step with energy.
21. [ ] Datamosh-style block displacement on transients.
22. [ ] Drifting bokeh particles in the deep background.
23. [ ] Mandala that rotates and blooms petals on the beat.
24. [ ] Heat-haze refraction near the centerpiece.
25. [ ] Color-quantized gradient that "solarizes" at peaks.
26. [ ] Twisting helix bands wrapping the screen.
27. [ ] Liquid-chrome reflection of the centerpiece silhouette.
28. [ ] Slow strobe wash that respects reduced-motion.
29. [ ] Depth fog whose density pumps with the low end.
30. [ ] Procedural galaxy spiral with twinkling arms.

## C. Visualizers — 30

1. [ ] Radial frequency bars (classic, but circular around the centerpiece).
2. [ ] Oscilloscope waveform ring.
3. [ ] Spectrogram trail (scrolling history band).
4. [ ] Particle fountain whose emission rate = energy.
5. [ ] Lissajous curves from band pairs.
6. [ ] Spinning vinyl "dust" sparks on the beat.
7. [ ] 3D bar grid (equalizer floor) reacting per-band.
8. [ ] Ribbon trails that follow bass peaks in 3D.
9. [ ] Audio-reactive lightning between random anchor points.
10. [ ] Smoke puffs ejected on kicks.
11. [x] Concentric pulse rings emitted on each beat. — R1 (3D shock-rings)
12. [ ] Frequency-mapped aurora arcs.
13. [ ] Bouncing orbs in a gravity well, kicked by bass.
14. [ ] DNA double-helix that twists with tempo.
15. [ ] Star/spark burst synced to transients.
16. [ ] Tube/worm that wiggles along the waveform.
17. [ ] Voxel terrain that heightmaps the spectrum.
18. [ ] Mirror-symmetry butterfly from waveform.
19. [ ] Flocking boids whose cohesion tightens with energy.
20. [ ] Spectrum-driven fireworks.
21. [ ] Liquid metaballs merging on bass.
22. [ ] Radial spectrum "sun rays" of varying length.
23. [ ] Constellation graph that lights edges on beats.
24. [ ] Falling rain whose density = treble.
25. [ ] Sand/pendulum harmonograph traces.
26. [x] Per-band colored comets orbiting. — R2 ("Comets" factory)
27. [x] Tessellated hex tiles lighting to the spectrum. — R2 ("Hex Pulse" factory)
28. [ ] Audio-reactive ferrofluid spikes.
29. [x] Vortex particle swirl whose spin = energy. — R2 ("Vortex" factory)
30. [ ] Beat-triggered shockwave distortions of existing viz.

## D. Center object — 30

1. [ ] Bass-driven mesh displacement (object "breathes"/wobbles).
2. [ ] Shatter-and-reform on big drops.
3. [ ] Liquid-metal melt/reflow shader.
4. [ ] Per-face album-art mosaic that flips faces on beats.
5. [ ] Glow rim-light that intensifies with energy.
6. [ ] Orbiting satellite shards that swarm on the beat.
7. [ ] Morph between shapes over time / on track change.
8. [ ] Holographic fresnel iridescence.
9. [ ] Inner core that pulses light through a translucent shell.
10. [ ] Spin-axis wobble (precession) tied to tempo.
11. [ ] Crystalline subsurface scatter look.
12. [ ] Exploded-view that separates faces and re-assembles.
13. [ ] Audio-reactive subdivision (more facets at high energy).
14. [ ] Trailing motion-blur ghosts of the object.
15. [x] Gravity-defying float bob with bass. — R1
16. [ ] Emissive seams/wireframe that light on transients.
17. [ ] Mirror-clone twin counter-rotating.
18. [ ] Vinyl-record mode with tonearm + spinning grooves.
19. [ ] Soft-body jelly jiggle physics.
20. [ ] Per-DJ skin: object texture themed to the current submitter.
21. [ ] Lightning arcs from object to background corners on beats.
22. [ ] Particle aura/halo shell that reacts to treble.
23. [ ] Black-hole lensing of the background around the object.
24. [ ] Origami fold/unfold animation.
25. [ ] Clockwork/gears interior visible through cutouts.
26. [ ] Plasma-ball tendrils reaching to a virtual cursor.
27. [ ] Album-art "billboard" that always faces the camera, others ambient.
28. [x] Beat-quantized snap rotation (steps to 90° on kicks). — R2 (Beat-snap spin)
29. [ ] Dissolve/teleport transition between tracks.
30. [ ] Spectrum-reactive spikes growing from each face.

---

## Round log

- **Round 0 — Discord DJ mode** (shipped): fair round-robin booth, screen-share
  OCR + paste ingest, per-DJ board, ABC·AC·A interleave. (Not from the lists —
  the headline feature for this fork.)
- **Round 1 — 7 features** (shipped, syntax-verified): A1 beat-pulse UI (live
  `--beat` CSS var → transport glow + count badge), A9 cheat-sheet overlay (?),
  A11 fullscreen + wake-lock (F), A28 cursor auto-hide, A29 sleep timer (T:
  off/15/30/60 + 4s fade), C11 3D beat shock-rings (pooled, accent-tinted),
  D15 bass float-bob on the centerpiece.

- **Round 2 — 9 features** (shipped, syntax-verified): A10 always-on bottom
  spectrum ribbon (2D canvas, blend:screen), A13 vibe presets (8 one-tap looks
  setting mode+shape+spin+border+backdrop+FX+viz colour+viz at once); B1/B3/B4
  Trippy FX backdrop (kaleidoscope 4/6/8-fold, bass domain-warp, beat zoom-pulse
  — new shader uniforms uKaleido/uWarp/uPulse warping the view dir, smoothed in
  the render loop); C26/C27/C29 three new visualizer factories (Comets, Hex
  Pulse, Vortex) + a **version-flagged viz migration** (`state.vizV`) so old
  0..59 preset saves still map via %14 while new type-ids 14..16 survive; D28
  Beat-snap spin mode (90° quantized snap on kicks). New UI: Trippy FX pill row,
  Vibe presets row, Beat-snap spin pill (auto). node --check + HTML parse clean.

- **Round 3 — background reactivity + per-face frames + list compression** (shipped,
  syntax-verified): (a) **Reactive backdrop** — two new shader uniforms `uBeat`/`uBass`
  driven from the gated bass + beat detector; the whole backdrop now pumps (brightness
  lift on bass, a quick bloom flash + an outward shockwave ring of brightness on every
  kick), applied globally to all ~50 patterns AND to piped-in media. (b) **Face frames**
  — a NEW per-face effect set: **20 frame styles** (Thin/Double/Thick line, Inset Bevel,
  Corner Brackets, Ornate Corners, Dashed, Dotted, Beaded, Studs, Ticks, Rounded, Hatch,
  Chevron, Film Strip, Neon Glow, Deco Steps, Pin Corners, Glow Vignette) that frame the
  album art on every flat face. Composited into the art texture canvas so they ride the
  box-fit per-face UVs (work on cube/diamond/poly/card/disc, on procedural AND real Suno
  art). Free **colour wheel** (`state.faceFrame` + `state.faceFrameColor`), own panel
  group + search. (c) **List compression** — the old 20-entry BORDERS list (builder×colour
  dups: "Gold Brackets", "Cyan Brackets"…) collapsed to **8 shape TYPES + a free colour
  wheel** (`state.borderColor`), matching the backdrop/viz decouple. Version-flagged
  migration (`state.borderV`) maps every legacy 0..19 index → its new {type, colour};
  VIBES presets + applyVibe updated to carry `borderColor`. node --check clean, HTML
  div-balanced.

- **Round 4 — collapsible category boxes + queue prominence + DJ scrape fix** (shipped,
  syntax-verified): (a) **Collapsible cat-boxes** — both heavy menus reorganised into
  fold/unfold accordion boxes. The `#panel` settings menu's ~13 stacked `.grp` groups are
  now grouped under **5 categories** (Presets · Centerpiece · Backdrop & Colour ·
  Visualizers · Tuning), and the `#lobby` controls under **3** (Add tracks · Discover ·
  Discord DJ). New `.cat`/`.cathead`/`.catbody`/`.folded` CSS with a rotating caret; each
  box's open/closed state persists per-category in localStorage (`jukebox3.cat.<name>`).
  Every element ID preserved (pure wrapping). **Tuning** and **Discord DJ** default-folded
  to cut visible weight on first load. (b) **Queue more prominent** — folding the lobby's
  Add/Discover/DJ boxes hands the flex:1 `#rows` queue much more vertical room (the "promenade").
  (c) **DJ scrape fix** — `djScanFrame` now keeps near-native capture resolution (cap 1920,
  no more 1280 downscale that shrank Discord text below OCR legibility) + a grayscale/contrast
  stretch on the frame; new `djRepairUrls()` re-glues OCR-fractured Suno links ("https : / /",
  "suno . com", spaces inside the /song/ id path & cdn mp3 links); `djIngestText` now returns
  `{added,sawLink,failed}` so paste + OCR give honest feedback when a link is *seen* but its
  id can't be read ("paste that one to be safe", throttled 20s). New mirrored `#djCatCount`
  badge on the DJ cat header. node --check clean, HTML div-balanced (149/149).
  Honest caveat surfaced to user: OCR-of-URLs is inherently lossy — the paste box stays the
  reliable path.

- **jukebox4 fork — viz size + colour fixes** (shipped, syntax-verified): Visualizers got
  two new sliders — **Viz height** (Y) and **Viz width** (X), applied as a non-uniform
  `vizGroup.scale` (Z=min of the two) so all 17 factories obey it without per-factory edits.
  Fixed the **viz colour selector** (was broken on v3): new `vizHSL()` honours full H/S/L
  (white/grey picks no longer render red, same-hue picks now differ), and four factories
  (barsBottom, starburst, tunnelRings, cometViz) stopped auto-rotating their hue every frame
  so the pick actually sticks.

- **jukebox4 fork — centerpiece material sliders + face-frame shape-gating** (shipped,
  syntax-verified): (a) **Material sliders** (Centerpiece → Material) let ANY shape get the
  diamond's glassy look: **Reflectiveness** (0–200%, drives roughness toward a mirror + scales
  `envMapIntensity`, folded into the per-frame env line so it isn't overwritten),
  **Transparency** (0–100% → `transmission`/`transparent`, keeps the diamond's baked-in floor),
  **Album-art bump** (0–100% → re-uses the framed art as a `bumpMap` for fake raised relief).
  Applied as deltas on a captured preset base (`artMat.userData.base`) via `applyMatOverrides()`,
  called in buildCenter + live on slider input; defaults (100/0/0) reproduce the current look
  exactly. (b) **Face-frame shape-gating** — frames now skip **sphere** (no flat faces),
  **diamond** (triangular faces don't box-fit the square frame → edges missed) and **poly**
  (pentagonal, "really bad"); cube + card + disc keep working. node --check clean, HTML
  div-balanced (162/162).

- **jukebox4 fork — auto-fresh "vat" (self-refilling batch)** (shipped, syntax-verified):
  Pressing **★ New from Suno** now tags that batch as the active *vat* and turns on
  **Auto-fresh** (new ↻ pill in Discover, with a live "N / M played" status line). Each song
  is counted as it starts (`markVatPlayed` in playTrack); when the last unheard vat song
  finishes, `nextTrack` fires `refillVat()` — it drops the heard batch (keeping any manual
  tracks), pulls a brand-new batch from the Suno feed (feedCursor advances so it's genuinely
  new), tags it as the next vat and plays from the top. So you can leave it on for endless
  fresh tunes. State key `vatMode` persists; underscore vat flags are re-adopted from the
  loaded queue on boot (songs before the play pointer count as already heard). Distinct from
  Radio (which only *tops up* and never clears). node --check clean, HTML div-balanced (165/165).

- **jukebox4 fork — DJ mode: requests-first + auto Suno filler (two-pool queue)** (shipped,
  syntax-verified): Discord DJ mode now never goes silent and always puts real requests on top.
  Two separate pools: **real requests** (`dj.users[].items`, fair round-robin) and a **filler
  pool** (`djFiller[]`, fresh-from-Suno via `djFetchFiller` off the same /feed). `djSync`
  rebuilds the queue as *playing → requests → filler*, so requests always outrank filler.
  `djMaybeFill()` keeps ≥4 upcoming by fetching DJ_FILL_BATCH(8) when low, and starts playback
  if idle. When a Discord user drops a link, `djJumpToRequest()` pops the filler and skips
  straight to the requester automatically — interrupted filler stays in the pool to replay
  later (only *finished* filler is consumed in `djOnAdvance`). On empty, it fetches fresh Suno
  before going silent. The board shows a dashed-gold **★ Fresh from Suno** card listing the
  separate filler queue. `djClear` clears filler too. node --check clean, HTML div-balanced (165/165).

- **jukebox4 fork — fix: DJ track-swap crashed the engine** (shipped, syntax-verified):
  Reported overlay "An async error stopped the engine" → `togglePlay@jukebox4.js:135` when a
  DJ request popped in mid-track. Cause: the bare `activeEl.play()` in `togglePlay` returns a
  promise that REJECTS (AbortError) when the swap interrupts it; unhandled, it hit the global
  `unhandledrejection` handler which treated *every* rejection as fatal. Fix: (1) `togglePlay`
  now guards `activeEl` and `.then/.catch`-es both `play()` and `audioCtx.resume()`; (2) the
  global handler now ignores benign media races (AbortError / "play() request interrupted" /
  "load request") via `e.preventDefault()` + console.warn instead of the fatal overlay. All
  other `.play()` calls were already awaited-in-try/catch or `.catch`-ed. node --check clean,
  div-balanced (165/165).

- **jukebox4 fork — fix: DJ links played "Track / UNREACHABLE" + garbled DJ names** (shipped,
  syntax+compile-verified): Two problems from the DJ screenshot. (1) **Real titles + reachable
  audio**: DJ-pasted Suno links only got a *guessed* `cdn1.suno.ai/{uuid}.mp3` + placeholder
  title, so they showed "Track" and wouldn't play. New serve.py `_resolve_suno_meta()` reads the
  song page's Open Graph tags server-side (`og:audio`/`og:title`/`og:image`) and `/resolve` now
  returns `{uuid,src,title,artist,img}`. Client `resolveSunoMeta()` replaces `resolveSunoShort`;
  `djAdd` (short AND direct links) + `addLinks` now use the real src/title/art — same quality as
  the explore-feed filler. **serve.py changed → must RESTART the server (stop+start bat), not just
  hard-refresh.** (2) **DJ name OCR noise**: new `djCleanName()` strips emoji/symbols/UI-chrome/bot
  commands ("!add") and the trailing Discord timestamp; speaker detection now only fires on lines
  carrying a Discord `Username  <date/time>` header (keyed on the timestamp), so chrome lines no
  longer spawn "® 4 welcome-pack" DJs. node --check + py_compile clean, HTML div-balanced (165/165).

- **jukebox4 fork — fix: DJ couldn't read the `/song/{uuid}` link format** (shipped,
  unit+syntax-verified): Discord wraps long `suno.com/song/<uuid>` links across 3 lines with no
  space, so OCR produced a broken URL per line and nothing parsed (the earlier `/s/` short links
  fit on one line, so they worked). New `djGlueUrlWraps()` re-joins a URL line with following
  id-like fragments and **stops the instant a full UUID is assembled**, so the embed-card text
  underneath ("The Architecture of Stagnation") never gets swept into the link. `djIngestText`
  now splits on single `\n`, glues, then repairs. Unit-tested: 3 wrapped fragments →
  `37b5ea38-8888-4af0-a372-8c4d7a263364`, card text preserved. Resolves via the OG-tag resolver
  added prior, so it lands with real title + reachable audio. node --check + py_compile clean,
  div-balanced (165/165).

- **jukebox4 fork — DJ: drop name OCR, number each snip by colour** (shipped, unit+syntax-verified):
  User — "dont worry about the name, instead we take a screen snip and assign it a color 1 2 3 name,
  we are only interested in the blue hyperlink suno." OCR'ing Discord usernames was always the lossy,
  garbage-prone part. So `djIngestText` no longer parses speakers at all: it just **harvests every
  blue hyperlink** in the snip (glue + repair first) and drops them into one **numbered bucket**
  (`djNextSnipUser()` → "DJ 1", "DJ 2", … each a distinct golden-angle hue). De-dupe by src means a
  re-scan of the same screen adds nothing and the empty numbered DJ is rolled back (no "DJ 4, DJ 5…"
  spam during continuous capture). Round-robin + requests-first + filler all unchanged — each snip is
  just a fair bucket now. `djCleanName`/`djLastUser` name-detection left in place but unused.
  Unit-tested: DJ 1/2/3 → hues 138/275/53, 2 links harvested from a 3-line wrapped snip. node --check
  clean.

- **jukebox4 fork — DJ: reject dead/misread links instead of queuing "Track / unreachable"** (shipped,
  syntax-verified): User showed 5 rows all "Track / UNREACHABLE" — the fingerprint of an OCR'd UUID
  with one wrong hex char (cdn 404s AND the song page won't resolve a title). Honest take: Tesseract is
  general OCR; a 32-char hex blob has no dictionary to self-correct, so one bad glyph slips silently —
  true font/pixel template-matching of gg sans across themes/zoom is a brittle dead end. **Fix = don't
  trust an unverified id.** serve.py `_resolve_suno_meta` now returns `found` (True only when the song
  page actually returns og:audio/og:title). Client `resolveSunoMeta` passes `found` through (true/false
  from the server verdict; **undefined** when serve.py is unreachable so we don't over-reject). `djAdd`
  drops a link when `found===false` → no dead row, just the existing "saw a link, couldn't read its id —
  paste it" feedback. `djHydrate` also prunes any persisted `mood==="unreachable"` rows so a refresh
  self-cleans the board (frees their src for a corrected re-add). **Reliable path stays: copy the real
  Discord message text (or use a Discord-web bookmarklet) and paste — that's the actual link, not pixels.**
  serve.py changed → RESTART required. node --check + py_compile clean, div 165/165.

- **jukebox4 fork — hands-free DJ: Discord-web userscript bridge (replaces OCR)** (shipped,
  round-trip-verified): User is a *guest* DJ in servers they don't own, hopping between several —
  so a server bot is impossible (can't invite without admin) and screen-OCR can't read UUIDs.
  Solution = a browser **userscript** (`discord-dj-bridge.user.js`, Violentmonkey/Tampermonkey,
  `@match https://discord.com/*`) that runs in the user's own Discord-web tab, reads the REAL link
  text (actual `<a href>` + plain-text links) via a MutationObserver on new messages, and POSTs the
  Suno links to the jukebox. READ-ONLY (never types/clicks/uses the account token → not a self-bot).
  Uses `GM_xmlhttpRequest` (bypasses CORS + https→http mixed-content); probes ports 8753–8772 to find
  the live serve.py. **serve.py** gained an in-memory `/dj-inbox`: POST buffers links (accepts
  `{links:[]}`/`{text}`/raw, extracts via `_SUNO_LINK_RE`, caps at 300), GET drains them; plus CORS
  headers + OPTIONS preflight. **jukebox4.js** polls `/dj-inbox` every 4 s while DJ mode is on
  (`djPollInbox`/`djStartInbox`/`djStopInbox`, wired into setDJMode + resumed in init), feeding the
  existing djIngestText → numbered-bucket → requests-first pipeline. Verified: live POST→GET drain
  returned both links then empty; regex extracts song/s/cdn links, ignores chatter. Accurate +
  unattended + works in ANY server you're a member of. Needs Discord *web* (not the desktop app) +
  the userscript extension. serve.py changed → RESTART. node --check + py_compile + userscript --check
  clean, div 165/165.

- **jukebox4 fork — standalone hands-free DJ watcher (no extension, no bot)** (shipped,
  unit+round-trip-verified): User can't install a userscript into their account either — so the reader
  moved OUT of the browser into a standalone Windows helper `dj-watcher.py` + `start-dj-watcher.bat`.
  It watches the open Discord window and feeds Suno links to the same `/dj-inbox` endpoint (that
  plumbing stayed). **Two-route, accuracy-first (user picked "both"):** (1) ACCESSIBILITY — reads
  Discord's real rendered text + link URLs via Windows UI Automation (`uiautomation`; Discord is
  Chromium/Electron so it exposes an a11y tree) → exact chars, no OCR; (2) OCR fallback — screenshots
  the Discord window (`pillow` ImageGrab, tight-cropped via the UIA bounding rect) + `pytesseract` with
  a URL char-whitelist. READ-ONLY (never types/clicks/uses the account token). **Hardening = validate +
  self-heal:** accessibility links are trusted; OCR'd links are validated against Suno via the jukebox
  `/resolve` (found flag), and a bounded, polite self-heal (`selfheal_uuid`, hex-confusion map, cap 10
  tries, rate-limited+cached) fixes the odd misread hex char before forwarding — so a single bad glyph
  is recovered, not dropped. Auto-probes ports 8753–8772 for the jukebox; de-dupes; degrades gracefully
  if a dep/Discord/jukebox is missing (clear messages, keeps trying). **Verified:** py_compile clean;
  self-heal recovered a 'b'→'6' misread in 6 validations; `extract_links` handles trailing words
  (no over-capture), spaced scheme/domain/uuid reconstruction, short + cdn links, ignores chatter; live
  POST→/dj-inbox→drain round-trip OK. UIA/OCR/screen-capture themselves can't be sandbox-verified (no
  desktop here) — rely on the user's machine. Deps (first run): `pip install uiautomation pytesseract
  pillow` + Tesseract binary for OCR fallback (UIA-only works without it).

- **jukebox4 fork — DJ filler loop fix + real-author attribution from the watcher** (shipped,
  unit+round-trip-verified): Two field bugs once the watcher went live. **(1) Suno filler looping
  instead of popping + fetching a fresh stack:** `djOnAdvance` removed/excluded the finished track by
  OBJECT IDENTITY, which drifts after a queue rebuild → the just-played filler stayed in the pool and
  replayed. Fixed to remove from djFiller/user-items BY ID and to exclude the finished id when building
  `next`, so a track can never replay; empty pool still fetches a fresh batch. **(2) Same user's rapid
  2nd post counted as a different person:** the inbox path bucketed by poll-batch (numbered snips), so
  timing decided identity. Now the watcher attaches the REAL Discord author to every link
  (`guess_author` = short label before the first timestamp/separator; `pair_authors` carries the
  last-seen author across bare-link lines so a rapid no-name-repeat 2nd post sticks to the same person).
  Flows end-to-end: watcher posts `{items:[{url,author}]}` → serve.py `/dj-inbox` buffers the objects →
  jukebox `djIngestItems` buckets by real name via `djUser(author)` (rapid double-post → ONE bucket;
  authorless links fall back to a numbered snip). Watcher OCR dropped its char-whitelist (need usernames
  too); UIA walk pushes children reversed for document order. **Verified:** CoolDJ's bare 2nd link →
  CoolDJ (not a new DJ), OtherGuy separate, OCR name-above-link attributed; `{url,author}` round-trips
  through serve.py; node --check + py_compile clean, div 165/165. NOTE: avatar-snapshot compare not
  built yet — accessibility gives exact names so name-equality already de-dupes; offered as a follow-up
  if OCR-only names ever collide. serve.py changed → RESTART.

- **jukebox4 fork — fix: album art only reaching the centerpiece half the time** (shipped,
  syntax-verified): Row thumbnails always showed the real Suno cover, but the 3D object often stayed on
  the procedural title-art. Root cause = **CORS-cache poisoning**: the lobby thumbnail `<img>` (renderRows
  line ~674) had NO `crossorigin` attr, so it cached a NON-CORS (opaque) response for the cover URL; the
  centerpiece `THREE.TextureLoader` (crossOrigin="anonymous", CORS-required) then got that poisoned cache
  entry → texture load errored → fell back to `drawArt` procedural. "Half the time" = the race over which
  loader (CORS img-probe vs non-CORS DOM thumb vs CORS texLoader) populated the cache first. Fix:
  add `crossorigin="anonymous"` to the thumbnail img so every request for a cover URL is CORS-consistent
  (Suno img CDN sends ACAO:*; if a cover lacks CORS it can't go on the object anyway, so procedural in
  both places is consistent). **Second fix:** `framedTexture` cached by `_artUrl`, but `_artUrl` flips to
  the real cover (set by prefetchArt's img-probe) BEFORE `_tex` swaps procedural→real — so with a frame
  ON it could cache a framed-procedural composite and never refresh. Re-keyed the cache off `t._tex.uuid`
  (changes when the texture object swaps) so it recomposites on the real-art swap. node --check clean,
  div 165/165. JS-only — hard-refresh, no server restart.

- **jukebox4 fork — fix: same Suno tracks "keep popping up" across reloads (sticky feed)** (shipped,
  syntax-verified): User saw the same 4 explore tracks recur every session. Root cause = `feedCursor`
  AND `djSeenSet` are runtime-only (reset to ""/empty on reload), so each reload restarted at PAGE 1 of
  Suno's new_songs feed and re-poured the same recent tracks; the vat/radio path (`fetchFeedBatch`)
  didn't even dedup. The earlier `djOnAdvance` id-fix only covers IN-SESSION looping, not this
  cross-reload recurrence. Fix: **persist the feed cursor + a capped "feedSeen" set** (localStorage
  `jukebox4.feed`, cap 800) loaded on boot; both fetch paths (`djFetchFiller` + `fetchFeedBatch`) now
  skip already-heard srcs via `_feedNew()` and **walk forward up to 5 pages** when a page is all-seen so
  fillers stay genuinely fresh; a stale saved cursor (empty result) resets to "" and restarts once.
  `init()` also seeds feedSeen from the current queue so tracks you already have won't be re-served.
  feedSeen is separate from djSeenSet (session request-dedup, still cleared by djClear). node --check
  clean, div 165/165. Ships WITH the unloaded djOnAdvance/attribution/art fixes — load once. serve.py
  changed earlier this thread → RESTART + hard-refresh.

- **jukebox4 fork — DJ no-repeat memory: wipe-on-start + manage (don't block popular songs)** (shipped,
  syntax-verified): User flagged the flip side of the prior sticky-feed fix — persisting "already-heard"
  forever **permanently blocks popular songs**. So made feedSeen AND feedCursor **session-only** (both
  reset on every start): each session begins fresh near the top of Suno's feed, popular tracks always
  eligible, while WITHIN a session feedSeen still prevents repeats and the id-based djOnAdvance stops
  in-session looping. Dropped the `jukebox4.feed` localStorage persistence entirely (saveFeedState now
  just refreshes the count). **Management UI** added to the Discord DJ box: a live "N tracks in this
  session's no-repeat list" count (`#djMemCount`/`updateDJMem`) + a **"Reset no-repeat memory"** button
  (`#djMemReset`→`djResetMemory`) that clears feedSeen+djSeenSet and rewinds the cursor so popular songs
  come straight back around. Screen-capture + paste link-drop kept as-is. node --check clean, div 167/167.
  Supersedes last round's persist-feedSeen approach. Ships with the other unloaded fixes — one load.

- **jukebox4 fork — fix: bass "flash-bang" backdrop blowout + a Backdrop-pulse control** (shipped,
  syntax-verified): User — backdrop blew to "the surface of the sun" on bass, couldn't make it (A)
  consistent or (B) not blow out. Same class as the original jukebox's hard-won brightness lesson
  (reactive multipliers stacking → white blowout; fix = lower caps, never raise gains). The reactive
  backdrop multiplier peaked at **~2.19×** (`0.82+0.42*uEnergy+0.5*uBass+0.45*uBeat`) **+0.6× beat
  shockwave** ≈ 2.8× into bloom. Fixes: (1) gentle multiplier `0.92+(0.12*uEnergy+0.12*uBass+0.08*uBeat)*uReact`
  (peak ~1.24), shockwave 0.6→0.15, **hard clamp `col=min(col,1.25)`** on both pattern + piped-media
  branches so bloom can't supernova; (2) smoothed the drivers — uBass `gB*1.4→*1.1` & slower lerp,
  uBeat now lerp-smoothed (was raw spiky A.beat) → breathes instead of strobing; (3) bloom.strength cap
  1.8→1.25, beat term 0.2→0.1. (4) **New "Backdrop pulse" slider** (`#bgReact`→`uReact`, 0–100%, default
  60%) under Backdrop glow: 0 = dead-static/consistent, up to the capped max — the control the user
  couldn't find. state.bgReact in defaults+save(). Calm look preserved (only loud peaks tamed). GLSL not
  GPU-verifiable in sandbox; node --check clean, div 169/169. JS+HTML only → hard-refresh.

- **jukebox4 fork — Listen / ambient mode (visualise EXTERNAL audio, e.g. a Discord music bot)** (shipped,
  syntax-verified): User wanted to "play it like in a Discord if there's already a bot playing music" —
  i.e. drive the visuals from sound playing ELSEWHERE without the jukebox playing its own tracks. Built a
  dedicated `listenAnalyser` (4096 fft) fed by an external `MediaStreamAudioSourceNode` from
  `getDisplayMedia({video:true,audio:true})` (user shares a window/tab/screen with "Share audio" ticked —
  cleanest for a Discord bot; video track stopped immediately) with `getUserMedia({audio:true})` mic
  fallback. Crucially the listen source connects ONLY to listenAnalyser, never to destination → no echo.
  `analyseReal()` reads listenAnalyser when listenMode; render `playing` now `(isPlaying&&started)||listenMode`
  so beat/particles/shockwaves all react; AGC runs in listen mode to normalise external level. startListen
  pauses our own tracks, sets started, hides gate; track-end "ended" on the share → stopListen; playTrack
  + togglePlay exit listen mode (play our track instead). UI: "🎧 Listen to other audio" button in the
  Discover cat (toggles label "■ Stop listening") + a one-line hint. node --check clean, div 172/172. JS+HTML
  only → hard-refresh. CAVEAT: getDisplayMedia tab/system audio is strong in Chromium, weak in Firefox →
  Firefox users get the mic fallback. GLSL/audio-capture not GPU/desktop-verifiable in sandbox.

- **jukebox4 fork — edge-tracing face frames + REAL glass + separate frame opacity** (shipped,
  syntax+draw-tested): Three coupled centerpiece asks. (1) **Frames trace/touch the edge** (structural
  look): rewrote the FRAMES array so the outer stroke is flush to the face border (`_eStroke` = strokeRect
  at w/2) instead of inset; reworked all existing + added new → **36 total** (None + 35) across families:
  edge-line, corner (incl. HUD/Grid/Baroque), repeated (studs/beads/rope/film), ornate (Greek Key,
  Filigree, Laurel, Scallop, Diamonds), techie (Circuit Trace, Hazard, Data Bars, Scanlines, Hex Tech,
  Reticle, Barcode), glow. All 35 draw-fns smoke-tested against a mock canvas — none throw (framedTexture
  also try/catches each). (2) **Real glass** (the old "Transparency" slider only changed transmission =
  a lighting effect, not see-through): transparency is now baked into the texture ALPHA in framedTexture
  (`art drawn at globalAlpha=1-transparency`), material set `transparent`+`depthWrite=false`, and emissive
  damped by transparency so it reads as see-through, not a glowing solid. Works on every shape. (3)
  **Separate frame opacity** (`#frameOpacity`→state.faceFrameOpacity): the frame is composited at its OWN
  alpha, so face=glass + frame=solid → an "enclosed" glass box with a structural frame (the per-pixel
  alpha is what lets them differ). UI: relabeled Transparency→"Glass (see-through)"; new "Frame opacity"
  slider in Face frames; both rebuild the texture via refreshFaceFrame. Defaults (transparency 0, frame
  opacity 1) reproduce the current opaque look. NOTE: frame INDICES shifted (reordered) so a saved
  faceFrame may show a different style on first load — harmless, clamped. node --check clean, div 174/174.
  JS+HTML only → hard-refresh. **DEFERRED to next pass:** the user's "more visualizer variety" ask (new
  VIZ_TYPES with non-glow/non-bar styles, colour-wheel standard).

- **jukebox4 fork — UFO shape + clearer MP3 add + reliable listen-audio (input picker)** (shipped,
  syntax-verified): (1) **UFO centerpiece** — new shape `ufo` = a flying-saucer `LatheGeometry` (domed
  cockpit on a wide brim, 9-pt profile revolved 96×) added to makeGeometry + SHAPES; single-mesh so it
  goes the default artMat path (art wraps the hull), no frame (frameOK excludes it), glass still works.
  (2) **Manual MP3** already worked via the Files button → relabeled "+ MP3 / files" with a clear title
  (addFiles handles audio/*). (3) **Better general audio for Listen mode** (user: "screen share not
  picking up discord"): root cause = sharing a *window* gives NO audio in Chrome. Refactored listen
  capture: `_attachListen()` shared wiring; `startListen()` now hints `systemAudio:"include"` +
  `selfBrowserSurface:"exclude"` and pre-flashes "share WHOLE SCREEN + system audio (or a TAB + tab
  audio)"; NEW `startListenInput(deviceId)` + `#listenInput` device `<select>` (populated via
  enumerateDevices after permission) so the user can pick a **loopback input (Stereo Mix / VB-CABLE)** —
  the reliable system-audio path regardless of how Discord runs. UI: "Listen: share screen audio" +
  "🎙 Use input" + device dropdown in Discover. node --check clean, div 176/176. JS+HTML only →
  hard-refresh. **DEFERRED (told user):** object/3D-model IMPORT (needs vendoring GLTFLoader+deps);
  YouTube (can't analyse cross-origin iframe audio in-browser → path is Listen mode on the YT tab, or a
  server-side extractor = heavier/ToS-gray); and the still-queued visualizer-variety pass.

- **jukebox4 fork — 10 new visualizer styles (variety pass)** (shipped, build+run-tested): User wanted
  more variety ("most of what we have is glow-light or micro-bar"). Added 10 genuinely-different factories
  appended to VFAC (append-only → saved viz ids stay valid, no migrate needed): **Lattice** (waving
  wireframe net), **Constellation** (network graph of nodes+links), **EQ Wall** (matrix of lit cells via
  vertexColors), **DNA Helix** (double helix + rungs, Group of points+lines), **Mirror Wave** (centered
  symmetric oscilloscope), **Starfield** (warp-speed streak field), **Mandala** (symmetric rotating
  petals), **Terrain** (scrolling spectrum ridgelines), **Orbs** (big soft blobs vs micro-points),
  **Saturn** (tilted concentric rings). All honour the single colour-wheel standard via `_setHSL(mat,p)`
  (p.hue/sat/light, live-recolour + bass-hue compatible; EQ Wall uses per-vertex so tintViz skips it,
  driven from p in update). Auto-appear in the Visualizers picker (buildVizPicker iterates VIZ_TYPES),
  max-3 still enforced. **Verified:** node --check clean; all 10 built + ran 5 frames against a mock
  THREE/audio with NO throws (buffer sizes checked). JS-only → hard-refresh. Render not GPU-verifiable in
  sandbox. v3 untouched.

- **jukebox4 fork — "Surprise me" random-loadout party mode + 3 ribbon visualizers** (shipped,
  syntax+run-tested): (1) **Surprise mode** (`state.surprise`, #surpriseBtn in Presets): when ON, every
  NEW track re-rolls a brand-new random look. `randomLook()` builds a random "vibe" and reuses `applyVibe`
  for mode/shape/spin/border(+colour)/bgPattern/fx/viz(+colour), then adds what applyVibe doesn't cover —
  random faceFrame(+colour) via refreshFaceFrame and the 3 backdrop colours via applyBgColors+syncColorInputs.
  Helpers `_rIdx/_rHex/_rViz` (1–3 distinct viz). Hooked in playTrack on `i!==prev`. toggleSurprise rolls
  once immediately + flashes; persisted in defaults+save(). (2) **3 new flowing-ribbon visualizers**
  appended to VFAC (now 30): **Silk Ribbons** (parallel rippling bands), **Streamers** (ribbons trailing
  from centre, swaying), **Aurora Bands** (soft drifting curtains) — all on the colour-wheel via _setHSL.
  **Verified:** node --check clean, div 186/186, all new identifiers unique; mock-THREE smoke test built+ran
  the 3 ribbon factories 5 frames → 3/3 OK no throws. JS+HTML only → hard-refresh. v3 untouched.

- **jukebox4 fork — backdrop hue-cycle (smooth looping colour) + speed control** (shipped, syntax-verified):
  User wanted a mode where the backdrop hue slowly loops through the spectrum at a controllable rate. Added
  a `uHueCycle` uniform; the fragment shader applies `col=hueShift(col,uHueCycle)` to the FINAL backdrop
  colour (after both pattern + media branches, before dither) — reuses the existing `hueShift` rotation fn
  (a=0 → identity, so off costs nothing). Render loop accumulates `hueCyclePhase += dt*state.bgHueSpeed*0.8`
  (mod 2π) → frame-rate-independent smooth loop. New "Hue cycle" slider in Backdrop & Colour (#bgHueSpeed,
  0–1, 0=off) with a live "Ns/loop" label (`6.28/(v*0.8)` s per full revolution; max ≈ 7.8s, gentle ≈ 60–80s).
  state.bgHueSpeed in defaults+save(). node --check clean, div 188/188. JS+HTML only → hard-refresh.

- **jukebox4 fork — Relief shape (extrude a white-bg image into 3D) + 3 angular visualizers** (shipped,
  syntax+run-tested): **(1) Relief shape** (request: "drop white background, trace black pixels, space
  controller → 3D object"): new SHAPES `relief` = a 180×180 subdivided PlaneGeometry. `applyRelief()` draws
  the set centre image to a canvas, builds a grey MASK = `1-luminance` thresholded (near-white → 0), uses it
  as BOTH `alphaMap` (white bg cut out, alphaTest 0.06 + transparent) AND `displacementMap` (dark pixels
  pushed out along +Z) with `displacementScale=state.reliefDepth` = the "space controller". Hooked into
  buildCenter + setCenterImage + clearCenterImage (all guarded on shape==="relief"); #reliefDepth slider
  (0–1.5) updates displacementScale live. Honest limit: it's a raised RELIEF/heightfield (not a hollow
  solid extrude with walls), best with high-contrast white-bg logos/line-art, local files (CORS-clean →
  getImageData works; tainted → bails to flat). state.reliefDepth in defaults+save(). **(2) 3 angular/
  geometric visualizers** appended to VFAC (now 33): **Shards** (radiating triangles), **Chevrons**
  (stacked angular arrows — NetHunter-logo vibe), **Prisms** (nested rotating angular diamonds w/ depth) —
  hard-edged, colour-wheel via _setHSL. **Verified:** node --check clean, div 190/190, all new ids unique;
  mock-THREE smoke test built+ran the 3 factories 5 frames → 3/3 OK. (Told user: those NetHunter shapes are
  parallelograms; style = geometric/low-poly/angular.) JS+HTML only → hard-refresh. v3 untouched.

- **jukebox4 fork — "NetHunter" vibe preset + applyVibe extended (bg colours / frame / glass)** (shipped,
  syntax-verified): One-tap NetHunter look added to VIBES: `{mode:3(Crystal),shape:cube,spin:tumble,
  border:3(Wireframe) cyan,bgPattern:50(Slabs),bgCol teal/near-black/cyan,faceFrame:25(Circuit Trace) cyan,
  glass:0.35,viz:[33 Tech Rings,31 Chevrons] cyan}`. To make it work, EXTENDED `applyVibe` to also apply
  `bgColA/B/C` (→applyBgColors+syncColorInputs), `faceFrame`/`faceFrameColor`, and `glass`(→matTransparency)
  with a `refreshFaceFrame()` recomposite + slider/wheel sync + updateFramePills — these now benefit every
  vibe. Indices confirmed by extraction (Slabs bg=50, Circuit frame=25, Tech Rings viz=33, Chevrons=31,
  Wireframe border=3). Tip to user: switch shape→Relief + drop the actual NetHunter logo for the dragon,
  keeping the rest. node --check clean. JS-only → hard-refresh. v3 untouched.

### Cadence note
The literal ask — "pick 30, build, verify, ×20" = 600 features — isn't honest to
ship in one pass; real engineering means building, then seeing it run on the GPU
(this sandbox has no WebGL, so only syntax + integration are verified here). So
this is delivered as **honest rounds**: a strong batch each pass, ticked above,
with the full 120-idea menu kept here to pull from. Say "next round" to continue.
