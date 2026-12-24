# Prevajalnik

PWA: slikaj besedilo ali naloži print screen, preberi prevod in ga izvozi v Word (`.docx`).

https://urol26.github.io/prevajalnik-STEVI/

## Uporaba

1. Odpri povezavo na telefonu in jo dodaj na začetni zaslon (iPhone: Safari → Deli → Dodaj na začetni zaslon).
2. Ob prvem zagonu poskeniraj QR kodo za aktivacijo (ključa ni mogoče vpisati ročno). Na iPhonu to naredi v aplikaciji na začetnem zaslonu, ker ne deli shrambe s Safarijem.
3. Izberi jezik, tapni *Odpri kamero* ali *Naloži sliko*. Prevod se pokaže sam, *Izvozi v Word* ga shrani.

Ključ je shranjen samo na napravi (`localStorage`), nikoli v kodi. Slika se pošlje storitvi Claude v prevod, aplikacija je ne shranjuje.

## Aktivacija s QR kodo

1. V Claude Console naredi za vsako osebo svoj API ključ (tako lahko dostop odvzameš samo njej).
2. Odpri https://urol26.github.io/prevajalnik-STEVI/aktivacija/, prilepi ključ, vpiši ime in tapni *Pokaži QR kodo*.
3. Oseba v aplikaciji tapne *Poskeniraj QR kodo* in usmeri kamero v kodo.

Koda vsebuje ključ, zato jo pokaži samo tej osebi. Stran ključa ne shrani in ga ob zaprtju pobriše.

## Razvoj

Navadne statične datoteke, brez gradnje: `python3 -m http.server`, nato http://localhost:8000. GitHub Pages objavlja vejo `main`.

- `index.html`, `style.css`, `app.js` – zaslon in obnašanje
- `claude.js` – API ključ, model in navodila za prevod
- `activation.js` – zapis kode za aktivacijo, `aktivacija/` – stran, ki nariše QR kodo
- `word.js` – izdelava Wordove datoteke
- `sw.js` – odpiranje brez interneta; nove datoteke dodaj na seznam `FILES`
- `vendor/` – knjižnice [docx](https://github.com/dolanmiu/docx) 9.5.1 (MIT), [jsQR](https://github.com/cozmo/jsQR) 1.4.0 (Apache 2.0), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT), `fonts/` – Albert Sans (OFL)
