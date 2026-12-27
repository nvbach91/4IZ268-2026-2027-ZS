/**
 * Vykreslování výsledků do stránky.
 * Elementy si nejdřív připravíme v poli a do stránky je vložíme najednou jedním append(),
 * aby se stránka zbytečně nepřekreslovala v cyklu.
 */
App.render = {};

// kolik řádků ukážeme v náhledu tabulky
App.render.PREVIEW_ROWS = 10;

App.render.formatPercent = (ratio) => `${Math.round(ratio * 100)} %`;

/**
 * Hodnota do buňky tabulky: null zobrazíme jako šedé NULL, dlouhý text zkrátíme.
 */
App.render.formatCell = (value) => {
    if (value === null || value === undefined) {
        return $('<span>').addClass('cell-null').text('NULL');
    }
    let text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    if (text.length > 60) {
        text = `${text.slice(0, 57)}…`;
    }
    return $('<span>').text(text);
};

/**
 * Seznam tlačítek katalogu API v levém panelu.
 */
App.render.catalog = () => {
    const items = App.catalog.map((api) => {
        const button = $('<button>')
            .addClass('catalog-button')
            .attr('type', 'button')
            .attr('data-catalog-id', api.id)
            .text(api.label);
        return $('<li>').append(button);
    });
    App.dom.catalogList.empty().append(items);
};

/**
 * Stavová hláška pod formulářem.
 * type: 'loading' (se spinnerem), 'success', 'error', nebo null = skrýt hlášku
 */
App.render.status = (type, message) => {
    App.dom.status.empty().removeClass('status-error status-success status-loading');
    if (!type) {
        return;
    }
    App.dom.status.addClass(`status-${type}`);
    if (type === 'loading') {
        App.dom.status.append($('<span>').addClass('spinner'));
    }
    App.dom.status.append($('<span>').text(message));
};

/**
 * Pomocná funkce: vytvoří kartu s nadpisem a HTML tabulkou.
 * headers = pole názvů sloupců, rows = pole jQuery řádků <tr>
 */
App.render.tableCard = (title, meta, headers, rows) => {
    const headerRow = $('<tr>').append(headers.map((header) => $('<th>').text(header)));
    const table = $('<table>').addClass('data-table').append(
        $('<thead>').append(headerRow),
        $('<tbody>').append(rows),
    );
    return $('<article>').addClass('table-card').append(
        $('<h3>').addClass('table-title').text(title),
        $('<p>').addClass('table-meta').text(meta),
        $('<div>').addClass('table-scroll').append(table),
    );
};

/**
 * Záložka Schéma: pro každou tabulku seznam jejích sloupců se statistikami.
 */
App.render.schema = (result) => {
    const cards = result.tables.map((table) => {
        const columns = Object.values(table.columns);

        const rows = columns.map((column) => {
            // šedý proužek, jehož červená část ukazuje podíl prázdných (null) hodnot
            const nullBar = $('<span>').addClass('null-bar').append(
                $('<span>').css('width', `${Math.round(column.nullRatio * 100)}%`),
            );
            return $('<tr>').append(
                $('<td>').addClass('cell-mono').text(column.path),
                $('<td>').addClass('cell-mono').text(column.name),
                $('<td>').append($('<span>').addClass(`type-badge type-${column.type}`).text(column.type)),
                $('<td>').append(nullBar, $('<span>').text(App.render.formatPercent(column.nullRatio))),
                $('<td>').text(column.uniqueCount),
                $('<td>').addClass('cell-sample').text(column.samples.join(', ')),
                $('<td>').text(column.isPrimaryKey ? '✔' : ''),
            );
        });

        const title = table.parent ? `${table.name} (podřízená tabulka → ${table.parent.table})` : table.name;
        const meta = `${App.pluralize(table.rows.length, 'řádek', 'řádky', 'řádků')} · ${App.pluralize(columns.length, 'sloupec', 'sloupce', 'sloupců')}`;
        const headers = ['Cesta pole', 'Sloupec', 'Typ', 'Null', 'Unikátní', 'Ukázka', 'PK'];
        return App.render.tableCard(title, meta, headers, rows);
    });

    const recordsText = App.pluralize(result.recordCount, 'záznam', 'záznamy', 'záznamů');
    const tablesText = App.pluralize(result.tables.length, 'tabulka', 'tabulky', 'tabulek');
    const summary = $('<p>').addClass('summary')
        .text(`${result.sourceLabel} · cesta k datům ${result.dataPath} · ${recordsText} · ${tablesText}`);

    App.dom.schemaView.empty().append(summary, cards);
};

/**
 * Záložka Tabulky: náhled prvních řádků každé tabulky.
 */
App.render.tables = (result) => {
    const cards = result.tables.map((table) => {
        const columns = Object.values(table.columns);
        const previewRows = table.rows.slice(0, App.render.PREVIEW_ROWS);

        const rows = previewRows.map((row) => {
            const cells = columns.map((column) => $('<td>').append(App.render.formatCell(row[column.path])));
            return $('<tr>').append(cells);
        });

        const meta = `Zobrazeno ${previewRows.length} z ${table.rows.length} řádků`;
        const headers = columns.map((column) => column.name);
        return App.render.tableCard(table.name, meta, headers, rows);
    });

    App.dom.tablesView.empty().append(cards);
};

/**
 * Záložka SQL: vygenerované CREATE TABLE příkazy se zvýrazněním syntaxe (knihovna highlight.js).
 */
App.render.sql = (result) => {
    const sql = App.sql.generateDdl(result.tables, App.dom.dialectSelect.val());
    App.dom.sqlCode.text(sql);
    // highlight.js si pamatuje, že element už zvýraznil – atribut odstraníme, aby ho zvýraznil znovu
    App.dom.sqlCode.removeAttr('data-highlighted');
    hljs.highlightElement(App.dom.sqlCode.get(0));
};

App.render.result = (result) => {
    App.render.schema(result);
    App.render.tables(result);
    App.render.sql(result);
};

/**
 * Zobrazí jednu záložku (schema, tables, sql, drift) a ostatní skryje.
 */
App.render.showView = (viewName) => {
    App.dom.views.addClass('hidden');
    App.dom.views.filter(`[data-view="${viewName}"]`).removeClass('hidden');
    App.dom.resultTabs.removeClass('active');
    App.dom.resultTabs.filter(`[data-view="${viewName}"]`).addClass('active');
};
