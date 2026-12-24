# Prevajalnik

PWA: slikaj besedilo ali naloži print screen, preberi prevod in ga izvozi v Word (`.docx`).

https://urol26.github.io/prevajalnik-STEVI/

## Uporaba

1. Odpri povezavo na telefonu in jo dodaj na začetni zaslon (iPhone: Safari → Deli → Dodaj na začetni zaslon).
2. Ob prvem zagonu vpiši svoj Claude API ključ. Na iPhonu to naredi v aplikaciji na začetnem zaslonu, ker ne deli shrambe s Safarijem.
3. Izberi jezik, tapni *Odpri kamero* ali *Naloži sliko*. Prevod se pokaže sam, *Izvozi v Word* ga shrani.

Ključ je shranjen samo na napravi (`localStorage`), nikoli v kodi. Slika se pošlje storitvi Claude v prevod, aplikacija je ne shranjuje.

## Razvoj

Navadne statične datoteke, brez gradnje: `python3 -m http.server`, nato http://localhost:8000. GitHub Pages objavlja vejo `main`.

- `index.html`, `style.css`, `app.js` – zaslon in obnašanje
- `claude.js` – API ključ, model in navodila za prevod
- `word.js` – izdelava Wordove datoteke
- `sw.js` – odpiranje brez interneta; nove datoteke dodaj na seznam `FILES`
- `vendor/` – knjižnica [docx](https://github.com/dolanmiu/docx) 9.5.1 (MIT), `fonts/` – Albert Sans (OFL)
