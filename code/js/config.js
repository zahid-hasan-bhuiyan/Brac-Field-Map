// MAPS_KEY: the server injects its MAPS_KEY environment variable into this
// file when it serves /js/config.js, so a real key never goes into git. For a
// local test you can also paste a key between the quotes — never commit it.
// DEMO_GPS: true only for the demo. Set false in production, otherwise a fake
// position can be saved when the browser denies or delays location access.
// API: "" means the page and the API share one origin (the demo server serves
// both). Set it only when the app is hosted apart from the server.
const CONFIG = { MAPS_KEY: "", API: "", GOOD_ACCURACY_M: 30, CONFIRM_RADIUS_M: 50, DEMO_GPS: true };
