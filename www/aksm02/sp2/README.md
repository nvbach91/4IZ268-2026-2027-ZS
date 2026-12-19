# ORA – pilotní verze SP2 (0.3.2 – pilotní verze)

Semestrální práce z předmětu 4IZ268 (Webové technologie). ORA je katolická
webová aplikace pro modlitbu, čtení Bible a hledání bohoslužeb.

## Spuštění

Otevřete složku sp2 ve VS Code a spusťte index.html přes Live Server.
Alternativně spusťte v této složce `python -m http.server 8000`
a otevřete http://localhost:8000/. Nepoužívá se žádný backend ani API klíč.

## Implementace

- Jedna HTML stránka, čtyři obrazovky (Dnes, Růženec, Modlitby, Bohoslužby).
- Navigace pomocí URL hash a dynamické přepínání obsahu bez reloadu.
- AJAX (`fetch`) a zpracování JSON z veřejných API.
- Zobrazení výsledků pomocí DOM; ošetření chyb při načítání.
- Přepínání jazyků CZ/EN; jazyk, výběr modlitby, tajemství a postup v modlitbě jsou uloženy v localStorage.
- Interaktivních pět desátků růžence (55 korálků, 60 kroků modlitby).
  Úvodní a závěrečné modlitby celého růžence zatím nejsou součástí průvodce.
- Samostatná obrazovka devíti modliteb ve třech kategoriích v obou jazycích.
- Volba data pro kalendář i denní čtení; dostupnost závisí na zdrojovém API.
- Responzivní rozložení a grafický styl dle wireframu ORA.

## Struktura JavaScriptu

- `api.js` – adresy API, HTTP požadavky a převod odpovědi na JSON.
- `app.js` – změna obrazovky podle hashe, práce s DOM, načítání dat a jazyk.
- `rosary.js` – souřadnice korálků, výběr modlitby a počítání kroků.
- `translations.js` – české a anglické texty.

Souřadnice korálků jsou předem vypočítané a uložené v poli. Každý
korálek je tlačítko a jeho poloha se nastaví v procentech. Nejde o 3D model.
Kalendář a denní čtení mají oddělené funkce s ošetřením chyb.

## Datové zdroje

- [Bible API](https://bible-api.com/): veřejné JSON API, CORS, bez klíče.
  Bible kralická (CZ) a Douay-Rheims 1899 (EN) nejsou oficiální liturgické překlady.
- [LiturCal](https://liturcal.org/developers/): kalendář USA, CORS, bez klíče.
- [Catholic Readings API](https://github.com/cpbjr/catholic-readings-api):
  odkazy na čtení v angličtině, americký kalendář, CORS, bez klíče.
- [Mše v Praze](https://www.msevpraze.cz/) a
  [Bohoslužby](https://bohosluzby.cirkev.cz/): odkazy na externí přehledy.
  Přímé napojení Mše v Praze zatím není potvrzeno kvůli CORS a podmínkám využití.

U prvních tří zdrojů kontrola HTTP GET s Origin https://eso.vse.cz
(18. 12. 2026) vrátila HTTP 200 a Access-Control-Allow-Origin: *.
Funkčnost všech tří API byla ověřena u verze 0.1 v prohlížeči přes Live Server.
Verze 0.3 byla ověřena automatickým testem JavaScriptu s imitovanými odpověďmi API;
ještě je třeba ověřit vzhled a skutečné HTTP požadavky v prohlížeči a z eso.vse.cz.

## Grafické podklady

- Lokální písma Cormorant Garamond a Jost (SIL Open Font License;
  licence v assets/fonts/).
- Originální generované ilustrační obrázky krajkové podložky a růžence (v assets/).
  Dekorativní fotografie růžence neslouží jako přesné schéma korálků.
- Malba interiéru kostela (assets/church-painting.webp): obrázek dodaný autorkou
  projektu. Autor díla, původ reprodukce a podmínky užití zatím nebyly ověřeny;
  před veřejným publikováním je nutné doplnit zdroj a ověřit oprávnění k použití.
- Korálky jsou interaktivní HTML tlačítka se stínováním v CSS, nikoli WebGL
  nebo skutečný rotovatelný 3D model.

## Další vývoj

Český liturgický kalendář, rozšířená lokalizace čtení, úplný průvodce růžencem,
rotovatelný 3D model a integrace rozpisu bohoslužeb po ověření CORS.
