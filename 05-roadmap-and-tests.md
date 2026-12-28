# 05. Roadmap (five steps)
1. Foundation: app shell, map, my location, visit list, basic pin save, Navigate. Built and browser-tested (see 07); still needs a real Maps key, a phone test and a 360 px check.
2. Capture complete: admission flow, VO profile and pin, photo (optional), wrong-pin and review rules as in 04, toasts and error states. Built and browser-tested (see 07); photo needs a real-phone camera check.
3. Real live: backend, database, login, two-phone sync, offline queue, hosting. Built and browser-tested (see 07): `server/index.js` (zero npm deps, SQLite), login + roles, server as source of truth, FIFO offline queue with idempotent replay, 10 s poll + online event for two-phone sync. Hosting: any Node host (or keep running it on the demo laptop); the app no longer runs without the server.
4. Route and management: visit order/route, BM coverage and exceptions, AM/RM web map with overdue layer. Built and browser-tested (see 07): rule 5 list order, "Today's route" card with a multi-stop Google Maps link, BM coverage screen (tap "Branch pinned"), "DCS Web (AM/RM)" panel with coverage table, gaps and overdue lists and map layer toggles.
5. Demo and proposal: polish to match the screenshot, seed data, demo script, proposal document, cost sheet.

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
- Not tested: a real Maps key, a real phone, real GPS/camera, 360 px, storage-full rollback, two different machines.

# Step 4 test run (2026-12-28)
- `node server/selftest.js` → 69/69 (adds: AM login, AM coverage with gaps/overdue/review count, gaps = owners without a pin, overdue rows carry count + coordinates, CDO 403, coverage needs a token).
- Browser: list order = Shapla (9:00 AM) → Koruna (10:30 AM) → Amena (overdue) → nearest-neighbour for the rest; route card "3 stops · 0.7 km · about 14 min · 3 without a pin" with a correct multi-stop Google Maps URL; BM third stat is a button → Coverage screen (43%, 3/7, 1 overdue, 0 waiting review, Amena overdue row, 4 gap rows incl. the other CDO's client and a VO), Back returns to the list; "DCS Web (AM/RM)" pill hides the phones, prefilled `00000401` / `1234`, dashboard with 4 stat cards, branch table, 4 map markers (pink pinned, red overdue on top), overdue + gap lists; layer chips toggle markers/lists both ways; CDO visit + "Pin is wrong" regression still works and the BM review card appears; console clean; demo reset leaves the sample day ready.
- Not tested: real Maps key (route opens Google Maps but was not clicked through), a real phone, 360 px, multi-branch sample data (only one branch is seeded).

# Demo script
Open the dashboard -> Field Map -> pick a client with no pin -> Collection saved -> save location with a landmark -> show BM phone updating -> Navigate -> show coverage.

# Pilot (Proposed)
Measure search time for 1-2 weeks, then pilot in 2 branches for 4 weeks and compare.
