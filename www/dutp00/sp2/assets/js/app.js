// API klic
const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6NDg0NywiaWF0IjoxNzcxODY2MjA4LCJleHAiOjExNzcxODY2MjA4LCJpc3MiOiJnb2xlbWlvIiwianRpIjoiYTRkNWNmOTItMDQzMC00MjZiLTlhNWMtMTk2YmNiYzlkZThkIn0.lIpLQpWR-AVVgjYTqN1jxuzCTQ8Mx_3Cg3Q03adTSOA';

// seznam v HTML kam vypisujeme odjezdy
const list = document.getElementById('list');

// nactene odjezdy metra
let departures = [];

// nacte odjezdy z API
async function loadDepartures() {
  // nazev stanice z textoveho pole
  const stop = document.getElementById('stop').value;

  // sestavime adresu pro API
  // names = nazev stanice
  // limit = max pocet odjezdu
  // minutesAfter = jak daleko dopredu v minutach
  const url = 'https://api.golemio.cz/v2/pid/departureboards'
    + '?names=' + encodeURIComponent(stop)
    + '&limit=20&minutesAfter=60';

  // posleme pozadavek na API
  // klic posilame v hlavicce
  // await = pockame nez prijde odpoved
  const response = await fetch(url, { headers: { 'X-Access-Token': API_KEY } });

  // kdyz API vrati chybu tak ji vypiseme a skoncime
  if (!response.ok) {
    list.innerHTML = '<li>Chyba: ' + response.status + '</li>';
    return;
  }

  // prevedeme odpoved z textu na JS objekt
  const data = await response.json();

  // vypis cele odpovedi do konzole
  console.log(data);

  // nechame jen metro
  // route.type 1 = metro
  departures = data.departures.filter(d => d.route.type === 1);

  // hned vykreslime seznam
  render();
}

// vykresli seznam odjezdu s odpoctem
function render() {
  // vymazeme stary obsah seznamu
  list.innerHTML = '';

  // aktualni cas v milisekundach
  const now = Date.now();

  // projdeme kazdy odjezd
  departures.forEach(d => {
    // cas odjezdu vcetne zpozdeni v milisekundach
    const time = new Date(d.departure_timestamp.predicted).getTime();

    // kolik sekund zbyva do odjezdu
    // Math.max hlida aby to neslo do minusu
    const sec = Math.max(0, Math.round((time - now) / 1000));

    // prevod na minuty a sekundy
    const min = Math.floor(sec / 60);
    // padStart doplni nulu napred napr 5 na 05
    const s = String(sec % 60).padStart(2, '0');

    // vytvorime novou polozku seznamu
    const li = document.createElement('li');

    // text polozky napr A → Nemocnice Motol: 2:05
    li.textContent = d.route.short_name + ' → ' + d.trip.headsign + ': ' + min + ':' + s;

    // pridame polozku do seznamu na strance
    list.appendChild(li);
  });

  // kdyz zadne metro nejede tak to napiseme
  if (departures.length === 0) list.innerHTML = '<li>Žádné odjezdy metra</li>';
}

// po kliknuti na tlacitko nacti odjezdy
document.getElementById('load').addEventListener('click', loadDepartures);

// kazdou sekundu prekresli seznam
setInterval(render, 1000);
