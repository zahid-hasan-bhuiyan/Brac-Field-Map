# 02. Requirements
Status: Done = in code/, Partial, To do.

## Functional
| ID | Requirement | Source | Status |
|---|---|---|---|
| F1 | Web view copying the existing dashboard for each role | Owner | Done (one phone at a time behind CDO App (BMFPO) / BM App (BMSM) tabs; top bar = those two + DCS Web (AM/RM) + Reset sample data on the owner's decision; icons/illustration approximated) |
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
