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
