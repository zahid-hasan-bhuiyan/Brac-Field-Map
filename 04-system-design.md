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
