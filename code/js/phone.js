const svg = d => `<svg class="ic" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const ICON = {
  taka: "M9 4q3 0 3 3v10q0 3 3 3 4 0 4-6l-3 1M6 10h10",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3 12h18M12 3q-6 9 0 18M12 3q6 9 0 18",
  doc: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  pulse: "M20 8c0-6-8-5-8 0 0-5-8-6-8 0 0 5 8 11 8 11s8-6 8-11M5 11h4l2-3 2 6 2-3h4",
  pin: "M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 7a2 2 0 1 0 0 4a2 2 0 0 0 0-4",
  bell: "M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  people: "M9 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6M3 20q0-6 6-6t6 6M16 6a3 3 0 0 1 0 6M18 15q3 1 3 5",
  hand: "M12 9.2c-1.1-1.2-4.2-2.4-4.2-4.5 0-2.4 3.1-3.1 4.2-.9 1.1-2.2 4.2-1.5 4.2.9 0 2.1-3.1 3.3-4.2 4.5zM4.5 14.6q0-2.6 2.6-2.6h3.1l2.4 1.8h3.4q3 0 3 3v1.6q0 3-3 3h-9q-3 0-3-3z"
};
// Approximation of the DCS illustration (three seated people, the middle one
// raising a hand). The original artwork is an owner asset (06 open question 6).
const ILLU = `<svg class="ill" viewBox="0 0 140 86" aria-hidden="true">
<rect x="31" y="34" width="8" height="22" rx="3" fill="#f2cfa8"/><path d="M14 84q0-30 21-30t21 30z" fill="#4c4c59"/><circle cx="35" cy="26" r="11" fill="#f2cfa8"/><path d="M35 56l5 7-5 13-5-13z" fill="#3f6fa8"/>
<rect x="110" y="38" width="8" height="20" rx="3" fill="#f6c93f"/><path d="M90 84q0-28 21-28t21 28z" fill="#4c4c59"/><circle cx="114" cy="30" r="11" fill="#f6c93f"/><path d="M114 58l5 7-5 13-5-13z" fill="#3f6fa8"/>
<rect x="66" y="30" width="8" height="20" rx="3" fill="#f6c93f"/><path d="M48 84q0-36 22-36t22 36z" fill="#5d5d6b"/><circle cx="70" cy="22" r="12" fill="#f6c93f"/><path d="M70 50l6 8-6 15-6-15z" fill="#9a9aa6"/>
<path d="M89 60q10-16 8-34" stroke="#5d5d6b" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="97" cy="20" r="7.5" fill="#f6c93f"/>
</svg>`;
const USERS = { CDO: ["BMFPO Test", "00000101 - Test CDO", "CDO App (BMFPO)", "2 new"], BM: ["BMSM Test", "00000201 - Test BM", "BM App (BMSM)", "1 new"] };
// BAO and CO are decorative phones copied from the reference screenshot; the
// scope of Field Map for them is still an open question (06, question 2).
const STATIC = {
  BAO: { label: "BAO App", title: "BMSM Test", who: "00000301 - Test BAO", tiles: [["globe", "DCS"]],
    footer: `<b>BMSM Test Version 2.2.1</b><br>A Product for BRAC Microfinance.<br>Powered by SyncBridge &copy; Q-Soft 2015,2016.<br>All Rights Reserved.` },
  CO: { label: "CO App", title: "BMFPO Test", who: "00000501 - Test CO",
    tiles: [["taka", "Collection"], ["globe", "DCS"], ["doc", "E-Approval"], ["pulse", "Field Pulse"]] },
};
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
  let screen = "home", id = null, sheet = false, mark = "", navTarget = null, navRoad = null;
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

  // In-app direction: compass bearing and a bike estimate (~350 m/min) so the
  // navigate screen can guide without leaving the app. The external Google
  // Maps link stays as the turn-by-turn fallback.
  const bearing = (a, b) => {
    const dLng = (b.lng - a.lng) * Math.PI / 180, lat1 = a.lat * Math.PI / 180, lat2 = b.lat * Math.PI / 180;
    const y = Math.sin(dLng) * Math.cos(lat2), x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    const deg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(deg / 45) % 8];
  };
  const eta = m => Math.max(1, Math.round(m / 350));       // ~21 km/h by bike
  const dirHref = (from, to) => `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=two-wheeler`;

  // The path drawn on the map while the navigate screen is open.
  const navPath = () => {
    if (screen !== "navigate") return null;
    const from = S.me || S.HOME;
    const dests = navTarget ? [S.find(navTarget)?.pin].filter(Boolean)
      : S.visits().filter(r => !r.done && r.pin).map(r => r.pin);
    return dests.length ? [from, ...dests] : null;
  };

  // Road geometry: OSRM (OpenStreetMap) returns the route along real roads —
  // free, no key, no billing. Offline or unreachable -> the straight line.
  const roadKey = pts => pts.map(p => p.lat.toFixed(5) + "," + p.lng.toFixed(5)).join(";");
  const navRoutePts = () => {
    if (screen !== "navigate") return null;
    const straight = navPath();
    if (navRoad && straight && navRoad.key === roadKey(straight)) return navRoad.pts;
    return straight;
  };
  const isRoad = () => !!(navRoad && navRoad.src === "road" && navPath() && navRoad.key === roadKey(navPath()));
  const kmText = m => (m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1) + " km");
  async function loadRoadRoute() {
    const straight = navPath();
    if (!straight || straight.length < 2) { navRoad = null; return; }
    const key = roadKey(straight);
    if (navRoad && navRoad.key === key) return;             // already have this route
    navRoad = { key, pts: straight, src: "line", loading: true };
    render();
    try {
      const coords = straight.map(p => p.lng + "," + p.lat).join(";");
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`);
      const j = await res.json();
      const rt = j.code === "Ok" && j.routes && j.routes[0];
      if (!rt) throw new Error("no route");
      navRoad = { key, src: "road", m: Math.round(rt.distance), min: Math.max(1, Math.round(rt.duration / 60)),
        pts: rt.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })), loading: false };
    } catch (e) {
      navRoad = { key, pts: straight, src: "line", loading: false };   // straight line, noted on screen
    }
    render();
  }

  function navigateScreen() {
    const from = S.me || S.HOME;
    const road = isRoad();
    const roadNote = navRoad && navRoad.loading ? "Finding the route along roads…"
      : road ? "route along roads (OpenStreetMap)"
      : navigator.onLine ? "road route not available — straight line" : "offline — straight line";
    if (navTarget) {                            // one stop
      const r = S.find(navTarget), p = r && r.pin;
      if (!r || !p) return `<div class="pad"><p class="dim">This stop has no pin yet — save a location first.</p><button class="btn" data-a="back">Back</button></div>`;
      const m = S.meters(from, p);
      const dist = road ? kmText(navRoad.m) + " by road" : m + " m in a straight line";
      const min = road ? navRoad.min : eta(m);
      const pts = road ? navRoad.pts : [from, p];
      const dir = pts.length > 1 ? bearing(pts[0], pts[1]) : bearing(from, p);
      return `<div class="slot"></div><div class="pad"><h2>${esc(r.name)}</h2><small>${esc(r.type)} · ${esc(r.note)}</small>
      <div class="navbox"><b>Head ${dir}</b><small>${dist} · about ${min} min</small><small>${roadNote}</small></div>
      <p>${p.landmark ? "Near " + esc(p.landmark) : ""}<br><em class="tag">${esc(p.status)}</em></p>
      <a class="btn pri" target="_blank" rel="noopener" href="${dirHref(from, p)}">Open in Google Maps</a>
      <button class="btn" data-a="back">Back</button></div>`;
    }
    const rt = routeInfo();                      // the whole day
    if (!rt) return `<div class="pad"><p class="dim">Not enough pinned stops for a route.</p><button class="btn" data-a="back">Back</button></div>`;
    let cur = from;
    const legs = rt.stops.map((r, i) => {
      const d = S.meters(cur, r.pin), dir = bearing(cur, r.pin);
      cur = r.pin;
      return `<div class="mini"><span>${i + 1}. ${esc(r.name)}</span><small>${dir} · ${d} m</small></div>`;
    }).join("");
    const total = road ? `${kmText(navRoad.m)} by road · about ${navRoad.min} min` : `${rt.km} km · about ${rt.min} min (straight line)`;
    const first = road && navRoad.pts.length > 1 ? bearing(navRoad.pts[0], navRoad.pts[1]) : bearing(from, rt.stops[0].pin);
    return `<div class="slot"></div><div class="pad"><h2>Today's route</h2><small>${rt.stops.length} stops · ${total}${rt.noPin ? ` · ${rt.noPin} without a pin` : ""}</small>
    <div class="navbox"><b>Start: head ${first}</b><small>first stop ${S.meters(from, rt.stops[0].pin)} m away (straight line)</small><small>${roadNote}</small></div>
    ${legs}<small class="dim" style="text-align:left;margin-top:6px">Leg distances are straight-line; the total follows the roads.</small>
    <a class="btn pri" target="_blank" rel="noopener" href="${rt.href}">Open in Google Maps</a>
    <button class="btn" data-a="back">Back to list</button></div>`;
  }

  const home = () => {
    const st = S.staff;
    const who = st ? `${esc(st.staff_code)} - ${esc(st.name)}` : USERS[role][1];
    const br = st && st.branch ? `${esc(st.branch.code)} - ${esc(st.branch.name)}` : "0456 - Habigonj Sadar";
    return `<div class="center pad">${ILLU}<p>${who}<br>${br}</p>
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
    const routeCard = rt ? `<div class="route"><span><b>Today's route</b><small>${rt.stops.length} stops · ${rt.km} km · about ${rt.min} min${rt.noPin ? ` · ${rt.noPin} without a pin` : ""}</small></span><button class="btn pri" data-a="route">Start route</button></div>` : "";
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
    ${p ? `<button class="btn pri" data-a="navigate">Navigate</button><a class="btn ghost" target="_blank" rel="noopener" href="${dirHref(S.me || S.HOME, p)}">Open in Google Maps instead</a>` : ""}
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
      ? `<h1>${USERS[role][0]}</h1><span class="hico">${svg(ICON.people)}</span><span class="hico round">${svg(ICON.hand)}</span><span class="bell">${svg(ICON.bell)}<i>${role === "CDO" ? 2 : 1}</i></span><b style="color:#e91e78">⋮</b>`
      : `<button data-a="back" aria-label="Back">‹</button><h1>${screen === "list" ? "Field Map" : screen === "navigate" ? "Navigate" : screen === "admit" ? "New admission" : screen === "coverage" ? "Coverage" : screen === "client" && S.find(id)?.type === "VO meeting" ? "VO Profile" : "Client"}</h1>`;
    const top = body.scrollTop;
    const typed = document.activeElement?.id === "admitName" ? document.activeElement.selectionStart : null;
    let html;
    if (S.status === "login") html = loginScreen();
    else if (S.status === "loading") html = loadingScreen();
    else if (S.status === "error") html = errorScreen();
    else html = (screen === "home" ? home() : screen === "list" ? list() : screen === "navigate" ? navigateScreen() : screen === "admit" ? admitScreen() : screen === "coverage" ? coverageScreen() : client()) + (sheet ? capture() : "");
    body.innerHTML = html;
    body.scrollTop = top;
    if (typed !== null) { const i = body.querySelector("#admitName"); if (i) { i.focus(); i.setSelectionRange(typed, typed); } }
    const slot = body.querySelector(".slot");
    if (slot) {
      slot.replaceWith(map.el);
      const rows = screen === "list" ? S.visits()
        : screen === "navigate" ? (navTarget ? [S.find(navTarget)].filter(Boolean) : S.visits())
        : [S.find(id)].filter(Boolean);
      map.update(rows, { route: navRoutePts() });
    }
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
    if (a === "navigate") { navTarget = id; screen = "navigate"; body.scrollTop = 0; loadRoadRoute(); }
    if (a === "route") { navTarget = null; screen = "navigate"; body.scrollTop = 0; loadRoadRoute(); }
    if (a === "back") {
      if (sheet) { sheet = false; photo = ""; }
      else if (screen === "admit" || screen === "coverage") screen = "list";
      else if (screen === "navigate") screen = navTarget ? "client" : "list";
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
  return S;                                  // main.js holds the sessions (top-bar reset)
}

// Decorative BAO / CO phones: same shell as the screenshot, no Field Map
// session behind them. Tiles give feedback but open nothing in this demo.
function StaticApp(root, cfg) {
  root.innerHTML = `<div class="label">${esc(cfg.label)}</div><div class="phone"><div class="status"><span>12:00</span><span>▾ ◢ 100</span></div>
  <div class="bar"><h1>${esc(cfg.title)}</h1><span class="hico">${svg(ICON.people)}</span><span class="hico round">${svg(ICON.hand)}</span><span class="bell">${svg(ICON.bell)}</span><b style="color:#e91e78">⋮</b></div>
  <div class="body"><div class="center pad">${ILLU}<p>${esc(cfg.who)}<br>0456 - Habigonj Sadar</p>
  <div class="tiles">${cfg.tiles.map(([i, t]) => `<button class="tile" data-x="na" data-v="${esc(t)}"><i>${svg(ICON[i])}</i>${t}</button>`).join("")}</div>
  <p>Last Download Since<br>6 Days, 19 Hours, 14 Minutes</p>${cfg.footer ? `<div class="ver">${cfg.footer}</div>` : ""}</div></div>
  <div class="nav"><button>≡</button><button>○</button><button>‹</button></div></div>`;
  root.addEventListener("click", e => {
    const t = e.target.closest('[data-x="na"]');
    if (t) topNote(`${t.dataset.v} is not part of this web demo`);
  });
}
