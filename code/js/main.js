const ALL_SET = ["CDO", "BM"];                   // "Dabi All Apps" shows the two working phones
const sessions = {};
const phones = ["CDO", "BM"].map(role => { const el = document.getElementById(role); sessions[role] = PhoneApp(el, role); return el; });
const webEl = document.getElementById("WEB");
if (webEl) WebApp(webEl);                          // DCS Web (AM/RM) management view
const buttons = document.querySelectorAll("[data-view]");
function view(v) {
  phones.forEach(p => p.hidden = v === "ALL" ? !ALL_SET.includes(p.id) : p.id !== v);
  if (webEl) webEl.hidden = v !== "WEB";
  buttons.forEach(b => b.classList.toggle("on", b.dataset.view === v));
}
buttons.forEach(b => b.onclick = () => view(b.dataset.view));
view(innerWidth > 800 ? "ALL" : "CDO");
// Small message under the top pill row (ERP, biometric, top-bar reset).
function topNote(m) {
  let n = document.querySelector(".topmsg");
  if (!n) { n = document.createElement("div"); n.className = "topmsg"; document.body.append(n); }
  n.textContent = m; clearTimeout(n._t); n._t = setTimeout(() => n.remove(), 2800);
}
document.querySelector(".top").addEventListener("click", e => {
  const b = e.target.closest("[data-x]"); if (!b) return;
  if (b.dataset.x !== "reset") return;
  const s = sessions.CDO && sessions.CDO.status === "ready" ? sessions.CDO
    : sessions.BM && sessions.BM.status === "ready" ? sessions.BM : null;
  if (!s) topNote("Log in on a phone first, then reset");
  else s.reset().then(m => topNote(m));
});
// Real GPS when the browser allows it. A demo position is used only when
// CONFIG.DEMO_GPS is on, so production never saves a fake location.
const demoGps = () => { if (CONFIG.DEMO_GPS && !Store.me) Store.locate({ ...Store.HOME, acc: 12, demo: true }); };
navigator.geolocation?.watchPosition(p => Store.locate({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }), demoGps, { enableHighAccuracy: true });
setTimeout(demoGps, 2500);
// Offline: the service worker keeps the app shell and the map assets already
// seen, so the app (and the last map area) opens without a network.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
