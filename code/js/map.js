// Google Maps wrapper; draws a simple sketch when no key is set.
const MapView = (() => {
  const ready = new Promise(ok => {
    if (!CONFIG.MAPS_KEY) return;
    window.__gm = ok;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${CONFIG.MAPS_KEY}&libraries=marker&loading=async&callback=__gm`;
    document.head.append(s);
  });
  return function () {
    const el = document.createElement("div"); el.className = "map";
    let map, marks = [], rows = [];
    const draw = () => {
      const c = Store.me || Store.HOME, G = google.maps.marker;
      if (!map) map = new google.maps.Map(el, { center: c, zoom: 15, mapId: "DEMO_MAP_ID", disableDefaultUI: true, zoomControl: true, mapTypeControl: true });
      marks.forEach(m => m.map = null);
      // VO stops read "VO" on the pin, client stops keep the list number.
      marks = rows.map((r, i) => r.pin && new G.AdvancedMarkerElement({ map, position: r.pin, title: r.name,
        content: new G.PinElement({ glyphText: r.type === "VO meeting" ? "VO" : String(i + 1), background: r.tone || "#e91e78", borderColor: "#fff", glyphColor: "#fff" }) })).filter(Boolean);
      if (Store.me) { const d = document.createElement("div"); d.style.cssText = "width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff"; marks.push(new G.AdvancedMarkerElement({ map, position: Store.me, content: d })); }
    };
    return { el, update(list) {
      rows = list;
      if (window.google?.maps?.marker) return draw();
      const c = Store.me || Store.HOME;
      el.innerHTML = `<svg viewBox="0 0 300 200" width="100%" height="100%"><path d="M0 150 Q90 90 150 110T300 40M60 0L110 200" fill="none" stroke="#fff" stroke-width="10"/><circle cx="150" cy="100" r="7" fill="#1a73e8"/>${list.map((r, i) => r.pin ? `<g transform="translate(${150 + (r.pin.lng - c.lng) * 30000},${100 - (r.pin.lat - c.lat) * 30000})"><circle r="12" fill="${r.tone || "#e91e78"}"/><text y="4" text-anchor="middle" fill="#fff" font-size="${r.type === "VO meeting" ? 10 : 12}">${r.type === "VO meeting" ? "VO" : i + 1}</text></g>` : "").join("")}<text x="6" y="194" font-size="10">Sketch view: add Maps key</text></svg>`;
      if (CONFIG.MAPS_KEY) ready.then(() => { el.innerHTML = ""; map = null; draw(); });
    } };
  };
})();
