# 07. Current code (code/ + server/)

## Run (Step 3 — the app needs the demo server)
```
node server/index.js        # Node 24, no npm install (node:http + node:sqlite + node:crypto)
# open http://127.0.0.1:8765/index.html
```
- Serves the static app from `code/` and the REST API under `/api` on the same port. SQLite file: `server/fieldmap.db` (created and seeded on first run; "Reset sample data" in the app or `POST /api/demo/reset` reseeds).
- Login is prefilled in the demo: CDO `00000101` / `1234`, CDO 2 `00000102` / `1234`, BM `00000201` / `1234`, AM for the "DCS Web (AM/RM)" panel `00000401` / `1234`. Wrong PIN shows an inline error; the only tokenless route is `POST /api/auth/login`.
- Top bar (owner decision, 2026-12-29): four buttons — the role tabs "CDO App (BMFPO)" and "BM App (BMSM)" (one phone on screen at a time; the tab switches the role and is also the way back from the DCS Web panel), "DCS Web (AM/RM)" (the management panel) and "Reset sample data" (filled pink; resets the demo through a logged-in phone session). "Dabi All Apps", the BAO / CO role pills, "ERP (web)", the Fingerprint status pill and "Reset biometric" were removed, together with the decorative BAO / CO phone shells. Both phone sessions stay alive in the background so the 10 s poll keeps them in sync while you switch tabs.
- Two phones = the CDO and BM panels side by side (each has its own login session, token, row cache and offline queue in localStorage under `fieldmap-v2:*:<role>`).
- Optional: paste a key in `code/js/config.js` (`CONFIG.MAPS_KEY`) for real Google Maps; without it the sketch map is used. `CONFIG.DEMO_GPS: true` fakes the GPS for the demo and must be `false` in production.
- The app no longer runs as a pure static folder: without the server it shows "Cannot reach the server" with the run hint. (A static host can still be used for the files, but the API must be pointed at with `CONFIG.API`.)

## Deploy (git + Render)
- Repo: `https://github.com/zahid-hasan-bhuiyan/Brac-Field-Map` (branch `main`; `.gitignore` keeps `server/*.db` out; secrets never committed).
- **Live demo: https://brac-field-map.onrender.com** — Render service `Brac-Field-Map` (`srv-dcp1urcs728c73apon80`), Node runtime, free plan, Singapore, auto-deploy on every push to `main`.
  Render settings: build command `echo no build step needed`, start command `node server/index.js`, health check `/`, env `NODE_VERSION=24`, `FIELDMAP_SECRET` (generated, Render-side only) and `MAPS_KEY` (the Google Maps key). The server renders `/js/config.js` from `MAPS_KEY` when it serves it, so the key never goes into git; the file in the repo stays keyless. Without the variable (or a key pasted locally) the app draws the sketch map.
- `render.yaml` at the repo root describes the same service (New → Blueprint).
- Notes for Render: the free plan's disk is wiped on every deploy, so the demo database reseeds itself each deploy (fine for the demo; "Reset sample data" reseeds any time). The service sleeps when idle — the first load after idle takes ~30 s. `CONFIG.MAPS_KEY` stays empty in git (sketch map); paste a key only in the local copy for a real map.

## Step 1 status (browser-tested 2026-12-28)
Tested: page render; home -> Field Map -> client -> capture sheet; landmark save; toasts on every action; same-day visit does not confirm a pin (rule 2); a visit on a later day confirms it; a moved pin becomes flagged with the old pin kept; BM Accept and BM Redo; redo message on the CDO side; weak GPS gives "approximate" and the next visit asks again; HTML escaping (hostile strings render as text); BM stats and review cards update live; `CONFIG.DEMO_GPS: false` saves no fake position and shows "Waiting for GPS".

Not tested: a real Google Maps key, a real phone, real GPS, 360 px on a device.

## Step 2 status (browser-tested 2026-12-28)
Tested: "New admission" from the Field Map list on both phones; name required (inline error, stays on the form, error clears while typing); "Admit & save location" pins the current position in one tap and opens the new profile with toast; "Admit, pin later" creates the client with no pin and never blocks (N4); VO profile shows meeting day, time, members and the pin actions; optional house photo is shrunk to a 640 px JPEG (about 5 KB in the test), stored on the pin, shown as a thumbnail in the sheet and on the profile, and the toast reports "with photo"; sample data resets to six rows; no console errors.

Not tested: the camera on a real phone, storage-full rollback, GPS denied while admitting.

## Step 3 status (2026-12-28: built; server selftest 63/63 + browser-tested)
Built:
- `server/index.js` — static file server + REST API + all business rules in one file, zero npm dependencies. `server/selftest.js` — 63 assertions (auth, roles, lists, stats, rules 1-3, idempotency, admissions, photo, path traversal).
- Login screen with prefilled demo account, loading screen, "Cannot reach the server" screen with retry, Log out on the list.
- `store.js` rewritten: one `Store.make(role)` per phone — login session (scrypt PIN check server-side, HMAC token in localStorage), server as source of truth, per-phone row cache, optimistic local rules, FIFO offline queue with `request_id` idempotency, `pull()` only when the queue is clean, 10 s poll + `online` event so the other phone refreshes, offline banner + "Synced" toast.
- Server adds `prev` (old pin) to every active location so an offline redo still works; admissions inject `owner_type`/`owner_id` server-side; review idempotency runs before the not-flagged 409.

Tested in the browser (both phones): wrong PIN error; login both; visit/pin/flag appear on the BM phone within the poll; BM Accept -> CDO sees confirmed; BM Redo -> old pin back, CDO card shows "BM: redo pin", review card gone; admission + photo round-trip (server stores the `data:image/jpeg` photo_url); offline cycle — server killed, 3 ops queued locally with the banner on both phones, collection/pin still saved, server restarted, queue drained to 0, "Synced", server rows verified, BM saw the synced visits.

Known bug found and fixed during testing: BM Redo used to send the review against the already-replaced pin (server 409); the op now carries the flagged `locId`, and Redo no longer swaps the pin locally — the server restores the old pin on the next sync.

Not tested: two different machines/real network, real GPS/camera, a real Maps key, 360 px, storage-full rollback.

## Step 4 status (2026-12-28: built; server selftest 69/69 + browser-tested)
Built:
- **F11 order** (`store.js visits()`): rule 5 — VO meetings by meeting time, then overdue closest-first, then one nearest-neighbour chain from the current position; finished visits sink to the bottom.
- **F12 route** (`phone.js routeInfo()`): "Today's route" card on the Field Map list — ordered pinned stops, straight-line km, time estimate (21 km/h + 4 min/stop), how many stops have no pin, and one "Open in Google Maps" link with origin, up to 9 waypoints and destination (two-wheeler).
- **F13 on the phone**: the BM's third stat card ("Branch pinned") is a button → Coverage screen: branch %, have-a-pin, overdue counts, pins waiting for review, weak (overdue) areas and gaps (no pin yet) lists; CDO has no such button (server 403 anyway).
- **F13 on the web**: new `code/js/web.js` + "DCS Web (AM/RM)" pill — wide panel with its own Store session (AM login), four stat cards, layer chips (Pinned points / Overdue / No-pin gaps), the shared map with pink pinned and red overdue markers (`map.js` now honours a row's `tone`), an all-branches table, overdue and gap lists, Refresh and Log out.
- **Server**: seeded AM staff `00000401` (inside `seed()` so `/api/demo/reset` keeps it, plus an insert for older databases); `/api/coverage` now returns per branch `owners`, `pinned`, `pinned_pct`, `overdue` (name, count, lat, lng), `gaps` (owner_type, name), `review_count` and `points` (lat, lng, status, owner_type, name).
- New `server/selftest.js` checks: AM login, coverage shape, gaps = owners − pinned, overdue row coordinates, CDO 403, coverage without a token → **69/69**.

Tested in the browser: list order and route card (3 stops · 0.7 km · ~14 min, correct multi-stop URL); BM Coverage screen (43%, 3/7, 1 overdue, 0 waiting review, Amena overdue, 4 gaps incl. another CDO's client and a VO) with working Back; DCS Web pill hides the phones, prefilled AM login works, dashboard shows 4 stat cards / branch table / 4 markers / overdue + gap lists, layer chips toggle markers and lists both ways; CDO visit + "Pin is wrong" regression still works and the BM review card appears; console clean; demo reset leaves the sample day ready.

Not tested: clicking through to real Google Maps, a real phone, 360 px, more than one seeded branch.

## Step 5 status (2026-12-28: proposal + cost sheet + demo script + live deploy + screenshot polish done)
Done:
- **`09-proposal.md`** — client-facing proposal: problem, what is live, rules, architecture, privacy, rollout, success measures, cost sheet (demo / 2-branch pilot / 300 staff / 1,000 staff), timeline, risks, asks. All prices marked as estimates to re-check.
- **Demo script** in 05: a 12-step, ~7-minute walkthrough with expected results, usable on the live link.
- **Live deploy** on Render: https://brac-field-map.onrender.com (auto-deploy from `main`; selftest 69/69 before Step 5).
- **Seed data**: already demo-ready (6 visits, 3 pinned, 1 overdue, 4 gaps, 2 VOs, 4 accounts incl. AM), reset from the app.
- **Screenshot polish** (`index.html`, `app.css`, `phone.js`, `main.js`): full top pill row — left "Dabi All Apps / CDO / BM / BAO / CO", right "DCS Web (AM/RM) / ERP (web) / Fingerprint device: Connected / Reset biometric / Reset sample data" (ERP and biometric give a "not part of this demo" note; the top-bar reset runs `/api/demo/reset` through a logged-in phone session); BAO and CO phone shells (`StaticApp`, decorative — DCS tile + version footer on BAO, no Field Map, scope = open question 2); the three-seated-people illustration and the hand-heart header icon as SVG approximations; tile labels fixed to one line; darker page background and the "© 2026 BRAC Microfinance" footer. Browser-tested: pill switching (ALL = CDO+BM+BAO, CO/BAO alone), tile/ERP/biometric toasts, top-bar reset ("Sample data reset"), CDO login → Field Map list (stats, rule-5 order, route card) with a clean console; layout verified by DOM rects and the accessibility tree.

- **VO pin colours + offline map** (`map.js`, `sw.js`, `main.js`, `web.js`, `app.css`): VO stops are purple `#7b1fa2` with the "VO" glyph, clients pink `#e91e78`, overdue red `#d5122b` (phone list and the DCS Web coverage map). New service worker `code/sw.js` registers from `main.js`: it precaches the app shell (network first, so a deploy is picked up) and keeps every map asset already seen — the Maps script and its modules, the fonts, the tiles of the area last viewed — stale-while-revalidate, capped at 400 entries; with no network the app still opens and the map shows the last area with an "Offline — showing the last map area" badge (hidden again when online). Data offline is unchanged (store.js queue). Selftest gained a `GET /sw.js` check → **70/70**. Browser-tested: SW registered and controlling the page (shell 10 / assets 16 entries incl. `maps.googleapis.com`, `maps.gstatic.com`, fonts, tiles), pin colours `#7b1fa2` / `#e91e78`, forced offline → badge visible, online → hidden, console clean.

- **In-app direction + map recenter** (`map.js`, `phone.js`, `app.css`): tapping the blue "me" dot or the new round recenter button (map bottom-right) centres the map on the current position. "Navigate" on a client profile and the route card's "Start route" open an in-app Navigate screen — the route drawn as a blue line **along real roads** (geometry fetched from OSRM / OpenStreetMap: free, no key, no billing; cached per path so the poll never refetches), a direction box with the compass bearing, by-road distance and duration ("Head west · 967 m by road · about 2 min · route along roads (OpenStreetMap)"), the ordered legs with per-leg bearings for the whole day, and "Open in Google Maps" kept as the turn-by-turn fallback. When OSRM is unreachable (offline, quota) the screen says "road route not available — straight line" and draws the straight line instead. Browser-tested: recenter button and blue-dot tap both return the centre (24.394/91.435 → 24.374/91.415), road route 90 geometry points / 3.1 km by road for the day and 29 points / 967 m for one client, blocked-OSRM fallback to the straight line with the note, navigate back-chain (list → route → list, client → navigate → client → list), console clean.

- **Top bar simplified** (owner decision, 2026-12-29, revised the same day): four buttons only — role tabs "CDO App (BMFPO)" / "BM App (BMSM)" (one phone at a time; also the way back from DCS Web), "DCS Web (AM/RM)" and "Reset sample data". Removed: "Dabi All Apps", the individual CDO / BM / BAO / CO pills, "ERP (web)", the Fingerprint status pill, "Reset biometric", and with them the decorative `StaticApp` BAO / CO phones (`STATIC`, `StaticApp`, the `#BAO` / `#CO` divs and their CSS); `ALL_SET` and the "ALL" view are gone (`view(v)` now shows exactly one phone). Field Map scope for BAO / CO stays open question 2 in 06. Browser-tested locally and on a fresh tab: four buttons, CDO default, BM tab (login + Field Map list), back via the CDO tab, DCS Web switch and back, CDO Field Map list (3 stats / 6 cards / route card), top-bar reset ("Sample data reset"), no leftover `StaticApp` / `STATIC` / `ALL_SET`, console clean.

Still open for polish (needs owner assets / decisions):
- Original icons and illustration from the DCS app (the SVG versions are close approximations).
- Real phone camera/GPS test, 360 px device test, storage-full rollback test. (Real Google Maps: done — the live site renders Google Maps through the `MAPS_KEY` env var; only a local run without the variable shows the sketch map.)
- Proposal cost numbers need a pricing re-check before sharing outside (Google Maps per-SKU pricing, Render plans, Postgres).

## Fixed in Step 1
1. A pin is confirmed only by a visit on a later day, never by the same visit (rule 2 in 04).
2. "Redo" restores the old pin and keeps it active; every replaced pin is kept in `r.history` (audit, rule 3).
3. Demo GPS can be switched off: `CONFIG.DEMO_GPS` must be `false` in production.
4. An "approximate" pin opens the capture sheet again on the next visit.
5. Every action shows a toast (saved, skipped, visit saved, accepted, redo, reset, offline, synced).
7. All text entering `innerHTML` goes through `esc()`.

## Built in Step 2
- Admission screen (F5): name, optional VO, one-tap pin, "pin later" option, validation error.
- VO profile (F9): meeting day, time, member count, pin and Navigate.
- Optional house photo (F17): file capture, shrink, thumbnail, storage check.
- Error states: required name, waiting for GPS, photo could not be stored.

## Still open
- No automated UI tests; `server/selftest.js` covers the API only, the UI checks are manual browser runs.
- Google Fonts and map tiles need network the *first* time; after that the service worker serves the seen assets offline (the sketch map is used only when no Maps key is set).
- Sample seed puts Amena about 39 m from the demo position so the confirm rule is visible in a demo; other pins stay 150-400 m away so the "pin moved" flow can be shown.
- BM's visit list intentionally hides "Collection" rows (CDO's job); BM still sees branch stats and every flagged pin. Confirm with the owner.
- Hosting for the demo: any machine with Node 24 (the demo laptop is fine). For a wider pilot the server needs HTTPS + a real host; Netlify Drop only hosts the static files and is no longer a full-app path.
- Route optimisation with real road data (Compute Routes) and a real Maps key are Step 5 polish; the current route is a straight-line estimate.
