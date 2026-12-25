// Prevajalnik: photo or screenshot → translation → Word.
import { getKey, setKey, deleteKey, checkKey, translateImage } from './claude.js';
import { loadScript, looksLikeKey, parseCode } from './activation.js';

const $ = (id) => document.getElementById(id);
const show = (id, on) => { $(id).hidden = !on; };
const phone = matchMedia('(pointer: coarse)').matches;

// Word proofing code, Slovenian label, name for the prompt
const LANGS = [
  ['sl-SI', 'slovenščina', 'Slovenian'], ['en-GB', 'angleščina', 'English'], ['de-DE', 'nemščina', 'German'],
  ['it-IT', 'italijanščina', 'Italian'], ['hr-HR', 'hrvaščina', 'Croatian'], ['sq-AL', 'albanščina', 'Albanian'],
  ['bs-Latn-BA', 'bosanščina', 'Bosnian (Latin script)'], ['cs-CZ', 'češčina', 'Czech'], ['fr-FR', 'francoščina', 'French'],
  ['ja-JP', 'japonščina', 'Japanese'], ['zh-CN', 'kitajščina', 'Simplified Chinese'], ['hu-HU', 'madžarščina', 'Hungarian'],
  ['mk-MK', 'makedonščina', 'Macedonian'], ['nl-NL', 'nizozemščina', 'Dutch'], ['pl-PL', 'poljščina', 'Polish'],
  ['pt-PT', 'portugalščina', 'Portuguese'], ['ro-RO', 'romunščina', 'Romanian'], ['ru-RU', 'ruščina', 'Russian'],
  ['sk-SK', 'slovaščina', 'Slovak'], ['sr-Latn-RS', 'srbščina', 'Serbian (Latin script)'], ['es-ES', 'španščina', 'Spanish'],
  ['tr-TR', 'turščina', 'Turkish'], ['uk-UA', 'ukrajinščina', 'Ukrainian'],
];
const ERRORS = {
  network: 'Ni povezave z internetom. Poskusi znova, ko bo spet na voljo.',
  busy: 'Storitev je trenutno zasedena. Poskusi znova čez nekaj trenutkov.',
  credit: 'Na računu za API ni več dobroimetja. Dopolni ga na platform.claude.com.',
  long: 'Na sliki je preveč besedila za en prevod. Slikaj ga po delih.',
  refused: 'Claude te slike ni želel prevesti. Poskusi z drugo.',
};

let image = null;   // JPEG Blob
let blocks = [];
let run = null;     // AbortController of the translation in progress
let stream = null;

const lang = () => LANGS.find((l) => l[0] === $('lang').value);
$('lang').append(...LANGS.map(([code, label]) => new Option(label, code)));
try { const l = localStorage.getItem('lang'); if (LANGS.some((x) => x[0] === l)) $('lang').value = l; } catch {}
show('tip', !phone);

function fail(text, retry = false) {
  $('msg').textContent = text;
  show('msg', Boolean(text));
  show('again', retry);
}

function render() {
  const nodes = [];
  for (const b of blocks) {
    if (b.type === 'bullet') {
      if (nodes.at(-1)?.tagName !== 'UL') nodes.push(document.createElement('ul'));
      const li = document.createElement('li');
      li.textContent = b.text;
      nodes.at(-1).append(li);
    } else {
      const el = document.createElement(b.type === 'heading' ? 'h3' : 'p');
      el.textContent = b.text;
      nodes.push(el);
    }
  }
  $('sheet').replaceChildren(...nodes);
  $('sheet').lang = $('lang').value;
  show('out', blocks.length > 0);
}

// ---------- Translation ----------
async function translate() {
  run?.abort();
  const mine = run = new AbortController();
  blocks = [];
  render();
  fail('');
  show('empty', false);
  show('ok', false);
  if (!getKey()) {
    run = null;
    show('busy', false);
    return askKey(); // goes on by itself once the key is saved
  }
  show('busy', true);
  try {
    const found = await translateImage(image, getKey(), lang()[2], mine.signal);
    if (mine.signal.aborted) return;
    blocks = found;
    if (blocks.length) {
      render();
      import('./word.js').then((w) => w.loadDocx()).catch(() => {}); // ready before the button is pressed
    } else fail('Na sliki ni berljivega besedila. Slikaj bližje in brez bleščanja.');
  } catch (e) {
    if (mine.signal.aborted) return;
    console.error(e);
    if (e.code === 'auth') askKey('Ključ ne deluje (preklican ali napačen). Vpiši novega.');
    else fail(ERRORS[e.code] ?? 'Prevod ni uspel. Poskusi znova.', true);
  } finally {
    if (run === mine) { run = null; show('busy', false); }
  }
}

// ---------- Images ----------
function toJpeg(src, w, h) {
  const k = Math.min(1, 2400 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; // screenshots can be transparent
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/jpeg', 0.88));
}

function useImage(blob) {
  image = blob;
  URL.revokeObjectURL($('photo').src);
  $('photo').src = URL.createObjectURL(blob);
  show('photo', true);
  translate();
}

async function useFile(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    useImage(await toJpeg(img, img.naturalWidth, img.naturalHeight));
  } catch (e) {
    console.error(e);
    fail('Te datoteke ni mogoče odpreti kot sliko.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

for (const id of ['cam-file', 'any-file']) $(id).addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = ''; // the same file can be picked again
  useFile(file);
});
addEventListener('paste', (e) => {
  const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
  if (file) { e.preventDefault(); useFile(file); }
});

// ---------- Camera: phones use their own camera app, computers a live view ----------
function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $('video').srcObject = null;
  $('snap').disabled = true;
}
/** Shows the live camera, to take a photo or (`scan`) to read a QR code. Resolves with null if closed meanwhile. */
async function startLive(scan) {
  const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  try {
    const mine = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, ...size } });
    stream = mine;
    $('live').classList.toggle('scan', scan);
    show('snap', !scan);
    show('hint', scan);
    $('live').showModal();
    $('video').srcObject = mine;
    await $('video').play();
    if (stream !== mine) return null;
    $('snap').disabled = false;
    return mine;
  } catch (e) {
    if ($('live').open) $('live').close();
    stopCamera();
    throw e;
  }
}
async function openCamera() {
  if (phone) return $('cam-file').click();
  fail('');
  try {
    await startLive(false);
  } catch (e) {
    console.error(e);
    fail(e.name === 'NotFoundError'
      ? 'Na tem računalniku ni kamere. Uporabi Naloži sliko.'
      : 'Kamere ni mogoče odpreti. Dovoli jo v brskalniku ali uporabi Naloži sliko.');
  }
}
$('shoot').addEventListener('click', openCamera);
$('load').addEventListener('click', () => $('any-file').click());
$('close').addEventListener('click', () => $('live').close());
$('live').addEventListener('close', stopCamera);
$('snap').addEventListener('click', async () => {
  const v = $('video');
  const shot = await toJpeg(v, v.videoWidth, v.videoHeight);
  $('live').close();
  useImage(shot);
});

// ---------- Word ----------
/** Phones get the share sheet (Word, Files, mail …), computers a download. */
async function deliver(file) {
  if (phone && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name === 'AbortError') return; // closed the share sheet
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
$('word').addEventListener('click', async () => {
  $('word').disabled = true;
  fail('');
  try {
    const { makeWord } = await import('./word.js');
    await deliver(await makeWord(blocks, $('sheet').lang));
  } catch (e) {
    console.error(e);
    fail('Wordove datoteke ni bilo mogoče narediti. Preveri internet in poskusi znova.');
  } finally {
    $('word').disabled = false;
  }
});

// ---------- Activation: a QR code or a typed API key ----------
function askKey(text = '') {
  $('key').value = '';
  $('key-msg').textContent = text;
  show('key-msg', Boolean(text));
  show('key-cancel', Boolean(getKey()));
  show('ok', false);
  show('key-form', true);
}
/** Saves a checked key and carries on with an image that was waiting for it. */
function activate(key, name = '') {
  setKey(key);
  $('key').value = '';
  show('key-form', false);
  $('ok').textContent = `✓ Prevajalnik je aktiviran${name ? ` – ${name}` : ''}.`;
  show('ok', true);
  if (image && !blocks.length) translate();
}
// The key icon deletes the saved key, but only after the person confirms it.
$('gear').addEventListener('click', () => (getKey() ? $('confirm').showModal() : askKey()));
$('keep').addEventListener('click', () => $('confirm').close());
$('delete').addEventListener('click', () => {
  $('confirm').close();
  deleteKey();
  askKey();
});
$('key-cancel').addEventListener('click', () => show('key-form', false));
$('key-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('key').value.trim();
  if (!looksLikeKey(key)) return askKey('To ni API ključ. Začne se s sk-ant-.');
  $('key-save').disabled = true;
  const works = await checkKey(key);
  $('key-save').disabled = false;
  if (works === false) return askKey('Ključ ne deluje (preklican ali napačen).');
  activate(key);
});

/** The QR text in the current camera picture, or ''. */
function readQr() {
  const v = $('video');
  const k = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(v.videoWidth * k);
  c.height = Math.round(v.videoHeight * k);
  const x = c.getContext('2d');
  x.drawImage(v, 0, 0, c.width, c.height);
  const { data } = x.getImageData(0, 0, c.width, c.height);
  return window.jsQR(data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data ?? '';
}
const hint = (text) => { if ($('hint').textContent !== text) $('hint').textContent = text; };

$('scan').addEventListener('click', async () => {
  show('key-msg', false);
  let live;
  try {
    await loadScript('vendor/jsqr-1.4.0.js');
    live = await startLive(true);
  } catch (e) {
    console.error(e);
    return askKey('Kamere ni mogoče odpreti. Dovoli jo v nastavitvah telefona ali vpiši ključ.');
  }
  hint('Usmeri kamero v QR kodo.');
  let rejected = ''; // a code already found invalid is not checked again
  while (live && stream === live) {
    const text = readQr();
    if (text && text !== rejected) {
      const found = parseCode(text);
      if (!found) hint('To ni koda za aktivacijo Prevajalnika.');
      else {
        hint('Preverjam kodo …');
        const works = await checkKey(found.key);
        if (stream !== live) return; // closed meanwhile
        if (works !== false) {
          $('live').close();
          return activate(found.key, found.name);
        }
        rejected = text;
        hint('Ta koda ne velja več. Prosi za novo.');
      }
    }
    await new Promise((r) => setTimeout(r, 200));
  }
});

$('lang').addEventListener('change', () => {
  try { localStorage.setItem('lang', $('lang').value); } catch {}
  if (image) translate();
});
$('again').addEventListener('click', translate);
$('stop').addEventListener('click', () => { run?.abort(); fail('Prevajanje je ustavljeno.', true); });

if (!getKey()) askKey();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
