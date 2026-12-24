// The activation code: one person's API key (and optionally their name) as the text of a QR code.
// Made on /aktivacija/, scanned inside the app, so the key lands in the app's own storage
// (on the iPhone a home-screen app does not share storage with Safari).

const PREFIX = 'prevajalnik:aktivacija?';

export const looksLikeKey = (key) => /^sk-ant-[\w-]{20,}$/.test(key);

export function buildCode(key, name = '') {
  const p = new URLSearchParams({ k: key });
  if (name) p.set('n', name);
  return PREFIX + p;
}

/** Returns { key, name }, or null if the text isn't an activation code. */
export function parseCode(text) {
  if (!text.startsWith(PREFIX)) return null;
  const p = new URLSearchParams(text.slice(PREFIX.length));
  const key = p.get('k') ?? '';
  return looksLikeKey(key) ? { key, name: p.get('n') ?? '' } : null;
}

/** Loads one of the plain scripts in vendor/ once. */
const loading = {};
export function loadScript(src) {
  return (loading[src] ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => {
      delete loading[src]; // can be tried again
      s.remove();
      no(new Error(`${src} did not load`));
    };
    document.head.append(s);
  }));
}
