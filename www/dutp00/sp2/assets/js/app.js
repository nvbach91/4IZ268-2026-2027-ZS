'use strict';

// Vsechno co aplikace potrebuje dame do jednoho objektu App,
// abychom nezaplnovali globalni objekt window spoustou promennych
const App = {};

// ---------------------------------------------------------------
// NASTAVENI
// ---------------------------------------------------------------

// adresa API, ze ktereho bereme odjezdy
App.apiUrl = 'https://api.golemio.cz/v2/pid/departureboards';

// muj pristupovy klic ke Golemio API (https://api.golemio.cz/api-keys/)
App.apiKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NDg0NywiaWF0IjoxNzcxODY2MjA4LCJleHAiOjExNzcxODY2MjA4LCJpc3MiOiJnb2xlbWlvIiwianRpIjoiYTRkNWNmOTItMDQzMC00MjZiLTlhNWMtMTk2YmNiYzlkZThkIn0.lIpLQpWR-AVVgjYTqN1jxuzCTQ8Mx_3Cg3Q03adTSOA';

// jak casto (v sekundach) se maji znovu stahnout odjezdy z API
App.refreshSeconds = 20;

// kolik nejblizsich odjezdu ukazat v jedne karte (pro jeden smer)
App.departuresPerCard = 3;

// pod timto nazvem se ukladaji oblibene stanice do localStorage
App.favoritesStorageKey = 'metro-favorites';

// seznam stanic doplni soubor stations.js
App.stations = [];

// ---------------------------------------------------------------
// STAV APLIKACE (co je prave ted vybrane a nactene)
// ---------------------------------------------------------------

// prave vybrana stanice (na zacatku zadna)
App.currentStation = null;

// odjezdy metra nactene z API
// null = jeste nemame nic nacteno
App.departures = null;

// nazvy oblibenych stanic, napr. ['Chodov', 'Florenc']
App.favorites = [];

// ---------------------------------------------------------------
// ELEMENTY ZE STRANKY
// ---------------------------------------------------------------

// elementy si najdeme jen jednou a ulozime si je,
// abychom je pak nemuseli porad znovu hledat pres $('...')
// (dolar na zacatku nazvu = je to jQuery objekt)
App.$main = null;
App.$title = null;
App.$stationSelect = null;
App.$message = null;
App.$loader = null;
App.$board = null;
App.$directionCards = null;
App.$favoriteButton = null;
App.$favorites = null;
App.$favoriteList = null;

App.findElements = () => {
  App.$main = $('#app-main');
  App.$title = $('#page-title');
  App.$stationSelect = $('#station-select');
  App.$message = $('#message');
  App.$loader = $('#loader');
  App.$board = $('#board');
  App.$directionCards = $('#direction-cards');
  App.$favoriteButton = $('#favorite-button');
  App.$favorites = $('#favorites');
  App.$favoriteList = $('#favorite-list');
};

// ---------------------------------------------------------------
// VYHLEDAVANI STANICE (knihovna Select2)
// ---------------------------------------------------------------

// najde stanici v seznamu podle jmena
// kdyz takova stanice neexistuje, vrati undefined
App.findStation = (name) => {
  return App.stations.find((station) => station.name === name);
};

// vytvori barevna kolecka s pismeny linek, napr. A a C
App.createLineBadges = (lines) => {
  return lines.map((line) => {
    // napr. trida line-badge--a pro linku A (kvuli barve v CSS)
    return $('<span>')
      .addClass(`line-badge line-badge--${line.toLowerCase()}`)
      .text(line);
  });
};

// urcuje jak vypada jedna polozka v nabidce Select2
// (vlevo nazev stanice, vpravo kolecka s linkami)
App.formatStationOption = (option) => {
  const station = App.findStation(option.id);

  // kdyz stanici nezname, ukazeme jen obycejny text
  if (!station) {
    return option.text;
  }

  const $name = $('<span>').text(station.name);
  const $lines = $('<span>').addClass('station-option__lines').append(App.createLineBadges(station.lines));

  return $('<span>').addClass('station-option').append($name, $lines);
};

// vlozi vsechny stanice do <select> jako <option>
App.fillStationSelect = () => {
  // nejdriv si pripravime vsechny <option> do pole...
  const options = App.stations.map((station) => {
    // new Option(text, hodnota)
    return new Option(station.name, station.name);
  });

  // ...a pak je vlozime do stranky najednou (ne po jedne v cyklu)
  App.$stationSelect.append(options);
};

// zapne knihovnu Select2 na nasem <select>
// placeholder = sedy text v prazdnem poli
App.startSelect2 = (placeholder) => {
  // kdyz uz Select2 bezi, nejdriv ho vypneme (jinak nejde zmenit placeholder)
  if (App.$stationSelect.hasClass('select2-hidden-accessible')) {
    App.$stationSelect.select2('destroy');
  }

  App.$stationSelect.select2({
    placeholder: placeholder,
    language: 'cs',
    width: '100%',
    templateResult: App.formatStationOption,
  });
};

// vyprazdni vyhledavaci pole, aby v nem zase byl jen placeholder
// placeholder zalezi na tom, jestli uz je nejaka stanice vybrana
App.resetSelect = () => {
  App.$stationSelect.val([]);

  if (App.currentStation) {
    App.startSelect2('vyhledejte jinou stanici');
  } else {
    App.startSelect2('např. Chodov');
  }
};

// ---------------------------------------------------------------
// HLASKY
// ---------------------------------------------------------------

App.showMessage = (text) => {
  App.$message.text(text);
  App.$message.prop('hidden', false);
};

App.hideMessage = () => {
  App.$message.text('');
  App.$message.prop('hidden', true);
};

// ---------------------------------------------------------------
// SPINNER (tocici se kolecko pri nacitani)
// ---------------------------------------------------------------

App.showLoader = () => {
  App.$loader.prop('hidden', false);
};

App.hideLoader = () => {
  App.$loader.prop('hidden', true);
};

// ---------------------------------------------------------------
// NACITANI ODJEZDU Z API (AJAX)
// ---------------------------------------------------------------

App.loadDepartures = async (station) => {
  // spinner ukazeme jen pri prvnim nacteni stanice
  // (pri pravidelne obnove by stranka kazdych 20 s poskakovala)
  if (App.departures === null) {
    App.showLoader();
  }

  try {
    // posleme pozadavek na API pres jQuery AJAX
    // await = pockame, nez prijde odpoved
    const data = await $.ajax({
      url: App.apiUrl,
      method: 'GET',
      dataType: 'json',
      // klic posilame v hlavicce pozadavku
      headers: { 'X-Access-Token': App.apiKey },
      // parametry v adrese (?names=...&limit=...)
      data: {
        names: station.name, // nazev stanice
        limit: 100, // max. pocet odjezdu (vcetne autobusu a tramvaji se stejnym nazvem zastavky)
        minutesAfter: 60, // odjezdy v pristich 60 minutach
        // i odjezdy z posledni 2 minut, jinak API vlak vyradi uz ve chvili,
        // kdy do stanice prijede (a my bychom nikdy neukazali "Ve stanici");
        // vlaky, ktere uz opravdu odjely, si pak vyhodime sami
        minutesBefore: 2,
      },
    });

    // nez prisla odpoved, mohl uzivatel vybrat jinou stanici
    // v tom pripade tuhle starou odpoved zahodime
    if (station !== App.currentStation) {
      return;
    }

    // nechame jen metro (route.type 1 = metro)
    App.departures = data.departures.filter((departure) => departure.route.type === 1);
    App.hideMessage();
  } catch (error) {
    // sem se dostaneme, kdyz API vrati chybu nebo nejde internet

    // odpoved na starou stanici nas nezajima
    if (station !== App.currentStation) {
      return;
    }

    // stara data nemazeme, at uzivatel vidi aspon posledni znamy stav
    if (App.departures === null) {
      App.showMessage('Odjezdy se nepodařilo načíst. Zkontrolujte připojení k internetu.');
    } else {
      App.showMessage('Nepodařilo se načíst aktuální data, zobrazuji poslední známé odjezdy.');
    }
  } finally {
    // finally se provede vzdy, at uz se nacteni povedlo nebo ne
    // spinner schovame, jen kdyz jde o aktualni stanici
    // (jinak by zmizel, i kdyz se jeste nacita nove vybrana stanice)
    if (station === App.currentStation) {
      App.hideLoader();
    }
  }

  // vykreslime, co mame
  App.showDepartures();
};

// znovu nacte odjezdy pro prave vybranou stanici
// (vola se pravidelne kazdych App.refreshSeconds sekund)
App.refreshDepartures = () => {
  if (App.currentStation) {
    App.loadDepartures(App.currentStation);
  }
};

// ---------------------------------------------------------------
// VYKRESLENI ODJEZDU
// ---------------------------------------------------------------

// --- prace s casem (knihovna Day.js) ---

// spocita, kolik sekund zbyva do odjezdu
// (kdyz uz vlak odjel, vyjde zaporne cislo)
App.getSecondsLeft = (departure) => {
  // predicted = cas odjezdu vcetne zpozdeni, napr. "2026-12-30T14:32:00+01:00"
  const departureTime = dayjs(departure.departure_timestamp.predicted);
  const now = dayjs();

  // diff = rozdil mezi dvema casy, tady v sekundach
  return departureTime.diff(now, 'second');
};

// z poctu sekund udela text, napr. 103 -> "1min 43s"
App.formatCountdown = (totalSeconds) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  // kdyz zbyva min nez minuta, ukazeme jen sekundy, napr. "43s"
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}min ${seconds}s`;
};

// zjisti, jestli vlak prave stoji ve stanici
App.isAtStation = (departure) => {
  // 1) API to nekdy rekne primo
  if (departure.trip.is_at_stop) {
    return true;
  }

  // 2) jinak to pozname podle casu:
  //    vlak je ve stanici, kdyz uz prijel, ale jeste neodjel
  //    (na vychozi stanici prijezd chybi, tam to nepozname)
  if (!departure.arrival_timestamp.predicted) {
    return false;
  }

  const now = dayjs();
  const arrivalTime = dayjs(departure.arrival_timestamp.predicted);
  const departureTime = dayjs(departure.departure_timestamp.predicted);

  return now.isAfter(arrivalTime) && now.isBefore(departureTime);
};

// vrati cas odjezdu jako hodiny a minuty, napr. "14:32"
App.formatClock = (departure) => {
  return dayjs(departure.departure_timestamp.predicted).format('H:mm');
};

// --- rozdeleni odjezdu podle smeru ---

// z jednoho dlouheho seznamu odjezdu udela seznam smeru,
// kazdy smer ma svuj nazev, linku a svoje odjezdy, napr.:
// [ { name: 'Haje', line: 'C', departures: [...] },
//   { name: 'Letnany', line: 'C', departures: [...] } ]
App.groupByDirection = (departures) => {
  const directions = [];

  departures.forEach((departure) => {
    const directionName = departure.trip.headsign; // konecna stanice, napr. "Haje"

    // zkusime najit smer, ktery uz mame v seznamu
    let direction = directions.find((item) => item.name === directionName);

    // kdyz tam jeste neni, pridame ho
    if (!direction) {
      direction = {
        name: directionName,
        line: departure.route.short_name, // napr. "C"
        departures: [],
      };
      directions.push(direction);
    }

    // odjezd pridame k jeho smeru
    // (API vraci odjezdy uz serazene podle casu, takze poradi sedi)
    direction.departures.push(departure);
  });

  // seradime smery podle linky a pak podle abecedy,
  // aby karty pri kazdem prekresleni neposkakovaly
  directions.sort((first, second) => {
    const firstText = `${first.line} ${first.name}`;
    const secondText = `${second.line} ${second.name}`;
    return firstText.localeCompare(secondText, 'cs');
  });

  return directions;
};

// --- vytvoreni HTML ---

// vytvori jeden radek v karte: odpocet a vedle cas odjezdu
App.createDepartureRow = (departure) => {
  const $countdown = $('<span>').addClass('direction-card__countdown');

  if (App.isAtStation(departure)) {
    // vlak stoji ve stanici -> misto odpoctu napiseme "Ve stanici"
    $countdown.addClass('direction-card__countdown--at-station').text('Ve stanici');
  } else {
    // jinak ukazeme odpocet, napr. "1min 43s"
    const secondsLeft = App.getSecondsLeft(departure);
    $countdown.text(App.formatCountdown(secondsLeft));
  }

  // <time> je HTML tag pro cas, datetime obsahuje cas ve strojovem formatu
  const $clock = $('<time>')
    .addClass('direction-card__clock')
    .attr('datetime', departure.departure_timestamp.predicted)
    .text(App.formatClock(departure));

  return $('<li>').addClass('direction-card__row').append($countdown, $clock);
};

// vytvori kartu pro jeden smer (nadpis + nejblizsi odjezdy)
App.createDirectionCard = (direction) => {
  // nadpis karty: kolecko s linkou a nazev konecne stanice
  const $title = $('<h2>')
    .addClass('direction-card__title')
    .append(App.createLineBadges([direction.line]), $('<span>').text(direction.name));

  // vezmeme jen par nejblizsich odjezdu
  const nearestDepartures = direction.departures.slice(0, App.departuresPerCard);
  const rows = nearestDepartures.map((departure) => App.createDepartureRow(departure));

  const $list = $('<ol>').addClass('direction-card__list').append(rows);

  return $('<article>').addClass('direction-card').append($title, $list);
};

// vykresli karty s odjezdy (vola se kazdou sekundu kvuli odpoctu)
App.showDepartures = () => {
  // kdyz neni vybrana stanice nebo jeste nemame data, neni co kreslit
  if (!App.currentStation || App.departures === null) {
    return;
  }

  // 1) vlaky, ktere uz odjely, vyhodime
  //    nechame jen ty, ktere jeste stoji ve stanici (i kdyz maji trochu zpozdeni)
  //    nebo ktere teprve prijedou
  const upcomingDepartures = App.departures.filter((departure) => {
    return App.isAtStation(departure) || App.getSecondsLeft(departure) >= 0;
  });

  // 2) rozdelime odjezdy podle smeru
  const directions = App.groupByDirection(upcomingDepartures);

  // 3) pro kazdy smer pripravime kartu (zatim jen v poli, ne na strance)
  const cards = directions.map((direction) => App.createDirectionCard(direction));

  // kdyz zadne metro nejede, ukazeme aspon informaci
  if (cards.length === 0) {
    cards.push($('<p>').addClass('board__empty').text('Žádné odjezdy metra'));
  }

  // 4) stary obsah smazeme a vsechny karty vlozime najednou
  App.$directionCards.empty().append(cards);
};

// ---------------------------------------------------------------
// VYBER STANICE
// ---------------------------------------------------------------

App.selectStation = (station) => {
  App.currentStation = station;
  // odjezdy predchozi stanice zahodime
  App.departures = null;
  App.hideMessage();

  // zmenime nadpis stranky a titulek zalozky
  App.$title.text(`Stanice ${station.name}`);
  document.title = `${station.name} – Odjezdy metra`;

  // uz nejsme na uvodni obrazovce -> vyhledavani se posune nahoru
  App.$main.removeClass('app-main--start');

  // ukazeme prazdnou tabuli s odjezdy
  App.$directionCards.empty();
  App.$board.prop('hidden', false);

  // hvezdicka u nadpisu podle toho, jestli je stanice oblibena
  App.updateFavoriteButton();

  // a nacteme odjezdy z API
  App.loadDepartures(station);
};

// vrati aplikaci na uvodni obrazovku "Z jake stanice jedete?"
App.showStartScreen = () => {
  App.currentStation = null;
  App.departures = null;
  App.hideMessage();
  App.hideLoader();

  // puvodni nadpis a titulek zalozky
  App.$title.text('Z jaké stanice jedete?');
  document.title = 'Odjezdy metra';

  // vyhledavani zase doprostred, tabuli s odjezdy schovame
  App.$main.addClass('app-main--start');
  App.$directionCards.empty();
  App.$board.prop('hidden', true);

  // na uvodni obrazovce hvezdicku nepotrebujeme
  App.updateFavoriteButton();
};

// prejde na stanici, kterou uzivatel vybral (v nabidce nebo v oblibenych)
App.goToStation = (station) => {
  // kdyz stanice neexistuje nebo uz je vybrana, nic nemenime
  if (station && station !== App.currentStation) {
    App.selectStation(station);
    App.saveStationToUrl(station);
  }
};

// zavola se, kdyz uzivatel vybere stanici v nabidce Select2
App.onStationSelected = (event) => {
  const name = event.params.data.id;

  // kontrola vstupu: prijmeme jen stanici, ktera je v nasem seznamu
  const station = App.findStation(name);
  App.goToStation(station);

  // Select2 ted jeste zavira nabidku, proto pole vyprazdnime
  // az o chvilku pozdeji (setTimeout s 0 = hned jak bude volno)
  setTimeout(App.resetSelect, 0);
};

// ---------------------------------------------------------------
// OBLIBENE STANICE (ukladaji se do localStorage)
// localStorage = maly ulozny prostor v prohlizeci, data v nem
// zustanou i po zavreni prohlizece; uklada se jen text
// ---------------------------------------------------------------

// nacte oblibene stanice z localStorage
App.loadFavorites = () => {
  const savedText = localStorage.getItem(App.favoritesStorageKey);

  // zatim nic ulozeno neni
  if (!savedText) {
    App.favorites = [];
    return;
  }

  try {
    // ulozeny text prevedeme zpet na pole, napr. '["Chodov"]' -> ['Chodov']
    const savedNames = JSON.parse(savedText);

    // nechame jen stanice, ktere opravdu existuji
    // (v localStorage mohl nekdo neco rucne zmenit)
    App.favorites = savedNames.filter((name) => App.findStation(name));
  } catch (error) {
    // ulozena data jsou rozbita -> zacneme s prazdnym seznamem
    App.favorites = [];
  }
};

// ulozi oblibene stanice do localStorage
App.saveFavorites = () => {
  // localStorage umi ulozit jen text, proto pole prevedeme na text (JSON)
  localStorage.setItem(App.favoritesStorageKey, JSON.stringify(App.favorites));
};

// je stanice v oblibenych?
App.isFavorite = (station) => {
  return App.favorites.includes(station.name);
};

// prida stanici do oblibenych, nebo ji odebere, kdyz uz tam je
App.toggleFavorite = (station) => {
  if (App.isFavorite(station)) {
    // odebrani: nechame vsechny stanice krome teto
    App.favorites = App.favorites.filter((name) => name !== station.name);
  } else {
    // pridani na konec seznamu
    App.favorites.push(station.name);
  }

  App.saveFavorites();
  App.showFavorites();
  App.updateFavoriteButton();
};

// vykresli tlacitka s oblibenymi stanicemi pod vyhledavanim
App.showFavorites = () => {
  // kdyz zadne oblibene nejsou, celou cast schovame
  if (App.favorites.length === 0) {
    App.$favorites.prop('hidden', true);
    App.$favoriteList.empty();
    return;
  }

  // nejdriv si vsechna tlacitka pripravime do pole...
  const items = App.favorites.map((name) => {
    const $button = $('<button>')
      .attr('type', 'button')
      .addClass('favorites__button')
      .attr('data-station', name) // podle tohohle pak pozname, na co se kliklo
      .text(name);

    return $('<li>').append($button);
  });

  // ...a pak je vlozime najednou
  App.$favoriteList.empty().append(items);
  App.$favorites.prop('hidden', false);
};

// nastavi hvezdicku u nadpisu (plna = oblibena, prazdna = neoblibena)
App.updateFavoriteButton = () => {
  // na uvodni obrazovce hvezdicku schovame
  if (!App.currentStation) {
    App.$favoriteButton.prop('hidden', true);
    return;
  }

  const isFavorite = App.isFavorite(App.currentStation);

  if (isFavorite) {
    App.$favoriteButton.text('★').attr('aria-label', 'Odebrat z oblíbených');
  } else {
    App.$favoriteButton.text('☆').attr('aria-label', 'Přidat do oblíbených');
  }

  // title = bublina s textem po najeti mysi
  App.$favoriteButton
    .attr('aria-pressed', String(isFavorite))
    .attr('title', App.$favoriteButton.attr('aria-label'))
    .prop('hidden', false);
};

// klik na hvezdicku
App.onFavoriteButtonClick = () => {
  if (App.currentStation) {
    App.toggleFavorite(App.currentStation);
  }
};

// klik na nekterou oblibenou stanici
App.onFavoriteStationClick = (event) => {
  // currentTarget = tlacitko, na ktere se kliklo
  const name = $(event.currentTarget).attr('data-station');
  App.goToStation(App.findStation(name));
};

// ---------------------------------------------------------------
// STANICE V ADRESE URL (History API)
// napr. index.html?station=Chodov
// diky tomu jde odkaz poslat kamaradovi, stranku obnovit (F5)
// a fungujou tlacitka zpet/vpred v prohlizeci
// ---------------------------------------------------------------

// zapise vybranou stanici do adresy
App.saveStationToUrl = (station) => {
  // encodeURIComponent prevede diakritiku a mezery do tvaru, ktery muze byt v URL
  const newUrl = `?station=${encodeURIComponent(station.name)}`;

  // pushState zmeni adresu a prida zaznam do historie prohlizece,
  // ale stranku znovu nenacita
  history.pushState(null, '', newUrl);
};

// precte stanici z adresy a zobrazi ji
// (vola se pri nacteni stranky a pri kliknuti na zpet/vpred)
App.showStationFromUrl = () => {
  // URLSearchParams umi precist parametry za otaznikem v adrese
  const params = new URLSearchParams(window.location.search);
  const name = params.get('station'); // kdyz parametr chybi, vrati null

  // v adrese neni zadna stanice -> uvodni obrazovka
  if (!name) {
    App.showStartScreen();
    return;
  }

  // kontrola vstupu: v adrese muze byt cokoliv, treba preklep
  const station = App.findStation(name);
  if (!station) {
    App.showStartScreen();
    App.showMessage(`Stanice „${name}“ neexistuje. Vyberte stanici ze seznamu.`);
    return;
  }

  // stejnou stanici nema smysl nacitat znovu
  if (station !== App.currentStation) {
    App.selectStation(station);
  }
};

// zavola se, kdyz uzivatel klikne v prohlizeci na zpet nebo vpred
App.onHistoryChange = () => {
  App.showStationFromUrl();
  App.resetSelect();
};

// ---------------------------------------------------------------
// SPUSTENI APLIKACE
// ---------------------------------------------------------------

App.init = () => {
  App.findElements();
  App.fillStationSelect();

  // nacteme a ukazeme oblibene stanice
  App.loadFavorites();
  App.showFavorites();

  // kdyz je v adrese stanice, rovnou ji zobrazime
  App.showStationFromUrl();
  App.resetSelect();

  // co se ma stat, kdyz uzivatel vybere stanici
  App.$stationSelect.on('select2:select', App.onStationSelected);

  // klik na hvezdicku u nadpisu
  App.$favoriteButton.on('click', App.onFavoriteButtonClick);

  // klik na oblibenou stanici
  // (tlacitka vznikaji az pozdeji, proto posloucha cely seznam
  // a reaguje jen na kliknuti na .favorites__button)
  App.$favoriteList.on('click', '.favorites__button', App.onFavoriteStationClick);

  // co se ma stat, kdyz uzivatel klikne na zpet/vpred
  // (popstate je udalost prohlizece, proto ji posloucha window)
  $(window).on('popstate', App.onHistoryChange);

  // kazdou sekundu prekreslime odjezdy, aby bezel odpocet
  // (jen prepocitava cas, nic nestahuje)
  setInterval(App.showDepartures, 1000);

  // kazdych 20 sekund stahneme z API cerstva data
  // (setInterval chce milisekundy, proto * 1000)
  setInterval(App.refreshDepartures, App.refreshSeconds * 1000);
};

// App.init se spusti, az bude cela stranka nactena
$(App.init);
