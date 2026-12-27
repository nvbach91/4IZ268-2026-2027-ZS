# Kontrola složení kosmetiky

Semestrální práce SP2, předmět 4IZ268 Webové technologie, VŠE v Praze (ZS 2026/2027).
Autor: Egor Zolotko (zole02).

Jednostránková aplikace, která najde kosmetický produkt a ukáže jeho složení.
Složky, kterým se uživatel chce vyhnout, ve složení označí.
Je pro lidi, kteří si chtějí před nákupem nebo použitím zkontrolovat složení kosmetiky.
Aplikace nehodnotí, jestli je produkt bezpečný.

## Funkce

- **Hledání podle názvu nebo značky.** Zobrazí nejvýš 20 karet s fotkou, názvem a značkou.
- **Hledání podle čárového kódu.** Text z 8 až 14 číslic se bere jako čárový kód. Když produkt existuje, rovnou se otevře jeho detail.
- **Detail produktu.** Ukáže fotku, název, značku, čárový kód a seznam složek.
- **Nežádoucí složky.** Uživatel si složky přidává a odebírá. Ve složení jsou označené červeně, tučně a slovem „(nežádoucí)“. Nad složením je věta „Nalezeno X z Y vašich nežádoucích složek“.
- **Moje produkty.** Produkt se uloží tlačítkem v detailu a odebere v seznamu. Klik na název otevře detail z uložených dat bez nového dotazu na API.
- **Zprávy pro uživatele.** Aplikace ukáže hlášku při špatném vstupu, při chybě a když se nic nenajde.

## Jak to funguje

1. Uživatel odešle formulář a JavaScript zkontroluje text.
2. Zobrazí se spinner a `fetch` stáhne data z API.
3. Z produktů se vytvoří karty a vloží se na stránku.
4. Po kliknutí na kartu se otevře detail. Složení přišlo už s výsledky hledání, proto se nic dalšího nestahuje.
5. Složení se rozdělí podle čárek a porovná se seznamem nežádoucích složek.
6. Uložené produkty a nežádoucí složky se zapíšou do localStorage.

```text
formulář
   ↓
validace ── chyba ──→ hláška pod polem
   ↓
fetch (spinner) ── chyba / nic nenalezeno ──→ zpráva pod formulářem
   ↓
karty výsledků
   ↓  klik na kartu (u čárového kódu se detail otevře sám)
detail produktu
   ↓
označení nežádoucích složek
   ↓  tlačítko Uložit
localStorage → seznam Moje produkty
```

## Použité technologie a API

- HTML, CSS a JavaScript bez knihoven (vanilla JS)
- `fetch` a `async/await` pro stahování dat
- DOM API pro tvorbu prvků (`createElement`, `textContent`, `replaceChildren`)
- localStorage pro uložení seznamů
- písmo Jost z Google Fonts

Data jsou z [Open Beauty Facts](https://world.openbeautyfacts.org/). API nepotřebuje klíč.
Server posílá hlavičku `Access-Control-Allow-Origin: *` (CORS), proto jde API volat přímo z prohlížeče.

Hledání podle názvu nebo značky, produkty jsou v poli `products`:

```text
https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,brands,ingredients_text,image_front_url&search_terms=<text>
```

Produkt podle čárového kódu, `status` je 1 (nalezeno) nebo 0 (nenalezeno) a data jsou v `product`:

```text
https://world.openbeautyfacts.org/api/v2/product/<kód>.json?fields=code,product_name,brands,ingredients_text,image_front_url
```

| Pole z API         | Co to je             |
| ------------------ | -------------------- |
| `code`             | čárový kód           |
| `product_name`     | název                |
| `brands`           | značka               |
| `ingredients_text` | složení jako text    |
| `image_front_url`  | adresa fotky         |

Data do databáze přidávají sami uživatelé. Mohou být neúplná nebo nepřesná.

## Struktura projektu

```text
sp2/
├── index.html     jediná stránka aplikace
├── css/main.css   styly, spinner a responzivita
├── js/main.js     logika (validace, fetch, DOM, localStorage)
├── favicon.svg    ikona webu
└── README.md      tento soubor
```

## localStorage

| Klíč                  | Formát (uložený jako JSON text)                                   |
| --------------------- | ----------------------------------------------------------------- |
| `kosmetika-nezadouci` | pole textů, např. `["parfum", "lanolin"]`                         |
| `kosmetika-produkty`  | pole objektů `{ code, name, brand, ingredients, image }`          |

Data zůstanou v prohlížeči i po zavření stránky. Při načtení se použijí jen položky správného typu.
Poškozený JSON se bere jako prázdný seznam.

## Ošetření chyb a omezení

**Validace**

- Hledání nesmí být prázdné a musí mít alespoň 2 znaky.
- Samé číslice musí mít délku 8 až 14, jinak se ukáže chyba čárového kódu.
- Nežádoucí složka musí mít alespoň 2 znaky a nesmí už být v seznamu. Na velikosti písmen nezáleží.

**Chyby**

- Neznámý čárový kód: API vrátí stav 404. Aplikace to nebere jako chybu a napíše, že produkt nebyl nalezen.
- Chyba serveru (jiný chybový stav než 404): hláška, že databáze neodpovídá.
- Výpadek internetu: hláška, že se data nepodařilo načíst.
- Během stahování jsou pole a tlačítko Hledat vypnuté, takže nejde poslat druhý dotaz.
- Chybějící složení: v detailu je informace, že složení v databázi chybí.
- Chybějící nebo nefunkční fotka: místo ní je šedý blok „Bez obrázku“.

**Omezení**

- Nejlépe funguje hledání latinkou. Složky je potřeba psát tak, jak jsou na obalu, většinou latinsky nebo anglicky (např. `parfum`).
- Hledá se část textu, proto může vzniknout falešná shoda. Například `alcohol` označí i „Cetearyl Alcohol“.
- Složení se dělí podle každé čárky. Název s čárkou uvnitř, např. „1,2-Hexanediol“, se rozdělí na dvě části.
- Hodně produktů v databázi nemá složení vyplněné.

## Jak projekt spustit

- **Lokálně:** ve VS Code kliknout pravým tlačítkem na `index.html` a zvolit **Open with Live Server**. Nic se neinstaluje ani nesestavuje.
- **Online:** <https://eso.vse.cz/~zole02/sp2/>

Pro hledání je potřeba internet.

## Ukázky pro vyzkoušení

Tyto čárové kódy měly 20. 12. 2026 v API složení i fotku:

| Čárový kód    | Produkt                           | Nežádoucí složka na zkoušku |
| ------------- | --------------------------------- | --------------------------- |
| 42164104      | NIVEA Creme                       | paraffinum, lanolin         |
| 3337875696548 | La Roche-Posay Lipikar Baume AP+M | dimethicone                 |
| 3610340670947 | Garnier Ultra Doux                | lauryl sulfate              |
| 80466468      | Dove deodorant stick Original     | aluminum, parfum            |
| 7891024133545 | Colgate Herbal                    | sodium lauryl sulfate       |

- Slova pro hledání: `nivea`, `nivea creme`, `garnier`, `dove`, `colgate`. Každé vrátilo 20 produktů, ale jen část z nich měla složení.
- Nic nenalezeno: `xqzwvkjq` nebo čárový kód `99999999999994`.
- Chyba validace: `123`.
- Falešná shoda: nežádoucí složka `alcohol` u kódu 80466468 označí „Cetearyl Alcohol“.

## Splněné požadavky předmětu

- [x] AJAX: data z API přes `fetch`
- [x] `async/await`
- [x] Manipulace s DOM: karty, detail a seznamy vytváří JavaScript
- [x] localStorage: nežádoucí složky a uložené produkty
- [x] Ošetření chyb: `try/catch/finally` a hlášky pro uživatele
- [x] Spinner při načítání
- [x] Validace obou formulářů
- [x] Žádné globální proměnné: kód je uvnitř jedné funkce (IIFE)
- [x] Sémantické HTML: `header`, `main`, `section`, `footer`, `label` u polí
