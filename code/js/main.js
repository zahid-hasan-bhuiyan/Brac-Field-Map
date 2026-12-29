// One phone on screen at a time; the top tabs switch its role (CDO <-> BM)
// and "DCS Web (AM/RM)" swaps in the management panel. Both sessions stay
// alive in the background so the 10 s poll keeps them in sync.
const sessions = {};
const phones = ["CDO", "BM"].map(role => { const el = document.getElementById(role); sessions[role] = PhoneApp(el, role); return el; });
const webEl = document.getElementById("WEB");
if (webEl) WebApp(webEl);                          // DCS Web (AM/RM) management view
const buttons = document.querySelectorAll("[data-view]");
function view(v) {
  phones.forEach(p => p.hidden = p.id !== v);
  if (webEl) webEl.hidden = v !== "WEB";
  buttons.forEach(b => b.classList.toggle("on", b.dataset.view === v));
}
buttons.forEach(b => b.onclick = () => view(b.dataset.view));
view("CDO");
// Small message under the top pill row (top-bar reset).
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
