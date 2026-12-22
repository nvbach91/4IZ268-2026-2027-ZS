(() => {
    "use strict";

    const FAVORITES_KEY = "vysocina-shelter-favorites";
    const PHOTON_API_URL = "https://photon.komoot.io/api/";
    const OSRM_TABLE_URL = "https://router.project-osrm.org/table/v1/driving/";
    const TOWN_SEARCH_DEBOUNCE_MS = 300;
    const TOWN_SEARCH_LIMIT = 8;
    const VYSOCINA_BBOX = {
        maxLatitude: 49.9,
        maxLongitude: 16.5,
        minLatitude: 48.9,
        minLongitude: 14.8
    };
    const GEOLOCATION_ERRORS = {
        1: "Přístup k poloze je zakázaný. Povolte polohu pro tuto stránku v prohlížeči a v nastavení systému.",
        2: "Polohu zařízení se nepodařilo zjistit. Zkontrolujte zapnuté polohové služby systému.",
        3: "Zjištění polohy trvalo příliš dlouho. Zkuste to znovu."
    };

    const elements = {
        emptyState: document.querySelector("#empty-state"),
        locationButton: document.querySelector("#location-button"),
        form: document.querySelector("#search-form"),
        results: document.querySelector("#results"),
        status: document.querySelector("#status"),
        submitButton: document.querySelector("#search-form [type='submit']"),
        townError: document.querySelector("#town-error"),
        townOptions: document.querySelector("#town-options"),
        townSelect: document.querySelector("#town-select")
    };

    const state = {
        animal: "dog",
        favorites: new Set(readStorage(FAVORITES_KEY, [])),
        latestRequestId: 0,
        recommendations: { dog: [], cat: [] },
        selectedTown: null,
        shelterCache: new Map(),
        shelters: null,
        townLookupRequestId: 0,
        townSuggestions: []
    };

    let townLookupTimer = null;

    function readStorage(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key)) ?? fallback;
        } catch (error) {
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            return;
        }
    }

    function escapeHtml(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll("\"", "&quot;")
            .replaceAll("'", "&#039;");
    }

    function formatDistance(distance) {
        return new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 1 }).format(distance);
    }

    function createPhoneUrl(phone) {
        return `tel:${phone.replaceAll(" ", "")}`;
    }

    function parseCoordinate(value) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }

    function createTown({ name, label, latitude, longitude }) {
        const normalizedName = String(name || "").trim();
        const normalizedLabel = String(label || normalizedName).trim();
        const normalizedLatitude = parseCoordinate(latitude);
        const normalizedLongitude = parseCoordinate(longitude);

        if (!normalizedName || !normalizedLabel || normalizedLatitude === null || normalizedLongitude === null) {
            return null;
        }

        const key = `${normalizedName.toLowerCase()}|${normalizedLatitude.toFixed(5)}|${normalizedLongitude.toFixed(5)}`;

        return {
            key,
            label: normalizedLabel,
            latitude: normalizedLatitude,
            longitude: normalizedLongitude,
            name: normalizedName
        };
    }

    async function fetchJson(url, options = undefined) {
        const response = await fetch(url, options);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return response.json();
    }

    async function fetchTownSuggestions(query, bbox, limit) {
        const url = new URL(PHOTON_API_URL);
        url.searchParams.set("limit", String(limit));
        url.searchParams.set("bbox", `${bbox.minLongitude},${bbox.minLatitude},${bbox.maxLongitude},${bbox.maxLatitude}`);
        url.searchParams.set("q", query);
        url.searchParams.append("osm_tag", "place:city");
        url.searchParams.append("osm_tag", "place:town");
        url.searchParams.append("osm_tag", "place:village");
        const data = await fetchJson(url);
        const suggestions = [];
        const seen = new Set();

        for (const feature of data.features || []) {
            const properties = feature.properties || {};
            const coordinates = feature.geometry?.coordinates;

            if (!coordinates || coordinates.length < 2 || !String(properties.state || "").includes("Vysočina")) {
                continue;
            }

            const name = String(properties.name || properties.city || properties.town || properties.village || "").trim();

            if (!name) {
                continue;
            }

            const district = String(properties.district || properties.county || "").trim();
            const label = district && district.toLowerCase() !== name.toLowerCase() ? `${name} (${district})` : name;
            const town = createTown({
                name,
                label,
                latitude: coordinates[1],
                longitude: coordinates[0]
            });

            if (!town || seen.has(town.key)) {
                continue;
            }

            seen.add(town.key);
            suggestions.push(town);
        }

        return suggestions;
    }

    const isTownMatch = (town, query) => {
        const normalizedQuery = query.trim().toLowerCase();
        return normalizedQuery
            && (town.label.toLowerCase() === normalizedQuery || town.name.toLowerCase() === normalizedQuery);
    };

    function setFormDisabled(isDisabled) {
        elements.townSelect.disabled = isDisabled;
        elements.submitButton.disabled = isDisabled;
        elements.locationButton.disabled = isDisabled;
    }

    function renderStatus(message, options = {}) {
        const { clearResults = true, isError = false, retryTarget = "", showSpinner = false } = options;

        elements.status.hidden = false;
        elements.status.className = isError ? "status is-error" : "status";
        elements.status.innerHTML = showSpinner
            ? `<span class="spinner" aria-hidden="true"></span>${message}`
            : retryTarget
                ? `${message} <button type="button" data-retry="${retryTarget}">Zkusit znovu</button>`
                : escapeHtml(message);

        if (clearResults) {
            elements.results.innerHTML = "";
            elements.emptyState.hidden = true;
        }
    }

    function renderTownOptions() {
        elements.townOptions.innerHTML = state.townSuggestions
            .map((town) => `<option value="${escapeHtml(town.label)}"></option>`)
            .join("");
    }

    function getTownQueryMatch(query) {
        return state.townSuggestions.find((town) => isTownMatch(town, query)) || null;
    }

    async function lookupTowns(query, requestId) {
        try {
            const suggestions = await fetchTownSuggestions(query, VYSOCINA_BBOX, TOWN_SEARCH_LIMIT);

            if (requestId !== state.townLookupRequestId) {
                return;
            }

            state.townSuggestions = suggestions;
            renderTownOptions();

            const matchedTown = getTownQueryMatch(elements.townSelect.value);

            if (matchedTown) {
                state.selectedTown = matchedTown;
            }
        } catch (error) {
            if (requestId !== state.townLookupRequestId) {
                return;
            }

            state.townSuggestions = [];
            renderTownOptions();
            elements.townError.textContent = "Obce se nepodařilo načíst. Zkontrolujte připojení a zkuste hledání znovu.";
        }
    }

    function queueTownLookup(query) {
        clearTimeout(townLookupTimer);
        townLookupTimer = setTimeout(() => {
            lookupTowns(query, ++state.townLookupRequestId);
        }, TOWN_SEARCH_DEBOUNCE_MS);
    }

    async function ensureTownSelection() {
        const value = elements.townSelect.value.trim();

        if (!value) {
            return null;
        }

        if (state.selectedTown && isTownMatch(state.selectedTown, value)) {
            return state.selectedTown;
        }

        const matchedTown = getTownQueryMatch(value);

        if (matchedTown) {
            return matchedTown;
        }

        const freshSuggestions = await fetchTownSuggestions(value, VYSOCINA_BBOX, TOWN_SEARCH_LIMIT);
        state.townSuggestions = freshSuggestions;
        renderTownOptions();

        return freshSuggestions.find((town) => isTownMatch(town, value)) || freshSuggestions[0] || null;
    }

    async function loadShelters() {
        if (!state.shelters) {
            state.shelters = await fetchJson("data/shelters.json");
        }

        return state.shelters;
    }

    async function fetchRecommendationsFromApi(town, animal) {
        const shelters = await loadShelters();
        const candidates = shelters.filter((shelter) => shelter[animal] > 0);

        if (candidates.length === 0) {
            return [];
        }

        const coordinates = [town, ...candidates]
            .map((place) => `${place.longitude},${place.latitude}`)
            .join(";");
        const url = new URL(OSRM_TABLE_URL + coordinates);
        url.searchParams.set("sources", "0");
        url.searchParams.set("annotations", "duration,distance");
        const data = await fetchJson(url);

        if (data.code !== "Ok" || !Array.isArray(data.distances?.[0]) || !Array.isArray(data.durations?.[0])) {
            throw new Error("OSRM returned an invalid route table");
        }

        return candidates
            .map((shelter, index) => {
                const distanceMeters = data.distances[0][index + 1];
                const durationSeconds = data.durations[0][index + 1];

                if (!Number.isFinite(distanceMeters) || !Number.isFinite(durationSeconds)) {
                    return null;
                }

                return {
                    name: shelter.name,
                    address: shelter.address,
                    capacity: shelter[animal],
                    distanceMeters,
                    durationSeconds,
                    openingHours: shelter.openingHours,
                    phone: shelter.phone,
                    routeUrl: `https://mapy.com/fnc/v1/route?start=${town.longitude},${town.latitude}&end=${shelter.longitude},${shelter.latitude}&routeType=car_fast`,
                    website: shelter.website
                };
            })
            .filter(Boolean)
            .sort((first, second) => first.durationSeconds - second.durationSeconds
                || first.distanceMeters - second.distanceMeters)
            .slice(0, 3)
            .map(({ distanceMeters, durationSeconds, ...shelter }) => ({
                ...shelter,
                kilometers: Number((distanceMeters / 1000).toFixed(1)),
                minutes: Math.round(durationSeconds / 60)
            }));
    }

    async function fetchTownRecommendations(town, animal) {
        const cacheKey = `${town.key}:${animal}`;

        if (!state.shelterCache.has(cacheKey)) {
            state.shelterCache.set(cacheKey, await fetchRecommendationsFromApi(town, animal));
        }

        return state.shelterCache.get(cacheKey);
    }

    function createCard(recommendation) {
        const isFavorite = state.favorites.has(recommendation.name);
        const capacityLabel = state.animal === "dog" ? "Kapacita pro psy" : "Kapacita pro kočky";
        const favoriteText = isFavorite ? "Odebrat z oblíbených" : "Přidat do oblíbených";
        const openingHours = recommendation.openingHours || "Návštěvní doba není uvedena";
        const phone = recommendation.phone
            ? `<a href="${createPhoneUrl(recommendation.phone)}">${escapeHtml(recommendation.phone)}</a>`
            : "Telefon neuveden";

        return `
            <article class="shelter-card">
                <div class="card-topline">
                    <span class="card-rank" title="Pořadí ${recommendation.rank}">${recommendation.rank}</span>
                    <button class="favorite-button" type="button" data-id="${encodeURIComponent(recommendation.name)}"
                        aria-pressed="${isFavorite}" aria-label="${favoriteText}" title="${favoriteText}">
                        ${isFavorite ? "♥" : "♡"}
                    </button>
                </div>
                <h3>${escapeHtml(recommendation.name)}</h3>
                <p class="card-address">${escapeHtml(recommendation.address || "Adresa neuvedena")}</p>
                <div class="card-stats">
                    <div><strong>${recommendation.minutes} min</strong><small>${formatDistance(recommendation.kilometers)} km autem</small></div>
                    <div><strong>${recommendation.capacity}</strong><small>${capacityLabel}</small></div>
                </div>
                <p class="card-contact">${phone}</p>
                <p class="card-hours">${escapeHtml(openingHours)}</p>
                <div class="card-actions">
                    ${recommendation.website ? `<a href="${escapeHtml(recommendation.website)}" target="_blank" rel="noopener">Web útulku</a>` : ""}
                    <a class="primary-link" href="${escapeHtml(recommendation.routeUrl)}" target="_blank" rel="noopener">Trasa</a>
                </div>
            </article>`;
    }

    function renderResults() {
        const recommendations = [...state.recommendations[state.animal]]
            .sort((first, second) => first.minutes - second.minutes || first.kilometers - second.kilometers)
            .map((recommendation, index) => ({ ...recommendation, rank: index + 1 }));

        elements.status.hidden = false;
        elements.status.className = "status";
        elements.status.textContent = recommendations.length > 0
            ? `Nalezeny ${recommendations.length} útulky.`
            : "Nenalezen žádný útulek pro vybraná kritéria.";
        elements.results.innerHTML = recommendations.map(createCard).join("");
        elements.emptyState.hidden = recommendations.length > 0;
    }

    async function loadRecommendations() {
        const requestedTown = state.selectedTown;

        if (!requestedTown) {
            renderStatus("Vyberte obec a spusťte vyhledávání útulků.");
            return;
        }

        const requestId = ++state.latestRequestId;
        const requestedAnimal = state.animal;
        const cacheKey = `${requestedTown.key}:${requestedAnimal}`;
        setFormDisabled(true);

        if (!state.shelterCache.has(cacheKey)) {
            renderStatus("Načítám útulky pro vybranou obec...", { showSpinner: true });
        }

        try {
            const recommendations = await fetchTownRecommendations(requestedTown, requestedAnimal);

            if (requestId !== state.latestRequestId) {
                return;
            }

            if (requestedTown.key === state.selectedTown?.key && requestedAnimal === state.animal) {
                state.recommendations[requestedAnimal] = recommendations;
                renderResults();
            }
        } catch (error) {
            if (requestId !== state.latestRequestId) {
                return;
            }

            if (requestedTown.key === state.selectedTown?.key && requestedAnimal === state.animal) {
                renderStatus("Útulky se nepodařilo načíst z externího API.", {
                    isError: true,
                    retryTarget: "results"
                });
            }
        } finally {
            if (requestId === state.latestRequestId) {
                setFormDisabled(false);
            }
        }
    }

    function updateUrl(pushEntry) {
        const url = new URL(location.href);
        url.search = "";

        if (state.selectedTown) {
            url.searchParams.set("town", state.selectedTown.label);
            url.searchParams.set("lat", String(state.selectedTown.latitude));
            url.searchParams.set("lon", String(state.selectedTown.longitude));
        }

        url.searchParams.set("animal", state.animal);
        history[pushEntry ? "pushState" : "replaceState"]({}, "", url);
    }

    function readInitialState() {
        const parameters = new URLSearchParams(location.search);
        const animal = parameters.get("animal");
        const townLabel = parameters.get("town");
        const townLatitude = parseCoordinate(parameters.get("lat"));
        const townLongitude = parseCoordinate(parameters.get("lon"));

        const townFromUrl = townLabel && townLatitude !== null && townLongitude !== null
            ? createTown({
                name: townLabel,
                label: townLabel,
                latitude: townLatitude,
                longitude: townLongitude
            })
            : null;

        state.selectedTown = townFromUrl;
        state.animal = animal === "cat" ? "cat" : "dog";
        elements.form.elements.animal.value = state.animal;

        if (state.selectedTown) {
            elements.townSelect.value = state.selectedTown.label;
        }
    }

    function toggleFavorite(shelterName) {
        if (state.favorites.has(shelterName)) {
            state.favorites.delete(shelterName);
        } else {
            state.favorites.add(shelterName);
        }

        writeStorage(FAVORITES_KEY, [...state.favorites]);
        renderResults();

        const button = [...elements.results.querySelectorAll(".favorite-button")]
            .find((item) => decodeURIComponent(item.dataset.id) === shelterName);
        button?.focus();
    }

    function getBrowserPosition() {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: false,
                maximumAge: 300000,
                timeout: 10000
            });
        });
    }

    async function getLocationName(latitude, longitude) {
        const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
        url.searchParams.set("latitude", String(latitude));
        url.searchParams.set("longitude", String(longitude));
        url.searchParams.set("localityLanguage", "cs");
        const data = await fetchJson(url);
        return data.city || data.locality || "Moje poloha";
    }

    async function useCurrentLocation() {
        if (!("geolocation" in navigator)) {
            elements.townError.textContent = "Tento prohlížeč polohu nepodporuje.";
            return;
        }

        if (!window.isSecureContext) {
            elements.townError.textContent = "Poloha funguje jen na zabezpečené stránce (HTTPS nebo localhost).";
            return;
        }

        elements.locationButton.disabled = true;
        elements.locationButton.textContent = "Zjišťuji polohu...";
        elements.townError.textContent = "";

        try {
            const browserPosition = await getBrowserPosition();
            const { latitude, longitude } = browserPosition.coords;
            let locationName = "Neznámé místo";

            try {
                locationName = await getLocationName(latitude, longitude);
            } catch (error) {
                locationName = "Neznámé místo";
            }

            const selectedTown = createTown({
                name: locationName,
                label: locationName,
                latitude,
                longitude
            });

            if (!selectedTown) {
                throw new Error("Neplatná poloha");
            }

            state.selectedTown = selectedTown;
            state.animal = elements.form.elements.animal.value;
            state.townSuggestions = [];
            renderTownOptions();
            elements.townSelect.value = selectedTown.label;
            elements.townError.textContent = `${locationName}: použita aktuální poloha.`;
            updateUrl(true);
            await loadRecommendations();
        } catch (error) {
            elements.townError.textContent = GEOLOCATION_ERRORS[error.code] ?? "Polohu se nepodařilo zpracovat.";
        } finally {
            elements.locationButton.disabled = false;
            elements.locationButton.textContent = "Použít mou polohu";
        }
    }

    function bindEvents() {
        elements.form.addEventListener("submit", async (event) => {
            event.preventDefault();

            const previousTownKey = state.selectedTown?.key;
            let selectedTown;

            try {
                selectedTown = await ensureTownSelection();
            } catch (error) {
                state.selectedTown = null;
                elements.townSelect.setAttribute("aria-invalid", "true");
                elements.townError.textContent = "Obec se nepodařilo ověřit. Zkontrolujte připojení a zkuste to znovu.";
                elements.townSelect.focus();
                return;
            }

            state.selectedTown = selectedTown;

            if (!selectedTown) {
                elements.townSelect.setAttribute("aria-invalid", "true");
                elements.townError.textContent = "Vyberte obec z našeptávače.";
                elements.townSelect.focus();
                return;
            }

            const animal = elements.form.elements.animal.value;
            const isChanged = previousTownKey !== selectedTown.key || animal !== state.animal;
            state.animal = animal;
            elements.townSelect.value = selectedTown.label;
            elements.townError.textContent = "";
            elements.townSelect.removeAttribute("aria-invalid");
            updateUrl(isChanged);
            await loadRecommendations();
        });

        elements.townSelect.addEventListener("input", () => {
            elements.townError.textContent = "";
            elements.townSelect.removeAttribute("aria-invalid");
            const query = elements.townSelect.value.trim();
            state.selectedTown = getTownQueryMatch(query);

            if (query.length < 2) {
                state.townSuggestions = [];
                renderTownOptions();
                return;
            }

            queueTownLookup(query);
        });

        elements.locationButton.addEventListener("click", useCurrentLocation);

        elements.results.addEventListener("click", (event) => {
            const favoriteButton = event.target.closest(".favorite-button");

            if (favoriteButton) {
                toggleFavorite(decodeURIComponent(favoriteButton.dataset.id));
            }
        });

        elements.status.addEventListener("click", (event) => {
            if (event.target.dataset.retry === "results") {
                loadRecommendations();
            }
        });

        window.addEventListener("popstate", () => {
            readInitialState();

            if (state.selectedTown) {
                loadRecommendations();
            } else {
                renderStatus("Vyberte obec a spusťte vyhledávání útulků.");
            }
        });
    }

    bindEvents();
    setFormDisabled(false);
    readInitialState();

    if (state.selectedTown) {
        updateUrl(false);
        loadRecommendations();
    } else {
        renderStatus("Vyberte obec a spusťte vyhledávání útulků.");
    }
})();
