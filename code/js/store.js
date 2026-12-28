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
