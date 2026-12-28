# BRAC Field Map: AI / developer handoff

## Prompt to give an AI
> You are a senior full-stack developer and system analyst. Read every document in this package (or FULL-CONTEXT.md) and look at assets/dashboard-reference.png. Continue the BRAC Field Map project from the code in code/. First reply with your understanding and a plan for the next step, then build one step at a time (05-roadmap). Do not break working flows. Ask only about items in 06 "Open questions" that block you; otherwise state your assumption and continue.

## Reading order
01 context, 02 requirements, 03 UI spec, 04 system design, 05 roadmap and tests, 06 decisions/risks/questions, 07 current code, 08 references.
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
| F1 | Web view copying the existing dashboard for each role | Owner | Partial (CDO, BM; no BAO; icons approximate) |
| F2 | "Field Map" tile on CDO and BM dashboard | Owner | Done |
| F3 | Real Google map with client and VO pins and my location | Owner | Partial (code ready, not tested with a real key; sketch without key) |
| F4 | Save a client's location with one tap at the house | Proposed (from Owner's auto-pin) | Done |
| F5 | On new admission by CDO/BM the location is pinned for that user | Owner | Done (admission screen, one tap pins it; "pin later" never blocks) |
| F6 | Prompt to save location when a collection/visit is saved and no pin exists | Proposed | Done (simulated button) |
| F7 | Location visible from the client profile | Owner | Done |
| F8 | Navigate to client (opens Google Maps) | Proposed | Done |
| F9 | Pin VO meeting places | Owner | Done (VO profile with meeting day/time, members, pin and Navigate) |
| F10 | Wrong pin correction; moved pins reviewed by BM | Proposed | Done (flag + Accept + Redo keeps old pin, decisions sync through the server) |
| F11 | Today's visit list in a sensible order | Proposed | Done (rule 5: VO meetings by time, then overdue, then nearest-neighbour from the current position) |
| F12 | Better daily route for BM | Owner | Done ("Today's route" card: ordered stops, distance, time estimate, one multi-stop Google Maps link) |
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
2. Field Map: map (260px), stats (visits left, no pin, branch pinned %), BM-only review cards, visit cards (number, name, type, note, pin status, distance).
3. Client: map, name, status, landmark; Navigate, Save location here / Pin is wrong, Collection saved / Visit done.
4. Capture bottom sheet: GPS accuracy, landmark chips (Mosque, School, Pond, Bazar), Save location, Skip.
5. Admission step and VO profile: built (Step 2).
6. Login (Step 3): staff code + PIN, demo values prefilled, inline "Wrong staff code or PIN" error; loading spinner while the list downloads; "Cannot reach the server" screen with `node server/index.js` hint and Try again; offline banner on the list ("Offline — saved on this phone, will sync automatically") that disappears with a "Synced" toast; Log out button on the list.
7. Route card (Step 4, on the Field Map list): "Today's route — N stops · X km · about Y min" with one "Open in Google Maps" multi-stop link.
8. Coverage screen (Step 4, BM only): branch %, have-a-pin, overdue counts, "pins waiting for review", weak (overdue) areas and gaps (no pin yet) lists.
9. DCS Web (AM/RM) (Step 4, top pill): wide panel — login (`00000401` / `1234`), four stat cards, layer chips (Pinned points / Overdue / No-pin gaps), map with pink pinned and red overdue markers, all-branches table, overdue and gap lists, Refresh and Log out. To do: AM/RM web dashboard extras from Step 5 polish.

## Known UI gaps
Illustration and icons are simpler than the original; hand-heart icon, bell badges, BAO app and extra top pills are missing. Ask the owner for original assets.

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
Implemented in Step 3: today's list is cached in localStorage per phone (`fieldmap-v2:rows:<role>`). Every write goes into a FIFO queue (`fieldmap-v2:queue:<role>`) with a client-made request_id and replays in order; the queue only drains when it is empty at the start of a flush, so nothing is sent twice. The list shows an offline banner while the queue has work or the server is unreachable, and a "Synced" toast when it drains. Server wins on conflicts except newer captures. Map tiles cannot be relied on offline; the list still works.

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
- Top pills switch the view: "All Apps" (both phones), "CDO App", "BM App", "DCS Web (AM/RM)" (the management panel).
- Two phones = the CDO and BM panels side by side (each has its own login session, token, row cache and offline queue in localStorage under `fieldmap-v2:*:<role>`).
- Optional: paste a key in `code/js/config.js` (`CONFIG.MAPS_KEY`) for real Google Maps; without it the sketch map is used. `CONFIG.DEMO_GPS: true` fakes the GPS for the demo and must be `false` in production.
- The app no longer runs as a pure static folder: without the server it shows "Cannot reach the server" with the run hint. (A static host can still be used for the files, but the API must be pointed at with `CONFIG.API`.)

## Deploy (git + Render)
- Repo: `https://github.com/zahid-hasan-bhuiyan/Brac-Field-Map` (branch `main`; `.gitignore` keeps `server/*.db` out; secrets never committed).
- **Live demo: https://brac-field-map.onrender.com** — Render service `Brac-Field-Map` (`srv-dcp1urcs728c73apon80`), Node runtime, free plan, Singapore, auto-deploy on every push to `main`.
  Render settings: build command `echo no build step needed`, start command `node server/index.js`, health check `/`, env `NODE_VERSION=24` and `FIELDMAP_SECRET` (generated, Render-side only).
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
- Google Fonts and map tiles need network; without a Maps key the sketch map is used.
- Sample seed puts Amena about 39 m from the demo position so the confirm rule is visible in a demo; other pins stay 150-400 m away so the "pin moved" flow can be shown.
- BM's visit list intentionally hides "Collection" rows (CDO's job); BM still sees branch stats and every flagged pin. Confirm with the owner.
- Hosting for the demo: any machine with Node 24 (the demo laptop is fine). For a wider pilot the server needs HTTPS + a real host; Netlify Drop only hosts the static files and is no longer a full-app path.
- Route optimisation with real road data (Compute Routes) and a real Maps key are Step 5 polish; the current route is a straight-line estimate.
# 08. References (checked while planning; verify again before the proposal)
- Maps Demo Key: https://developers.google.com/maps/demo-key and https://mapsplatform.google.com/maps-demo-key/ (personal Google account, no card, daily limits, prototyping only)
- Pricing categories: https://developers.google.com/maps/billing-and-pricing/pricing-categories (Essentials SKUs have 10,000 free calls a month)
- Bangladesh Personal Data Protection Act 2026 (employer-focused summary): https://www.legal500.com/intelligence/bangladesh/privacy/what-bangladeshs-personal-data-protection-act-2026-means-for-employers
- BRAC mapping of its own presence (older project): https://innovation.brac.net/blog/?p=795

# 09. Source code

## code/index.html
````
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BRAC Field Map</title>
<link rel="icon" href="data:,">
<link href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/app.css"></head><body>
<nav class="top roles"><button data-view="ALL">All Apps</button><button data-view="CDO">CDO App</button><button data-view="BM">BM App</button><button data-view="WEB">DCS Web (AM/RM)</button></nav>
<main class="stage"><div id="CDO"></div><div id="BM"></div><div id="WEB" hidden></div></main>
<script src="js/config.js"></script><script src="js/store.js"></script><script src="js/map.js"></script><script src="js/phone.js"></script><script src="js/web.js"></script><script src="js/main.js"></script>
</body></html>
````

## code/css/app.css
````
*{box-sizing:border-box;margin:0}
body{background:#1f1b1f;color:#1d1b1e;font:14px/1.45 "Roboto Slab",serif}
[hidden]{display:none!important}
.top{display:flex;gap:8px;justify-content:center;padding:12px;flex-wrap:wrap}
.top button{border:1px solid #e91e78;background:#fff;color:#e91e78;border-radius:20px;padding:5px 14px;font:inherit;cursor:pointer}
.top .on{background:#e91e78;color:#fff}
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
.tiles{display:grid;grid-template-columns:repeat(2,70px);gap:14px 8px;justify-content:center;margin:28px 0}
.tile{border:0;background:none;font:12px "Roboto Slab",serif;cursor:pointer;position:relative}
.tile i{display:grid;place-items:center;width:56px;height:56px;margin:0 auto 6px;background:#f0ecec;border:1px solid #cfc8c9;border-radius:6px}
.tile .ic{width:30px;height:30px}
.badge{position:absolute;top:-6px;right:0;background:#d5122b;color:#fff;border-radius:9px;font-size:9px;padding:1px 5px}
.map{height:260px;background:#e8efe6}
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
@media(max-width:600px){body{background:#fbfafa}.top,.label,.status,.nav{display:none}.top.roles{display:flex}.stage{padding:0}.phone{width:100vw;height:calc(100dvh - 54px);border:0;border-radius:0}#WEB{border-radius:0;border:0;min-height:calc(100dvh - 54px)}.wstats{grid-template-columns:repeat(2,1fr)}}
````

## code/js/config.js
````
// MAPS_KEY: paste a Maps Demo Key here (never commit a real key).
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
const MapView = (() => {
  const ready = new Promise(ok => {
    if (!CONFIG.MAPS_KEY) return;
    window.__gm = ok;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${CONFIG.MAPS_KEY}&libraries=marker&loading=async&callback=__gm`;
    document.head.append(s);
  });
  return function () {
    const el = document.createElement("div"); el.className = "map";
    let map, marks = [], rows = [];
    const draw = () => {
      const c = Store.me || Store.HOME, G = google.maps.marker;
      if (!map) map = new google.maps.Map(el, { center: c, zoom: 15, mapId: "DEMO_MAP_ID", disableDefaultUI: true, zoomControl: true, mapTypeControl: true });
      marks.forEach(m => m.map = null);
      marks = rows.map((r, i) => r.pin && new G.AdvancedMarkerElement({ map, position: r.pin, title: r.name,
        content: new G.PinElement({ glyphText: String(i + 1), background: r.tone || "#e91e78", borderColor: "#fff", glyphColor: "#fff" }) })).filter(Boolean);
      if (Store.me) { const d = document.createElement("div"); d.style.cssText = "width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff"; marks.push(new G.AdvancedMarkerElement({ map, position: Store.me, content: d })); }
    };
    return { el, update(list) {
      rows = list;
      if (window.google?.maps?.marker) return draw();
      const c = Store.me || Store.HOME;
      el.innerHTML = `<svg viewBox="0 0 300 200" width="100%" height="100%"><path d="M0 150 Q90 90 150 110T300 40M60 0L110 200" fill="none" stroke="#fff" stroke-width="10"/><circle cx="150" cy="100" r="7" fill="#1a73e8"/>${list.map((r, i) => r.pin ? `<g transform="translate(${150 + (r.pin.lng - c.lng) * 30000},${100 - (r.pin.lat - c.lat) * 30000})"><circle r="12" fill="${r.tone || "#e91e78"}"/><text y="4" text-anchor="middle" fill="#fff" font-size="12">${i + 1}</text></g>` : "").join("")}<text x="6" y="194" font-size="10">Sketch view: add Maps key</text></svg>`;
      if (CONFIG.MAPS_KEY) ready.then(() => { el.innerHTML = ""; map = null; draw(); });
    } };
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
  people: "M9 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6M3 20q0-6 6-6t6 6M16 6a3 3 0 0 1 0 6M18 15q3 1 3 5"
};
const USERS = { CDO: ["BMFPO Test", "00000101 - Test CDO", "CDO App (BMFPO)", "2 new"], BM: ["BMSM Test", "00000201 - Test BM", "BM App (BMSM)", "1 new"] };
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
  let screen = "home", id = null, sheet = false, mark = "";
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

  const home = () => {
    const st = S.staff;
    const who = st ? `${esc(st.staff_code)} - ${esc(st.name)}` : USERS[role][1];
    const br = st && st.branch ? `${esc(st.branch.code)} - ${esc(st.branch.name)}` : "0456 - Habigonj Sadar";
    return `<div class="center pad">${svg(ICON.people).replace('class="ic"', 'class="ic" style="width:72px;height:72px"')}<p>${who}<br>${br}</p>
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
    const routeCard = rt ? `<div class="route"><span><b>Today's route</b><small>${rt.stops.length} stops · ${rt.km} km · about ${rt.min} min${rt.noPin ? ` · ${rt.noPin} without a pin` : ""}</small></span><a class="btn pri" href="${rt.href}" target="_blank" rel="noopener">Open in Google Maps</a></div>` : "";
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
    ${p ? `<a class="btn pri" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=two-wheeler">Navigate</a>` : ""}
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
      ? `<h1>${USERS[role][0]}</h1><span class="hico">${svg(ICON.people)}</span>${svg(ICON.pulse)}<span class="bell">${svg(ICON.bell)}<i>${role === "CDO" ? 2 : 1}</i></span><b style="color:#e91e78">⋮</b>`
      : `<button data-a="back" aria-label="Back">‹</button><h1>${screen === "list" ? "Field Map" : screen === "admit" ? "New admission" : screen === "coverage" ? "Coverage" : screen === "client" && S.find(id)?.type === "VO meeting" ? "VO Profile" : "Client"}</h1>`;
    const top = body.scrollTop;
    const typed = document.activeElement?.id === "admitName" ? document.activeElement.selectionStart : null;
    let html;
    if (S.status === "login") html = loginScreen();
    else if (S.status === "loading") html = loadingScreen();
    else if (S.status === "error") html = errorScreen();
    else html = (screen === "home" ? home() : screen === "list" ? list() : screen === "admit" ? admitScreen() : screen === "coverage" ? coverageScreen() : client()) + (sheet ? capture() : "");
    body.innerHTML = html;
    body.scrollTop = top;
    if (typed !== null) { const i = body.querySelector("#admitName"); if (i) { i.focus(); i.setSelectionRange(typed, typed); } }
    const slot = body.querySelector(".slot");
    if (slot) { slot.replaceWith(map.el); map.update(screen === "list" ? S.visits() : [S.find(id)].filter(Boolean)); }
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
    if (a === "back") {
      if (sheet) { sheet = false; photo = ""; }
      else if (screen === "admit" || screen === "coverage") screen = "list";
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
}
````

## code/js/main.js
````
const phones = ["CDO", "BM"].map(role => { const el = document.getElementById(role); PhoneApp(el, role); return el; });
const webEl = document.getElementById("WEB");
if (webEl) WebApp(webEl);                          // DCS Web (AM/RM) management view
const buttons = document.querySelectorAll("[data-view]");
function view(v) {
  phones.forEach(p => p.hidden = v !== "ALL" && p.id !== v);
  if (webEl) webEl.hidden = v !== "WEB";
  buttons.forEach(b => b.classList.toggle("on", b.dataset.view === v));
}
buttons.forEach(b => b.onclick = () => view(b.dataset.view));
view(innerWidth > 800 ? "ALL" : "CDO");
// Real GPS when the browser allows it. A demo position is used only when
// CONFIG.DEMO_GPS is on, so production never saves a fake location.
const demoGps = () => { if (CONFIG.DEMO_GPS && !Store.me) Store.locate({ ...Store.HOME, acc: 12, demo: true }); };
navigator.geolocation?.watchPosition(p => Store.locate({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }), demoGps, { enableHighAccuracy: true });
setTimeout(demoGps, 2500);
````
