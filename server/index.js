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
