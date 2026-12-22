$(function () {
    const ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl";

    // Zkratky týmů v ESPN API
    const NHL_TEAMS = [
        { idTeam: "ana", strTeam: "Anaheim Ducks" },
        { idTeam: "bos", strTeam: "Boston Bruins" },
        { idTeam: "buf", strTeam: "Buffalo Sabres" },
        { idTeam: "cgy", strTeam: "Calgary Flames" },
        { idTeam: "car", strTeam: "Carolina Hurricanes" },
        { idTeam: "chi", strTeam: "Chicago Blackhawks" },
        { idTeam: "col", strTeam: "Colorado Avalanche" },
        { idTeam: "cbj", strTeam: "Columbus Blue Jackets" },
        { idTeam: "dal", strTeam: "Dallas Stars" },
        { idTeam: "det", strTeam: "Detroit Red Wings" },
        { idTeam: "edm", strTeam: "Edmonton Oilers" },
        { idTeam: "fla", strTeam: "Florida Panthers" },
        { idTeam: "la",  strTeam: "Los Angeles Kings" },
        { idTeam: "min", strTeam: "Minnesota Wild" },
        { idTeam: "mtl", strTeam: "Montreal Canadiens" },
        { idTeam: "nsh", strTeam: "Nashville Predators" },
        { idTeam: "nj",  strTeam: "New Jersey Devils" },
        { idTeam: "nyi", strTeam: "New York Islanders" },
        { idTeam: "nyr", strTeam: "New York Rangers" },
        { idTeam: "ott", strTeam: "Ottawa Senators" },
        { idTeam: "phi", strTeam: "Philadelphia Flyers" },
        { idTeam: "pit", strTeam: "Pittsburgh Penguins" },
        { idTeam: "sj",  strTeam: "San Jose Sharks" },
        { idTeam: "sea", strTeam: "Seattle Kraken" },
        { idTeam: "stl", strTeam: "St. Louis Blues" },
        { idTeam: "tb",  strTeam: "Tampa Bay Lightning" },
        { idTeam: "tor", strTeam: "Toronto Maple Leafs" },
        { idTeam: "utah", strTeam: "Utah Hockey Club" },
        { idTeam: "van", strTeam: "Vancouver Canucks" },
        { idTeam: "vgk", strTeam: "Vegas Golden Knights" },
        { idTeam: "wsh", strTeam: "Washington Capitals" },
        { idTeam: "wpg", strTeam: "Winnipeg Jets" }
    ];

    const STORAGE_FAVS = "nhl_tracker_favorites";
    const STORAGE_NOTES = "nhl_tracker_notes";

    let teams = [];
    let currentPlayers = [];
    let state = {
        teamId: null,
        tab: "roster",
        posFilter: "all",
        searchQuery: ""
    };

    let favorites = JSON.parse(localStorage.getItem(STORAGE_FAVS) || "[]");
    let notesByTeam = JSON.parse(localStorage.getItem(STORAGE_NOTES) || "{}");

    // --- Pomocné funkce ---
    function showToast(message, isError = false) {
        Toastify({
            text: message,
            duration: 2800,
            gravity: "bottom",
            position: "right",
            style: {
                background: isError ? "#dc2626" : "#0f4c81",
                borderRadius: "6px"
            }
        }).showToast();
    }

    function saveFavorites() {
        localStorage.setItem(STORAGE_FAVS, JSON.stringify(favorites));
        $("#fav-count").text(favorites.length);
    }

    function saveNotes() {
        localStorage.setItem(STORAGE_NOTES, JSON.stringify(notesByTeam));
    }

    function categorizePosition(rawPos) {
        const pos = (rawPos || "").toLowerCase();
        if (pos.includes("goal")) return { key: "goalie", label: "Brankář" };
        if (pos.includes("defen")) return { key: "defense", label: "Obránce" };
        return { key: "forward", label: "Útočník" };
    }

    // --- History API & URL Hash ---
    function updateUrl(replace = false) {
        const hash = `#team=${encodeURIComponent(state.teamId || "")}&tab=${encodeURIComponent(state.tab)}`;
        if (replace) {
            history.replaceState({ ...state }, "", hash);
        } else {
            history.pushState({ ...state }, "", hash);
        }
    }

    function readUrlState() {
        const hash = window.location.hash.replace(/^#/, "");
        const params = new URLSearchParams(hash);
        return {
            teamId: params.get("team") || null,
            tab: params.get("tab") || "roster"
        };
    }

    window.addEventListener("popstate", function () {
        const urlState = readUrlState();
        if (urlState.teamId && urlState.teamId !== state.teamId) {
            selectTeam(urlState.teamId, false);
        }
        switchTab(urlState.tab, false);
    });

    // --- Načítání dat ---
    function loadTeams() {
        teams = NHL_TEAMS.map(t => ({
            ...t,
            strBadge: `https://a.espncdn.com/i/teamlogos/nhl/500/${t.idTeam}.png`
        }));

        const $select = $("#team-select").empty();
        teams.forEach(t => {
            $select.append(`<option value="${t.idTeam}">${t.strTeam}</option>`);
        });

        const urlState = readUrlState();
        const initialTeam = teams.find(t => t.idTeam === urlState.teamId) ? urlState.teamId : teams[0].idTeam;

        saveFavorites();
        selectTeam(initialTeam, false);
        switchTab(urlState.tab || "roster", false);
        updateUrl(true);
    }

    function loadRoster(teamCode) {
        $("#roster-loader").removeClass("hidden");
        $("#roster-error").addClass("hidden");
        $("#roster-body").empty();

        $.ajax({
            url: `${ESPN_BASE}/teams/${teamCode}/roster`,
            method: "GET",
            dataType: "json"
        })
            .done(function (data) {
                const groups = data.athletes || [];
                currentPlayers = [];

                groups.forEach(group => {
                    const groupName = group.position || "";
                    (group.items || []).forEach(p => {
                        currentPlayers.push({
                            strNumber: p.jersey || "",
                            strPlayer: p.fullName || p.displayName || "—",
                            strPosition: p.position?.name || groupName,
                            strNationality: p.citizenship || p.birthPlace?.country || "—"
                        });
                    });
                });

                renderRoster();
            })
            .fail(function (jqXHR, textStatus) {
                console.error("AJAX chyba (loadRoster):", jqXHR.status, textStatus);
                $("#roster-error")
                    .text(`Chyba při načítání soupisky (${jqXHR.status || "síť/CORS"}).`)
                    .removeClass("hidden");
                showToast("Chyba při načítání soupisky.", true);
            })
            .always(function () {
                $("#roster-loader").addClass("hidden");
            });
    }

    function loadMatches(teamCode) {
        $("#matches-loader").removeClass("hidden");
        $("#matches-error").addClass("hidden");
        $("#matches-upcoming").empty();
        $("#matches-past").empty();

        $.ajax({
            url: `${ESPN_BASE}/teams/${teamCode}/schedule`,
            method: "GET",
            dataType: "json"
        })
            .done(function (data) {
                const now = new Date();
                const allEvents = data.events || [];

                const mapEvent = ev => {
                    const comp = ev.competitions?.[0] || {};
                    const home = comp.competitors?.find(c => c.homeAway === "home");
                    const away = comp.competitors?.find(c => c.homeAway === "away");
                    return {
                        dateEvent: (ev.date || "").slice(0, 10),
                        strHomeTeam: home?.team?.displayName || "—",
                        strAwayTeam: away?.team?.displayName || "—",
                        intHomeScore: home?.score?.displayValue ?? null,
                        intAwayScore: away?.score?.displayValue ?? null
                    };
                };

                const upcoming = allEvents
                    .filter(ev => new Date(ev.date) > now)
                    .sort((a, b) => new Date(a.date) - new Date(b.date))
                    .slice(0, 5)
                    .map(mapEvent);

                const past = allEvents
                    .filter(ev => new Date(ev.date) <= now)
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .slice(0, 5)
                    .map(mapEvent);

                renderMatches(upcoming, past);
            })
            .fail(function (jqXHR, textStatus) {
                console.error("AJAX chyba (loadMatches):", jqXHR.status, textStatus);
                $("#matches-error")
                    .text(`Chyba při načítání zápasů (${jqXHR.status || "síť/CORS"}).`)
                    .removeClass("hidden");
                showToast("Chyba při načítání zápasů.", true);
            })
            .always(function () {
                $("#matches-loader").addClass("hidden");
            });
    }

    // --- Vykreslování DOM ---
    function renderRoster() {
        const $tbody = $("#roster-body").empty();
        const query = state.searchQuery.trim().toLowerCase();

        const filtered = currentPlayers.filter(player => {
            const cat = categorizePosition(player.strPosition);
            const matchesPos = state.posFilter === "all" || cat.key === state.posFilter;
            const matchesSearch = (player.strPlayer || "").toLowerCase().includes(query);
            return matchesPos && matchesSearch;
        });

        if (filtered.length === 0) {
            $tbody.append(`<tr><td colspan="4" class="empty-state">Žádní hráči neodpovídají filtru.</td></tr>`);
            return;
        }

        filtered.forEach(p => {
            const cat = categorizePosition(p.strPosition);
            const num = p.strNumber !== "" ? `#${p.strNumber}` : "—";
            $tbody.append(`
                <tr>
                    <td class="jersey-num">${num}</td>
                    <td><strong>${p.strPlayer}</strong></td>
                    <td>${cat.label}</td>
                    <td>${p.strNationality || "—"}</td>
                </tr>
            `);
        });
    }

    function renderMatches(upcoming, past) {
        const $upcoming = $("#matches-upcoming").empty();
        const $past = $("#matches-past").empty();

        if (!upcoming.length) {
            $upcoming.html(`<p class="empty-state">Žádné naplánované nadcházející zápasy.</p>`);
        } else {
            upcoming.forEach(ev => {
                $upcoming.append(`
                    <div class="match-card upcoming">
                        <div class="match-date">${ev.dateEvent}</div>
                        <div class="match-teams">${ev.strHomeTeam} vs. ${ev.strAwayTeam}</div>
                        <div class="match-score" style="color: var(--muted); font-size: 14px;">Nadcházející</div>
                    </div>
                `);
            });
        }

        if (!past.length) {
            $past.html(`<p class="empty-state">Žádné odehrané zápasy k zobrazení.</p>`);
        } else {
            past.forEach(ev => {
                const homeScore = ev.intHomeScore !== null ? ev.intHomeScore : "—";
                const awayScore = ev.intAwayScore !== null ? ev.intAwayScore : "—";
                $past.append(`
                    <div class="match-card">
                        <div class="match-date">${ev.dateEvent}</div>
                        <div class="match-teams">${ev.strHomeTeam} vs. ${ev.strAwayTeam}</div>
                        <div class="match-score">${homeScore} : ${awayScore}</div>
                    </div>
                `);
            });
        }
    }

    function renderFavorites() {
        const $list = $("#favorites-list").empty();
        if (favorites.length === 0) {
            $list.html(`<p class="empty-state">Zatím nemáš žádné oblíbené týmy. Přidej si je v pravém panelu.</p>`);
            return;
        }

        favorites.forEach(id => {
            const team = teams.find(t => t.idTeam === id);
            if (!team) return;
            $list.append(`
                <div class="fav-card">
                    <strong>${team.strTeam}</strong>
                    <div>
                        <button class="btn-primary btn-open-fav" data-id="${team.idTeam}">Zobrazit</button>
                        <button class="btn-danger btn-remove-fav" data-id="${team.idTeam}">Odebrat</button>
                    </div>
                </div>
            `);
        });
    }

    function renderNotes() {
        const $list = $("#notes-list").empty();
        const notes = notesByTeam[state.teamId] || [];

        if (notes.length === 0) {
            $list.html(`<p class="empty-state">Zatím žádné poznámky pro tento tým.</p>`);
            return;
        }

        notes.forEach((note, index) => {
            const $card = $(`
                <div class="note-card">
                    <div class="note-text"></div>
                    <div class="note-meta">
                        <span>${note.date}</span>
                        <button class="btn-danger btn-delete-note" data-index="${index}">Smazat</button>
                    </div>
                </div>
            `);
            $card.find(".note-text").text(note.text);
            $list.append($card);
        });
    }

    function updateSidebarHeader() {
        const team = teams.find(t => t.idTeam === state.teamId);
        if (!team) return;

        $("#selected-team-name").text(team.strTeam);
        if (team.strBadge) {
            $("#team-badge").attr("src", team.strBadge).removeClass("hidden");
        } else {
            $("#team-badge").addClass("hidden");
        }

        const isFav = favorites.includes(team.idTeam);
        const $btn = $("#fav-toggle-btn");
        if (isFav) {
            $btn.text("★ Odebrat z oblíbených").addClass("is-fav");
        } else {
            $btn.text("☆ Přidat do oblíbených").removeClass("is-fav");
        }
    }

    // --- Akce ---
    function selectTeam(teamId, pushHistory = true) {
        const team = teams.find(t => t.idTeam === teamId);
        if (!team) return;

        state.teamId = teamId;
        $("#team-select").val(teamId);
        updateSidebarHeader();
        renderNotes();
        loadRoster(team.idTeam);
        loadMatches(team.idTeam);

        if (pushHistory) updateUrl();
    }

    function switchTab(tabName, pushHistory = true) {
        state.tab = tabName;
        $(".tab-btn").removeClass("active");
        $(`.tab-btn[data-tab="${tabName}"]`).addClass("active");
        $(".tab-content").removeClass("active");
        $(`#tab-${tabName}`).addClass("active");

        if (tabName === "favorites") renderFavorites();
        if (pushHistory) updateUrl();
    }

    // --- Události ---
    $("#team-select").on("change", function () {
        selectTeam($(this).val());
    });

    $(".tab-btn").on("click", function () {
        switchTab($(this).data("tab"));
    });

    $(".pos-btn").on("click", function () {
        $(".pos-btn").removeClass("active");
        $(this).addClass("active");
        state.posFilter = $(this).data("pos");
        renderRoster();
    });

    $("#player-search").on("input", function () {
        state.searchQuery = $(this).val();
        renderRoster();
    });

    $("#fav-toggle-btn").on("click", function () {
        if (!state.teamId) return;
        const idx = favorites.indexOf(state.teamId);
        if (idx === -1) {
            favorites.push(state.teamId);
            showToast("Tým přidán do oblíbených.");
        } else {
            favorites.splice(idx, 1);
            showToast("Tým odebrán z oblíbených.");
        }
        saveFavorites();
        updateSidebarHeader();
        if (state.tab === "favorites") renderFavorites();
    });

    $("#favorites-list").on("click", ".btn-open-fav", function () {
        selectTeam($(this).data("id"));
        switchTab("roster");
    });

    $("#favorites-list").on("click", ".btn-remove-fav", function () {
        const id = String($(this).data("id"));
        favorites = favorites.filter(f => f !== id);
        saveFavorites();
        renderFavorites();
        updateSidebarHeader();
        showToast("Tým odebrán z oblíbených.");
    });

    $("#note-form").on("submit", function (e) {
        e.preventDefault();
        const text = $("#note-input").val().trim();
        if (!text || !state.teamId) {
            showToast("Napiš nejdřív text poznámky.", true);
            return;
        }
        if (!notesByTeam[state.teamId]) notesByTeam[state.teamId] = [];
        notesByTeam[state.teamId].unshift({
            text: text,
            date: new Date().toLocaleString("cs-CZ")
        });
        saveNotes();
        $("#note-input").val("");
        renderNotes();
        showToast("Poznámka uložena.");
    });

    $("#notes-list").on("click", ".btn-delete-note", function () {
        const idx = $(this).data("index");
        if (!notesByTeam[state.teamId]) return;
        notesByTeam[state.teamId].splice(idx, 1);
        saveNotes();
        renderNotes();
        showToast("Poznámka smazána.");
    });

    // Start aplikace
    loadTeams();
});