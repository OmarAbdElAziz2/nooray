/* One config constant for the whole front end.
   Leave empty to run fully on the seeded data module (window.NOORAY_DATA).
   Set it to the shared API origin to read from the live Express + MongoDB
   service; every request then goes to `${API_BASE}/api/nooray/...` and the
   seeded data stays as an automatic fallback if that service is asleep. */
window.API_BASE = '';
window.API_SLUG = 'nooray';
