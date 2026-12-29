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

Deliberately not in the demo yet: Field Map inside the BAO / CO apps (their shells were removed from the top bar on the owner's decision, 2026-12-29; the scope is open question 2), real DCS integration (unknown APIs, open question), AM/RM web extras beyond coverage, original icons and illustration from the DCS app. (The live demo already renders real Google Maps; the key is kept server-side as an environment variable.)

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


