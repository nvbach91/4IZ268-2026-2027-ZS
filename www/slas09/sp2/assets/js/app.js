(() => {
    "use strict";

    const FAVORITES_KEY = "vysocina-shelter-favorites";
    const LAST_SEARCH_KEY = "vysocina-shelter-last-search";
    const DEFAULT_TOWN_ID = "590266";
    const ANIMALS = ["dog", "cat"];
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
        townSelect: document.querySelector("#town-select")
    };
    const state = {
        animal: "dog",
        favorites: new Set(readStorage(FAVORITES_KEY, [])),
        recommendations: { dog: [], cat: [] },
        shardCache: new Map(),
        townId: "",
        towns: []
    };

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

    function distanceBetween(first, second) {
        const earthRadius = 6371;
        const toRadians = (degrees) => degrees * Math.PI / 180;
        const latitudeDifference = toRadians(second.latitude - first.latitude);
        const longitudeDifference = toRadians(second.longitude - first.longitude);
        const firstLatitude = toRadians(first.latitude);
        const secondLatitude = toRadians(second.latitude);
        const term = Math.sin(latitudeDifference / 2) ** 2
            + Math.cos(firstLatitude) * Math.cos(secondLatitude)
            * Math.sin(longitudeDifference / 2) ** 2;

        return earthRadius * 2 * Math.atan2(Math.sqrt(term), Math.sqrt(1 - term));
    }

    function createPhoneUrl(phone) {
        return `tel:${phone.replaceAll(" ", "")}`;
    }

    function createCard(recommendation) {
        const isFavorite = state.favorites.has(recommendation.name);
        const capacityLabel = state.animal === "dog" ? "Kapacita pro psy" : "Kapacita pro kočky";
        const favoriteText = isFavorite ? "Odebrat z oblíbených" : "Přidat do oblíbených";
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
                <p class="card-hours">${escapeHtml(recommendation.openingHours || "Návštěvní doba není uvedena")}</p>
                <div class="card-actions">
                    ${recommendation.website ? `<a href="${escapeHtml(recommendation.website)}" target="_blank" rel="noopener">Web útulku</a>` : ""}
                    <a class="primary-link" href="${escapeHtml(recommendation.routeUrl)}" target="_blank" rel="noopener">Trasa</a>
                </div>
            </article>`;
    }

    function renderResults() {
        const recommendations = state.recommendations[state.animal];
        elements.status.hidden = true;
        elements.results.innerHTML = recommendations.map(createCard).join("");
        elements.emptyState.hidden = recommendations.length > 0;
    }

    function showLoading(message) {
        elements.status.hidden = false;
        elements.status.className = "status";
        elements.status.innerHTML = `<span class="spinner" aria-hidden="true"></span>${message}`;
        elements.results.innerHTML = "";
        elements.emptyState.hidden = true;
    }

    function showError(message, retryTarget) {
        elements.status.hidden = false;
        elements.status.className = "status is-error";
        elements.status.innerHTML = `${message} <button type="button" data-retry="${retryTarget}">Zkusit znovu</button>`;
        elements.results.innerHTML = "";
        elements.emptyState.hidden = true;
    }

    function setFormDisabled(isDisabled) {
        elements.townSelect.disabled = isDisabled;
        elements.submitButton.disabled = isDisabled;
        elements.locationButton.disabled = isDisabled;
    }

    function getTown(townId) {
        return state.towns.find((town) => town.id === townId);
    }

    async function fetchJson(url) {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return response.json();
    }

    async function fetchTownRecommendations(townId) {
        const { shard } = getTown(townId);

        if (!state.shardCache.has(shard)) {
            state.shardCache.set(shard, await fetchJson(`data/recommendations/${shard}.json`));
        }

        return state.shardCache.get(shard)[townId];
    }

    async function loadRecommendations() {
        const requestedTownId = state.townId;

        if (!state.shardCache.has(getTown(requestedTownId).shard)) {
            showLoading("Načítám útulky pro vybranou obec...");
        }

        try {
            const recommendations = await fetchTownRecommendations(requestedTownId);

            if (requestedTownId === state.townId) {
                state.recommendations = recommendations;
                renderResults();
            }
        } catch (error) {
            if (requestedTownId === state.townId) {
                showError("Útulky se nepodařilo načíst.", "results");
            }
        }
    }

    function updateUrl(pushEntry) {
        const url = new URL(location.href);
        url.search = "";
        url.searchParams.set("town", state.townId);
        url.searchParams.set("animal", state.animal);
        history[pushEntry ? "pushState" : "replaceState"]({}, "", url);
        writeStorage(LAST_SEARCH_KEY, { townId: state.townId, animal: state.animal });
    }

    function readInitialState() {
        const parameters = new URLSearchParams(location.search);
        const lastSearch = readStorage(LAST_SEARCH_KEY, {});
        const townId = parameters.get("town") ?? lastSearch.townId;
        const animal = parameters.get("animal") ?? lastSearch.animal;
        state.townId = state.towns.some((town) => town.id === townId) ? townId : DEFAULT_TOWN_ID;
        state.animal = ANIMALS.includes(animal) ? animal : "dog";
        elements.townSelect.value = state.townId;
        elements.form.elements.animal.value = state.animal;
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

    function validateForm() {
        const townIsSelected = state.towns.some((town) => town.id === elements.townSelect.value);
        elements.townSelect.setAttribute("aria-invalid", String(!townIsSelected));
        elements.townError.textContent = townIsSelected ? "" : "Vyberte obec ze seznamu.";

        if (!townIsSelected) {
            elements.townSelect.focus();
        }

        return townIsSelected;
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

            const coordinates = { latitude, longitude };
            const nearestTown = state.towns.reduce((nearest, town) =>
                distanceBetween(coordinates, town) < distanceBetween(coordinates, nearest) ? town : nearest
            );
            state.townId = nearestTown.id;
            state.animal = elements.form.elements.animal.value;
            elements.townSelect.value = nearestTown.id;
            elements.townError.textContent = `${locationName}: použita obec ${nearestTown.name}.`;
            updateUrl(true);
            await loadRecommendations();
        } catch (error) {
            elements.townError.textContent = GEOLOCATION_ERRORS[error.code] ?? "Polohu se nepodařilo zpracovat.";
        } finally {
            elements.locationButton.disabled = false;
            elements.locationButton.textContent = "Použít mou polohu";
        }
    }

    function populateTownSelect() {
        const options = state.towns
            .map((town) => `<option value="${escapeHtml(town.id)}">${escapeHtml(town.name)}</option>`)
            .join("");
        elements.townSelect.innerHTML = `<option value="">Vyberte obec...</option>${options}`;
    }

    async function loadTowns() {
        showLoading("Načítám seznam obcí...");
        setFormDisabled(true);

        try {
            state.towns = await fetchJson("data/towns.json");
            populateTownSelect();
            readInitialState();
            setFormDisabled(false);
            updateUrl(false);
            await loadRecommendations();
        } catch (error) {
            showError("Seznam obcí se nepodařilo načíst.", "towns");
        }
    }

    function bindEvents() {
        elements.form.addEventListener("submit", (event) => {
            event.preventDefault();

            if (!validateForm()) {
                return;
            }

            const townId = elements.townSelect.value;
            const animal = elements.form.elements.animal.value;
            const isChanged = townId !== state.townId || animal !== state.animal;
            state.townId = townId;
            state.animal = animal;
            updateUrl(isChanged);
            loadRecommendations();
        });

        elements.townSelect.addEventListener("change", () => {
            elements.townError.textContent = "";
            elements.townSelect.removeAttribute("aria-invalid");
        });

        elements.locationButton.addEventListener("click", useCurrentLocation);

        elements.results.addEventListener("click", (event) => {
            const favoriteButton = event.target.closest(".favorite-button");

            if (favoriteButton) {
                toggleFavorite(decodeURIComponent(favoriteButton.dataset.id));
            }
        });

        elements.status.addEventListener("click", (event) => {
            const retryTarget = event.target.dataset.retry;

            if (retryTarget === "towns") {
                loadTowns();
            } else if (retryTarget === "results") {
                loadRecommendations();
            }
        });

        window.addEventListener("popstate", () => {
            readInitialState();
            loadRecommendations();
        });
    }

    bindEvents();
    loadTowns();
})();
