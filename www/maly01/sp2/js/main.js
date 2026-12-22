/**
 * Spuštění aplikace: výběr DOM elementů, obsluha událostí, přepínání záložek a hlavní postup analýzy.
 */

// záložky s výsledky; drift zatím není hotový
App.VIEWS = ['schema', 'tables', 'sql', 'drift'];

/**
 * DOM elementy vybereme jen jednou při startu a uložíme do App.dom,
 * abychom je nemuseli pořád dokola hledat selektorem.
 */
App.cacheDom = () => {
    App.dom.catalogList = $('.catalog-list');
    App.dom.sourceTabs = $('.source-tab');
    App.dom.sourceForms = $('.source-form');
    App.dom.urlForm = $('.source-form[data-source="url"]');
    App.dom.pasteForm = $('.source-form[data-source="paste"]');
    App.dom.urlInput = $('#request-url');
    App.dom.methodSelect = $('#request-method');
    App.dom.headersInput = $('#request-headers');
    App.dom.bodyInput = $('#request-body');
    App.dom.pastedJson = $('#pasted-json');
    App.dom.submitButtons = $('.source-form button[type="submit"]');
    App.dom.status = $('.status');
    App.dom.resultTabs = $('.result-tab');
    App.dom.views = $('.view');
    App.dom.schemaView = $('.view[data-view="schema"]');
    App.dom.tablesView = $('.view[data-view="tables"]');
    App.dom.dialectSelect = $('#sql-dialect');
    App.dom.sqlCode = $('.sql-output code');
};

/**
 * Zapne/vypne stav načítání. Během načítání jsou tlačítka zablokovaná,
 * aby uživatel nemohl poslat stejný požadavek vícekrát.
 */
App.setLoading = (isLoading) => {
    App.state.isLoading = isLoading;
    App.dom.submitButtons.prop('disabled', isLoading);
    App.dom.catalogList.find('button').prop('disabled', isLoading);
};

/**
 * Zanalyzuje načtená data a zobrazí výsledek.
 * sourceLabel = popis zdroje (URL nebo "Vložený JSON")
 */
App.processData = (data, sourceLabel, url) => {
    const found = App.schema.findRecords(data);
    const tableName = App.schema.guessTableName(url, found.dataPath);
    const analysis = App.schema.analyze(data, tableName);

    analysis.sourceLabel = sourceLabel;
    App.state.result = analysis;
    App.render.result(analysis);

    const recordsText = App.pluralize(analysis.recordCount, 'záznam', 'záznamy', 'záznamů');
    const tablesText = App.pluralize(analysis.tables.length, 'tabulka', 'tabulky', 'tabulek');
    App.render.status('success', `Hotovo: ${recordsText}, ${tablesText}.`);

    // záložka drift zatím nic neumí, výsledek proto ukážeme ve schématu
    if (App.getViewFromHash() === 'drift') {
        location.hash = '#/schema';
    }
};

/**
 * Načte data z API (AJAX) a zanalyzuje je.
 */
App.loadFromUrl = async (request) => {
    // pokud už jeden požadavek běží, další nepovolíme
    if (App.state.isLoading) {
        return;
    }
    App.setLoading(true);
    App.render.status('loading', 'Načítám data z API…');

    try {
        const data = await App.api.fetchJson(request);
        App.processData(data, request.url, request.url);
        App.storage.saveSetting('lastUrl', request.url);
    } catch (err) {
        console.error(err);
        App.render.status('error', err.message);
    } finally {
        // finally se provede vždy – po úspěchu i po chybě
        App.setLoading(false);
    }
};

/**
 * Odeslání formuláře s URL: validace vstupů a spuštění načítání.
 */
App.handleUrlSubmit = (event) => {
    // zabráníme výchozímu odeslání formuláře, které by obnovilo stránku
    event.preventDefault();

    const url = App.dom.urlInput.val().trim();
    const method = App.dom.methodSelect.val();

    if (url === '') {
        App.render.status('error', 'Zadej URL endpointu.');
        return;
    }
    if (!App.api.URL_PATTERN.test(url)) {
        App.render.status('error', 'URL musí začínat http:// nebo https:// a nesmí obsahovat mezery.');
        return;
    }

    try {
        const headers = App.api.parseJsonField(App.dom.headersInput.val(), 'Hlavičky', {});
        let body = null;
        if (method === 'POST') {
            body = App.api.parseJsonField(App.dom.bodyInput.val(), 'Tělo požadavku', null);
        }
        App.loadFromUrl({ url: url, method: method, headers: headers, body: body });
    } catch (err) {
        // neplatný JSON v hlavičkách nebo v těle požadavku
        App.render.status('error', err.message);
    }
};

/**
 * Odeslání formuláře s vloženým JSONem.
 */
App.handlePasteSubmit = (event) => {
    event.preventDefault();

    const text = App.dom.pastedJson.val().trim();
    if (text === '') {
        App.render.status('error', 'Vlož JSON data.');
        return;
    }

    let data;
    try {
        data = JSON.parse(text);
    } catch (err) {
        App.render.status('error', `Neplatný JSON: ${err.message}`);
        return;
    }

    try {
        App.processData(data, 'Vložený JSON', '');
    } catch (err) {
        App.render.status('error', err.message);
    }
};

/**
 * Kliknutí na API v katalogu: doplní URL do formuláře a rovnou data načte.
 */
App.handleCatalogClick = (event) => {
    const catalogId = $(event.currentTarget).attr('data-catalog-id');
    const api = App.catalog.find((item) => item.id === catalogId);
    if (!api) {
        return;
    }
    App.switchSource('url');
    App.dom.urlInput.val(api.url);
    App.dom.methodSelect.val('GET');
    App.loadFromUrl({ url: api.url, method: 'GET', headers: {}, body: null });
};

/**
 * Přepne vstup mezi "URL endpoint" a "Vložit JSON".
 */
App.switchSource = (source) => {
    App.dom.sourceTabs.removeClass('active');
    App.dom.sourceTabs.filter(`[data-source="${source}"]`).addClass('active');
    App.dom.sourceForms.addClass('hidden');
    App.dom.sourceForms.filter(`[data-source="${source}"]`).removeClass('hidden');
};

/**
 * Přepínání záložek přes adresu (location.hash), např. #/sql.
 * Každá změna hashe vytvoří nový záznam v historii prohlížeče,
 * takže fungují tlačítka Zpět a Vpřed a odkaz na konkrétní záložku lze sdílet.
 */
App.getViewFromHash = () => {
    // "#/sql" → "sql"
    return location.hash.replace('#/', '').replace('#', '');
};

App.handleRoute = () => {
    const view = App.getViewFromHash();
    if (App.VIEWS.includes(view)) {
        App.render.showView(view);
    } else {
        App.render.showView('schema');
    }
};

/**
 * Navázání všech událostí.
 */
App.bindEvents = () => {
    App.dom.urlForm.on('submit', App.handleUrlSubmit);
    App.dom.pasteForm.on('submit', App.handlePasteSubmit);

    // tlačítka katalogu vznikají dynamicky, proto událost navážeme na rodičovský seznam
    // a jQuery ji spustí pro každé kliknuté tlačítko .catalog-button
    App.dom.catalogList.on('click', '.catalog-button', App.handleCatalogClick);

    App.dom.sourceTabs.on('click', (event) => {
        App.switchSource($(event.currentTarget).attr('data-source'));
    });

    App.dom.dialectSelect.on('change', () => {
        App.storage.saveSetting('dialect', App.dom.dialectSelect.val());
        if (App.state.result) {
            App.render.sql(App.state.result);
        }
    });

    // změna adresy za # (kliknutí na záložku, tlačítko Zpět/Vpřed)
    $(window).on('hashchange', App.handleRoute);
};

/**
 * Start aplikace po načtení stránky.
 */
App.init = () => {
    App.cacheDom();
    App.render.catalog();

    // obnovíme uložené nastavení z localStorage
    const settings = App.storage.loadSettings();
    App.dom.urlInput.val(settings.lastUrl);
    App.dom.dialectSelect.val(settings.dialect);

    App.bindEvents();
    App.handleRoute();
};

$(document).ready(App.init);
