// Privacy-friendly stats with GoatCounter (goatcounter.com): nothing stored on the device, no
// personal data, no third-party script. Each count is one image request with
// a path such as /zamboni-race/race/figure8. Off until GOATCOUNTER_CODE is set
// to the site code from goatcounter.com (the "MYCODE" in MYCODE.goatcounter.com).
export const GOATCOUNTER_CODE = '';

function enabled() {
  if (!GOATCOUNTER_CODE) return false;
  if (!/^https:$/.test(location.protocol)) return false; // not on a Mac test server or a file
  if (navigator.doNotTrack === '1' || globalThis.doNotTrack === '1') return false;
  return true;
}

// count('page/host') or count('race/figure8', 'Race started', true)
export function count(path, title = '', event = false) {
  if (!enabled()) return false;
  const q = new URLSearchParams({ p: `/zamboni-race/${path}`, t: title, rnd: Math.random().toString(36).slice(2, 8) });
  if (event) q.set('e', 'true');
  new Image().src = `https://${GOATCOUNTER_CODE}.goatcounter.com/count?${q}`;
  return true;
}
