// DCS Web (AM/RM) — the management view from the reference screenshot (03):
// one wide panel with coverage per branch, gaps (owners with no pin), weak
// (overdue) areas and a map with layer toggles (F13). Same login and Store as
// the phones; the server only lets BM / AM / RM read coverage.
function WebApp(root) {
  const S = Store.make("AM");
  let cov = null, loading = false;
  let code = "00000401", pin = "1234";            // demo account, prefilled like the phones
  let layers = { points: true, overdue: true, gaps: true };
  const map = MapView();
  root.innerHTML = `<div class="webhead"><b>DCS Web (AM/RM)</b><span class="websub">Field Map · coverage and exceptions</span><span class="webspace"></span><span class="webwho"></span></div><div class="webbody"></div>`;
  const body = root.querySelector(".webbody"), who = root.querySelector(".webwho");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = m => { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; root.append(t); setTimeout(() => t.remove(), 2400); };

  async function load() {
    if (loading) return;
    loading = true;
    try { cov = await S.coverage(); }
    catch (e) { cov = { error: e.message }; }
    loading = false;
    render();
  }

  // pink = pinned client, purple = pinned VO, red = overdue client (drawn on top when the layer is on)
  const mapRows = () => {
    const rows = [];
    ((cov && cov.branches) || []).forEach(b => {
      if (layers.points) b.points.forEach(p => rows.push({ name: p.name, pin: { lat: p.lat, lng: p.lng },
        type: p.owner_type === "vo" ? "VO meeting" : "Client", tone: p.owner_type === "vo" ? "#7b1fa2" : "#e91e78" }));
      if (layers.overdue) b.overdue.filter(o => o.lat !== null && o.lng !== null)
        .forEach(o => rows.push({ name: o.name, pin: { lat: o.lat, lng: o.lng }, type: "Overdue", tone: "#d5122b" }));
    });
    return rows;
  };

  const loginView = () => `<div class="center pad"><h2>DCS Web (AM/RM)</h2><small>Management view: coverage, gaps and weak areas</small>
    <div class="auth">${S.loginErr ? `<p class="err">${esc(S.loginErr)}</p>` : ""}
    <label class="fld">Staff code<input id="wCode" type="text" value="${esc(code)}" autocomplete="off"></label>
    <label class="fld">PIN<input id="wPin" type="password" inputmode="numeric" value="${esc(pin)}"></label>
    <button class="btn pri" data-a="wlogin">Log in</button>
    <span class="dim">Demo account is filled in — just tap Log in.</span></div></div>`;

  function dashboard() {
    if (!cov) return `<div class="center pad"><p><span class="spin"></span>Loading coverage…</p></div>`;
    if (cov.error) return `<div class="center pad"><h2>Cannot reach the server</h2><p>${esc(cov.error)}</p><p><code>node server/index.js</code></p><button class="btn pri" data-a="wretry">Try again</button></div>`;
    const bs = cov.branches || [];
    const tot = bs.reduce((a, b) => ({ owners: a.owners + b.owners, pinned: a.pinned + b.pinned, overdue: a.overdue + b.overdue_count, review: a.review + b.review_count }), { owners: 0, pinned: 0, overdue: 0, review: 0 });
    const pct = tot.owners ? Math.round(tot.pinned / tot.owners * 100) : 0;
    const chip = (k, label) => `<button class="chip ${layers[k] ? "on" : ""}" data-a="layer" data-v="${k}">${label}</button>`;
    const overdue = layers.overdue ? bs.flatMap(b => b.overdue.map(o => ({ ...o, branch: b.code }))) : [];
    const gaps = layers.gaps ? bs.flatMap(b => b.gaps.map(g => ({ ...g, branch: b.code }))) : [];
    return `<div class="pad">
    <div class="wstats">
      <div class="stat"><b>${pct}%</b>Branch pinned</div>
      <div class="stat"><b>${tot.pinned}/${tot.owners}</b>Have a pin</div>
      <div class="stat"><b>${tot.overdue}</b>Overdue</div>
      <div class="stat"><b>${tot.review}</b>Waiting review</div>
    </div>
    <div class="layers">${chip("points", "Pinned points")}${chip("overdue", "Overdue")}${chip("gaps", "No-pin gaps")}</div>
    <div class="wslot"></div>
    <h3>All branches</h3>
    <table class="covtable"><tr><th>Branch</th><th>Pinned</th><th>Overdue</th><th>Review</th></tr>
    ${bs.map(b => `<tr><td>${esc(b.code)} ${esc(b.name)}</td><td>${b.pinned_pct}% (${b.pinned}/${b.owners})</td><td>${b.overdue_count}</td><td>${b.review_count}</td></tr>`).join("")}</table>
    ${overdue.length ? `<h3>Weak (overdue) areas</h3>${overdue.map(o => `<div class="mini red"><span>${esc(o.name)}</span><small>${o.count} instalment${o.count === 1 ? "" : "s"} · ${esc(o.branch)}${o.lat === null ? " · no pin" : ""}</small></div>`).join("")}` : ""}
    ${gaps.length ? `<h3>Gaps — no pin yet</h3>${gaps.map(g => `<div class="mini"><span>${esc(g.name)}</span><small>${g.owner_type === "vo" ? "VO" : "Client"} · ${esc(g.branch)}</small></div>`).join("")}` : ""}
    <button class="btn" data-a="wrefresh">Refresh</button></div>`;
  }

  function render() {
    const st = S.status;
    who.innerHTML = st === "ready" && S.staff
      ? `${esc(S.staff.staff_code)} - ${esc(S.staff.name)} <button class="chip" data-a="wlogout">Log out</button>`
      : "";
    body.innerHTML = st === "login" ? loginView()
      : st === "loading" ? `<div class="center pad"><p><span class="spin"></span>Loading…</p></div>`
      : st === "error" ? `<div class="center pad"><h2>Cannot reach the server</h2><p>${esc(S.errMsg || "Start the demo server and try again.")}</p><p><code>node server/index.js</code></p><button class="btn pri" data-a="wretry">Try again</button></div>`
      : dashboard();
    const slot = body.querySelector(".wslot");
    if (slot) { slot.replaceWith(map.el); map.update(mapRows()); }
    if (st === "ready" && !cov && !loading) load();      // first draw: go and get the numbers
  }

  root.addEventListener("click", e => {
    const t = e.target.closest("[data-a]"); if (!t) return;
    const a = t.dataset.a;
    if (a === "wlogin") {
      const c = body.querySelector("#wCode"), p = body.querySelector("#wPin");
      if (c) code = c.value; if (p) pin = p.value;
      S.login(code, pin);
      return;
    }
    if (a === "wretry") { cov = null; S.boot(); return; }
    if (a === "wlogout") { cov = null; S.logout(); return; }
    if (a === "wrefresh") { cov = null; render(); toast("Coverage refreshed"); return; }
    if (a === "layer") { layers[t.dataset.v] = !layers[t.dataset.v]; render(); return; }
  });
  root.addEventListener("input", e => {
    if (e.target.id === "wCode") code = e.target.value;
    if (e.target.id === "wPin") pin = e.target.value;
  });
  S.subscribe(render);
  S.note(toast);
  render();
  S.boot();
}
