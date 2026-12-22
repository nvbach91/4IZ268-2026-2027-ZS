const tripList = document.querySelector("#tripTable");
const tripSubmit = document.querySelector('#tripSubmit');
let trips = []
const storageKey = "helloWorld"

const displayTrips = () => {
    tripList.innerHTML = "";

    if (trips.length === 0) {
        tripList.innerHTML = '<tr><td>Žádné jízdy zatím nejsou uložené</td></tr>';
        return;
    }

    for (let i = 0; i < trips.length; i++) {
        const row = createTripRow(trips[i]);
        tripList.append(row);
    }
};

const createTripRow = (trip) => {
    const tr = document.createElement("tr");

    const values = [trip.date, trip.reason, trip.from, trip.to, trip.km];

    for (let i = 0; i < values.length; i++) {
        const td = document.createElement("td");
        td.textContent = values[i];
        tr.append(td);
    }
    const remove = document.createElement("button")
    const td = document.createElement("td");
    remove.textContent = "Smazat";
    remove.className = "removeTripButton";
    td.append(remove)
    tr.append(td)
    remove.addEventListener("click", () => {
    deleteTrip(trip.id);
    });


    return tr;
};

tripSubmit.addEventListener('submit',  (e) => {
    e.preventDefault();
    const formData = new FormData(tripSubmit);
    console.log(formData)
    const tripData = Object.fromEntries(formData)
    console.log(tripData)
    pridatJizdu(
        tripData.fromSubmit,
        tripData.toSubmit,
        tripData.dateSubmit,
        tripData.reasonSubmit,
        tripData.distanceSubmit
    );
    console.log(localStorage)
    tripSubmit.reset();
});

const deleteTrip = (id) => {
    loadTrips();
    const newTrips = [];

    for (let i = 0; i < trips.length; i++) {
        if (trips[i].id !== id) {
            newTrips.push(trips[i]);
        }
    }

    trips = newTrips;
    saveTrips();
    displayTrips();
};


const loadTrips = () => {
    const data = localStorage.getItem(storageKey);

    if (data !== null) {
        trips = JSON.parse(data);
    } else {
        trips = [];
    }
};

const saveTrips = () => {
    localStorage.setItem(storageKey, JSON.stringify(trips));
}

const getHighestTripsId = () => {
    let highestId = 0;

    for (let i = 0; i < trips.length; i++) {
        if (trips[i].id > highestId) {
            highestId = trips[i].id;
        }
    }

    return highestId;
};

const pridatJizdu = (from, to, date, reason, km) => {
    loadTrips();
    let highestId = getHighestTripsId();
    highestId++
    trips.push({
        id: highestId,
        from,
        to,
        date,
        reason,
        km
    });

    saveTrips();
    displayTrips();
}


displayTrips();
localStorage.clear();
pridatJizdu("Praha", "Brno", "16.6.2026", "prac", 360);
console.log(localStorage)
displayTrips();