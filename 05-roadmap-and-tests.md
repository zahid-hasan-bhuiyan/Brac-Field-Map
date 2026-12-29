# 05. Roadmap (five steps)
1. Foundation: app shell, map, my location, visit list, basic pin save, Navigate. Built and browser-tested (see 07); still needs a real Maps key, a phone test and a 360 px check.
2. Capture complete: admission flow, VO profile and pin, photo (optional), wrong-pin and review rules as in 04, toasts and error states. Built and browser-tested (see 07); photo needs a real-phone camera check.
3. Real live: backend, database, login, two-phone sync, offline queue, hosting. Built and browser-tested (see 07): `server/index.js` (zero npm deps, SQLite), login + roles, server as source of truth, FIFO offline queue with idempotent replay, 10 s poll + online event for two-phone sync. Hosting: any Node host (or keep running it on the demo laptop); the app no longer runs without the server.
4. Route and management: visit order/route, BM coverage and exceptions, AM/RM web map with overdue layer. Built and browser-tested (see 07): rule 5 list order, "Today's route" card with a multi-stop Google Maps link, BM coverage screen (tap "Branch pinned"), "DCS Web (AM/RM)" panel with coverage table, gaps and overdue lists and map layer toggles.
5. Demo and proposal: polish to match the screenshot, seed data, demo script, proposal document, cost sheet. **Done: proposal + cost sheet (`09-proposal.md`), demo script below, live deploy, screenshot polish (illustration, hand-heart icon, tile labels), real Google Maps on the live site (key in the Render `MAPS_KEY` env var, never in git), top bar simplified to "Dabi All Apps / DCS Web (AM/RM) / Reset sample data" with the BAO / CO shells removed (owner decision). Remaining:** original icons/illustration (owner assets, 06 open question 6).

# Acceptance tests
- CDO saves a client pin on phone A; BM sees it on phone B within 10 s. — Pass (two phones in one browser, server + poll; also after an offline queue drains).
- Saving takes at most 2 taps and no typing. — Pass (Step 1/2).
- With GPS denied or network off, collection still saves. — Pass (server down: visit + pin queued locally, banner shown, nothing blocked).
- Offline pin syncs once, without duplicates. — Pass (request_id idempotency: selftest "same request_id never saves twice" + queue replay after restart).
- Poor accuracy gives "approximate". — Pass (Step 1 + server rule 1 checks).
- A pin moved over 50 m appears in BM review; redo keeps the old pin. — Pass (flagged -> BM Accept/Redo; redo puts the old pin back and shows "BM: redo pin" on the CDO card).
- CDO cannot read another CDO's clients through the API. — Pass (selftest: 403 on another CDO's client; CDO 2 sees only his own).
- Navigate opens Google Maps at the right point. — Pass (link built from lat, lng).
- No console errors on Android Chrome; layout works at 360 px. — Partial (no console errors in desktop browser test; 360 px + Android still to check on a real device).
- List follows rule 5: meetings by time, then overdue, then nearest-neighbour. — Pass (browser: Shapla 9:00 → Koruna 10:30 → Amena → chain).
- Route card gives one Google Maps link with every pinned stop. — Pass (URL carries origin, waypoints and destination; not clicked through to Google).
- Coverage is managers-only and shows gaps + overdue. — Pass (selftest: BM/AM 200, CDO 403, no token 401; browser: BM screen and DCS Web panel).

# Step 3 test run (2026-12-28)
- `node server/selftest.js` → 63/63 (auth, roles, lists, stats, rules 1-3, idempotency, admissions, photo_url, static serving, path traversal).
- Browser: wrong PIN error; both phones log in; visit/pin/flag sync to BM; BM Accept and Redo; CDO sees the redo hint; admission + photo round-trip; offline queue (server killed → 3 ops queued, banner on both phones → server back → queue 0, "Synced", server rows correct, BM sees them).
- Offline map: service worker registered and controlling the page (`fieldmap-shell-v1` 10 entries, `fieldmap-assets-v1` 16 entries incl. `maps.googleapis.com` / `maps.gstatic.com` / fonts and map tiles); pins — VO `#7b1fa2` + "VO", clients `#e91e78`; forced offline → map badge "Offline — showing the last map area", online again → badge hidden; selftest `GET /sw.js` ok (70 checks).
- In-app direction: recenter button visible on the map; pan away → button click returns the centre to the demo position (24.394/91.435 → 24.374/91.415); the blue dot's click does the same; "Start route" → Navigate screen ("Start: head north-east · first stop 195 m", legs "1. Shapla VO north-east · 195 m / 2. Amena south-west · 181 m / 3. Salma north-west · 342 m", Google Maps fallback link), route polyline 4 points, visible, map fits to zoom 16, line cleared on Back; client "Navigate" → "Head north-west · 381 m · about 1 min by bike" with back to the client; console clean.
- By-road routing (OSRM/OpenStreetMap): "Start route" → total "3 stops · 3.1 km by road · about 7 min", road-following line of 90 geometry points, note "route along roads (OpenStreetMap)"; client "Navigate" → "Head west · 967 m by road · about 2 min", line 29 points; fetch blocked (simulated offline/OSRM down) → "road route not available — straight line", total "(straight line)", line back to 4 points, screen still usable; console clean.
- Not tested: a real Maps key, a real phone, real GPS/camera, 360 px, storage-full rollback, two different machines.

# Step 4 test run (2026-12-28)
- `node server/selftest.js` → 69/69 (adds: AM login, AM coverage with gaps/overdue/review count, gaps = owners without a pin, overdue rows carry count + coordinates, CDO 403, coverage needs a token).
- Browser: list order = Shapla (9:00 AM) → Koruna (10:30 AM) → Amena (overdue) → nearest-neighbour for the rest; route card "3 stops · 0.7 km · about 14 min · 3 without a pin" with a correct multi-stop Google Maps URL; BM third stat is a button → Coverage screen (43%, 3/7, 1 overdue, 0 waiting review, Amena overdue row, 4 gap rows incl. the other CDO's client and a VO), Back returns to the list; "DCS Web (AM/RM)" pill hides the phones, prefilled `00000401` / `1234`, dashboard with 4 stat cards, branch table, 4 map markers (purple VO, pink client, red overdue on top), overdue + gap lists; layer chips toggle markers/lists both ways; CDO visit + "Pin is wrong" regression still works and the BM review card appears; console clean; demo reset leaves the sample day ready.
- Not tested: real Maps key (route opens Google Maps but was not clicked through), a real phone, 360 px, multi-branch sample data (only one branch is seeded).

# Demo script (live: https://brac-field-map.onrender.com, ~7 minutes)
Setup: open the live link in a browser window wide enough for both phones side by side; click "Reset sample data" on the CDO phone if the day looks used (or wait: the free host may take ~30 s to wake).
1. **Dashboard** (30 s): "Dabi All Apps" shows the CDO and BM phones side by side (the top bar has only "Dabi All Apps", "DCS Web (AM/RM)" and "Reset sample data"); point out the new "Field Map" tile with the "new" badge on the CDO phone. Both working phones log in with the prefilled demo account (CDO 00000101 / BM 00000201; DCS Web 00000401; PIN 1234).
2. **Field Map list** (45 s): tap Field Map on the CDO phone -> map, three cards (visits left, no pin, branch pinned 43%), "Today's route" card (3 stops, 0.7 km, **Start route**), then the list: Shapla VO 9:00, Koruna VO 10:30, Amena (overdue), Salma, Rahima, Nasima. Order is rule 5; no typing anywhere. **Start route** draws the blue route line **along the roads** (OpenStreetMap, "3 stops · 3.1 km by road · about 7 min") with the first-stop direction and the ordered legs — directions stay inside the app ("Open in Google Maps" is only a fallback). Tap the blue dot (or the round button at the map's right) -> the map jumps back to your position.
3. **Collection still saves** (45 s): open Amena -> "Collection saved" (or Visit done) -> toast; the screen shows the pin is unconfirmed; a sheet asks "save a location?" if there was no pin. Explain N4: no GPS / no network / no pin never blocks a collection.
4. **One-tap capture** (60 s): open Rahima (no pin) -> "Save location here" -> sheet with GPS accuracy, landmark chips (Mosque / School / Pond / Bazar), optional photo -> Save location -> toast "Location saved". 2 taps, no typing.
5. **BM sees it live** (40 s): look at the BM phone (10 s poll) -> Rahima appears with the new pin; BM's stat card "Branch pinned" went up; BM does not see Collection rows (CDO's job) but sees the same branch coverage.
6. **Moved pin -> exceptions** (90 s): back to Salma on the CDO phone -> "Pin is wrong" -> Save location -> toast "sent to BM for review"; on the BM phone the review card appears with Accept / Redo. Tap **Redo** -> old pin is kept active, the CDO card shows "BM: redo pin". (Optional: capture again and tap **Accept** -> confirmed.)
7. **Visit confirms the pin** (45 s): open Amena (pin captured yesterday, 39 m away) -> "Visit done" -> toast -> tag turns **confirmed** (rule 2: only a visit on another day confirms). On a pin captured today the visit does not confirm it.
8. **Route** (30 s): back on the Field Map list -> "Today's route" -> "Open in Google Maps" opens the multi-stop two-wheeler route in Google Maps.
9. **Coverage for the BM** (40 s): tap "Branch pinned" on the BM phone -> Coverage screen: 43%, 3/7 have a pin, 1 overdue, pins waiting for review, weak (overdue) areas and gaps (no pin yet) lists.
10. **DCS Web (AM/RM)** (60 s): click the "DCS Web (AM/RM)" pill -> log in (00000401 / 1234) -> four stat cards, layer chips (Pinned points / Overdue / No-pin gaps), map with pink pinned and red overdue markers, branch table, overdue and gap lists. Toggle the layers. Log out.
11. **Offline** (45 s): (local demo only) stop the server, do a visit on the CDO phone -> banner "Offline - saved on this phone, will sync automatically"; start the server -> "Synced" toast, queue drains, no duplicates. The map keeps the area you were looking at and shows the "Offline - showing the last map area" badge while the network is down (service worker).
12. **Reset** (15 s): "Reset sample data" -> six-row sample day restored.

If asked about the map: the live demo shows real Google Maps — the key lives only in the Render environment variable (`MAPS_KEY`), never in the code. A local run without that variable falls back to the sketch map with the same screens.

# Pilot (Proposed)
Measure search time for 1-2 weeks, then pilot in 2 branches for 4 weeks and compare.
