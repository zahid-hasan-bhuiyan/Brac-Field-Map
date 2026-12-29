# 03. UI spec (reference: assets/dashboard-reference.png)

## Reference screenshot, described
Dark page. Top left pills: "Dabi All Apps" (active), "CDO App", "BM App", "BAO App", "CO App". Top right pills: "DCS Web (AM/RM)", "ERP (web)", "Fingerprint device: Connected", "Reset biometric", "Reset sample data" (filled pink). Three phones side by side:
1. "CDO App (BMFPO)" with "2 new" pill; title "BMFPO Test"; bell badge 2; "00000101 - Test CDO".
2. "BM App (BMSM)" with "1 new"; title "BMSM Test"; bell badge 1; "00000201 - Test BM".
3. "BAO App"; title "BMSM Test"; "00000301 - Test BAO"; only a DCS tile; footer: "BMSM Test Version 2.2.1 / A Product for BRAC Microfinance. / Powered by SyncBridge © Q-Soft 2015,2016. / All Rights Reserved."

Our build (owner decision, 2026-12-29, revised the same day): the top bar keeps four buttons — two role tabs "CDO App (BMFPO)" and "BM App (BMSM)" (one phone on screen at a time, the tab switches its role; this is also the way back from the DCS Web panel), "DCS Web (AM/RM)" and "Reset sample data" (filled pink). "Dabi All Apps", the BAO / CO role pills, "ERP (web)", the Fingerprint status pill and "Reset biometric" were removed, and the decorative BAO / CO phone shells with them (Field Map scope for BAO / CO stays open question 2 in 06). Both phone sessions stay alive in the background, so the 10 s poll keeps them in sync while you switch tabs.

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
7. Route card (Step 4, on the Field Map list): "Today's route — N stops · X km · about Y min" with a "Start route" button that opens the in-app Navigate screen (road-following line, see screen 2).
8. Coverage screen (Step 4, BM only): branch %, have-a-pin, overdue counts, "pins waiting for review", weak (overdue) areas and gaps (no pin yet) lists.
9. DCS Web (AM/RM) (Step 4, top pill): wide panel — login (`00000401` / `1234`), four stat cards, layer chips (Pinned points / Overdue / No-pin gaps), map with purple VO, pink client and red overdue markers, all-branches table, overdue and gap lists, Refresh and Log out. To do: AM/RM web dashboard extras from Step 5 polish.

## Known UI gaps
Done in this build: the simplified top bar (CDO App (BMFPO) / BM App (BMSM) tabs + DCS Web (AM/RM) + Reset sample data — owner decision, see above), the three-seated-people illustration and the hand-heart header icon (approximated in SVG). Still open: the original icons and illustration from the DCS app — ask the owner for the assets (06 open question 6).

## Behaviour
Desktop: CDO and BM phones side by side. Under 600px: one full-screen app with role pills. Every action gives visible feedback; add toasts, empty, loading and error states.
