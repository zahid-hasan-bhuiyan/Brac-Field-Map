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
