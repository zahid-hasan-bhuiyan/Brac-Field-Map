// Google Maps wrapper; draws a simple sketch when no key is set.
// Pin colours: VO stops purple, clients pink, overdue red (03).
// An "Offline" badge appears when the network is down: with the service
// worker (sw.js) the tiles already seen are served from the cache.
// Controls: tapping the blue "me" dot, or the round recenter button, centres
// the map on the current position (the behaviour of the blue dot in Google
// Maps). Passing opts.route draws the in-app direction line (phone.js).
const MapView = (() => {
  const VO_TONE = "#7b1fa2";
  const isVO = r => r.type === "VO meeting" || r.owner_type === "vo";
  const toneOf = r => (isVO(r) ? VO_TONE : r.tone || "#e91e78");
  const glyphOf = (r, i) => (isVO(r) ? "VO" : String(i + 1));
  let gmDone = false;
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
    const rc = document.createElement("button");
    rc.className = "recenter"; rc.type = "button"; rc.title = "My location"; rc.setAttribute("aria-label", "My location");
    rc.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>`;
    el.append(pane, badge, rc);
    const syncBadge = () => {
      badge.textContent = navigator.onLine ? "" : "Offline — showing the last map area";
      badge.style.display = navigator.onLine ? "none" : "block";
    };
    addEventListener("online", syncBadge); addEventListener("offline", syncBadge); syncBadge();
    let map, marks = [], rows = [], routePts = null, routeKey = "", routeLine = null;
    const recenter = () => {
      const c = Store.me || Store.HOME;
      if (map) { map.panTo(c); if (!map.getZoom() || map.getZoom() < 16) map.setZoom(16); }
      else api.update(rows);                   // sketch: redraw around the current position
    };
    rc.onclick = recenter;
    const drawRoute = () => {
      if (routeLine) { routeLine.setMap(null); routeLine = null; }
      if (!routePts || routePts.length < 2) { routeKey = ""; api.routeLine = null; return; }
      routeLine = new google.maps.Polyline({ map, path: routePts, geodesic: true,
        strokeColor: "#1a73e8", strokeOpacity: 0.9, strokeWeight: 4 });
      api.routeLine = routeLine;
      const key = routePts.map(p => p.lat + "," + p.lng).join(";");
      if (key !== routeKey) {                  // only re-fit when the route changes, not on every poll
        routeKey = key;
        const b = new google.maps.LatLngBounds();
        routePts.forEach(p => b.extend(p));
        map.fitBounds(b, 48);
      }
    };
    const draw = () => {
      const c = Store.me || Store.HOME, G = google.maps.marker;
      if (!map) map = new google.maps.Map(pane, { center: c, zoom: 15, mapId: "DEMO_MAP_ID", disableDefaultUI: true, zoomControl: true, mapTypeControl: true });
      api.map = map;
      marks.forEach(m => m.map = null);
      // VO stops read "VO" on the pin, client stops keep the list number.
      marks = rows.map((r, i) => r.pin && new G.AdvancedMarkerElement({ map, position: r.pin, title: r.name,
        content: new G.PinElement({ glyphText: glyphOf(r, i), background: toneOf(r), borderColor: "#fff", glyphColor: "white" }) })).filter(Boolean);
      if (Store.me) {
        const d = document.createElement("div");
        d.style.cssText = "width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 6px #1a73e833;cursor:pointer";
        const m = new G.AdvancedMarkerElement({ map, position: Store.me, content: d, title: "My location" });
        m.addEventListener("click", () => recenter());      // tap the blue dot -> recenter, like Google Maps
        marks.push(m);
      }
      drawRoute();
      rc.style.display = "flex";               // only useful with the real map
    };
    const api = { el, recenter, update(list, opts) {
      rows = list;
      routePts = (opts && opts.route) || null;
      if (!routePts || routePts.length < 2) routeKey = "";
      if (window.google?.maps?.marker) return draw();
      rc.style.display = "none";
      const c = Store.me || Store.HOME;
      const note = !CONFIG.MAPS_KEY ? "Sketch view: add Maps key"
        : navigator.onLine ? "Loading Google Map…" : "Offline — the map loads when online";
      const xy = p => `${150 + (p.lng - c.lng) * 30000},${100 - (p.lat - c.lat) * 30000}`;
      const rline = routePts && routePts.length > 1
        ? `<polyline points="${routePts.map(xy).join(" ")}" fill="none" stroke="#1a73e8" stroke-width="4" stroke-linecap="round"/>` : "";
      pane.innerHTML = `<svg viewBox="0 0 300 200" width="100%" height="100%"><path d="M0 150 Q90 90 150 110T300 40M60 0L110 200" fill="none" stroke="#fff" stroke-width="10"/>${rline}<circle cx="150" cy="100" r="7" fill="#1a73e8"/>${list.map((r, i) => r.pin ? `<g transform="translate(${xy(r.pin)})"><circle r="12" fill="${toneOf(r)}"/><text y="4" text-anchor="middle" fill="#fff" font-size="${isVO(r) ? 10 : 12}">${glyphOf(r, i)}</text></g>` : "").join("")}<text x="6" y="194" font-size="10">${note}</text></svg>`;
      if (CONFIG.MAPS_KEY) ready.then(() => { if (gmDone) return; gmDone = true; pane.innerHTML = ""; map = null; draw(); });
    } };
    MapView.last = api;
    el._api = api;                             // handy for tests and debugging
    return api;
  };
})();
