// Google Maps wrapper; draws a simple sketch when no key is set.
// Pin colours: VO stops purple, clients pink, overdue red (03).
// An "Offline" badge appears when the network is down: with the service
// worker (sw.js) the tiles already seen are served from the cache.
const MapView = (() => {
  const VO_TONE = "#7b1fa2";
  const isVO = r => r.type === "VO meeting" || r.owner_type === "vo";
  const toneOf = r => (isVO(r) ? VO_TONE : r.tone || "#e91e78");
  const glyphOf = (r, i) => (isVO(r) ? "VO" : String(i + 1));
  const ready = new Promise(ok => {
    if (!CONFIG.MAPS_KEY) return;
    window.__gm = ok;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${CONFIG.MAPS_KEY}&libraries=marker&loading=async&callback=__gm`;
    document.head.append(s);
  });
  return function () {
    const el = document.createElement("div"); el.className = "map";
    const pane = document.createElement("div"); pane.style.cssText = "position:absolute;inset:0";
    const badge = document.createElement("div"); badge.className = "mapoff";
    el.append(pane, badge);
    const syncBadge = () => {
      badge.textContent = navigator.onLine ? "" : "Offline — showing the last map area";
      badge.style.display = navigator.onLine ? "none" : "block";
    };
    addEventListener("online", syncBadge); addEventListener("offline", syncBadge); syncBadge();
    let map, marks = [], rows = [];
    const draw = () => {
      const c = Store.me || Store.HOME, G = google.maps.marker;
      if (!map) map = new google.maps.Map(pane, { center: c, zoom: 15, mapId: "DEMO_MAP_ID", disableDefaultUI: true, zoomControl: true, mapTypeControl: true });
      marks.forEach(m => m.map = null);
      // VO stops read "VO" on the pin, client stops keep the list number.
      marks = rows.map((r, i) => r.pin && new G.AdvancedMarkerElement({ map, position: r.pin, title: r.name,
        content: new G.PinElement({ glyphText: glyphOf(r, i), background: toneOf(r), borderColor: "#fff", glyphColor: "#fff" }) })).filter(Boolean);
      if (Store.me) { const d = document.createElement("div"); d.style.cssText = "width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff"; marks.push(new G.AdvancedMarkerElement({ map, position: Store.me, content: d })); }
    };
    return { el, update(list) {
      rows = list;
      if (window.google?.maps?.marker) return draw();
      const c = Store.me || Store.HOME;
      const note = !CONFIG.MAPS_KEY ? "Sketch view: add Maps key"
        : navigator.onLine ? "Loading Google Map…" : "Offline — the map loads when online";
      pane.innerHTML = `<svg viewBox="0 0 300 200" width="100%" height="100%"><path d="M0 150 Q90 90 150 110T300 40M60 0L110 200" fill="none" stroke="#fff" stroke-width="10"/><circle cx="150" cy="100" r="7" fill="#1a73e8"/>${list.map((r, i) => r.pin ? `<g transform="translate(${150 + (r.pin.lng - c.lng) * 30000},${100 - (r.pin.lat - c.lat) * 30000})"><circle r="12" fill="${toneOf(r)}"/><text y="4" text-anchor="middle" fill="#fff" font-size="${isVO(r) ? 10 : 12}">${glyphOf(r, i)}</text></g>` : "").join("")}<text x="6" y="194" font-size="10">${note}</text></svg>`;
      if (CONFIG.MAPS_KEY) ready.then(() => { pane.innerHTML = ""; map = null; draw(); });
    } };
  };
})();
