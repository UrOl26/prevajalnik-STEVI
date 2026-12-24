// Draws the activation QR code on this device. The key is never saved here and is wiped on leaving.
import { buildCode, loadScript, looksLikeKey } from '../activation.js';
import { checkKey } from '../claude.js';

const $ = (id) => document.getElementById(id);
let shown = 0;

function message(text) {
  $('msg').textContent = text;
  $('msg').hidden = !text;
}

function draw(text) {
  const qr = window.qrcode(0, 'M'); // 0 = smallest size that fits
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 4;
  const px = 8;
  const canvas = $('qr');
  canvas.width = canvas.height = (n + 2 * quiet) * px;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) ctx.fillRect((x + quiet) * px, (y + quiet) * px, px, px);
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('key').value.trim();
  const name = $('name').value.trim();
  if (!looksLikeKey(key)) return message('To ni API ključ. Začne se s sk-ant-.');
  message('');
  const mine = ++shown;
  try {
    await loadScript('../vendor/qrcode-generator-1.4.4.js');
  } catch {
    return message('Kode ni bilo mogoče narediti. Preveri internet in poskusi znova.');
  }
  if (mine !== shown) return;
  draw(buildCode(key, name));
  $('key').value = '';
  $('who').textContent = name ? `Koda za: ${name}` : 'Koda za aktivacijo';
  $('check').textContent = 'Preverjam ključ …';
  $('form').hidden = true;
  $('result').hidden = false;
  const works = await checkKey(key);
  if (mine !== shown) return;
  $('check').textContent =
    works === true
      ? '✓ Ključ deluje.'
      : works === false
        ? 'Ključ ne deluje (preklican ali napačen). Naredi novega.'
        : 'Ključa ni bilo mogoče preveriti. Preveri internet.';
});

function wipe() {
  shown++;
  $('form').reset();
  $('qr').width = $('qr').height = 0;
  $('result').hidden = true;
  $('form').hidden = false;
  message('');
}
$('wipe').addEventListener('click', wipe);
addEventListener('pagehide', wipe);
