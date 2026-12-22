# Book Journal – SP2 (4IZ268)

Osobní digitální čtenářský deník a správce knihovny vytvořený jako single-page aplikace (SPA) v čistém JavaScriptu.

## Struktura projektu

```text
sp2/
├── index.html          # Hlavní HTML kostra SPA aplikace (3 sekce + modální okno)
├── css/
│   └── style.css       # Responzivní styly aplikace
├── js/
│   ├── storage.js      # CRUD operace nad Local Storage + ukázková data
│   ├── api.js          # AJAX komunikace s Google Books API (Fetch API)
│   ├── stats.js        # Výpočet statistik a vykreslení grafů (Chart.js)
│   └── app.js          # Logika SPA, URL hash routing, filtry, řazení, události
├── assets/
│   └── no-cover.svg    # Výchozí zástupná obálka knihy
└── README.md           # Popis projektu
```

## Co pilotní verze obsahuje

- **Single-page aplikace (SPA)** s hash routingem (`#library`, `#search?q=...`, `#stats`) a funkční historií prohlížeče (tlačítka Zpět/Vpřed).
- **Vyhledávání knih přes Google Books API (Fetch API / AJAX)** – používá oba endpointy:
  - `GET /books/v1/volumes?q={searchQuery}`
  - `GET /books/v1/volumes/{volumeId}`
- **Osobní knihovna uložená v Local Storage** – rozdělení do kategorií *Právě čtu*, *Přečteno*, *Chci přečíst*.
- **CRUD operace** – přidání knihy z API i ručně, úprava údajů (stav, hodnocení hvězdičkami, strany, data, poznámky/recenze), smazání knihy.
- **Filtrování a řazení** podle stavu čtení, názvu/autora, žánru, hodnocení i počtu stran.
- **Statistiky a roční čtenářský cíl** s vizualizací pomocí **Chart.js** (sloupcový graf po měsících + koláčový graf rozložení stavů).
- **Tlačítko „Načíst ukázkové knihy“** na prázdné knihovně pro rychlé otestování aplikace.

## Použité technologie

- HTML5, CSS3 (responzivní layout přes Grid a Flexbox)
- Čistý JavaScript (ES6+, bez nutnosti jQuery díky Fetch API a modernímu DOM API)
- [Google Books API](https://developers.google.com/books/docs/v1/using)
- [Chart.js](https://www.chartjs.org/) (načítáno přes jsDelivr CDN)
- Web Storage API (`localStorage`)

## Spuštění

Stačí otevřít `index.html` v moderním prohlížeči nebo nahrát obsah složky na webový server (např. `eso.vse.cz`). Není potřeba žádný build nástroj ani instalace balíčků.
