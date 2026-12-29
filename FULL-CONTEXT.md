# BRAC Field Map: AI / developer handoff

## Prompt to give an AI
> You are a senior full-stack developer and system analyst. Read every document in this package (or FULL-CONTEXT.md) and look at assets/dashboard-reference.png. Continue the BRAC Field Map project from the code in code/. First reply with your understanding and a plan for the next step, then build one step at a time (05-roadmap). Do not break working flows. Ask only about items in 06 "Open questions" that block you; otherwise state your assumption and continue.

## Reading order
01 context, 02 requirements, 03 UI spec, 04 system design, 05 roadmap and tests, 06 decisions/risks/questions, 07 current code, 08 references. `09-proposal.md` is the client-facing proposal and cost sheet (the deliverable).
FULL-CONTEXT.md is all of these plus the source code in one file. Attach the screenshot separately if the AI takes images.

## Working rules
1. Simplicity first: the feature must never add work for CDO or BM.
2. The UI must look like part of the existing app in the screenshot.
3. The goal is a real, live, end-to-end working demo for a proposal, not a mock-up.
4. "Owner" marks what the project owner asked for; "Proposed" marks a design suggestion that may be changed.
5. Use sample data only. Never put real client data in the demo.
6. The owner writes in Banglish (Bengali in Latin letters); reply that way. Keep app UI text in English.
# 01. Context and problem

## Organisation and users
BRAC Microfinance field operations. Staff use a mobile app (DCS family) for loans, savings, collection and approvals. Sample branch in the screenshot: 0456 Habigonj Sadar.

| Role | Meaning | Use of this feature |
|---|---|---|
| CDO | Field officer (the owner also says Credit Officer); app title "BMFPO Test" | Visits, admission, collection; saves locations |
| BM | Branch Manager; app title "BMSM Test" | Loan follow-up visits, checks exceptions, sees branch coverage |
| BAO | Third app in the screenshot (DCS tile only) | Unknown, see open questions |
| AM / RM | Area / Regional Manager (web) | Coverage, gaps, weak areas |

## Problem (Owner, seen on a field visit)
When a BM rides out to a registered client's house or a VO (Village Organization) for loan follow-up, they often cannot find it. They ask people and show photos, which wastes time.

## Idea (Owner)
Pin client and VO locations on a map inside the existing app: pinned when CDO/BM admits a client, shown on the dashboard and the client profile, used by management to see coverage, gaps and weak areas, and by BM to pick a better daily route. Integrate the free Google Maps API.

## Wider goal
The owner is separately studying how to cut BM workload by at least 20% through automation and delegation. Listed BM pain points: registration issues, buggy DCS, punch attendance, loan process automation. This feature should support that goal; it does not solve all of those.

## Deliverable
A working demo plus project proposal: a web-view copy of the mobile app with Field Map added, built step by step (plan, then one fifth at a time).

## Success measures (Proposed)
Minutes spent finding a client (measure before and after), share of clients pinned, wrong-pin rate, visits completed per day, extra taps per visit (target: at most 1 or 2).
# 02. Requirements
Status: Done = in code/, Partial, To do.

## Functional
| ID | Requirement | Source | Status |
|---|---|---|---|
| F1 | Web view copying the existing dashboard for each role | Owner | Done (CDO, BM, BAO and CO shells, full pill row; icons/illustration approximated) |
| F2 | "Field Map" tile on CDO and BM dashboard | Owner | Done |
| F3 | Real Google map with client and VO pins and my location | Owner | Partial (code ready, not tested with a real key; sketch without key) |
| F4 | Save a client's location with one tap at the house | Proposed (from Owner's auto-pin) | Done |
| F5 | On new admission by CDO/BM the location is pinned for that user | Owner | Done (admission screen, one tap pins it; "pin later" never blocks) |
| F6 | Prompt to save location when a collection/visit is saved and no pin exists | Proposed | Done (simulated button) |
| F7 | Location visible from the client profile | Owner | Done |
| F8 | Navigate to client | Proposed | Done (in-app Navigate screen: route drawn along real roads — geometry from OSRM/OpenStreetMap, free, no key — "Head west · 967 m by road · about 2 min"; straight-line fallback with a note when offline; "Open in Google Maps" kept as the turn-by-turn fallback) |
| F9 | Pin VO meeting places | Owner | Done (VO profile with meeting day/time, members, pin and Navigate) |
| F10 | Wrong pin correction; moved pins reviewed by BM | Proposed | Done (flag + Accept + Redo keeps old pin, decisions sync through the server) |
| F11 | Today's visit list in a sensible order | Proposed | Done (rule 5: VO meetings by time, then overdue, then nearest-neighbour from the current position) |
| F12 | Better daily route for BM | Owner | Done ("Today's route" card: ordered stops, distance, time estimate; "Start route" opens the in-app route screen — road-following blue line (OSRM/OpenStreetMap), first-stop direction, per-stop legs, by-road total — with a multi-stop Google Maps link as fallback) |
| F13 | Management view: coverage, gaps, weak (overdue) areas | Owner | Done (BM tap "Branch pinned" for the phone screen; "DCS Web (AM/RM)" pill for the wide panel with map and layer toggles) |
| F14 | CDO's saved pin appears on BM's phone (shared backend) | Proposed, needed for "real live end to end" | Done (server + 10 s poll + online event; tested on two phones) |
| F15 | Login and role-based access | Proposed | Done (staff code + PIN, HMAC token 12 h, scrypt hashes, CDO/BM server-side checks) |
| F16 | Offline capture and sync | Proposed | Done (FIFO queue with request_id, idempotent replay, offline banner, auto "Synced") |
| F17 | Optional landmark; optional house photo | Proposed | Done (photo: 640 px JPEG, shown on the profile, skipped if storage is full) |

## Non-functional
- N1 (Owner) Very easy and user friendly; no new workload, no typing needed, no extra report.
- N2 (Owner) Strong, clean code structure and a much better UI matching the screenshot.
- N3 (Owner) Easy way to build and demo; free Google Maps option.
- N4 (Proposed) Field Map failure must never block collection or DCS.
- N5 (Proposed) Mobile first (360 px wide); usable on low-end Android and weak network.
- N6 (Proposed) Privacy: no background tracking; location read only for this feature while it is in use; data by role.
- N7 (Owner) No "Client agreed to save this location" checkbox on the capture screen.
# 03. UI spec (reference: assets/dashboard-reference.png)

## Reference screenshot, described
Dark page. Top left pills: "Dabi All Apps" (active), "CDO App", "BM App", "BAO App", "CO App". Top right pills: "DCS Web (AM/RM)", "ERP (web)", "Fingerprint device: Connected", "Reset biometric", "Reset sample data" (filled pink). Three phones side by side:
1. "CDO App (BMFPO)" with "2 new" pill; title "BMFPO Test"; bell badge 2; "00000101 - Test CDO".
2. "BM App (BMSM)" with "1 new"; title "BMSM Test"; bell badge 1; "00000201 - Test BM".
3. "BAO App"; title "BMSM Test"; "00000301 - Test BAO"; only a DCS tile; footer: "BMSM Test Version 2.2.1 / A Product for BRAC Microfinance. / Powered by SyncBridge © Q-Soft 2015,2016. / All Rights Reserved."

Each phone: pink status bar (12:00, location, wifi, signal, battery 100); light grey header with dark slab-serif title and pink icons (group in white square, hand with heart in circle, bell, vertical dots); illustration of three seated people; staff line and "0456 - Habigonj Sadar"; 2-column square tiles (Collection with taka sign, DCS globe, E-Approval receipt in filled pink circle, Field Pulse heart with pulse); "Last Download Since / 6 Days, 19 Hours, 14 Minutes"; Android nav bar (menu, home circle, back).

## Tokens (estimated by eye)
Pink #E91E78, header grey #F0ECEC, body #FBFAFA, ink #1D1B1E, border #CFC8C9, badge red #D5122B, map blue dot #1A73E8. Font: Roboto Slab. Tile 56px, radius 6px; buttons radius 10px.

## Screens
1. Home: as above plus a fifth tile "Field Map" with a "new" badge.
2. Field Map: map (260px), stats (visits left, no pin, branch pinned %), BM-only review cards, visit cards (number, name, type, note, pin status, distance). Map pins: VO stops read "VO" on a purple pin (#7b1fa2), client stops keep the list number on pink (#e91e78), overdue red (#d5122b). Tapping the blue "my location" dot — or the round recenter button at the map's bottom-right — centres the map on the current position (like Google Maps). The route card's "Start route" and a client's "Navigate" open the in-app Navigate screen: the route drawn along real roads as a blue line (geometry from OSRM / OpenStreetMap — free, no key), a direction box ("Head west · 967 m by road · about 2 min" + "route along roads (OpenStreetMap)"), the ordered legs for the whole route, and "Open in Google Maps" kept as the turn-by-turn fallback. Without a network or when OSRM is unreachable the screen says "road route not available — straight line" and draws the straight line. When the network is down a small badge sits on the map: "Offline — showing the last map area" (the service worker keeps the tiles already seen, see 04).
3. Client: map, name, status, landmark; Navigate, Save location here / Pin is wrong, Collection saved / Visit done.
4. Capture bottom sheet: GPS accuracy, landmark chips (Mosque, School, Pond, Bazar), Save location, Skip.
5. Admission step and VO profile: built (Step 2).
6. Login (Step 3): staff code + PIN, demo values prefilled, inline "Wrong staff code or PIN" error; loading spinner while the list downloads; "Cannot reach the server" screen with `node server/index.js` hint and Try again; offline banner on the list ("Offline — saved on this phone, will sync automatically") that disappears with a "Synced" toast; Log out button on the list.
7. Route card (Step 4, on the Field Map list): "Today's route — N stops · X km · about Y min" with one "Open in Google Maps" multi-stop link.
8. Coverage screen (Step 4, BM only): branch %, have-a-pin, overdue counts, "pins waiting for review", weak (overdue) areas and gaps (no pin yet) lists.
9. DCS Web (AM/RM) (Step 4, top pill): wide panel — login (`00000401` / `1234`), four stat cards, layer chips (Pinned points / Overdue / No-pin gaps), map with purple VO, pink client and red overdue markers, all-branches table, overdue and gap lists, Refresh and Log out. To do: AM/RM web dashboard extras from Step 5 polish.

## Known UI gaps
Done in this build: full pill row (Dabi All Apps / CDO / BM / BAO / CO, DCS Web, ERP, Fingerprint, Reset biometric, Reset sample data), BAO and CO phone shells from the screenshot, the three-seated-people illustration and the hand-heart header icon (approximated in SVG). Still open: the original icons and illustration from the DCS app — ask the owner for the assets (06 open question 6).

## Behaviour
Desktop: CDO and BM phones side by side. Under 600px: one full-screen app with role pills. Every action gives visible feedback; add toasts, empty, loading and error states.
# 04. System design

## Now
Static web app: index.html + css + plain JS. config.js (key), store.js (one Store per phone: login session, server cache, offline queue, rules), map.js (Google Maps or sketch), phone.js (screens per role), main.js (wiring, GPS).
Demo server (Step 3): `server/index.js`, zero npm dependencies — `node:http` serves the app and the REST API, `node:sqlite` (server/fieldmap.db) holds staff/branches/VOs/clients/locations/visits, `node:crypto` does scrypt PIN hashes and HMAC tokens. Run `node server/index.js` (Node 24) and open http://127.0.0.1:8765/. Demo logins: CDO `00000101`, CDO 2 `00000102`, BM `00000201`, AM (DCS Web) `00000401`, PIN `1234`.

## Target (Proposed)
PWA (service worker, IndexedDB queue) -> REST API (Node.js + Express) -> PostgreSQL (SQLite is enough for the demo). Keep the Store interface in the UI and swap its internals for API calls. Live update by polling every 10 s or Server-Sent Events. HTTPS required.
In the real DCS app this becomes a module behind a feature switch; DCS technology and APIs are unknown.

## Data model
- staff(id, staff_code, name, role CDO|BM|BAO|AM|RM, branch_id, pin_hash)
- branch(id, code, name, area_id)
- vo(id, branch_id, name, cdo_id, meeting_day, meeting_time)
- client(id, branch_id, vo_id, cdo_id, name, member_no, admitted_at)
- location(id uuid, owner_type client|vo, owner_id, lat, lng, accuracy_m, landmark, photo_url, status, captured_by, captured_at, replaced_by)
- visit(id uuid, client_id or vo_id, staff_id, type collection|followup|admission|meeting, due_amount, overdue_count, planned_date, done_at, done_lat, done_lng)

Never delete a location; a correction sets replaced_by (audit).

## API
Demo build serves everything under the `/api` prefix (same origin, `CONFIG.API: ""`); the table shows the path after the prefix. Auth: `Authorization: Bearer <token>` on every route except `POST /auth/login`.
| Method and path | Purpose | Body / result |
|---|---|---|
| POST /auth/login | demo login | {staff_code, pin} -> {token, staff} |
| GET /me | who am I (session check on boot) | {staff} |
| GET /visits/today | today's list with active locations (+ prev for redo) | [{visit, client, location}] |
| GET /stats | the three stat cards | {visits_left, no_pin} (list scope; BM excludes collections), {pinned_pct} (branch) |
| POST /locations | save pin (idempotent by uuid / request_id) | {id, owner_type, owner_id, lat, lng, accuracy_m, landmark, photo_url} -> {status} |
| POST /visits/{id}/done | finish visit | {request_id, done_at, lat, lng} |
| GET /reviews | flagged pins (BM) with the old pin | [{client, old, new}] |
| POST /locations/{id}/review | BM decision (idempotent by request_id) | {request_id, accept: true or false} |
| POST /admissions | new client plus optional pin | {request_id, client, location} -> {client, location} (owner injected server-side) |
| GET /coverage | coverage, gaps, weak areas (BM/AM/RM) | {branches: [{owners, pinned, pinned_pct, overdue_count, overdue:[{name,count,lat,lng}], gaps:[{owner_type,name}], review_count, points:[{lat,lng,status,owner_type,name}]}]} |
| POST /demo/reset | reseed the sample data (demo only) | {ok} |

Errors: {error: {code, message}} with 400, 401, 403, 409. Client-made request ids make every write safe to replay.

## Business rules
1. Capture only on a user tap. Accuracy 30 m or better: unconfirmed; worse: approximate (ask again next visit).
2. A later visit (another day) within 50 m confirms an unconfirmed pin.
3. A new pin more than 50 m from the old one is flagged; BM accepts it or asks to redo. On "redo" keep the old pin active.
4. BM sees exceptions only; no approval queue for normal pins.
5. Visit order: VO meetings by time, then overdue, then nearest-neighbour from current position.
6. Saving a collection must work with no GPS, no network and no pin.

## Permissions
CDO: own VOs and clients. BM: whole branch and reviews. AM/RM: aggregated coverage; client-level only if policy allows. BAO: undecided.

## Offline
Implemented in Step 3: today's list is cached in localStorage per phone (`fieldmap-v2:rows:<role>`). Every write goes into a FIFO queue (`fieldmap-v2:queue:<role>`) with a client-made request_id and replays in order; the queue only drains when it is empty at the start of a flush, so nothing is sent twice. The list shows an offline banner while the queue has work or the server is unreachable, and a "Synced" toast when it drains. Server wins on conflicts except newer captures. Offline map: a service worker (`code/sw.js`) keeps the app shell and every map asset the phone has already seen (the Maps script, its modules, the tiles of the area last viewed), capped at 400 entries, so with no network the app still opens and the map still shows the last area, with an "Offline — showing the last map area" badge on it.

**Directions.** The navigate screen asks OSRM (`router.project-osrm.org`, OpenStreetMap data) for the route along real roads — free, no API key, no billing, CORS-open — and draws the returned geometry as a blue line with the by-road distance and duration. Each route is cached per path, so the 10 s poll never refetches. If the request fails (offline, server down, quota) the screen says so and falls back to the straight line it can always draw. Production can swap the URL for a self-hosted OSRM or the Google Directions API without touching the UI (09 cost sheet).

## Route (Step 4)
Rule 5 drives the list order in `store.js visits()`: VO meetings by meeting time, then overdue (closest first), then everything else as one nearest-neighbour chain from the current position; finished visits sink to the bottom. The "Today's route" card adds up the straight-line legs of the pinned stops and estimates time at 21 km/h plus 4 minutes per stop (demo assumption); "Open in Google Maps" sends up to 10 stops as one two-wheeler route. Route optimisation (Compute Routes) stays a later option (04 Maps).

## Maps
Maps JavaScript API, AdvancedMarkerElement, mapId DEMO_MAP_ID for the demo. Navigation: https://www.google.com/maps/dir/?api=1&destination=LAT,LNG&travelmode=two-wheeler (no key). Route optimisation: Compute Routes (optional, server side). Restrict the key by website referrer. Never commit a real key.

## Security and privacy
HTTPS, hashed PINs, token expiry, role checks on the server, access log, input validation and output escaping. Demo build: scrypt PIN hashes, HMAC-signed 12 h tokens, role checks on every route, all innerHTML output through `esc()`; production still needs HTTPS and a real identity provider. Consent for storing a client's location should be taken once in the admission form (Proposed); legal review needed, especially for existing clients.
# 05. Roadmap (five steps)
1. Foundation: app shell, map, my location, visit list, basic pin save, Navigate. Built and browser-tested (see 07); still needs a real Maps key, a phone test and a 360 px check.
2. Capture complete: admission flow, VO profile and pin, photo (optional), wrong-pin and review rules as in 04, toasts and error states. Built and browser-tested (see 07); photo needs a real-phone camera check.
3. Real live: backend, database, login, two-phone sync, offline queue, hosting. Built and browser-tested (see 07): `server/index.js` (zero npm deps, SQLite), login + roles, server as source of truth, FIFO offline queue with idempotent replay, 10 s poll + online event for two-phone sync. Hosting: any Node host (or keep running it on the demo laptop); the app no longer runs without the server.
4. Route and management: visit order/route, BM coverage and exceptions, AM/RM web map with overdue layer. Built and browser-tested (see 07): rule 5 list order, "Today's route" card with a multi-stop Google Maps link, BM coverage screen (tap "Branch pinned"), "DCS Web (AM/RM)" panel with coverage table, gaps and overdue lists and map layer toggles.
5. Demo and proposal: polish to match the screenshot, seed data, demo script, proposal document, cost sheet. **Done: proposal + cost sheet (`09-proposal.md`), demo script below, live deploy, screenshot polish (full pill row, BAO/CO phones, illustration, hand-heart icon, tile labels), real Google Maps on the live site (key in the Render `MAPS_KEY` env var, never in git). Remaining:** original icons/illustration (owner assets, 06 open question 6).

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
1. **Dashboard** (30 s): "Dabi All Apps" shows the CDO, BM and BAO phones exactly like the DCS dashboard (the BAO phone is a shell with only the DCS tile, as in the screenshot); point out the new "Field Map" tile with the "new" badge on the CDO phone. Both working phones log in with the prefilled demo account (CDO 00000101 / BM 00000201; DCS Web 00000401; PIN 1234).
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
# 06. Decisions
- One-tap capture at the house instead of automatic pin at admission, because forms may be filled elsewhere.
- Existing clients are pinned during normal collection visits, VOs first. No separate survey.
- Auto-confirm by a later visit; BM checks only moved pins.
- Owner removed the consent checkbox from the capture screen.
- Owner rejected the first Step 1 build: UI did not follow the screenshot.
- Demo uses a Maps Demo Key (no card, testing only).
- Step 3 stack: zero npm dependencies — one Node 24 file (`server/index.js`) with `node:http` + `node:sqlite` + `node:crypto`, because the demo must start with one command and survive handoff. Express/PostgreSQL can replace it later behind the same API.
- The server is the source of truth; each phone keeps its own login session, row cache and offline queue in localStorage (`fieldmap-v2:*:<role>`). Writes are queued FIFO with a client-made request_id, so an offline replay never duplicates.
- Demo accounts are prefilled in the login form (CDO `00000101`, BM `00000201`, PIN `1234`) so the demo stays at one tap; production must use real staff codes and PINs.
- Step 4: the AM/RM view is a wide web panel behind the "DCS Web (AM/RM)" pill (as in the screenshot), not a third phone; demo login `00000401` / `1234`.
- Step 4: route distance and time are straight-line estimates (21 km/h + 4 min per stop) for the demo; real route optimisation is deferred (04 Maps).
- Step 4: "gaps" = clients and VOs with no pin yet (they cannot be plotted, so they are a list); "overdue" markers sit on top of the pinned points in red.

# Risks and answers
| Risk | Answer |
|---|---|
| Weak GPS or network | approximate status, retry later, offline queue |
| Wrong or fake pins | confirmation, review, audit history |
| Staff feel tracked | capture only on tap, no background tracking |
| Privacy law and consent | admission form consent, legal review |
| DCS bugs or no API access | separate module, feature switch, demo stands alone |
| Map cost at scale | estimate loads before rollout; compare native Android SDK, OpenStreetMap, Barikoi |
| Coverage "gaps" misread | client pins show where BRAC is; gaps also need household or population data |

# Open questions
1. What is the DCS app built with, and can it offer APIs or a module slot?
2. Does BAO (and CO) need Field Map?
3. Can the location prompt appear right after collection in the real app?
4. Who approves client location consent and retention?
5. Is branch or VO coordinate data already available inside BRAC?
6. Are original icons, illustration and logo available?
# 07. Current code (code/ + server/)

## Run (Step 3 — the app needs the demo server)
```
node server/index.js        # Node 24, no npm install (node:http + node:sqlite + node:crypto)
# open http://127.0.0.1:8765/index.html
```
- Serves the static app from `code/` and the REST API under `/api` on the same port. SQLite file: `server/fieldmap.db` (created and seeded on first run; "Reset sample data" in the app or `POST /api/demo/reset` reseeds).
- Login is prefilled in the demo: CDO `00000101` / `1234`, CDO 2 `00000102` / `1234`, BM `00000201` / `1234`, AM for the "DCS Web (AM/RM)" panel `00000401` / `1234`. Wrong PIN shows an inline error; the only tokenless route is `POST /api/auth/login`.
- Top pills switch the view: "Dabi All Apps" (the three screenshot phones: CDO, BM, BAO), "CDO App", "BM App", "BAO App", "CO App" (decorative shells), "DCS Web (AM/RM)" (the management panel). The right-hand pills are demo helpers: "ERP (web)" and "Reset biometric" show a "not part of this demo" note, "Reset sample data" resets the demo through a logged-in phone, "Fingerprint device: Connected" is a static status pill.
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
# 08. References (checked while planning; verify again before the proposal)
- Maps Demo Key: https://developers.google.com/maps/demo-key and https://mapsplatform.google.com/maps-demo-key/ (personal Google account, no card, daily limits, prototyping only)
- Pricing categories: https://developers.google.com/maps/billing-and-pricing/pricing-categories (Essentials SKUs have 10,000 free calls a month)
- Bangladesh Personal Data Protection Act 2026 (employer-focused summary): https://www.legal500.com/intelligence/bangladesh/privacy/what-bangladeshs-personal-data-protection-act-2026-means-for-employers
- BRAC mapping of its own presence (older project): https://innovation.brac.net/blog/?p=795
# 09. Proposal — BRAC Field Map

Prepared for: BRAC Microfinance (DABI / DCS) · Date: 2026-12-28 · Status: draft for owner review
All numbers marked "estimate" must be re-checked before any purchase; prices change.

## 1. Executive summary
When a BM rides out to a registered client's house or a VO (Village Organization) for loan follow-up, they often cannot find it and waste time asking people and showing photos. Field Map adds client and VO locations to the existing DCS apps (CDO and BM) and a coverage view for managers. It is built as a working, live web demo: https://brac-field-map.onrender.com

- No new workload for CDO or BM: a pin is saved with 1-2 taps at the house, no typing, no consent checkbox (owner decision).
- A pin is trusted only after a later visit confirms it; moved pins go to the BM as exceptions; nothing is ever deleted (audit).
- Collection never depends on the feature: no GPS, no network or no pin still saves the collection (N4).
- Managers see coverage %, gaps (owners with no pin) and weak (overdue) areas per branch.

## 2. The problem (owner, seen on a field visit)
- BMs cannot find registered clients and VOs during follow-up visits; time is lost asking neighbours and showing photos.
- Management has no view of where clients are, which areas are covered and where overdue clients cluster.
- Wider goal supported: the owner's target to cut BM workload by at least 20% through automation and delegation. Field Map contributes the "find the client / plan the route" part; it does not solve DCS bugs, punch attendance or loan-process automation.

## 3. What is built and live now
Live demo (sample data only, never real client data): **https://brac-field-map.onrender.com**
Demo logins: CDO `00000101` / BM `00000201` / AM for the DCS Web panel `00000401` (PIN `1234` for all). "Reset sample data" restores the six-row sample day.

| Area | Status in the demo | Requirement |
|---|---|---|
| Field Map tile on CDO and BM dashboards | Live | F1, F2 |
| Visit list in rule-5 order (VO meetings by time, then overdue, then nearest-neighbour) | Live | F11 |
| One-tap pin at the house (sketch map without a key, real Google Maps with a key) | Live | F3, F4 |
| One-tap pin on admission; "pin later" never blocks | Live | F5 |
| Prompt after a visit when no pin exists | Live | F6 |
| Location on the client / VO profile; "Navigate" opens Google Maps | Live | F7, F8 |
| VO meeting place pin with day, time and member count | Live | F9 |
| Wrong-pin correction; moved pins > 50 m flagged to BM; Accept / Redo keeps the old pin | Live | F10 |
| "Today's route" card with one multi-stop Google Maps link | Live | F12 |
| Coverage, gaps and overdue areas: BM phone screen + "DCS Web (AM/RM)" panel with map layers | Live | F13 |
| Login, roles (CDO / BM / AM) enforced on the server | Live | F15 |
| Offline queue that syncs once when the network returns | Live | F16 |
| Optional landmark and house photo (shrunk to 640 px JPEG) | Live | F17 |
| CDO's pin appears on the BM phone within 10 s (two phones, one browser) | Live | F14 |

Deliberately not in the demo yet: Field Map inside the BAO / CO apps (the phone shells are shown, the scope is open question 2), real DCS integration (unknown APIs, open question), AM/RM web extras beyond coverage, route optimisation with real roads, original icons and illustration from the DCS app. (The live demo already renders real Google Maps; the key is kept server-side as an environment variable.)

## 4. How it works (business rules)
1. **Capture only on a tap.** Accuracy 30 m or better -> "unconfirmed"; worse -> "approximate" and the capture is asked for again on the next visit.
2. **A later visit confirms.** A visit on another day, within 50 m, turns "unconfirmed" into "confirmed". Same-day visits never confirm.
3. **Moved pins go to the BM.** A new pin more than 50 m from the old one is "flagged". The BM taps Accept (new pin confirmed) or Redo (old pin becomes active again, CDO sees "BM: redo pin"). Every replaced pin stays in the database for audit - nothing is deleted.
4. **BM sees exceptions only.** No approval queue for normal pins.
5. **Visit order:** VO meetings by time, then overdue (closest first), then nearest-neighbour from the current position.
6. **Collection never waits for Field Map.** No GPS, no network, no pin: the collection still saves.

| Role | Sees | Can do |
|---|---|---|
| CDO | Own VOs and clients | Pin, capture, admit, collections, visits |
| BM | Whole branch | Everything a CDO can (branch scope) + Accept / Redo + coverage screen (gaps, overdue) |
| AM / RM | All branches (aggregated + coverage points) | DCS Web panel: coverage table, overdue layer, gap list |

**Offline.** Each phone caches today's list and queues every write in order with a client-made request_id; on reconnect the queue drains and the server de-duplicates (idempotent replay). The list shows an offline banner, then a "Synced" toast.

## 5. Architecture
- **Demo (this repo):** one Node 24 file (`server/index.js`, zero npm dependencies) serving the static app and a REST API under `/api`, with SQLite (`node:sqlite`) for storage; scrypt PIN hashes and HMAC-signed 12 h tokens. App: plain HTML/CSS/JS (no framework, no build step). Hosted on Render (free plan) with auto-deploy from GitHub.
- **Production target (proposed):** the same Store interface as a module inside the existing DCS app; REST API behind the DCS auth; PostgreSQL instead of SQLite; HTTPS; PWA/service worker for offline if DCS allows it. The UI and the API in this repo are the reference implementation.
- **Maps:** Google Maps JavaScript API with a demo key (free, prototyping limits). Without a key a sketch map is drawn so the demo works offline. The key must be restricted (website referrer / app bundle) and never committed.

## 6. Data and privacy
- No background tracking: the location is read only when the staff member taps capture or opens the map.
- Demo uses **sample data only**; no real client data is or should be entered.
- Production must add: HTTPS, real staff authentication, access log, retention period and consent handling. The owner removed the consent checkbox from the capture screen; the consent is proposed to be taken once in the admission form - **legal review under Bangladesh's Personal Data Protection Act 2026 is recommended before the pilot.**
- Access is role-checked on the server (CDO: own records; BM: branch; AM/RM: coverage only). A CDO cannot read another CDO's client (tested: 403).

## 7. Rollout plan
| Phase | What | Exit criteria |
|---|---|---|
| 0. Demo review (now) | Owner walks the live demo with the demo script (05): CDO phone, BM phone, DCS Web panel, offline queue, reset | Owner approves the flow and the two open decisions (BM list hides collections; consent position) |
| 1. Integration spike (2-3 weeks) | DCS technical contact confirms stack and API access; wire the Store interface to DCS APIs and auth | One branch reads and writes real locations in a staging copy of DCS |
| 2. Pilot (4 weeks) | 2 branches (1 urban, 1 rural suggested): CDOs pin during normal collection visits, BMs use route and review cards; measure before/after | Success measures met or a clear path |
| 3. Decision | Scale, adjust or stop; cost sheet refreshed with real map usage | Go/no-go |

No new devices: staff use the phones they already carry. No separate survey: existing clients are pinned during normal visits, VOs first.

## 8. Success measures (proposed)
- Minutes spent finding a client per visit: baseline for 1-2 weeks, then compare after the pilot. **Target: at least 3 minutes saved per follow-up visit.**
- Share of clients and VOs with a pin: **target 80% of active clients within 2 months**, 100% of VOs within 1 month.
- Wrong-pin rate (flagged pins / all new pins): **keep below 5%**; every flag is reviewed.
- Extra taps per collection/visit: **at most 2**, no typing (measured by design and spot checks).
- Visits completed per BM per day: compare before/after.
- No collection blocked by Field Map (N4): zero incidents.

## 9. Cost sheet (estimates in USD, verify before purchase)
Assumptions: Google Maps JavaScript API "Dynamic Maps" has 10,000 free loads per month per SKU, then about $7 per 1,000 loads (check the current pricing page); the list screen loads the map only when Field Map is opened (about 15 loads per staff per working day, 26 days). 300 staff = 2 CO areas, 1,000 staff = a division-sized rollout.

| Item | Demo (now) | Pilot (2 branches, ~15 staff) | 300 field staff | 1,000 field staff |
|---|---|---|---|---|
| App hosting (Render) | $0 (free plan, sleeps when idle) | $0-7 / month | $7-25 / month | $25-50 / month |
| Database | SQLite file in the app | SQLite / free Postgres | ~$10-25 / month | ~$25-50 / month |
| Google Maps loads | $0 (demo key or sketch map) | ~6-8k loads/mo -> **$0** (inside 10k free) | ~117k loads/mo -> **~$750 / month** | ~390k loads/mo -> **~$2,660 / month** |
| Domain | $0 | ~$12 / year | ~$12 / year | ~$12 / year |
| Devices | existing laptops/browser | existing staff phones | existing | existing |
| Training | - | 1 session per branch (~2 h) | per branch, ongoing |  per branch, ongoing |
| Development | demo delivered | 3-6 dev-weeks to productionise (estimate; refine once DCS stack is known) | - | - |
| **Recurring cash (excl. staff)** | **$0** | **~$0-20 / month** | **~$800-850 / month** | **~$2,700-2,800 / month** |

Map cost is the dominant line at scale. Likely savings (to evaluate in the pilot): show a static map image or town name in the list and load the interactive map only on tap; cache map tiles on the device; switch to OpenStreetMap (self-hosted tiles) or Barikoi (Bangladesh provider) behind the same MapView wrapper. Sketch map works with no key at all, so a full rollback is always possible at $0 map cost.

## 10. Timeline (estimate)
| Week | Milestone |
|---|---|
| 0 | Demo review with the owner (this live link) - decisions on the open questions |
| 1-3 | DCS integration spike in a staging copy; real auth; PostgreSQL; HTTPS; real Maps key restricted |
| 4-7 | Pilot in 2 branches; baseline measured in week 4 before staff start capturing |
| 8 | Results review against the success measures; go/no-go for scale |

## 11. Risks and mitigations
| Risk | Mitigation |
|---|---|
| Weak GPS or weak network | "approximate" status, capture asked again on the next visit, offline queue |
| Wrong or fake pins | confirmation by a later visit, BM review of moved pins, full audit history (never delete) |
| Staff feel tracked | capture only on tap, no background tracking, no location when the app is closed |
| Personal data protection | admission-form consent proposed, legal review before the pilot, retention period, role-based access |
| DCS has bugs or no API access | Field Map is a separate module behind a feature switch; the demo stands alone |
| Map cost at scale | measure loads in the pilot; static-map fallback; OSM / Barikoi comparison |
| Coverage "gaps" misread | a missing pin means "not pinned yet", not "no client there"; gaps also need household data |

## 12. Decisions and access needed from BRAC
1. DCS technology stack and whether it can expose APIs or a module slot (biggest unknown - drives integration effort).
2. Does BAO / CO need Field Map (the BAO app shows only DCS today)?
3. Can the location prompt appear right after collection in the real app?
4. Who approves client-location consent and the retention period (legal review)?
5. Is branch or VO coordinate data already available inside BRAC?
6. Original icons, illustration and logo for pixel-perfect UI.
7. Confirm: BM's visit list hides "Collection" rows (CDO's job) while BM still sees branch coverage and flagged pins.
8. Go/no-go for the 2-branch pilot and a DCS technical contact for the integration spike.

## 13. The ask
- 30 minutes to walk the live demo: https://brac-field-map.onrender.com
- A DCS technical contact for the 2-3 week integration spike
- Approval for a 4-week, 2-branch pilot with the success measures above

The demo runs today with zero running cost (Render free plan, sketch map). Everything in this proposal is testable on the live link; the supporting detail is in docs 01-07 of this package.



# 09. Source code

## code/index.html
````
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BRAC Field Map</title>
<link rel="icon" href="data:,">
<link href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/app.css"></head><body>
<nav class="top"><span class="grp">
<button class="brand" data-view="ALL">Dabi All Apps</button><button data-view="CDO">CDO App</button><button data-view="BM">BM App</button><button data-view="BAO">BAO App</button><button data-view="CO">CO App</button>
</span><span class="grp">
<button data-view="WEB">DCS Web (AM/RM)</button><button data-x="erp">ERP (web)</button><span class="fp">Fingerprint device: Connected</span><button class="rose" data-x="bio">Reset biometric</button><button class="fill" data-x="reset">Reset sample data</button>
</span></nav>
<main class="stage"><div id="CDO"></div><div id="BM"></div><div id="BAO"></div><div id="CO"></div><div id="WEB" hidden></div></main>
<footer class="credit">© 2026 BRAC Microfinance. All rights reserved.</footer>
<script src="js/config.js"></script><script src="js/store.js"></script><script src="js/map.js"></script><script src="js/phone.js"></script><script src="js/web.js"></script><script src="js/main.js"></script>
</body></html>
````

## code/css/app.css
````
*{box-sizing:border-box;margin:0}
body{background:#141216;color:#1d1b1e;font:14px/1.45 "Roboto Slab",serif}
[hidden]{display:none!important}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;flex-wrap:wrap}
.grp{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.top button{border:1px solid #e91e78;background:#fff;color:#e91e78;border-radius:20px;padding:5px 14px;font:inherit;cursor:pointer}
.top .on{background:#e91e78;color:#fff}
.top .fp{border:1px solid #35b46b;background:#e9f9f0;color:#187a45;border-radius:20px;padding:5px 14px;font-size:12px;white-space:nowrap}
.top .rose{border-color:#d5122b;color:#d5122b}
.top .fill{background:#e91e78;color:#fff}
.topmsg{position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#fff;color:#e91e78;border:1px solid #e91e78;border-radius:20px;padding:7px 18px;font-size:13px;z-index:60;box-shadow:0 6px 20px #0007}
.credit{color:#e91e78;text-align:center;font-size:12px;padding:4px 0 16px}
.stage{display:flex;gap:32px;justify-content:center;flex-wrap:wrap;padding-bottom:20px}
.label{color:#fff;text-align:center;margin-bottom:8px}
.phone{position:relative;width:360px;height:min(740px,calc(100dvh - 120px));min-height:520px;border:9px solid #0b0b0b;border-radius:38px;overflow:hidden;background:#fbfafa;display:flex;flex-direction:column}
.status{background:#e91e78;color:#fff;display:flex;justify-content:space-between;padding:6px 18px;font-size:12px}
.bar{background:#f0ecec;display:flex;align-items:center;gap:10px;padding:12px 14px;min-height:60px}
.bar h1{flex:1;font-size:19px;font-weight:400}
.ic{width:24px;height:24px;fill:none;stroke:#e91e78;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.bar button,.nav button{border:0;background:none;font:inherit;cursor:pointer;font-size:22px}
.body{flex:1;overflow:auto;position:relative}
.nav{background:#f0ecec;display:flex;justify-content:space-around;padding:6px}
.center{text-align:center}.pad{padding:14px}
.tiles{display:grid;grid-template-columns:repeat(2,80px);gap:14px 8px;justify-content:center;margin:28px 0}
.tile{border:0;background:none;font:11px "Roboto Slab",serif;cursor:pointer;position:relative;white-space:nowrap}
.tile i{display:grid;place-items:center;width:56px;height:56px;margin:0 auto 6px;background:#f0ecec;border:1px solid #cfc8c9;border-radius:6px}
.tile .ic{width:30px;height:30px}
.badge{position:absolute;top:-6px;right:0;background:#d5122b;color:#fff;border-radius:9px;font-size:9px;padding:1px 5px}
.map{height:260px;background:#e8efe6;position:relative;overflow:hidden}
.mapoff{position:absolute;left:6px;bottom:6px;z-index:5;background:#000b;color:#fff;font-size:10px;padding:3px 8px;border-radius:9px;pointer-events:none}
.recenter{position:absolute;right:8px;bottom:8px;z-index:6;display:none;align-items:center;justify-content:center;width:34px;height:34px;padding:0;border-radius:50%;background:#fff;border:1px solid #e0dadd;box-shadow:0 1px 5px #0003;color:#1a73e8;cursor:pointer}
.recenter:active{background:#eef3fd}
.navbox{background:#fff;border:1px solid #e6dfe1;border-radius:12px;padding:10px 12px;margin-top:8px;display:flex;flex-direction:column;gap:2px}
.navbox b{font-size:15px;color:#141216}
.navbox small{color:#6d6468;font-size:12px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px}
.stat,.card{background:#fff;border:1px solid #e6dfe1;border-radius:12px;padding:10px}
.stat b{display:block;font-size:20px;color:#e91e78}.stat{text-align:center;font-size:11px}
.card{display:flex;gap:10px;align-items:center;margin:8px 10px;cursor:pointer}.card>span{flex:1}
small{display:block;color:#6d6468;font-size:12px}
.num{width:30px;height:30px;border-radius:50%;background:#e91e78;color:#fff;display:grid;place-items:center;flex:none}
.tag{font-size:10px;border-radius:8px;padding:2px 7px;background:#fde3ef;color:#a80f55}
.btn{display:block;width:100%;border:1px solid #e91e78;background:#fff;color:#e91e78;border-radius:10px;padding:11px;font:inherit;text-align:center;text-decoration:none;cursor:pointer;margin-top:10px}
.btn.pri{background:#e91e78;color:#fff}.btn:disabled{opacity:.4}
.sheet{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:20px 20px 0 0;box-shadow:0 -6px 30px #0004;padding:18px;z-index:5;max-height:88%;overflow:auto}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.chips button{border:1px solid #cfc8c9;background:#fff;border-radius:14px;padding:4px 12px;font:inherit;cursor:pointer}.chips .on{border-color:#e91e78;background:#fde3ef}
progress{width:100%;accent-color:#e91e78}
.pill{background:#d5122b;color:#fff;border-radius:9px;font-size:10px;padding:1px 6px;margin-left:6px;vertical-align:middle}
.hico{background:#fff;border:1px solid #cfc8c9;border-radius:6px;padding:3px;display:inline-flex}
.hico.round{border-radius:50%;padding:4px}
.ill{width:140px;height:86px;display:block;margin:0 auto}
.ver{background:#fde3ef;color:#c2185b;text-align:center;font-size:11px;line-height:1.6;padding:12px 10px;margin-top:18px}
.ver b{color:#e91e78}
.bell{position:relative;display:inline-flex}
.bell i{position:absolute;top:-5px;right:-7px;background:#d5122b;color:#fff;border-radius:8px;font-size:9px;font-style:normal;padding:0 4px;line-height:1.4}
.toast{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);background:#1d1b1e;color:#fff;padding:8px 14px;border-radius:18px;font-size:12px;z-index:9;box-shadow:0 4px 12px #0004;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis}
.hint{background:#fde3ef;border:1px solid #f3b7d3;border-radius:8px;padding:6px 8px;font-size:12px;color:#a80f55;margin-top:8px}
.fld{display:block;margin-top:12px;font-size:12px;color:#6d6468}
.fld input,.fld select{display:block;width:100%;margin-top:4px;padding:10px;border:1px solid #cfc8c9;border-radius:10px;font:inherit;font-size:14px;color:#1d1b1e;background:#fff}
.err{background:#fde3ef;border:1px solid #d5122b;color:#a80f55;border-radius:8px;padding:6px 8px;font-size:12px;margin-top:10px}
.voinfo{background:#fff;border:1px solid #e6dfe1;border-radius:12px;padding:10px;margin-top:10px}
.voinfo small{color:#6d6468}
.thumb{width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid #cfc8c9;margin-top:8px;display:block}
.thumb.big{width:100%;height:150px}
label.btn{cursor:pointer}
#photo{display:none}
.auth{max-width:280px;margin:0 auto;text-align:left}
.dim{color:#6d6468;font-size:11px;display:block;margin-top:12px;text-align:center}
.banner{background:#fff3e0;border:1px solid #ffd699;border-radius:10px;padding:8px 10px;font-size:12px;color:#8a5300;margin:10px 10px 0}
.spin{display:inline-block;width:16px;height:16px;border:3px solid #f3b7d3;border-top-color:#e91e78;border-radius:50%;animation:sp .8s linear infinite;vertical-align:-3px;margin-right:6px}
@keyframes sp{to{transform:rotate(360deg)}}
code{background:#f0ecec;border-radius:6px;padding:2px 6px;font-size:12px}
/* Step 4: route card, coverage screen, DCS Web (AM/RM) */
button.stat{font-family:inherit;cursor:pointer;font-size:11px}
.route{display:flex;gap:10px;align-items:center;justify-content:space-between;background:#fff;border:1px solid #e6dfe1;border-radius:12px;margin:0 10px;padding:10px}
.route b{font-size:13px}
.route .btn{width:auto;margin-top:0;padding:8px 12px;font-size:12px;white-space:nowrap;flex:none}
h3{font-size:13px;font-weight:600;margin-top:14px}
.mini{display:flex;justify-content:space-between;gap:8px;align-items:center;background:#fff;border:1px solid #e6dfe1;border-radius:10px;padding:8px 10px;margin-top:6px;font-size:13px}
.mini small{flex:none}
.mini.red{border-color:#f3b7d3}
#WEB{width:min(1080px,100%);margin:0 auto;background:#fbfafa;border-radius:14px;overflow:hidden;border:1px solid #2c262c}
.webhead{display:flex;align-items:center;gap:10px;background:#f0ecec;padding:12px 16px;border-bottom:1px solid #cfc8c9}
.webhead b{font-size:16px}
.websub{color:#6d6468;font-size:12px}
.webspace{flex:1}
.webwho{font-size:12px;display:flex;gap:8px;align-items:center;white-space:nowrap}
.webbody{min-height:420px;max-height:calc(100dvh - 150px);overflow:auto;position:relative}
.wstats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.layers{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.chip{border:1px solid #cfc8c9;background:#fff;border-radius:14px;padding:4px 12px;font:inherit;font-size:12px;cursor:pointer}
.chip.on{border-color:#e91e78;background:#fde3ef;color:#a80f55}
#WEB .map{height:320px;border-radius:12px;border:1px solid #e6dfe1;margin-top:10px}
.covtable{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e6dfe1;font-size:13px}
.covtable th,.covtable td{text-align:left;padding:8px 10px;border-bottom:1px solid #efe8ea}
.covtable th{background:#f0ecec;font-size:11px;color:#6d6468;font-weight:600}
@media(max-width:600px){body{background:#fbfafa}.label,.status,.nav{display:none}.top{padding:6px 8px;gap:6px}.top button,.top .fp{padding:4px 10px;font-size:12px}.stage{padding:0}.phone{width:100vw;height:calc(100dvh - 54px);border:0;border-radius:0}#WEB{border-radius:0;border:0;min-height:calc(100dvh - 54px)}.wstats{grid-template-columns:repeat(2,1fr)}}
````

## code/js/config.js
````
// MAPS_KEY: the server injects its MAPS_KEY environment variable into this
// file when it serves /js/config.js, so a real key never goes into git. For a
// local test you can also paste a key between the quotes — never commit it.
// DEMO_GPS: true only for the demo. Set false in production, otherwise a fake
// position can be saved when the browser denies or delays location access.
// API: "" means the page and the API share one origin (the demo server serves
// both). Set it only when the app is hosted apart from the server.
const CONFIG = { MAPS_KEY: "", API: "", GOOD_ACCURACY_M: 30, CONFIRM_RADIUS_M: 50, DEMO_GPS: true };
````

## code/js/store.js
````
// Data layer: one Store per phone (login session, cache, offline queue) sharing
// one GPS position. The server is the source of truth; this file keeps the same
// rules as before so the screens work unchanged, online or offline.
const Store = (() => {
  const HOME = { lat: 24.374, lng: 91.415 };
  const SYNC = "fieldmap-v2:sync";               // ping so the other phone refreshes at once
  const instances = [];
  let me = null;                                  // one device = one GPS position
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const meters = (a, b) => Math.round(Math.hypot((b.lat - a.lat) * 111320, (b.lng - a.lng) * 111320 * Math.cos(a.lat * Math.PI / 180)));
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "id" + Date.now() + Math.random().toString(36).slice(2));
  const readJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch { return d; } };
  const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  // server list item -> the row shape the screens already understand
  const TYPE = { collection: "Collection", followup: "Overdue", admission: "Admission", meeting: "VO meeting" };
  const toRow = it => {
    const L = it.location;
    const pin = L ? {
      lat: L.lat, lng: L.lng, status: L.status, landmark: L.landmark || "", day: L.day, locId: L.id,
      photo: L.photo_url || undefined,
      prev: L.prev ? { lat: L.prev.lat, lng: L.prev.lng, landmark: L.prev.landmark || "", status: L.prev.status, day: L.prev.day, locId: L.prev.id } : undefined,
    } : null;
    if (it.vo) return { id: "v" + it.vo.id, voId: it.vo.id, visitId: it.visit.id, name: it.vo.name, type: "VO meeting",
      note: it.vo.meeting_time || "", done: !!it.visit.done_at, pin,
      vo: { day: it.vo.meeting_day, time: it.vo.meeting_time, members: it.vo.meeting_members } };
    const c = it.client, v = it.visit;
    const note = v.type === "collection" ? "৳ " + Number(v.due_amount || 0).toLocaleString("en-US") + " due"
      : v.type === "followup" ? (v.overdue_count || 1) + " instalments"
      : c.note || "New member";
    return { id: "c" + c.id, clientId: c.id, visitId: v.id, name: c.name, type: TYPE[v.type] || "Visit", note,
      done: !!v.done_at, ...(v.type === "admission" && c.admitted_at ? { admitted: c.admitted_at } : {}), pin,
      redo: !!(L && L.redo_requested) };
  };

  function create(role) {
    const TK = "fieldmap-v2:token:" + role, QK = "fieldmap-v2:queue:" + role, RK = "fieldmap-v2:rows:" + role;
    const subs = [];
    let rows = readJson(RK, null), stats = null, queue = readJson(QK, []), alias = {};
    let token = localStorage.getItem(TK) || "", staff = null;
    let status = "loading", loginErr = "", errMsg = "", note = null;
    let flushing = false, again = false, poll = null;
    let self;                                     // filled in at the end, used by flush/ping

    const notify = () => subs.forEach(f => f());
    const saveRows = () => writeJson(RK, rows);
    const saveQueue = () => writeJson(QK, queue);
    const loadCache = () => { rows = readJson(RK, null); };
    const all = () => rows || [];
    const find = id => {
      if (!rows || id === null || id === undefined) return undefined;
      return rows.find(r => r.id === id) || (alias[id] ? rows.find(r => r.id === alias[id]) : undefined);
    };

    async function http(method, path, body) {
      let r;
      try {
        r = await fetch(CONFIG.API + path, {
          method,
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch {
        throw { offline: true, message: "Server not reachable — is it running? (node server/index.js)" };
      }
      let j = null;
      try { j = await r.json(); } catch { /* empty body */ }
      if (r.status === 401) {
        token = ""; localStorage.removeItem(TK);
        status = "login"; notify();
        throw { auth: true, message: "Session ended — log in again" };
      }
      if (!r.ok) throw { message: (j && j.error && j.error.message) || "Request failed (" + r.status + ")" };
      return j;
    }

    // Pull the list and the stats. Only when the queue is clean, so pending
    // actions on this phone are never overwritten by the server.
    async function pull() {
      if (!token || queue.length) return false;
      try {
        const v = await http("GET", "/api/visits/today");
        const s = await http("GET", "/api/stats");
        rows = v.map(toRow); stats = s; saveRows();
        const back = status === "offline";
        status = "ready"; notify();
        if (back && note) note("Synced");
        return true;
      } catch (e) {
        if (e.auth) return false;                 // http already switched to the login screen
        if (!rows) loadCache();
        if (rows) {
          if (status === "ready" && note) note("Offline — changes are saved on this phone");
          status = "offline";
        } else { status = "error"; errMsg = e.message; }
        notify();
        return false;
      }
    }

    // A queued action -> its request. Throws {hold} when an id is not known yet
    // (the action ahead of it in the queue will fill it in).
    function build(op) {
      const r = find(op.rowKey);
      if (op.k === "loc") {
        if (!r || (!r.clientId && !r.voId)) throw { hold: true };
        return { path: "/api/locations", body: { id: op.pid, request_id: op.rid, owner_type: r.clientId ? "client" : "vo",
          owner_id: r.clientId || r.voId, lat: op.lat, lng: op.lng, accuracy_m: op.acc, landmark: op.landmark, photo_url: op.photo || "" } };
      }
      if (op.k === "visit") {
        if (!r || !r.visitId) throw { hold: true };
        return { path: "/api/visits/" + r.visitId + "/done", body: { request_id: op.rid, done_at: op.done_at, lat: op.lat, lng: op.lng } };
      }
      if (op.k === "review") {
        const locId = op.locId || (r && r.pin && r.pin.locId);   // the flagged pin, captured before any local change
        if (!locId) throw { hold: true };
        return { path: "/api/locations/" + locId + "/review", body: { request_id: op.rid, accept: op.accept } };
      }
      if (op.k === "admit") {
        return { path: "/api/admissions", body: { request_id: op.rid, client: { name: op.name, vo_id: op.voId || undefined },
          location: op.pin ? { id: op.pid, lat: op.pin.lat, lng: op.pin.lng, accuracy_m: op.pin.acc, landmark: op.pin.landmark } : undefined } };
      }
      throw { hold: true };
    }

    // Bring the local row in line with the server's answer (rule outcomes).
    function applyOp(op, j) {
      const r = find(op.rowKey);
      if (op.k === "loc" && r && r.pin && j && j.id) { r.pin.locId = j.id; if (j.status) r.pin.status = j.status; }
      if (op.k === "admit" && r && j && j.client) {
        r.clientId = j.client.id; r.visitId = j.visit && j.visit.id;
        alias[op.rowKey] = "c" + j.client.id;      // the screen keeps showing this profile after the sync
        if (j.location && j.location.id && r.pin) { r.pin.locId = j.location.id; if (j.location.status) r.pin.status = j.location.status; }
      }
      if (op.k === "review" && r) {
        if (op.accept) { if (r.pin) { r.pin.status = "confirmed"; delete r.pin.prev; } r.redo = false; }
        else r.redo = true;                           // the next pull puts the old pin back (rule 3)
      }
    }

    // Send the queue, oldest first. Network trouble keeps everything for later;
    // a rejected action is dropped together with whatever waits on the same row.
    async function flush() {
      if (flushing) { again = true; return; }
      flushing = true;
      let any = false;
      try {
        while (queue.length) {
          const op = queue[0];
          let req;
          try { req = build(op); }
          catch {
            op.try = (op.try || 0) + 1;
            if (op.try > 5) { queue.shift(); saveQueue(); if (note) note("An action could not be synced and was skipped"); continue; }
            saveQueue(); break;                     // wait for the action ahead of it
          }
          let j;
          try { j = await http("POST", req.path, req.body); }
          catch (e) {
            if (e.offline) {                          // tell the phone right away, not on the next poll
              if (status === "ready") { status = "offline"; if (note) note("Offline — changes are saved on this phone"); notify(); }
              break;                                  // keep the queue and try again later
            }
            if (e.auth) break;                        // keep the queue; the login screen is up
            queue = queue.filter(q => q !== op && q.rowKey !== op.rowKey);
            saveQueue();
            if (note) note(e.message);
            continue;
          }
          queue.shift(); saveQueue();
          applyOp(op, j); any = true;
        }
      } finally { flushing = false; }
      if (any) {
        saveRows();
        if (!queue.length) { await pull(); ping(); }// pull replaces the rows with the server's truth
        else notify();
      }
      if (again) { again = false; flush(); }
    }

    // Tell the other phones (same browser) and other tabs to refresh.
    function ping() {
      try { localStorage.setItem(SYNC, String(Date.now())); } catch { /* ignore */ }
      instances.forEach(o => o !== self && !o.busy() && o.pull());
    }

    function startPoll() {
      if (poll) return;
      poll = setInterval(() => {
        if (!token) return;
        if (queue.length) flush(); else if (status !== "loading" && status !== "login") pull();
      }, 10000);
      addEventListener("online", () => { if (token) (queue.length ? flush() : pull()); });
      addEventListener("storage", e => { if (e.key === SYNC && token && !queue.length) pull(); });
    }

    async function boot() {
      if (!token) { status = "login"; notify(); return; }
      status = "loading"; notify();
      try { staff = (await http("GET", "/api/me")).staff; }
      catch (e) {
        if (e.auth) return;                         // http already switched to the login screen
        loadCache();
        status = rows ? "offline" : "error";
        if (!rows) errMsg = e.message;
        notify(); startPoll();
        return;
      }
      startPoll();
      if (queue.length) await flush(); else await pull();
    }

    async function login(code, pin) {
      status = "loading"; loginErr = ""; notify();
      let j;
      try {
        const r = await fetch(CONFIG.API + "/api/auth/login", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ staff_code: code, pin }),
        });
        j = await r.json().catch(() => null);
        if (!r.ok) throw j;
      } catch (e) {
        status = "login";
        loginErr = (e && e.error && e.error.message) || "Could not log in — is the server running? (node server/index.js)";
        notify();
        return false;
      }
      token = j.token; staff = j.staff; localStorage.setItem(TK, token);
      startPoll();
      if (queue.length) await flush(); else await pull();
      notify();
      return true;
    }

    function logout() {
      token = ""; staff = null; localStorage.removeItem(TK);
      status = "login"; loginErr = ""; notify();
    }

    // F11 / rule 5: VO meetings by meeting time, then overdue (closest first),
    // then everything else as one nearest-neighbour chain from the current
    // position. Finished visits sink to the bottom of the list.
    function visits() {
      const pos = me || HOME;
      const d = (r, from) => (r.pin ? meters(from || pos, r.pin) : 1e9);
      const mins = t => {
        const m = /^\s*(\d+):(\d+)\s*(am|pm)/i.exec(String(t || ""));
        if (!m) return 9999;
        let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12;
        return h * 60 + +m[2];
      };
      const list = all().filter(r => role === "CDO" || r.type !== "Collection");
      const undone = list.filter(r => !r.done);
      const meetings = undone.filter(r => r.type === "VO meeting").sort((a, b) => mins(a.note) - mins(b.note));
      const overdue = undone.filter(r => r.type === "Overdue").sort((a, b) => d(a) - d(b));
      let pool = undone.filter(r => r.type !== "VO meeting" && r.type !== "Overdue");
      const chain = [];
      let cur = pos;
      while (pool.length) {
        let bi = 0, bd = Infinity;
        pool.forEach((r, i) => { const x = d(r, cur); if (x < bd) { bd = x; bi = i; } });
        const next = pool.splice(bi, 1)[0];
        if (next.pin) cur = next.pin;                // a stop without a pin cannot move the chain
        chain.push(next);
      }
      return [...meetings, ...overdue, ...chain, ...list.filter(r => r.done)];
    }

    // F13: coverage, gaps and overdue areas for BM / AM / RM (403 for CDO).
    async function coverage() { return http("GET", "/api/coverage"); }

    // rule 1 (accuracy) and rule 3 (a moved pin keeps the old one in prev).
    function savePin(id, landmark, photo) {
      const r = find(id);
      if (!r || !me) return null;                   // no position yet: keep the old pin, nothing is saved
      const old = r.pin, moved = old && meters(old, me) > CONFIG.CONFIRM_RADIUS_M;
      const pin = { lat: me.lat, lng: me.lng, landmark: landmark || "",
        status: moved ? "flagged" : me.acc > CONFIG.GOOD_ACCURACY_M ? "approximate" : "unconfirmed",
        day: day(), photo: photo || (old && old.photo) };
      if (old) { r.history = (r.history || []).concat(old); if (moved) pin.prev = old; } // never delete a location (audit)
      r.pin = pin; r.redo = false;
      if (!saveRows() && photo && pin.photo) { delete pin.photo; saveRows(); } // storage full: keep the pin, drop the photo
      queue.push({ k: "loc", rowKey: r.id, rid: uuid(), pid: uuid(), lat: pin.lat, lng: pin.lng, acc: me.acc, landmark: pin.landmark, photo: pin.photo || "" });
      saveQueue(); notify(); flush();
      return pin;
    }

    function visit(id) {
      const r = find(id); if (!r) return;
      r.done = true; r.doneDay = day();
      const p = r.pin;
      // rule 2: only a visit on a later day confirms a pin, never the same visit
      if (p && p.status === "unconfirmed" && p.day !== day() && me && meters(me, p) <= CONFIG.CONFIRM_RADIUS_M) p.status = "confirmed";
      saveRows();
      queue.push({ k: "visit", rowKey: r.id, rid: uuid(), done_at: new Date().toISOString(), lat: me ? me.lat : null, lng: me ? me.lng : null });
      saveQueue(); notify(); flush();
    }

    function accept(id) {
      const r = find(id), p = r && r.pin; if (!p) return;
      p.status = "confirmed"; delete p.prev;
      saveRows();
      queue.push({ k: "review", rowKey: r.id, rid: uuid(), accept: true, locId: p.locId });
      saveQueue(); notify(); flush();
    }

    function redo(id) {
      const r = find(id), p = r && r.pin; if (!r) return;
      // rule 3: ask CDO to redo the capture. The pin itself is left alone here;
      // the server puts the old pin back on the next sync.
      r.redo = true;
      saveRows();
      queue.push({ k: "review", rowKey: r.id, rid: uuid(), accept: false, locId: p && p.locId });
      saveQueue(); notify(); flush();
    }

    // F5: a new admission is pinned for this user in one tap (rule 1 for accuracy)
    function admit({ name, voId, pin: withPin }) {
      rows = rows || [];
      const key = "c~" + uuid();
      const voRow = voId ? all().find(r => r.voId === voId) : null;
      const row = { id: key, name, type: "Admission", note: "New member" + (voRow ? " · " + voRow.name : ""),
        done: true, doneDay: day(), admitted: day(),
        pin: withPin && me ? { lat: me.lat, lng: me.lng, landmark: "", status: me.acc > CONFIG.GOOD_ACCURACY_M ? "approximate" : "unconfirmed", day: day() } : null };
      rows.push(row); saveRows();
      queue.push({ k: "admit", rowKey: key, rid: uuid(), pid: uuid(), name, voId: voId || null,
        pin: withPin && me ? { lat: me.lat, lng: me.lng, acc: me.acc, landmark: "" } : null });
      saveQueue(); notify(); flush();
      return row;
    }

    async function reset() {
      try { await http("POST", "/api/demo/reset", {}); }
      catch (e) { const m = e.offline ? "Reset needs a connection to the server" : e.message; if (note) note(m); return m; }
      alias = {};
      await pull(); ping();
      return "Sample data reset";
    }

    self = {
      get status() { return status; },
      get staff() { return staff; },
      get stats() { return stats; },
      get loginErr() { return loginErr; },
      get errMsg() { return errMsg; },
      get me() { return me; },
      meters, HOME,
      subscribe: f => subs.push(f),
      touch: notify,                               // GPS moved: redraw the screens
      note: f => { note = f; },                    // the phone hands over its toast
      busy: () => queue.length > 0,
      boot, login, logout, pull, flush, reset, coverage,
      all, visits, find, savePin, visit, accept, redo, admit,
    };
    return self;
  }

  return {
    HOME, day, meters,
    get me() { return me; },
    locate(p) { me = p; instances.forEach(s => s.touch()); },
    make(role) { const s = create(role); instances.push(s); return s; },
  };
})();
````

## code/js/map.js
````
// Google Maps wrapper; draws a simple sketch when no key is set.
// Pin colours: VO stops purple, clients pink, overdue red (03).
// An "Offline" badge appears when the network is down: with the service
// worker (sw.js) the tiles already seen are served from the cache.
// Controls: tapping the blue "me" dot, or the round recenter button, centres
// the map on the current position (the behaviour of the blue dot in Google
// Maps). Passing opts.route draws the in-app direction line (phone.js).
const MapView = (() => {
  const VO_TONE = "#7b1fa2";
  const isVO = r => r.type === "VO meeting" || r.owner_type === "vo";
  const toneOf = r => (isVO(r) ? VO_TONE : r.tone || "#e91e78");
  const glyphOf = (r, i) => (isVO(r) ? "VO" : String(i + 1));
  let gmDone = false;
  const ready = new Promise(ok => {
    if (!CONFIG.MAPS_KEY) return;
    window.__gm = ok;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${CONFIG.MAPS_KEY}&libraries=marker&loading=async&callback=__gm`;
    document.head.append(s);
  });
  return function () {
    const el = document.createElement("div"); el.className = "map";
    const pane = document.createElement("div"); pane.style.cssText = "position:absolute;inset:0";
    const badge = document.createElement("div"); badge.className = "mapoff";
    const rc = document.createElement("button");
    rc.className = "recenter"; rc.type = "button"; rc.title = "My location"; rc.setAttribute("aria-label", "My location");
    rc.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>`;
    el.append(pane, badge, rc);
    const syncBadge = () => {
      badge.textContent = navigator.onLine ? "" : "Offline — showing the last map area";
      badge.style.display = navigator.onLine ? "none" : "block";
    };
    addEventListener("online", syncBadge); addEventListener("offline", syncBadge); syncBadge();
    let map, marks = [], rows = [], routePts = null, routeKey = "", routeLine = null;
    const recenter = () => {
      const c = Store.me || Store.HOME;
      if (map) { map.panTo(c); if (!map.getZoom() || map.getZoom() < 16) map.setZoom(16); }
      else api.update(rows);                   // sketch: redraw around the current position
    };
    rc.onclick = recenter;
    const drawRoute = () => {
      if (routeLine) { routeLine.setMap(null); routeLine = null; }
      if (!routePts || routePts.length < 2) { routeKey = ""; api.routeLine = null; return; }
      routeLine = new google.maps.Polyline({ map, path: routePts, geodesic: true,
        strokeColor: "#1a73e8", strokeOpacity: 0.9, strokeWeight: 4 });
      api.routeLine = routeLine;
      const key = routePts.map(p => p.lat + "," + p.lng).join(";");
      if (key !== routeKey) {                  // only re-fit when the route changes, not on every poll
        routeKey = key;
        const b = new google.maps.LatLngBounds();
        routePts.forEach(p => b.extend(p));
        map.fitBounds(b, 48);
      }
    };
    const draw = () => {
      const c = Store.me || Store.HOME, G = google.maps.marker;
      if (!map) map = new google.maps.Map(pane, { center: c, zoom: 15, mapId: "DEMO_MAP_ID", disableDefaultUI: true, zoomControl: true, mapTypeControl: true });
      api.map = map;
      marks.forEach(m => m.map = null);
      // VO stops read "VO" on the pin, client stops keep the list number.
      marks = rows.map((r, i) => r.pin && new G.AdvancedMarkerElement({ map, position: r.pin, title: r.name,
        content: new G.PinElement({ glyphText: glyphOf(r, i), background: toneOf(r), borderColor: "#fff", glyphColor: "white" }) })).filter(Boolean);
      if (Store.me) {
        const d = document.createElement("div");
        d.style.cssText = "width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 6px #1a73e833;cursor:pointer";
        const m = new G.AdvancedMarkerElement({ map, position: Store.me, content: d, title: "My location" });
        m.addEventListener("click", () => recenter());      // tap the blue dot -> recenter, like Google Maps
        marks.push(m);
      }
      drawRoute();
      rc.style.display = "flex";               // only useful with the real map
    };
    const api = { el, recenter, update(list, opts) {
      rows = list;
      routePts = (opts && opts.route) || null;
      if (!routePts || routePts.length < 2) routeKey = "";
      if (window.google?.maps?.marker) return draw();
      rc.style.display = "none";
      const c = Store.me || Store.HOME;
      const note = !CONFIG.MAPS_KEY ? "Sketch view: add Maps key"
        : navigator.onLine ? "Loading Google Map…" : "Offline — the map loads when online";
      const xy = p => `${150 + (p.lng - c.lng) * 30000},${100 - (p.lat - c.lat) * 30000}`;
      const rline = routePts && routePts.length > 1
        ? `<polyline points="${routePts.map(xy).join(" ")}" fill="none" stroke="#1a73e8" stroke-width="4" stroke-linecap="round"/>` : "";
      pane.innerHTML = `<svg viewBox="0 0 300 200" width="100%" height="100%"><path d="M0 150 Q90 90 150 110T300 40M60 0L110 200" fill="none" stroke="#fff" stroke-width="10"/>${rline}<circle cx="150" cy="100" r="7" fill="#1a73e8"/>${list.map((r, i) => r.pin ? `<g transform="translate(${xy(r.pin)})"><circle r="12" fill="${toneOf(r)}"/><text y="4" text-anchor="middle" fill="#fff" font-size="${isVO(r) ? 10 : 12}">${glyphOf(r, i)}</text></g>` : "").join("")}<text x="6" y="194" font-size="10">${note}</text></svg>`;
      if (CONFIG.MAPS_KEY) ready.then(() => { if (gmDone) return; gmDone = true; pane.innerHTML = ""; map = null; draw(); });
    } };
    MapView.last = api;
    el._api = api;                             // handy for tests and debugging
    return api;
  };
})();
````

## code/js/phone.js
````
const svg = d => `<svg class="ic" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const ICON = {
  taka: "M9 4q3 0 3 3v10q0 3 3 3 4 0 4-6l-3 1M6 10h10",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3 12h18M12 3q-6 9 0 18M12 3q6 9 0 18",
  doc: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  pulse: "M20 8c0-6-8-5-8 0 0-5-8-6-8 0 0 5 8 11 8 11s8-6 8-11M5 11h4l2-3 2 6 2-3h4",
  pin: "M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 7a2 2 0 1 0 0 4a2 2 0 0 0 0-4",
  bell: "M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  people: "M9 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6M3 20q0-6 6-6t6 6M16 6a3 3 0 0 1 0 6M18 15q3 1 3 5",
  hand: "M12 9.2c-1.1-1.2-4.2-2.4-4.2-4.5 0-2.4 3.1-3.1 4.2-.9 1.1-2.2 4.2-1.5 4.2.9 0 2.1-3.1 3.3-4.2 4.5zM4.5 14.6q0-2.6 2.6-2.6h3.1l2.4 1.8h3.4q3 0 3 3v1.6q0 3-3 3h-9q-3 0-3-3z"
};
// Approximation of the DCS illustration (three seated people, the middle one
// raising a hand). The original artwork is an owner asset (06 open question 6).
const ILLU = `<svg class="ill" viewBox="0 0 140 86" aria-hidden="true">
<rect x="31" y="34" width="8" height="22" rx="3" fill="#f2cfa8"/><path d="M14 84q0-30 21-30t21 30z" fill="#4c4c59"/><circle cx="35" cy="26" r="11" fill="#f2cfa8"/><path d="M35 56l5 7-5 13-5-13z" fill="#3f6fa8"/>
<rect x="110" y="38" width="8" height="20" rx="3" fill="#f6c93f"/><path d="M90 84q0-28 21-28t21 28z" fill="#4c4c59"/><circle cx="114" cy="30" r="11" fill="#f6c93f"/><path d="M114 58l5 7-5 13-5-13z" fill="#3f6fa8"/>
<rect x="66" y="30" width="8" height="20" rx="3" fill="#f6c93f"/><path d="M48 84q0-36 22-36t22 36z" fill="#5d5d6b"/><circle cx="70" cy="22" r="12" fill="#f6c93f"/><path d="M70 50l6 8-6 15-6-15z" fill="#9a9aa6"/>
<path d="M89 60q10-16 8-34" stroke="#5d5d6b" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="97" cy="20" r="7.5" fill="#f6c93f"/>
</svg>`;
const USERS = { CDO: ["BMFPO Test", "00000101 - Test CDO", "CDO App (BMFPO)", "2 new"], BM: ["BMSM Test", "00000201 - Test BM", "BM App (BMSM)", "1 new"] };
// BAO and CO are decorative phones copied from the reference screenshot; the
// scope of Field Map for them is still an open question (06, question 2).
const STATIC = {
  BAO: { label: "BAO App", title: "BMSM Test", who: "00000301 - Test BAO", tiles: [["globe", "DCS"]],
    footer: `<b>BMSM Test Version 2.2.1</b><br>A Product for BRAC Microfinance.<br>Powered by SyncBridge &copy; Q-Soft 2015,2016.<br>All Rights Reserved.` },
  CO: { label: "CO App", title: "BMFPO Test", who: "00000501 - Test CO",
    tiles: [["taka", "Collection"], ["globe", "DCS"], ["doc", "E-Approval"], ["pulse", "Field Pulse"]] },
};
// Everything shown in the UI goes through esc() before it enters innerHTML.
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// House photo: shrink to 640 px JPEG so it fits in localStorage (F17).
const shrink = f => new Promise(res => {
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      try { res(c.toDataURL("image/jpeg", 0.6)); } catch { res(""); }
    };
    img.onerror = () => res("");
    img.src = fr.result;
  };
  fr.onerror = () => res("");
  fr.readAsDataURL(f);
});

function PhoneApp(root, role) {
  const S = Store.make(role);                      // this phone's own session
  const map = MapView();
  let screen = "home", id = null, sheet = false, mark = "", navTarget = null, navRoad = null;
  let admitName = "", admitVo = "", err = "", photo = "";
  let cov = null;                                 // F13 coverage, loaded on demand
  let loginCode = role === "CDO" ? "00000101" : "00000201", loginPin = "1234";
  root.innerHTML = `<div class="label">${USERS[role][2]}<span class="pill">${USERS[role][3]}</span></div><div class="phone"><div class="status"><span>12:00</span><span>▾ ◢ 100</span></div><div class="bar"></div><div class="body"></div><div class="nav"><button>≡</button><button>○</button><button data-a="back" aria-label="Back">‹</button></div></div>`;
  const bar = root.querySelector(".bar"), body = root.querySelector(".body"), shell = root.querySelector(".phone");
  // every action shows visible feedback inside the phone
  const toast = m => { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; shell.append(t); setTimeout(() => t.remove(), 2400); };

  // F12: today's route — the ordered stops, total distance and one multi-stop
  // Google Maps link (straight-line estimate; 21 km/h plus 4 min per stop).
  const routeInfo = () => {
    const undone = S.visits().filter(r => !r.done);
    const stops = undone.filter(r => r.pin);
    if (stops.length < 2) return null;
    let km = 0, cur = S.me || S.HOME;
    stops.forEach(r => { km += S.meters(cur, r.pin); cur = r.pin; });
    km /= 1000;
    const origin = S.me || S.HOME;
    const pts = stops.map(r => `${r.pin.lat},${r.pin.lng}`);
    const href = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}` +
      `&destination=${pts[pts.length - 1]}&waypoints=${encodeURIComponent(pts.slice(0, -1).slice(0, 9).join("|"))}&travelmode=two-wheeler`;
    return { stops, noPin: undone.length - stops.length, km: km.toFixed(1), min: Math.round(km / 0.35) + stops.length * 4, href };
  };

  // In-app direction: compass bearing and a bike estimate (~350 m/min) so the
  // navigate screen can guide without leaving the app. The external Google
  // Maps link stays as the turn-by-turn fallback.
  const bearing = (a, b) => {
    const dLng = (b.lng - a.lng) * Math.PI / 180, lat1 = a.lat * Math.PI / 180, lat2 = b.lat * Math.PI / 180;
    const y = Math.sin(dLng) * Math.cos(lat2), x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    const deg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(deg / 45) % 8];
  };
  const eta = m => Math.max(1, Math.round(m / 350));       // ~21 km/h by bike
  const dirHref = (from, to) => `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=two-wheeler`;

  // The path drawn on the map while the navigate screen is open.
  const navPath = () => {
    if (screen !== "navigate") return null;
    const from = S.me || S.HOME;
    const dests = navTarget ? [S.find(navTarget)?.pin].filter(Boolean)
      : S.visits().filter(r => !r.done && r.pin).map(r => r.pin);
    return dests.length ? [from, ...dests] : null;
  };

  // Road geometry: OSRM (OpenStreetMap) returns the route along real roads —
  // free, no key, no billing. Offline or unreachable -> the straight line.
  const roadKey = pts => pts.map(p => p.lat.toFixed(5) + "," + p.lng.toFixed(5)).join(";");
  const navRoutePts = () => {
    if (screen !== "navigate") return null;
    const straight = navPath();
    if (navRoad && straight && navRoad.key === roadKey(straight)) return navRoad.pts;
    return straight;
  };
  const isRoad = () => !!(navRoad && navRoad.src === "road" && navPath() && navRoad.key === roadKey(navPath()));
  const kmText = m => (m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1) + " km");
  async function loadRoadRoute() {
    const straight = navPath();
    if (!straight || straight.length < 2) { navRoad = null; return; }
    const key = roadKey(straight);
    if (navRoad && navRoad.key === key) return;             // already have this route
    navRoad = { key, pts: straight, src: "line", loading: true };
    render();
    try {
      const coords = straight.map(p => p.lng + "," + p.lat).join(";");
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`);
      const j = await res.json();
      const rt = j.code === "Ok" && j.routes && j.routes[0];
      if (!rt) throw new Error("no route");
      navRoad = { key, src: "road", m: Math.round(rt.distance), min: Math.max(1, Math.round(rt.duration / 60)),
        pts: rt.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })), loading: false };
    } catch (e) {
      navRoad = { key, pts: straight, src: "line", loading: false };   // straight line, noted on screen
    }
    render();
  }

  function navigateScreen() {
    const from = S.me || S.HOME;
    const road = isRoad();
    const roadNote = navRoad && navRoad.loading ? "Finding the route along roads…"
      : road ? "route along roads (OpenStreetMap)"
      : navigator.onLine ? "road route not available — straight line" : "offline — straight line";
    if (navTarget) {                            // one stop
      const r = S.find(navTarget), p = r && r.pin;
      if (!r || !p) return `<div class="pad"><p class="dim">This stop has no pin yet — save a location first.</p><button class="btn" data-a="back">Back</button></div>`;
      const m = S.meters(from, p);
      const dist = road ? kmText(navRoad.m) + " by road" : m + " m in a straight line";
      const min = road ? navRoad.min : eta(m);
      const pts = road ? navRoad.pts : [from, p];
      const dir = pts.length > 1 ? bearing(pts[0], pts[1]) : bearing(from, p);
      return `<div class="slot"></div><div class="pad"><h2>${esc(r.name)}</h2><small>${esc(r.type)} · ${esc(r.note)}</small>
      <div class="navbox"><b>Head ${dir}</b><small>${dist} · about ${min} min</small><small>${roadNote}</small></div>
      <p>${p.landmark ? "Near " + esc(p.landmark) : ""}<br><em class="tag">${esc(p.status)}</em></p>
      <a class="btn pri" target="_blank" rel="noopener" href="${dirHref(from, p)}">Open in Google Maps</a>
      <button class="btn" data-a="back">Back</button></div>`;
    }
    const rt = routeInfo();                      // the whole day
    if (!rt) return `<div class="pad"><p class="dim">Not enough pinned stops for a route.</p><button class="btn" data-a="back">Back</button></div>`;
    let cur = from;
    const legs = rt.stops.map((r, i) => {
      const d = S.meters(cur, r.pin), dir = bearing(cur, r.pin);
      cur = r.pin;
      return `<div class="mini"><span>${i + 1}. ${esc(r.name)}</span><small>${dir} · ${d} m</small></div>`;
    }).join("");
    const total = road ? `${kmText(navRoad.m)} by road · about ${navRoad.min} min` : `${rt.km} km · about ${rt.min} min (straight line)`;
    const first = road && navRoad.pts.length > 1 ? bearing(navRoad.pts[0], navRoad.pts[1]) : bearing(from, rt.stops[0].pin);
    return `<div class="slot"></div><div class="pad"><h2>Today's route</h2><small>${rt.stops.length} stops · ${total}${rt.noPin ? ` · ${rt.noPin} without a pin` : ""}</small>
    <div class="navbox"><b>Start: head ${first}</b><small>first stop ${S.meters(from, rt.stops[0].pin)} m away (straight line)</small><small>${roadNote}</small></div>
    ${legs}<small class="dim" style="text-align:left;margin-top:6px">Leg distances are straight-line; the total follows the roads.</small>
    <a class="btn pri" target="_blank" rel="noopener" href="${rt.href}">Open in Google Maps</a>
    <button class="btn" data-a="back">Back to list</button></div>`;
  }

  const home = () => {
    const st = S.staff;
    const who = st ? `${esc(st.staff_code)} - ${esc(st.name)}` : USERS[role][1];
    const br = st && st.branch ? `${esc(st.branch.code)} - ${esc(st.branch.name)}` : "0456 - Habigonj Sadar";
    return `<div class="center pad">${ILLU}<p>${who}<br>${br}</p>
    <div class="tiles">${[["taka", "Collection"], ["globe", "DCS"], ["doc", "E-Approval"], ["pulse", "Field Pulse"], ["pin", "Field Map"]].map(([i, t]) =>
      `<button class="tile" ${i === "pin" ? 'data-a="map"' : ""}><i>${svg(ICON[i])}</i>${t}${i === "pin" ? '<span class="badge">new</span>' : ""}</button>`).join("")}</div>
    <p>Last Download Since<br>6 Days, 19 Hours, 14 Minutes</p></div>`;
  };

  const card = (r, i) => `<div class="card" data-a="open" data-id="${esc(r.id)}"><b class="num">${r.done ? "✓" : i + 1}</b><span>${esc(r.name)}${r.redo ? '<small style="color:#a80f55">BM: redo pin</small>' : ""}<small>${esc(r.type)} · ${esc(r.note)}</small></span><span style="flex:none;text-align:right"><em class="tag">${r.pin ? esc(r.pin.status) : "no pin"}</em><small>${r.pin && S.me ? S.meters(S.me, r.pin) + " m" : ""}</small></span></div>`;

  function list() {
    const rows = S.visits(), all = S.all(), pinned = all.filter(r => r.pin).length;
    const st = S.stats || { visits_left: rows.filter(r => !r.done).length, no_pin: rows.filter(r => !r.pin).length,
      pinned_pct: all.length ? Math.round(pinned / all.length * 100) : 0 };
    const banner = S.status === "offline" ? `<div class="banner">Offline — saved on this phone, will sync automatically</div>` : "";
    const flags = role === "BM" ? all.filter(r => r.pin?.status === "flagged" && !r.redo).map(r =>
      `<div class="card"><span>${esc(r.name)}<small>Pin moved · old pin kept</small></span><button data-a="accept" data-id="${esc(r.id)}">Accept</button><button data-a="redo" data-id="${esc(r.id)}">Redo</button></div>`).join("") : "";
    // F13 for the BM: the third card opens the coverage / gaps / overdue screen
    const stat3 = role === "BM"
      ? `<button class="stat" data-a="coverage" title="Coverage, gaps and overdue areas"><b>${st.pinned_pct}%</b>Branch pinned</button>`
      : `<div class="stat"><b>${st.pinned_pct}%</b>Branch pinned</div>`;
    const rt = routeInfo();
    const routeCard = rt ? `<div class="route"><span><b>Today's route</b><small>${rt.stops.length} stops · ${rt.km} km · about ${rt.min} min${rt.noPin ? ` · ${rt.noPin} without a pin` : ""}</small></span><button class="btn pri" data-a="route">Start route</button></div>` : "";
    return `<div class="slot"></div>${banner}<div class="stats"><div class="stat"><b>${st.visits_left}</b>Visits left</div><div class="stat"><b>${st.no_pin}</b>No pin</div>${stat3}</div>${routeCard}${flags}<div class="pad"><button class="btn pri" data-a="admit">＋ New admission</button></div>${rows.map(card).join("")}<div class="pad"><button class="btn" data-a="reset">Reset sample data</button><button class="btn" data-a="logout">Log out</button></div>`;
  }

  async function loadCoverage() {
    try { cov = await S.coverage(); }
    catch (e) { cov = { error: e.message }; }
    render();
  }

  // F13 on the phone: branch coverage plus the gaps (no pin) and weak (overdue) areas.
  function coverageScreen() {
    if (!cov) return `<div class="center pad"><p><span class="spin"></span>Loading coverage…</p></div>`;
    if (cov.error) return `<div class="pad"><p class="err">${esc(cov.error)}</p><button class="btn" data-a="back">Back</button></div>`;
    const code = S.staff && S.staff.branch ? S.staff.branch.code : "";
    const b = (cov.branches || []).find(x => x.code === code) || cov.branches[0];
    if (!b) return `<div class="pad"><p>No branch data.</p><button class="btn" data-a="back">Back</button></div>`;
    const section = (title, items, empty) => `<h3>${title}</h3>${items.length ? items.join("") : `<small class="dim">${empty}</small>`}`;
    return `<div class="pad"><h2>${esc(b.code)} ${esc(b.name)}</h2>
    <div class="stats"><div class="stat"><b>${b.pinned_pct}%</b>Branch pinned</div><div class="stat"><b>${b.pinned}/${b.owners}</b>Have a pin</div><div class="stat"><b>${b.overdue_count}</b>Overdue</div></div>
    <p><em class="tag">${b.review_count}</em> ${b.review_count === 1 ? "pin" : "pins"} waiting for review on the Field Map list</p>
    ${section("Weak (overdue) areas", b.overdue.map(o => `<div class="mini"><span>${esc(o.name)}</span><small>${o.count} instalment${o.count === 1 ? "" : "s"}${o.lat === null ? " · no pin" : ""}</small></div>`), "Nothing overdue")}
    ${section("Gaps — no pin yet", b.gaps.map(g => `<div class="mini"><span>${esc(g.name)}</span><small>${g.owner_type === "vo" ? "VO" : "Client"}</small></div>`), "Every owner is pinned")}
    <button class="btn" data-a="back">Back</button></div>`;
  }

  const loginScreen = () => `<div class="center pad">${svg(ICON.people).replace('class="ic"', 'class="ic" style="width:56px;height:56px"')}
    <h2>BRAC Field Map</h2><small>${USERS[role][2]} · 0456 Habigonj Sadar</small>
    <div class="auth">${S.loginErr ? `<p class="err">${esc(S.loginErr)}</p>` : ""}
    <label class="fld">Staff code<input id="staffCode" type="text" value="${esc(loginCode)}" autocomplete="off"></label>
    <label class="fld">PIN<input id="staffPin" type="password" inputmode="numeric" value="${esc(loginPin)}"></label>
    <button class="btn pri" data-a="doLogin">Log in</button>
    <span class="dim">Demo account is filled in — just tap Log in.</span></div></div>`;

  const loadingScreen = () => `<div class="center pad"><p><span class="spin"></span>Loading Field Map…</p></div>`;

  const errorScreen = () => `<div class="center pad">${svg(ICON.people).replace('class="ic"', 'class="ic" style="width:56px;height:56px"')}
    <h2>Cannot reach the server</h2><p>${esc(S.errMsg || "Start the demo server and try again.")}</p>
    <p><code>node server/index.js</code></p><button class="btn pri" data-a="retry">Try again</button></div>`;

  function admitScreen() {
    const voList = S.all().filter(r => r.type === "VO meeting");
    return `<div class="pad"><h2>New admission</h2><small>The location is pinned with one tap — no extra typing.</small>
    ${err ? `<p class="err">${esc(err)}</p>` : ""}
    <label class="fld">Client name<input id="admitName" type="text" value="${esc(admitName)}" placeholder="e.g. Rohima Khatun" autocomplete="off"></label>
    <label class="fld">Village Organization<select id="admitVo"><option value="">No VO</option>${voList.map(v => `<option value="${esc(v.voId)}" ${String(admitVo) === String(v.voId) ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select></label>
    <button class="btn pri" data-a="admitSave" ${S.me ? "" : "disabled"}>${S.me ? "Admit & save location" : "Waiting for GPS"}</button>
    <button class="btn" data-a="admitLater">Admit, pin later</button>
    <button class="btn" data-a="back">Cancel</button></div>`;
  }

  function client() {
    const r = S.find(id);
    if (!r) { screen = "list"; return list(); }     // the list was replaced by a sync
    const p = r.pin;
    const hint = r.redo ? `<p class="hint">BM asked to re-capture this pin. The old pin is still active.</p>`
      : p && p.status === "approximate" ? `<p class="hint">Pin is approximate. Capture it again with a better GPS fix.</p>` : "";
    const vo = r.vo ? `<div class="voinfo"><b>${esc(r.vo.day)} · ${esc(r.vo.time)}</b><small>Village Organization · ${r.vo.members} members</small></div>` : "";
    const adm = r.admitted ? `<small>Admitted ${esc(r.admitted)}</small>` : "";
    const pic = p && p.photo ? `<img class="thumb big" src="${p.photo}" alt="House photo">` : "";
    return `<div class="slot"></div><div class="pad"><h2>${esc(r.name)}</h2><small>${esc(r.type)} · ${esc(r.note)}</small><p>${p ? `<em class="tag">${esc(p.status)}</em> ${p.landmark ? "Near " + esc(p.landmark) : ""}` : "No location saved yet"}</p>${vo}${adm}${pic}${hint}
    ${p ? `<button class="btn pri" data-a="navigate">Navigate</button><a class="btn ghost" target="_blank" rel="noopener" href="${dirHref(S.me || S.HOME, p)}">Open in Google Maps instead</a>` : ""}
    <button class="btn ${p ? "" : "pri"}" data-a="capture">${p ? "Pin is wrong" : "Save location here"}</button>
    <button class="btn" data-a="visit" ${r.done ? "disabled" : ""}>${r.done ? "Visit saved" : r.type === "Collection" ? "Collection saved" : "Visit done"}</button></div>`;
  }

  const capture = () => {
    const g = S.me ? (S.me.demo ? "Demo GPS (demo only)" : S.me.acc > CONFIG.GOOD_ACCURACY_M ? "Weak GPS " + S.me.acc + " m — pin will be approximate" : "GPS accuracy " + S.me.acc + " m") : "Waiting for GPS. Allow location access.";
    return `<div class="sheet"><h3>Save this location?</h3><small>${g}</small><div class="chips">${["Mosque", "School", "Pond", "Bazar"].map(m => `<button class="${m === mark ? "on" : ""}" data-a="mark" data-v="${esc(m)}">${esc(m)}</button>`).join("")}</div>
    <label class="btn ghost" for="photo">${photo ? "Change photo" : "Add photo (optional)"}</label>
    <input id="photo" type="file" accept="image/*" capture="environment">
    ${photo ? `<img class="thumb" src="${photo}" alt="House photo">` : ""}
    <button class="btn pri" data-a="save" ${S.me ? "" : "disabled"}>Save location</button><button class="btn" data-a="close">Skip</button></div>`;
  };

  function render() {
    const gated = S.status === "login" || S.status === "loading" || S.status === "error";
    bar.innerHTML = (screen === "home" || gated)
      ? `<h1>${USERS[role][0]}</h1><span class="hico">${svg(ICON.people)}</span><span class="hico round">${svg(ICON.hand)}</span><span class="bell">${svg(ICON.bell)}<i>${role === "CDO" ? 2 : 1}</i></span><b style="color:#e91e78">⋮</b>`
      : `<button data-a="back" aria-label="Back">‹</button><h1>${screen === "list" ? "Field Map" : screen === "navigate" ? "Navigate" : screen === "admit" ? "New admission" : screen === "coverage" ? "Coverage" : screen === "client" && S.find(id)?.type === "VO meeting" ? "VO Profile" : "Client"}</h1>`;
    const top = body.scrollTop;
    const typed = document.activeElement?.id === "admitName" ? document.activeElement.selectionStart : null;
    let html;
    if (S.status === "login") html = loginScreen();
    else if (S.status === "loading") html = loadingScreen();
    else if (S.status === "error") html = errorScreen();
    else html = (screen === "home" ? home() : screen === "list" ? list() : screen === "navigate" ? navigateScreen() : screen === "admit" ? admitScreen() : screen === "coverage" ? coverageScreen() : client()) + (sheet ? capture() : "");
    body.innerHTML = html;
    body.scrollTop = top;
    if (typed !== null) { const i = body.querySelector("#admitName"); if (i) { i.focus(); i.setSelectionRange(typed, typed); } }
    const slot = body.querySelector(".slot");
    if (slot) {
      slot.replaceWith(map.el);
      const rows = screen === "list" ? S.visits()
        : screen === "navigate" ? (navTarget ? [S.find(navTarget)].filter(Boolean) : S.visits())
        : [S.find(id)].filter(Boolean);
      map.update(rows, { route: navRoutePts() });
    }
  }

  root.addEventListener("click", e => {
    const t = e.target.closest("[data-a]"); if (!t) return;
    const a = t.dataset.a, n = t.dataset.id;
    if (a === "doLogin") {
      const c = body.querySelector("#staffCode"), p = body.querySelector("#staffPin");
      if (c) loginCode = c.value; if (p) loginPin = p.value;
      S.login(loginCode, loginPin);
      render();
      return;
    }
    if (a === "retry") { S.boot(); render(); return; }
    if (a === "map") screen = "list";
    if (a === "open") { screen = "client"; id = n; body.scrollTop = 0; }
    if (a === "navigate") { navTarget = id; screen = "navigate"; body.scrollTop = 0; loadRoadRoute(); }
    if (a === "route") { navTarget = null; screen = "navigate"; body.scrollTop = 0; loadRoadRoute(); }
    if (a === "back") {
      if (sheet) { sheet = false; photo = ""; }
      else if (screen === "admit" || screen === "coverage") screen = "list";
      else if (screen === "navigate") screen = navTarget ? "client" : "list";
      else screen = screen === "client" ? "list" : "home";
    }
    if (a === "coverage") { screen = "coverage"; cov = null; body.scrollTop = 0; loadCoverage(); }
    if (a === "capture") { sheet = true; mark = ""; photo = ""; }
    if (a === "close") { sheet = false; photo = ""; toast("Location skipped"); }
    if (a === "mark") mark = t.dataset.v;
    if (a === "admit") { screen = "admit"; admitName = ""; admitVo = ""; err = ""; }
    if (a === "admitSave" || a === "admitLater") {
      if (!admitName.trim()) { err = "Enter the client's name before saving."; render(); return; }
      const withPin = a === "admitSave";
      const row = S.admit({ name: admitName.trim(), voId: admitVo, pin: withPin });
      admitName = ""; admitVo = ""; err = "";
      if (withPin) { screen = "client"; id = row.id; } else screen = "list";
      toast((withPin ? "Client admitted and location saved" : "Client admitted — save the location later")
        + (S.status === "offline" ? " — will sync when online" : ""));
    }
    if (a === "save") {
      sheet = false;
      const p = S.savePin(id, mark, photo);
      let m = !p ? "Location not saved — no GPS yet"
        : p.status === "approximate" ? "Location saved — approximate"
        : p.status === "flagged" ? "Location saved — sent to BM for review" : "Location saved";
      if (photo) { m += p && p.photo === photo ? " with photo" : " (photo not stored: storage full)"; photo = ""; }
      toast(m);
    }
    if (a === "visit") {
      S.visit(id);
      const p = S.find(id)?.pin;
      // rule 1: an approximate pin must be asked for again on the next visit
      if (!p) { sheet = true; mark = ""; toast("Visit saved — save a location?"); }
      else if (p.status === "approximate") { sheet = true; mark = ""; toast("Visit saved — capture the pin again"); }
      else toast("Visit saved");
    }
    if (a === "accept") { S.accept(n); toast("Pin accepted"); }
    if (a === "redo") { S.redo(n); toast("Old pin kept — redo requested"); }
    if (a === "reset") { S.reset().then(m => toast(m)); }
    if (a === "logout") { S.logout(); }
    render();
  });
  root.addEventListener("input", e => {
    if (e.target.id === "admitName") { admitName = e.target.value; if (err) { err = ""; body.querySelector(".err")?.remove(); } }
    if (e.target.id === "admitVo") admitVo = e.target.value;
    if (e.target.id === "staffCode") loginCode = e.target.value;
    if (e.target.id === "staffPin") loginPin = e.target.value;
  });
  root.addEventListener("change", async e => {
    if (e.target.id !== "photo") return;                     // F17 optional house photo
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    photo = await shrink(f);
    if (!photo) { toast("Photo could not be read"); return; }
    render();
    toast("Photo ready — tap Save location");
  });
  S.subscribe(render);
  S.note(toast);
  render();
  S.boot();
  return S;                                  // main.js holds the sessions (top-bar reset)
}

// Decorative BAO / CO phones: same shell as the screenshot, no Field Map
// session behind them. Tiles give feedback but open nothing in this demo.
function StaticApp(root, cfg) {
  root.innerHTML = `<div class="label">${esc(cfg.label)}</div><div class="phone"><div class="status"><span>12:00</span><span>▾ ◢ 100</span></div>
  <div class="bar"><h1>${esc(cfg.title)}</h1><span class="hico">${svg(ICON.people)}</span><span class="hico round">${svg(ICON.hand)}</span><span class="bell">${svg(ICON.bell)}</span><b style="color:#e91e78">⋮</b></div>
  <div class="body"><div class="center pad">${ILLU}<p>${esc(cfg.who)}<br>0456 - Habigonj Sadar</p>
  <div class="tiles">${cfg.tiles.map(([i, t]) => `<button class="tile" data-x="na" data-v="${esc(t)}"><i>${svg(ICON[i])}</i>${t}</button>`).join("")}</div>
  <p>Last Download Since<br>6 Days, 19 Hours, 14 Minutes</p>${cfg.footer ? `<div class="ver">${cfg.footer}</div>` : ""}</div></div>
  <div class="nav"><button>≡</button><button>○</button><button>‹</button></div></div>`;
  root.addEventListener("click", e => {
    const t = e.target.closest('[data-x="na"]');
    if (t) topNote(`${t.dataset.v} is not part of this web demo`);
  });
}
````

## code/js/web.js
````
// DCS Web (AM/RM) — the management view from the reference screenshot (03):
// one wide panel with coverage per branch, gaps (owners with no pin), weak
// (overdue) areas and a map with layer toggles (F13). Same login and Store as
// the phones; the server only lets BM / AM / RM read coverage.
function WebApp(root) {
  const S = Store.make("AM");
  let cov = null, loading = false;
  let code = "00000401", pin = "1234";            // demo account, prefilled like the phones
  let layers = { points: true, overdue: true, gaps: true };
  const map = MapView();
  root.innerHTML = `<div class="webhead"><b>DCS Web (AM/RM)</b><span class="websub">Field Map · coverage and exceptions</span><span class="webspace"></span><span class="webwho"></span></div><div class="webbody"></div>`;
  const body = root.querySelector(".webbody"), who = root.querySelector(".webwho");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = m => { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; root.append(t); setTimeout(() => t.remove(), 2400); };

  async function load() {
    if (loading) return;
    loading = true;
    try { cov = await S.coverage(); }
    catch (e) { cov = { error: e.message }; }
    loading = false;
    render();
  }

  // pink = pinned client, purple = pinned VO, red = overdue client (drawn on top when the layer is on)
  const mapRows = () => {
    const rows = [];
    ((cov && cov.branches) || []).forEach(b => {
      if (layers.points) b.points.forEach(p => rows.push({ name: p.name, pin: { lat: p.lat, lng: p.lng },
        type: p.owner_type === "vo" ? "VO meeting" : "Client", tone: p.owner_type === "vo" ? "#7b1fa2" : "#e91e78" }));
      if (layers.overdue) b.overdue.filter(o => o.lat !== null && o.lng !== null)
        .forEach(o => rows.push({ name: o.name, pin: { lat: o.lat, lng: o.lng }, type: "Overdue", tone: "#d5122b" }));
    });
    return rows;
  };

  const loginView = () => `<div class="center pad"><h2>DCS Web (AM/RM)</h2><small>Management view: coverage, gaps and weak areas</small>
    <div class="auth">${S.loginErr ? `<p class="err">${esc(S.loginErr)}</p>` : ""}
    <label class="fld">Staff code<input id="wCode" type="text" value="${esc(code)}" autocomplete="off"></label>
    <label class="fld">PIN<input id="wPin" type="password" inputmode="numeric" value="${esc(pin)}"></label>
    <button class="btn pri" data-a="wlogin">Log in</button>
    <span class="dim">Demo account is filled in — just tap Log in.</span></div></div>`;

  function dashboard() {
    if (!cov) return `<div class="center pad"><p><span class="spin"></span>Loading coverage…</p></div>`;
    if (cov.error) return `<div class="center pad"><h2>Cannot reach the server</h2><p>${esc(cov.error)}</p><p><code>node server/index.js</code></p><button class="btn pri" data-a="wretry">Try again</button></div>`;
    const bs = cov.branches || [];
    const tot = bs.reduce((a, b) => ({ owners: a.owners + b.owners, pinned: a.pinned + b.pinned, overdue: a.overdue + b.overdue_count, review: a.review + b.review_count }), { owners: 0, pinned: 0, overdue: 0, review: 0 });
    const pct = tot.owners ? Math.round(tot.pinned / tot.owners * 100) : 0;
    const chip = (k, label) => `<button class="chip ${layers[k] ? "on" : ""}" data-a="layer" data-v="${k}">${label}</button>`;
    const overdue = layers.overdue ? bs.flatMap(b => b.overdue.map(o => ({ ...o, branch: b.code }))) : [];
    const gaps = layers.gaps ? bs.flatMap(b => b.gaps.map(g => ({ ...g, branch: b.code }))) : [];
    return `<div class="pad">
    <div class="wstats">
      <div class="stat"><b>${pct}%</b>Branch pinned</div>
      <div class="stat"><b>${tot.pinned}/${tot.owners}</b>Have a pin</div>
      <div class="stat"><b>${tot.overdue}</b>Overdue</div>
      <div class="stat"><b>${tot.review}</b>Waiting review</div>
    </div>
    <div class="layers">${chip("points", "Pinned points")}${chip("overdue", "Overdue")}${chip("gaps", "No-pin gaps")}</div>
    <div class="wslot"></div>
    <h3>All branches</h3>
    <table class="covtable"><tr><th>Branch</th><th>Pinned</th><th>Overdue</th><th>Review</th></tr>
    ${bs.map(b => `<tr><td>${esc(b.code)} ${esc(b.name)}</td><td>${b.pinned_pct}% (${b.pinned}/${b.owners})</td><td>${b.overdue_count}</td><td>${b.review_count}</td></tr>`).join("")}</table>
    ${overdue.length ? `<h3>Weak (overdue) areas</h3>${overdue.map(o => `<div class="mini red"><span>${esc(o.name)}</span><small>${o.count} instalment${o.count === 1 ? "" : "s"} · ${esc(o.branch)}${o.lat === null ? " · no pin" : ""}</small></div>`).join("")}` : ""}
    ${gaps.length ? `<h3>Gaps — no pin yet</h3>${gaps.map(g => `<div class="mini"><span>${esc(g.name)}</span><small>${g.owner_type === "vo" ? "VO" : "Client"} · ${esc(g.branch)}</small></div>`).join("")}` : ""}
    <button class="btn" data-a="wrefresh">Refresh</button></div>`;
  }

  function render() {
    const st = S.status;
    who.innerHTML = st === "ready" && S.staff
      ? `${esc(S.staff.staff_code)} - ${esc(S.staff.name)} <button class="chip" data-a="wlogout">Log out</button>`
      : "";
    body.innerHTML = st === "login" ? loginView()
      : st === "loading" ? `<div class="center pad"><p><span class="spin"></span>Loading…</p></div>`
      : st === "error" ? `<div class="center pad"><h2>Cannot reach the server</h2><p>${esc(S.errMsg || "Start the demo server and try again.")}</p><p><code>node server/index.js</code></p><button class="btn pri" data-a="wretry">Try again</button></div>`
      : dashboard();
    const slot = body.querySelector(".wslot");
    if (slot) { slot.replaceWith(map.el); map.update(mapRows()); }
    if (st === "ready" && !cov && !loading) load();      // first draw: go and get the numbers
  }

  root.addEventListener("click", e => {
    const t = e.target.closest("[data-a]"); if (!t) return;
    const a = t.dataset.a;
    if (a === "wlogin") {
      const c = body.querySelector("#wCode"), p = body.querySelector("#wPin");
      if (c) code = c.value; if (p) pin = p.value;
      S.login(code, pin);
      return;
    }
    if (a === "wretry") { cov = null; S.boot(); return; }
    if (a === "wlogout") { cov = null; S.logout(); return; }
    if (a === "wrefresh") { cov = null; render(); toast("Coverage refreshed"); return; }
    if (a === "layer") { layers[t.dataset.v] = !layers[t.dataset.v]; render(); return; }
  });
  root.addEventListener("input", e => {
    if (e.target.id === "wCode") code = e.target.value;
    if (e.target.id === "wPin") pin = e.target.value;
  });
  S.subscribe(render);
  S.note(toast);
  render();
  S.boot();
}
````

## code/js/main.js
````
const ALL_SET = ["CDO", "BM", "BAO"];           // "Dabi All Apps" shows the three phones of the screenshot; CO has its own pill
const sessions = {};
const phones = ["CDO", "BM"].map(role => { const el = document.getElementById(role); sessions[role] = PhoneApp(el, role); return el; });
["BAO", "CO"].forEach(v => { const el = document.getElementById(v); StaticApp(el, STATIC[v]); phones.push(el); });
const webEl = document.getElementById("WEB");
if (webEl) WebApp(webEl);                          // DCS Web (AM/RM) management view
const buttons = document.querySelectorAll("[data-view]");
function view(v) {
  phones.forEach(p => p.hidden = v === "ALL" ? !ALL_SET.includes(p.id) : p.id !== v);
  if (webEl) webEl.hidden = v !== "WEB";
  buttons.forEach(b => b.classList.toggle("on", b.dataset.view === v));
}
buttons.forEach(b => b.onclick = () => view(b.dataset.view));
view(innerWidth > 800 ? "ALL" : "CDO");
// Small message under the top pill row (ERP, biometric, top-bar reset).
function topNote(m) {
  let n = document.querySelector(".topmsg");
  if (!n) { n = document.createElement("div"); n.className = "topmsg"; document.body.append(n); }
  n.textContent = m; clearTimeout(n._t); n._t = setTimeout(() => n.remove(), 2800);
}
document.querySelector(".top").addEventListener("click", e => {
  const b = e.target.closest("[data-x]"); if (!b) return;
  const x = b.dataset.x;
  if (x === "erp") topNote("ERP is a separate BRAC system — not part of this demo");
  if (x === "bio") topNote("No fingerprint device in the web demo");
  if (x === "reset") {
    const s = sessions.CDO && sessions.CDO.status === "ready" ? sessions.CDO
      : sessions.BM && sessions.BM.status === "ready" ? sessions.BM : null;
    if (!s) topNote("Log in on a phone first, then reset");
    else s.reset().then(m => topNote(m));
  }
});
// Real GPS when the browser allows it. A demo position is used only when
// CONFIG.DEMO_GPS is on, so production never saves a fake location.
const demoGps = () => { if (CONFIG.DEMO_GPS && !Store.me) Store.locate({ ...Store.HOME, acc: 12, demo: true }); };
navigator.geolocation?.watchPosition(p => Store.locate({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }), demoGps, { enableHighAccuracy: true });
setTimeout(demoGps, 2500);
// Offline: the service worker keeps the app shell and the map assets already
// seen, so the app (and the last map area) opens without a network.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
````

## server/index.js
````
"use strict";
/* BRAC Field Map demo server.
   Serves the static app in ../code and the REST API designed in 04-system-design.md.
   Node 24+ only (uses node:sqlite and node:crypto) - there is nothing to npm install:
       node server/index.js        (or: npm start inside server/)
   Demo data only. Never point this at real client data.
*/
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const PORT = Number(process.env.PORT || 8765);
const CODE_DIR = path.join(__dirname, "..", "code");
const DB_FILE = process.env.DB_FILE || path.join(__dirname, "fieldmap.db");
const SECRET = process.env.FIELDMAP_SECRET || "demo-only-secret-change-me";
const TOKEN_MS = 12 * 3600 * 1000;      // token expiry (04: token expiry)
const MAX_BODY = 3 * 1024 * 1024;       // house photos travel as base64 data URLs
const HOME = { lat: 24.374, lng: 91.415 }; // sample branch position, Habigonj Sadar
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".json": "application/json" };

/* ---------- small helpers ---------- */
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const meters = (a, b) => Math.round(Math.hypot((b.lat - a.lat) * 111320, (b.lng - a.lng) * 111320 * Math.cos(a.lat * Math.PI / 180)));
const uuid = () => crypto.randomUUID();
const send = (res, code, obj) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" });
  res.end(body);
};
const fail = (res, code, errorCode, message) => send(res, code, { error: { code: errorCode, message } });
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = v => (typeof v === "number" && Number.isFinite(v) ? v : null);

/* ---------- database ---------- */
const db = new DatabaseSync(DB_FILE);
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS branch(id INTEGER PRIMARY KEY, code TEXT, name TEXT, area_id INTEGER);
CREATE TABLE IF NOT EXISTS staff(id INTEGER PRIMARY KEY, staff_code TEXT UNIQUE, name TEXT, role TEXT, branch_id INTEGER, pin_hash TEXT, pin_salt TEXT);
CREATE TABLE IF NOT EXISTS vo(id INTEGER PRIMARY KEY, branch_id INTEGER, name TEXT, cdo_id INTEGER, meeting_day TEXT, meeting_time TEXT, meeting_members INTEGER);
CREATE TABLE IF NOT EXISTS client(id INTEGER PRIMARY KEY, branch_id INTEGER, vo_id INTEGER, cdo_id INTEGER, name TEXT, member_no TEXT, admitted_at TEXT, note TEXT);
CREATE TABLE IF NOT EXISTS location(id TEXT PRIMARY KEY, owner_type TEXT, owner_id INTEGER, lat REAL, lng REAL, accuracy_m INTEGER,
  landmark TEXT, photo_url TEXT, status TEXT, captured_by INTEGER, captured_at TEXT, day TEXT,
  replaced_by TEXT, prev_id TEXT, redo_requested INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS visit(id INTEGER PRIMARY KEY, client_id INTEGER, vo_id INTEGER, staff_id INTEGER, type TEXT,
  due_amount INTEGER, overdue_count INTEGER, planned_date TEXT, done_at TEXT, done_lat REAL, done_lng REAL);
CREATE TABLE IF NOT EXISTS request_log(request_id TEXT PRIMARY KEY, at TEXT);
CREATE INDEX IF NOT EXISTS idx_location_owner ON location(owner_type, owner_id);
`);

const hashPin = (pin, salt) => crypto.scryptSync(String(pin), salt, 32).toString("hex");

function seed() {
  const yday = day(new Date(Date.now() - 864e5));
  const salt = () => crypto.randomBytes(8).toString("hex");
  const cdo1 = salt(), cdo2 = salt(), bm = salt();
  db.exec("BEGIN");
  try {
    db.prepare("INSERT OR IGNORE INTO branch VALUES (1,'0456','Habigonj Sadar',1)").run();
    const insStaff = db.prepare("INSERT OR IGNORE INTO staff(id,staff_code,name,role,branch_id,pin_hash,pin_salt) VALUES (?,?,?,?,?,?,?)");
    insStaff.run(1, "00000101", "Test CDO", "CDO", 1, hashPin("1234", cdo1), cdo1);
    insStaff.run(2, "00000201", "Test BM", "BM", 1, hashPin("1234", bm), bm);
    insStaff.run(3, "00000102", "Test CDO 2", "CDO", 1, hashPin("1234", cdo2), cdo2);
    // Step 4: the AM/RM management view (03: "DCS Web (AM/RM)") needs its own login.
    insStaff.run(4, "00000401", "Test AM", "AM", 1, hashPin("1234", cdo2), cdo2);
    const insVo = db.prepare("INSERT OR IGNORE INTO vo(id,branch_id,name,cdo_id,meeting_day,meeting_time,meeting_members) VALUES (?,?,?,?,?,?,?)");
    insVo.run(1, 1, "Shapla VO", 1, "Saturday", "9:00 AM", 12);
    insVo.run(2, 1, "Koruna VO", 1, "Monday", "10:30 AM", 9);
    const insClient = db.prepare("INSERT OR IGNORE INTO client(id,branch_id,vo_id,cdo_id,name,member_no,admitted_at,note) VALUES (?,?,?,?,?,?,?,?)");
    insClient.run(1, 1, null, 1, "Rahima Begum", "M-1001", "2026-01-10", null);
    insClient.run(2, 1, null, 1, "Amena Khatun", "M-1002", "2026-02-14", null);
    insClient.run(3, 1, null, 1, "Salma Akter", "M-1003", "2026-03-02", null);
    insClient.run(4, 1, null, 1, "Nasima Khatun", "M-1004", day(), "New member");
    insClient.run(5, 1, null, 3, "Momena Khatun", "M-1005", "2026-04-01", null); // another CDO: permission test
    const insVisit = db.prepare("INSERT OR IGNORE INTO visit(id,client_id,vo_id,staff_id,type,due_amount,overdue_count,planned_date) VALUES (?,?,?,?,?,?,?,?)");
    insVisit.run(1, null, 1, 1, "meeting", null, null, day());
    insVisit.run(2, 1, null, 1, "collection", 1250, null, day());
    insVisit.run(3, 2, null, 1, "followup", null, 2, day());
    insVisit.run(4, 3, null, 1, "collection", 900, null, day());
    insVisit.run(5, 4, null, 1, "admission", null, null, day());
    insVisit.run(6, null, 2, 1, "meeting", null, null, day());
    insVisit.run(7, 5, null, 3, "collection", 700, null, day());
    const insLoc = db.prepare("INSERT OR IGNORE INTO location(id,owner_type,owner_id,lat,lng,accuracy_m,landmark,photo_url,status,captured_by,captured_at,day) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
    insLoc.run("loc-seed-1", "vo", 1, HOME.lat + 15 / 1e4, HOME.lng + 10 / 1e4, 12, "Primary school", null, "confirmed", 1, new Date(Date.now() - 864e5).toISOString(), yday);
    insLoc.run("loc-seed-2", "client", 2, HOME.lat + 3 / 1e4, HOME.lng - 2 / 1e4, 12, "Big pond", null, "unconfirmed", 1, new Date(Date.now() - 864e5).toISOString(), yday);
    insLoc.run("loc-seed-3", "client", 3, HOME.lat + 30 / 1e4, HOME.lng - 18 / 1e4, 12, "Mosque", null, "confirmed", 1, new Date(Date.now() - 864e5).toISOString(), yday);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
if (!db.prepare("SELECT id FROM staff LIMIT 1").get()) seed();
// Step 4: an existing database from before Step 3 has no AM account yet.
{
  const s = crypto.randomBytes(8).toString("hex");
  db.prepare("INSERT OR IGNORE INTO staff(id,staff_code,name,role,branch_id,pin_hash,pin_salt) VALUES (4,'00000401','Test AM','AM',1,?,?)")
    .run(hashPin("1234", s), s);
}

// Demo convenience: keep the undone sample visits on today's list when the server runs on a new day.
db.prepare("UPDATE visit SET planned_date = ? WHERE done_at IS NULL AND planned_date < ?").run(day(), day());

/* ---------- auth ---------- */
const sign = payload => {
  const p = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return p + "." + crypto.createHmac("sha256", SECRET).update(p).digest("base64url");
};
const verify = token => {
  const [p, s] = String(token || "").split(".");
  if (!p || !s) return null;
  const want = crypto.createHmac("sha256", SECRET).update(p).digest("base64url");
  if (s.length !== want.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(want))) return null;
  try {
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    return d.exp < Date.now() ? null : d;
  } catch { return null; }
};
function auth(req) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || "");
  const sess = verify(m && m[1]);
  if (!sess) return null;
  return db.prepare("SELECT s.*, b.code branch_code, b.name branch_name FROM staff s JOIN branch b ON b.id=s.branch_id WHERE s.id=?").get(sess.sid) || null;
}
const isManager = st => st.role === "BM" || st.role === "AM" || st.role === "RM";
// Permissions (04): CDO sees own VOs and clients, BM sees the whole branch.
function canAccess(st, ownerType, ownerId) {
  const row = ownerType === "vo"
    ? db.prepare("SELECT cdo_id, branch_id FROM vo WHERE id=?").get(ownerId)
    : db.prepare("SELECT cdo_id, branch_id FROM client WHERE id=?").get(ownerId);
  if (!row) return false;
  if (isManager(st)) return row.branch_id === st.branch_id;
  return row.cdo_id === st.id;
}
const ownerOf = (type, id) => (type === "vo"
  ? db.prepare("SELECT id, name, cdo_id, branch_id FROM vo WHERE id=?").get(id)
  : db.prepare("SELECT id, name, cdo_id, branch_id FROM client WHERE id=?").get(id));
const activeLocation = (type, id) => withPrev(db.prepare(
  "SELECT * FROM location WHERE owner_type=? AND owner_id=? AND replaced_by IS NULL AND status<>'rejected' ORDER BY captured_at DESC LIMIT 1"
).get(type, id));
// the active pin plus the pin it replaced, so "redo" can restore it without a second round trip
function withPrev(loc) {
  if (loc && loc.prev_id) loc.prev = db.prepare("SELECT id,lat,lng,landmark,status,day FROM location WHERE id=?").get(loc.prev_id);
  return loc || null;
}
const seen = requestId => !!requestId && !!db.prepare("SELECT request_id FROM request_log WHERE request_id=?").get(requestId);
const markSeen = requestId => { if (requestId) db.prepare("INSERT OR IGNORE INTO request_log(request_id,at) VALUES (?,?)").run(requestId, new Date().toISOString()); };

/* ---------- business rules (04) ---------- */
// rule 1: accuracy 30 m or better -> unconfirmed, worse -> approximate.
// rule 3: a pin moved more than 50 m is flagged for the BM.
function insertLocation(st, body) {
  const id = str(body.id, 64) || uuid();
  const already = db.prepare("SELECT status FROM location WHERE id=?").get(id);
  if (already) return { duplicate: true, status: already.status };   // idempotent by uuid
  const type = body.owner_type === "vo" ? "vo" : "client";
  const ownerId = num(body.owner_id);
  const lat = num(body.lat), lng = num(body.lng);
  const accuracy = num(body.accuracy_m) ?? 999;
  if (!ownerId || lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180)
    throw { code: 400, errorCode: "invalid_location", message: "lat, lng and owner are required" };
  if (!canAccess(st, type, ownerId)) throw { code: 403, errorCode: "forbidden", message: "This record belongs to another staff member" };
  const existing = activeLocation(type, ownerId);
  const moved = existing && meters(existing, { lat, lng }) > 50;
  const status = moved ? "flagged" : (accuracy > 30 ? "approximate" : "unconfirmed");
  db.prepare(`INSERT INTO location(id,owner_type,owner_id,lat,lng,accuracy_m,landmark,photo_url,status,captured_by,captured_at,day,prev_id,redo_requested)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0)`).run(
    id, type, ownerId, lat, lng, Math.round(accuracy), str(body.landmark, 40), str(body.photo_url, 700000) || null,
    status, st.id, new Date().toISOString(), day(), moved ? existing.id : null);
  if (existing) db.prepare("UPDATE location SET replaced_by=? WHERE id=?").run(id, existing.id);
  return { status, id };
}
// rule 2: a visit on a later day, within 50 m, confirms an unconfirmed pin.
function confirmByVisit(ownerType, ownerId, at, lat, lng) {
  const loc = activeLocation(ownerType, ownerId);
  if (!loc || loc.status !== "unconfirmed" || loc.day === day(new Date(at))) return;
  if (meters(loc, { lat, lng }) <= 50) db.prepare("UPDATE location SET status='confirmed' WHERE id=?").run(loc.id);
}

/* ---------- routes ---------- */
const routes = [];
// pub = reachable without a token (only login needs that).
const route = (method, pattern, handler, pub) => routes.push({ method, pattern, re: new RegExp("^" + pattern.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$"), handler, pub });

route("POST", "/api/auth/login", (st, req, res, body) => {
  const row = db.prepare("SELECT s.*, b.code branch_code, b.name branch_name FROM staff s JOIN branch b ON b.id=s.branch_id WHERE s.staff_code=?").get(str(body.staff_code, 20));
  if (!row) return fail(res, 401, "invalid_credentials", "Wrong staff code or PIN");
  const h = hashPin(body.pin, row.pin_salt);
  if (h.length !== row.pin_hash.length || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(row.pin_hash)))
    return fail(res, 401, "invalid_credentials", "Wrong staff code or PIN");
  return send(res, 200, {
    token: sign({ sid: row.id, exp: Date.now() + TOKEN_MS }),
    staff: { id: row.id, staff_code: row.staff_code, name: row.name, role: row.role, branch: { code: row.branch_code, name: row.branch_name } },
  });
}, true);                                        // login works without a token

route("GET", "/api/me", (st, req, res) => sendRes(st, res));

route("GET", "/api/visits/today", (st, req, res) => {
  const mine = st.role === "CDO";
  const sql = `SELECT v.*, c.name client_name, c.note client_note, c.admitted_at, c.vo_id client_vo,
                      o.name vo_name, o.meeting_day, o.meeting_time, o.meeting_members
               FROM visit v LEFT JOIN client c ON c.id=v.client_id LEFT JOIN vo o ON o.id=v.vo_id
               WHERE v.planned_date=?${mine ? " AND (c.cdo_id=? OR o.cdo_id=?)" : ""} ORDER BY v.id`;
  const rows = mine ? db.prepare(sql).all(day(), st.id, st.id) : db.prepare(sql).all(day());
  const items = rows.map(v => {
    const type = v.client_id ? "client" : "vo", id = v.client_id || v.vo_id;
    return {
      visit: { id: v.id, type: v.type, due_amount: v.due_amount, overdue_count: v.overdue_count, done_at: v.done_at, staff_id: v.staff_id },
      client: v.client_id ? { id: v.client_id, name: v.client_name, note: v.client_note, admitted_at: v.admitted_at, vo_id: v.client_vo } : null,
      vo: v.vo_id ? { id: v.vo_id, name: v.vo_name, meeting_day: v.meeting_day, meeting_time: v.meeting_time, meeting_members: v.meeting_members } : null,
      location: activeLocation(type, id) || null,
    };
  });
  send(res, 200, items);
});

route("POST", "/api/locations", (st, req, res, body) => {
  if (seen(body.request_id)) return send(res, 200, { duplicate: true });
  const out = insertLocation(st, body);
  markSeen(body.request_id);
  send(res, 200, out);
});

route("POST", "/api/visits/:id/done", (st, req, res, body, m) => {
  const v = db.prepare("SELECT * FROM visit WHERE id=?").get(Number(m.id));
  if (!v) return fail(res, 404, "not_found", "Visit not found");
  const type = v.client_id ? "client" : "vo", id = v.client_id || v.vo_id;
  if (!canAccess(st, type, id)) return fail(res, 403, "forbidden", "This visit belongs to another staff member");
  if (seen(body.request_id)) return send(res, 200, { duplicate: true });
  const at = str(body.done_at, 40) || new Date().toISOString();
  const lat = num(body.lat ?? body.done_lat), lng = num(body.lng ?? body.done_lng);
  db.prepare("UPDATE visit SET done_at=?, done_lat=?, done_lng=? WHERE id=?").run(at, lat, lng, v.id);
  if (lat !== null && lng !== null) confirmByVisit(type, id, at, lat, lng);   // rule 2
  markSeen(body.request_id);
  send(res, 200, { visit: { id: v.id, done_at: at } });
});

route("GET", "/api/reviews", (st, req, res) => {
  if (!isManager(st)) return fail(res, 403, "forbidden", "Only BM / AM / RM review pins");
  const rows = db.prepare("SELECT * FROM location WHERE replaced_by IS NULL AND status='flagged'").all();
  send(res, 200, rows.map(n => {
    const old = n.prev_id ? db.prepare("SELECT * FROM location WHERE id=?").get(n.prev_id) : null;
    const owner = ownerOf(n.owner_type, n.owner_id);
    return { location: n, old, client: owner ? { id: owner.id, name: owner.name, owner_type: n.owner_type } : null };
  }));
});

route("POST", "/api/locations/:id/review", (st, req, res, body, m) => {
  if (!isManager(st)) return fail(res, 403, "forbidden", "Only BM / AM / RM review pins");
  const loc = db.prepare("SELECT * FROM location WHERE id=?").get(decodeURIComponent(m.id));
  if (!loc) return fail(res, 404, "not_found", "Location not found");
  if (seen(body.request_id)) return send(res, 200, { duplicate: true });   // idempotent before any state check
  if (loc.status !== "flagged") return fail(res, 409, "not_flagged", "This pin is not waiting for review");
  if (body.accept) {                                  // rule 3: accept the new pin
    db.prepare("UPDATE location SET status='confirmed', redo_requested=0 WHERE id=?").run(loc.id);
  } else {                                            // rule 3: redo keeps the old pin active
    db.prepare("UPDATE location SET status='rejected' WHERE id=?").run(loc.id);
    if (loc.prev_id) db.prepare("UPDATE location SET replaced_by=NULL, redo_requested=1 WHERE id=?").run(loc.prev_id);
  }
  markSeen(body.request_id);
  send(res, 200, { status: body.accept ? "confirmed" : "reverted" });
});

route("POST", "/api/admissions", (st, req, res, body) => {
  if (seen(body.request_id)) return send(res, 200, { duplicate: true });
  const c = body.client || {};
  const name = str(c.name, 80);
  if (name.length < 2) return fail(res, 400, "invalid_client", "Client name is required");
  const voId = num(c.vo_id) || null;
  let vo = null;
  if (voId) {
    vo = db.prepare("SELECT * FROM vo WHERE id=?").get(voId);
    if (!vo) return fail(res, 404, "not_found", "VO not found");
    if (!canAccess(st, "vo", voId)) return fail(res, 403, "forbidden", "That VO belongs to another staff member");
  }
  const cdoId = vo ? vo.cdo_id : (st.role === "CDO" ? st.id : null);
  const visitId = num(body.visit_id) || (db.prepare("SELECT COALESCE(MAX(id),0)+1 m FROM visit").get().m);
  if (db.prepare("SELECT id FROM visit WHERE id=?").get(visitId)) return fail(res, 409, "duplicate_id", "That visit id already exists");
  const note = "New member" + (vo ? " · " + vo.name : "");
  const nextNo = "M-" + (1000 + (db.prepare("SELECT COUNT(*) c FROM client").get().c + 1));
  const admittedAt = day();
  let clientIdOut = 0;
  db.exec("BEGIN");
  try {
    db.prepare("INSERT INTO client(id,branch_id,vo_id,cdo_id,name,member_no,admitted_at,note) VALUES (?,?,?,?,?,?,?,?)")
      .run(null, st.branch_id, voId, cdoId, name, nextNo, admittedAt, note);
    const clientId = db.prepare("SELECT last_insert_rowid() id").get().id;
    db.prepare("INSERT INTO visit(id,client_id,vo_id,staff_id,type,planned_date,done_at) VALUES (?,?,NULL,?,?,?,?)")
      .run(visitId, clientId, st.id, "admission", admittedAt, new Date().toISOString());
    db.exec("COMMIT");
    clientIdOut = clientId;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  markSeen(body.request_id);
  let location = null;
  if (body.location) {
    // the pin always belongs to the client just created, whatever the client sent
    try { location = insertLocation(st, { ...body.location, owner_type: "client", owner_id: clientIdOut }); }
    catch (e) { location = { error: e && e.message ? e.message : "location not saved" }; }
  }
  send(res, 200, { client: { id: clientIdOut, name, note, admitted_at: admittedAt }, visit: { id: visitId }, location });
});

// The three numbers on top of the Field Map list, for the staff member's scope.
// visits_left and no_pin describe the list on screen; pinned_pct is branch-wide coverage.
route("GET", "/api/stats", (st, req, res) => {
  const mine = st.role === "CDO";
  const scope = mine ? ["cdo_id=?", st.id] : ["branch_id=?", st.branch_id];
  const owners = [
    ...db.prepare(`SELECT id FROM client WHERE ${scope[0]}`).all(scope[1]).map(r => ["client", r.id]),
    ...db.prepare(`SELECT id FROM vo WHERE ${scope[0]}`).all(scope[1]).map(r => ["vo", r.id]),
  ];
  const pinned = owners.filter(([t, id]) => activeLocation(t, id)).length;
  const rows = db.prepare(`SELECT v.done_at,
      (SELECT 1 FROM location l WHERE l.owner_type = CASE WHEN v.client_id IS NULL THEN 'vo' ELSE 'client' END
         AND l.owner_id = COALESCE(v.client_id, v.vo_id) AND l.replaced_by IS NULL AND l.status <> 'rejected' LIMIT 1) AS has_pin
    FROM visit v LEFT JOIN client c ON c.id = v.client_id LEFT JOIN vo o ON o.id = v.vo_id
    WHERE v.planned_date = ?${mine ? " AND (c.cdo_id = ? OR o.cdo_id = ?)" : " AND v.type <> 'collection'"}`)
    .all(...(mine ? [day(), st.id, st.id] : [day()]));
  send(res, 200, {
    visits_left: rows.filter(r => !r.done_at).length,
    no_pin: rows.filter(r => !r.has_pin).length,
    owners: owners.length, pinned,
    pinned_pct: owners.length ? Math.round(pinned / owners.length * 100) : 0,
  });
});

// F13: management view — coverage, gaps (owners with no pin) and weak (overdue)
// areas per branch, plus the pins waiting for review. BM / AM / RM only.
route("GET", "/api/coverage", (st, req, res) => {
  if (!isManager(st)) return fail(res, 403, "forbidden", "Coverage is for BM / AM / RM");
  const branches = db.prepare("SELECT * FROM branch").all().map(b => {
    const owners = [
      ...db.prepare("SELECT id, name FROM client WHERE branch_id=?").all(b.id).map(r => ["client", r.id, r.name]),
      ...db.prepare("SELECT id, name FROM vo WHERE branch_id=?").all(b.id).map(r => ["vo", r.id, r.name]),
    ];
    const points = [], gaps = [];
    owners.forEach(([type, id, name]) => {
      const loc = activeLocation(type, id);
      if (loc) points.push({ lat: loc.lat, lng: loc.lng, status: loc.status, owner_type: type, name });
      else gaps.push({ owner_type: type, name });          // F13 "gaps": never pinned yet
    });
    const overdue = db.prepare(`SELECT cl.name, COALESCE(v.overdue_count,0) n, l.lat, l.lng
        FROM visit v JOIN client cl ON cl.id=v.client_id
        LEFT JOIN location l ON l.owner_type='client' AND l.owner_id=cl.id AND l.replaced_by IS NULL AND l.status<>'rejected'
        WHERE cl.branch_id=? AND v.type='followup' AND v.done_at IS NULL AND COALESCE(v.overdue_count,0)>0`)
      .all(b.id).map(r => ({ name: r.name, count: r.n, lat: r.lat, lng: r.lng }));
    const review = db.prepare(`SELECT COUNT(*) c FROM location l
        WHERE l.replaced_by IS NULL AND l.status='flagged' AND (
          (l.owner_type='client' AND l.owner_id IN (SELECT id FROM client WHERE branch_id=?)) OR
          (l.owner_type='vo' AND l.owner_id IN (SELECT id FROM vo WHERE branch_id=?)))`).get(b.id, b.id).c;
    const pinned = points.length;
    return {
      branch_id: b.id, code: b.code, name: b.name,
      owners: owners.length, pinned,
      pinned_pct: owners.length ? Math.round(pinned / owners.length * 100) : 0,
      overdue_count: overdue.length, overdue, gaps, review_count: review, points,
    };
  });
  send(res, 200, { branches });
});

route("POST", "/api/demo/reset", (st, req, res) => {
  // Demo helper: put the sample data back. Never expose this on a real deployment.
  db.exec("DELETE FROM location; DELETE FROM visit; DELETE FROM client; DELETE FROM vo; DELETE FROM staff; DELETE FROM branch; DELETE FROM request_log;");
  seed();
  send(res, 200, { ok: true });
});

function sendRes(st, res) {
  send(res, 200, { staff: { id: st.id, staff_code: st.staff_code, name: st.name, role: st.role, branch: { code: st.branch_code, name: st.branch_name } } });
}

/* ---------- http server ---------- */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0, parts = [];
    req.on("data", c => {
      size += c.length;
      if (size > MAX_BODY) { reject({ code: 413, errorCode: "too_large", message: "Body too large" }); req.destroy(); return; }
      parts.push(c);
    });
    req.on("end", () => {
      if (!parts.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(parts).toString("utf8"))); } catch { reject({ code: 400, errorCode: "bad_json", message: "Invalid JSON body" }); }
    });
    req.on("error", reject);
  });
}

function serveStatic(req, res) {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  // The Maps key never lives in git: /js/config.js is rendered from the
  // MAPS_KEY environment variable when one is set (the file stays keyless;
  // a key pasted into the file locally still works without the variable).
  if (url === "/js/config.js") {
    return fs.readFile(path.join(CODE_DIR, "js", "config.js"), "utf8", (e, src) => {
      if (e) return fail(res, 404, "not_found", "Not found");
      const key = process.env.MAPS_KEY || "";
      const out = key ? src.replace(/MAPS_KEY:\s*"[^"]*"/, "MAPS_KEY: " + JSON.stringify(key)) : src;
      res.writeHead(200, { "Content-Type": MIME[".js"], "Cache-Control": "no-cache" });
      res.end(out);
    });
  }
  let file = path.normalize(path.join(CODE_DIR, url === "/" ? "index.html" : url));
  if (file !== CODE_DIR && !file.startsWith(CODE_DIR + path.sep)) return fail(res, 403, "forbidden", "Forbidden");
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) file = path.join(file, "index.html");
    fs.readFile(file, (err2, buf) => {
      if (err2) return fail(res, 404, "not_found", "Not found");
      res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" });
      res.end(buf);
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET,POST,OPTIONS" });
    return res.end();
  }
  const url = (req.url || "").split("?")[0];
  if (!url.startsWith("/api/")) return serveStatic(req, res);
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.re.exec(url);
    if (!m) continue;
    try {
      const needsBody = req.method === "POST";
      const body = needsBody ? await readBody(req) : {};
      const staff = auth(req);
      if (!staff && !r.pub) return fail(res, 401, "unauthorized", "Log in first");
      return r.handler(staff, req, res, body, m.groups || {});
    } catch (e) {
      if (e && e.code && e.errorCode) return fail(res, e.code, e.errorCode, e.message);
      console.error(e);
      return fail(res, 500, "server_error", "Server error");
    }
  }
  fail(res, 404, "not_found", "Unknown API path");
});

server.listen(PORT, () => console.log(`BRAC Field Map demo server: http://localhost:${PORT}/  (Ctrl+C to stop)`));
````

## server/selftest.js
````
"use strict";
/* Self-test for the demo server. Start the server first, then run:
       node selftest.js
   It logs in, resets the sample data, exercises every API and business rule
   from 04-system-design.md, and leaves the sample data reset for the demo.
   Exit code 0 = all checks passed. Demo data only. */
const base = process.env.BASE || "http://127.0.0.1:8765";
const HOME = { lat: 24.374, lng: 91.415 };
let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " -> " + JSON.stringify(extra))); }
};
async function call(method, path, token, body) {
  const r = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let j = null;
  try { j = await r.json(); } catch { /* no body */ }
  return { status: r.status, j };
}
const rid = () => crypto.randomUUID();

(async () => {
  /* ---------- auth ---------- */
  console.log("auth");
  let r = await call("POST", "/api/auth/login", null, { staff_code: "00000101", pin: "1234" });
  ok("login CDO", r.status === 200 && !!r.j.token && r.j.staff.role === "CDO" && r.j.staff.branch.code === "0456", r);
  const cdo = r.j.token;
  r = await call("POST", "/api/auth/login", null, { staff_code: "00000101", pin: "9999" });
  ok("wrong PIN rejected", r.status === 401 && r.j.error.code === "invalid_credentials", r);
  r = await call("POST", "/api/auth/login", null, { staff_code: "99999999", pin: "1234" });
  ok("unknown staff code rejected", r.status === 401, r);
  r = await call("POST", "/api/auth/login");
  ok("login accepts a body-less call without a token", r.status !== 500, r);
  r = await call("GET", "/api/me", cdo);
  ok("/api/me returns the staff member", r.status === 200 && r.j.staff.staff_code === "00000101", r);
  r = await call("GET", "/api/me", "not-a-token");
  ok("bad token rejected", r.status === 401, r);
  r = await call("GET", "/api/visits/today");
  ok("no token rejected", r.status === 401, r);
  r = await call("POST", "/api/auth/login", null, { staff_code: "00000201", pin: "1234" });
  ok("login BM", r.status === 200 && r.j.staff.role === "BM", r);
  const bm = r.j.token;
  r = await call("POST", "/api/auth/login", null, { staff_code: "00000102", pin: "1234" });
  const cdo2 = r.j.token;
  ok("login CDO 2", r.status === 200 && r.j.staff.id === 3, r);

  /* ---------- sample data ---------- */
  console.log("sample data");
  r = await call("POST", "/api/demo/reset", cdo);
  ok("demo reset", r.status === 200 && r.j.ok === true, r);

  /* ---------- lists and permissions ---------- */
  console.log("lists");
  r = await call("GET", "/api/visits/today", cdo);
  const cdoList = r.j || [];
  ok("CDO sees 6 visits", r.status === 200 && cdoList.length === 6, cdoList.length);
  ok("CDO sees own clients and VOs", cdoList.some(i => i.client && i.client.name === "Amena Khatun") && cdoList.some(i => i.vo && i.vo.name === "Shapla VO"), cdoList.map(i => (i.client || i.vo).name));
  ok("CDO does not see another CDO's client", !cdoList.some(i => i.client && i.client.name === "Momena Khatun"));
  ok("VO item carries meeting details", (cdoList.find(i => i.vo) || {}).vo?.meeting_members === 12);
  ok("seeded pin rides along", cdoList.some(i => i.location && i.location.status === "unconfirmed"));
  r = await call("GET", "/api/visits/today", bm);
  ok("BM sees the whole branch (7)", r.status === 200 && r.j.length === 7, r.j && r.j.length);
  r = await call("GET", "/api/visits/today", cdo2);
  ok("CDO 2 sees only his own client", r.status === 200 && r.j.length === 1 && r.j[0].client.name === "Momena Khatun", r.j);

  /* ---------- stats ---------- */
  console.log("stats");
  r = await call("GET", "/api/stats", cdo);
  ok("CDO stats", r.status === 200 && r.j.visits_left === 6 && r.j.no_pin === 3 && r.j.owners === 6 && r.j.pinned === 3 && r.j.pinned_pct === 50, r.j);
  r = await call("GET", "/api/stats", bm);
  ok("BM stats (list without collections, branch coverage)", r.status === 200 && r.j.visits_left === 4 && r.j.no_pin === 2 && r.j.owners === 7 && r.j.pinned === 3 && r.j.pinned_pct === 43, r.j);
  r = await call("GET", "/api/stats", cdo2);
  ok("CDO 2 stats", r.status === 200 && r.j.visits_left === 1 && r.j.no_pin === 1 && r.j.pinned_pct === 0, r.j);
  r = await call("GET", "/api/coverage", cdo);
  ok("coverage is for managers only", r.status === 403, r);
  r = await call("GET", "/api/coverage", bm);
  ok("BM coverage", r.status === 200 && typeof r.j.branches[0].pinned_pct === "number" && Array.isArray(r.j.branches[0].points), r.j);

  /* ---------- step 4: management view (F13) ---------- */
  console.log("management");
  r = await call("POST", "/api/auth/login", null, { staff_code: "00000401", pin: "1234" });
  ok("login AM", r.status === 200 && r.j.staff.role === "AM", r);
  const am = r.j && r.j.token;
  r = await call("GET", "/api/coverage", am);
  const br = (r.j && r.j.branches[0]) || {};
  ok("AM coverage: gaps, overdue, review count", r.status === 200 && Array.isArray(br.gaps) && Array.isArray(br.overdue) && typeof br.review_count === "number" && typeof br.owners === "number", r.j);
  ok("gaps = owners with no pin", br.owners === 7 && br.pinned === 3 && br.gaps.length === 4, br);
  ok("overdue rows carry a count and the pin", br.overdue.length === 1 && br.overdue[0].count === 2 && br.overdue[0].lat !== null, br.overdue);
  r = await call("GET", "/api/coverage", cdo2);
  ok("CDO cannot open coverage", r.status === 403, r);
  r = await call("GET", "/api/coverage", "bad");
  ok("coverage needs a token", r.status === 401, r);

  /* ---------- rule 1: accuracy ---------- */
  console.log("rule 1 accuracy");
  const t1 = rid();
  r = await call("POST", "/api/locations", cdo, { id: t1, owner_type: "client", owner_id: 1, lat: HOME.lat + 0.01, lng: HOME.lng, accuracy_m: 10, landmark: "School" });
  ok("good accuracy, no old pin -> unconfirmed", r.status === 200 && r.j.status === "unconfirmed", r);
  r = await call("POST", "/api/locations", cdo, { id: t1, owner_type: "client", owner_id: 1, lat: HOME.lat + 0.01, lng: HOME.lng, accuracy_m: 10 });
  ok("same uuid is idempotent", r.status === 200 && r.j.duplicate === true, r);
  r = await call("POST", "/api/locations", cdo, { id: rid(), owner_type: "client", owner_id: 4, lat: HOME.lat + 0.01, lng: HOME.lng, accuracy_m: 10, request_id: "fixed-request-1" });
  const dupReq = r.status === 200;
  r = await call("POST", "/api/locations", cdo, { id: rid(), owner_type: "client", owner_id: 4, lat: HOME.lat + 0.011, lng: HOME.lng, accuracy_m: 10, request_id: "fixed-request-1" });
  ok("same request_id never saves twice", dupReq && r.j.duplicate === true, r);
  r = await call("POST", "/api/locations", cdo, { id: rid(), owner_type: "client", owner_id: 3, lat: HOME.lat + 30 / 1e4, lng: HOME.lng - 18 / 1e4, accuracy_m: 100 });
  ok("weak accuracy near an existing pin -> approximate", r.status === 200 && r.j.status === "approximate", r);
  r = await call("POST", "/api/locations", cdo, { id: rid(), owner_type: "client", owner_id: 1, lat: 999, lng: 0, accuracy_m: 10 });
  ok("bad coordinates -> 400", r.status === 400 && r.j.error.code === "invalid_location", r);
  r = await call("POST", "/api/locations", cdo, { owner_type: "client", owner_id: 5, lat: HOME.lat, lng: HOME.lng, accuracy_m: 10 });
  ok("CDO cannot pin another CDO's client", r.status === 403 && r.j.error.code === "forbidden", r);
  r = await call("POST", "/api/locations", bm, { id: rid(), owner_type: "client", owner_id: 5, lat: HOME.lat + 0.005, lng: HOME.lng, accuracy_m: 10 });
  ok("BM may pin any client in the branch", r.status === 200 && r.j.status === "unconfirmed", r);

  /* ---------- rule 3: moved pin, accept and redo ---------- */
  console.log("rule 3 review");
  const t2 = rid();
  r = await call("POST", "/api/locations", cdo, { id: t2, owner_type: "client", owner_id: 1, lat: HOME.lat + 0.02, lng: HOME.lng, accuracy_m: 10 });
  ok("pin moved > 50 m -> flagged", r.status === 200 && r.j.status === "flagged", r);
  r = await call("GET", "/api/visits/today", cdo);
  const c1 = (r.j.find(i => i.client && i.client.id === 1) || {}).location;
  ok("new pin is active and keeps the old one", c1 && c1.id === t2 && c1.status === "flagged" && c1.prev_id === t1, c1);
  r = await call("GET", "/api/reviews", cdo);
  ok("CDO cannot open the review list", r.status === 403, r);
  r = await call("GET", "/api/reviews", bm);
  const rev = r.j || [];
  const revT2 = rev.find(x => x.location.id === t2);
  ok("BM sees flagged pins with the old pin", r.status === 200 && !!revT2 && revT2.old && revT2.old.id === t1 && revT2.client.name === "Rahima Begum", rev.map(x => x.location.id));
  const t5id = rid();
  r = await call("POST", "/api/locations", cdo, { id: t5id, owner_type: "client", owner_id: 3, lat: HOME.lat + 30 / 1e4 + 0.01, lng: HOME.lng - 18 / 1e4, accuracy_m: 10 });
  ok("a second move is flagged too", r.status === 200 && r.j.status === "flagged", r);
  r = await call("GET", "/api/reviews", bm);
  const rev2 = r.j || [];
  ok("only flagged pins reach the review list", rev2.length === 2 && rev2.every(x => x.location.status === "flagged"), rev2.map(x => x.location.status));
  const t5 = rev2.find(x => x.location.id === t5id);
  ok("the moved pin carries its old pin", !!t5 && !!t5.old && t5.client.name === "Salma Akter", rev2.map(x => x.location.id));
  r = await call("POST", "/api/locations/" + t5.location.id + "/review", cdo, { accept: true });
  ok("CDO cannot review", r.status === 403, r);
  r = await call("POST", "/api/locations/" + t5.location.id + "/review", bm, { accept: true, request_id: "rev-1" });
  ok("BM accepts the new pin", r.status === 200 && r.j.status === "confirmed", r);
  r = await call("POST", "/api/locations/" + t5.location.id + "/review", bm, { accept: true, request_id: "rev-1" });
  ok("review is idempotent by request_id", r.j.duplicate === true, r);
  r = await call("POST", "/api/locations/" + t2 + "/review", bm, { accept: false });
  ok("BM redo reverts to the old pin", r.status === 200 && r.j.status === "reverted", r);
  r = await call("GET", "/api/visits/today", cdo);
  const c1b = (r.j.find(i => i.client && i.client.id === 1) || {}).location;
  ok("old pin active again and redo requested", c1b && c1b.id === t1 && c1b.redo_requested === 1, c1b);
  r = await call("GET", "/api/reviews", bm);
  ok("reverted pin leaves the review list", !(r.j || []).some(x => x.location.id === t2), r.j && r.j.map(x => x.location.id));
  r = await call("POST", "/api/locations/" + t1 + "/review", bm, { accept: true });
  ok("reviewing a pin that is not flagged -> 409", r.status === 409 && r.j.error.code === "not_flagged", r);
  r = await call("POST", "/api/locations/no-such-pin/review", bm, { accept: true });
  ok("unknown pin -> 404", r.status === 404, r);

  /* ---------- rule 2: confirmation by a later visit ---------- */
  console.log("rule 2 confirm");
  r = await call("POST", "/api/visits/2/done", cdo, { done_at: new Date().toISOString(), lat: c1b.lat, lng: c1b.lng, request_id: "vis-1" });
  ok("visit done", r.status === 200 && !!r.j.visit.done_at, r);
  r = await call("GET", "/api/visits/today", cdo);
  const c1c = (r.j.find(i => i.client && i.client.id === 1) || {}).location;
  ok("same-day visit does not confirm the pin", c1c.status === "unconfirmed", c1c);
  const seed2 = { lat: HOME.lat + 3 / 1e4, lng: HOME.lng - 2 / 1e4 };
  r = await call("POST", "/api/visits/3/done", cdo, { done_at: new Date().toISOString(), lat: seed2.lat, lng: seed2.lng, request_id: "vis-2" });
  ok("later-day visit within 50 m confirms", r.status === 200, r);
  r = await call("GET", "/api/visits/today", cdo);
  const c2 = (r.j.find(i => i.client && i.client.id === 2) || {}).location;
  ok("pin confirmed by the visit", c2 && c2.status === "confirmed", c2);
  r = await call("POST", "/api/visits/3/done", cdo, { request_id: "vis-2" });
  ok("visit save is idempotent by request_id", r.j.duplicate === true, r);
  r = await call("POST", "/api/visits/7/done", cdo, { request_id: "vis-3" });
  ok("CDO cannot finish another CDO's visit", r.status === 403, r);
  r = await call("POST", "/api/visits/999/done", cdo, { request_id: "vis-4" });
  ok("unknown visit -> 404", r.status === 404, r);
  r = await call("POST", "/api/visits/4/done", cdo, { request_id: "vis-5" });
  ok("visit without GPS still saves (N4)", r.status === 200 && !!r.j.visit.done_at, r);

  /* ---------- admissions ---------- */
  console.log("admissions");
  const t6 = rid();
  r = await call("POST", "/api/admissions", cdo, {
    request_id: "adm-1",
    client: { name: "Rohima Khatun", vo_id: 1 },
    location: { id: t6, lat: HOME.lat + 0.004, lng: HOME.lng + 0.004, accuracy_m: 10, landmark: "Bazar" },
  });
  ok("admit with a one-tap pin", r.status === 200 && r.j.client.id > 0 && r.j.location && r.j.location.status === "unconfirmed", r);
  r = await call("POST", "/api/admissions", cdo, { request_id: "adm-1", client: { name: "Rohima Khatun" } });
  ok("admission idempotent by request_id", r.status === 200 && r.j.duplicate === true, r);
  r = await call("GET", "/api/visits/today", cdo);
  const rohima = r.j.find(i => i.client && i.client.name === "Rohima Khatun");
  ok("the new client appears with the pin attached", !!rohima && rohima.location && rohima.location.id === t6 && rohima.client.vo_id === 1, rohima);
  r = await call("POST", "/api/admissions", cdo, { request_id: "adm-2", client: { name: "Jorina Khatun" } });
  ok("admit without a pin never blocks (N4)", r.status === 200 && r.j.location === null && r.j.client.id > 0, r);
  r = await call("POST", "/api/admissions", cdo, { request_id: "adm-3", client: { name: "X" } });
  ok("name required", r.status === 400 && r.j.error.code === "invalid_client", r);
  r = await call("POST", "/api/admissions", cdo2, { request_id: "adm-4", client: { name: "Sneaky Client", vo_id: 1 } });
  ok("cannot admit into another CDO's VO", r.status === 403, r);

  /* ---------- static files and odds ---------- */
  console.log("static");
  r = await call("GET", "/");
  ok("app is served", r.status === 200, r.status);
  r = await fetch(base + "/js/store.js");
  ok("js is served", r.status === 200, r.status);
  r = await fetch(base + "/sw.js");
  ok("service worker is served", r.status === 200 && (await r.text()).includes("fieldmap-shell"), r.status);
  r = await fetch(base + "/%2e%2e/server/fieldmap.db");
  ok("no path traversal", r.status === 403 || r.status === 404, r.status);
  r = await call("GET", "/api/nope", cdo);
  ok("unknown api path -> 404", r.status === 404, r);

  /* ---------- leave the demo clean ---------- */
  r = await call("POST", "/api/demo/reset", cdo);
  r = await call("GET", "/api/stats", cdo);
  ok("reset leaves the sample day ready", r.status === 200 && r.j.visits_left === 6 && r.j.pinned === 3, r.j);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => {
  console.error("Could not run: " + e.message);
  console.error("Is the server running?  node server/index.js");
  process.exit(2);
});
````

## server/package.json
````
{
  "name": "brac-field-map-server",
  "private": true,
  "version": "0.2.0",
  "description": "Demo server for BRAC Field Map: static app + REST API. No dependencies, Node 24+.",
  "scripts": {
    "start": "node index.js"
  },
  "engines": { "node": ">=24" }
}
````

## render.yaml
````
# Render blueprint: the BRAC Field Map demo (static app + REST API in one service).
# node server/index.js serves ../code and /api on the same port (PORT comes from Render).
services:
  - type: web
    name: brac-field-map
    runtime: node
    plan: free
    buildCommand: echo no build step needed
    startCommand: node server/index.js
    healthCheckPath: /
    envVars:
      - key: NODE_VERSION
        value: "24"
      # keeps the demo login secret per-environment; the app itself never sees it
      - key: FIELDMAP_SECRET
        generateValue: true
````

## .gitignore
````
# Demo database — always reseeded from server/index.js when missing
server/*.db
server/*.db-shm
server/*.db-wal
node_modules/
*.log
.DS_Store
Thumbs.db
````
