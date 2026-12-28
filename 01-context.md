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
