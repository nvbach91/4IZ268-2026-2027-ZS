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
App.$departureList = null;

App.findElements = () => {
  App.$main = $('#app-main');
  App.$title = $('#page-title');
  App.$stationSelect = $('#station-select');
  App.$message = $('#message');
  App.$loader = $('#loader');
  App.$board = $('#board');
  App.$departureList = $('#departure-list');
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
App.clearSelect = () => {
  App.$stationSelect.val([]);
  App.startSelect2('vyhledejte jinou stanici');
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

// spocita, kolik sekund zbyva do odjezdu
// (kdyz uz vlak odjel, vyjde zaporne cislo)
App.getSecondsLeft = (departure) => {
  // predicted = cas odjezdu vcetne zpozdeni
  const departureTime = new Date(departure.departure_timestamp.predicted);
  return Math.round((departureTime - Date.now()) / 1000);
};

// z poctu sekund udela text, napr. 125 -> "2:05"
App.formatTime = (totalSeconds) => {
  const minutes = Math.floor(totalSeconds / 60);
  // padStart doplni nulu na zacatek, napr. "5" -> "05"
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

// vykresli seznam odjezdu (vola se kazdou sekundu kvuli odpoctu)
App.showDepartures = () => {
  // kdyz neni vybrana stanice nebo jeste nemame data, neni co kreslit
  if (!App.currentStation || App.departures === null) {
    return;
  }

  // vlaky, ktere uz odjely, vyhodime
  const upcomingDepartures = App.departures.filter((departure) => {
    return App.getSecondsLeft(departure) >= 0;
  });

  // nejdriv si vsechny <li> pripravime do pole...
  const items = upcomingDepartures.map((departure) => {
    const line = departure.route.short_name; // napr. "C"
    const direction = departure.trip.headsign; // napr. "Haje"
    const time = App.formatTime(App.getSecondsLeft(departure));

    return $('<li>').addClass('departure-list__item').text(`${line} → ${direction}: ${time}`);
  });

  // kdyz zadne metro nejede, ukazeme aspon informaci
  if (items.length === 0) {
    items.push($('<li>').addClass('departure-list__item').text('Žádné odjezdy metra'));
  }

  // ...a pak stary obsah smazeme a vlozime novy najednou
  App.$departureList.empty().append(items);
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
  App.$departureList.empty();
  App.$board.prop('hidden', false);

  // a nacteme odjezdy z API
  App.loadDepartures(station);
};

// zavola se, kdyz uzivatel vybere stanici v nabidce Select2
App.onStationSelected = (event) => {
  const name = event.params.data.id;

  // kontrola vstupu: prijmeme jen stanici, ktera je v nasem seznamu
  const station = App.findStation(name);
  if (!station) {
    return;
  }

  App.selectStation(station);

  // Select2 ted jeste zavira nabidku, proto pole vyprazdnime
  // az o chvilku pozdeji (setTimeout s 0 = hned jak bude volno)
  setTimeout(App.clearSelect, 0);
};

// ---------------------------------------------------------------
// SPUSTENI APLIKACE
// ---------------------------------------------------------------

App.init = () => {
  App.findElements();
  App.fillStationSelect();
  App.startSelect2('např. Chodov');

  // co se ma stat, kdyz uzivatel vybere stanici
  App.$stationSelect.on('select2:select', App.onStationSelected);

  // kazdou sekundu prekreslime odjezdy, aby bezel odpocet
  // (jen prepocitava cas, nic nestahuje)
  setInterval(App.showDepartures, 1000);

  // kazdych 20 sekund stahneme z API cerstva data
  // (setInterval chce milisekundy, proto * 1000)
  setInterval(App.refreshDepartures, App.refreshSeconds * 1000);
};

// App.init se spusti, az bude cela stranka nactena
$(App.init);
