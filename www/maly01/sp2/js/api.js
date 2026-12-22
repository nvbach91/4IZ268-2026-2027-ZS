/**
 * Komunikace s externím REST API přes AJAX.
 */
App.api = {};

// URL musí začínat http:// nebo https:// a nesmí obsahovat mezery
App.api.URL_PATTERN = /^https?:\/\/\S+$/;

// srozumitelné hlášky pro nejčastější chybové HTTP kódy
App.api.HTTP_ERRORS = {
    400: 'Neplatný požadavek',
    401: 'Chybí autentizace (API klíč)',
    403: 'Přístup odepřen nebo překročen limit API',
    404: 'Endpoint nebyl nalezen',
    429: 'Příliš mnoho požadavků, zkus to později',
    500: 'Chyba na straně serveru',
};

/**
 * Převede text z formuláře (hlavičky, tělo požadavku) na objekt.
 * Prázdné pole → vrátí defaultValue. Neplatný JSON → vyhodí chybu se srozumitelnou hláškou.
 */
App.api.parseJsonField = (text, fieldName, defaultValue) => {
    const trimmed = text.trim();
    if (trimmed === '') {
        return defaultValue;
    }
    try {
        return JSON.parse(trimmed);
    } catch (err) {
        throw new Error(`Pole „${fieldName}“ neobsahuje validní JSON.`);
    }
};

/**
 * Pošle AJAX požadavek a vrátí data z odpovědi (JSON).
 * request = { url, method, headers, body }
 */
App.api.fetchJson = async (request) => {
    const options = {
        url: request.url,
        method: request.method,
        headers: request.headers,
        dataType: 'json',   // odpověď chceme jako JSON
        timeout: 20000,     // po 20 sekundách požadavek ukončíme
    };

    // u POST posíláme tělo požadavku jako JSON text
    if (request.body) {
        options.contentType = 'application/json';
        options.data = JSON.stringify(request.body);
    }

    try {
        return await $.ajax(options);
    } catch (xhr) {
        // jQuery při chybě vrátí objekt xhr se stavem požadavku
        throw new Error(App.api.describeError(xhr));
    }
};

/**
 * Z objektu xhr vytvoří text chyby pro uživatele.
 */
App.api.describeError = (xhr) => {
    if (xhr.statusText === 'timeout') {
        return 'Server neodpověděl včas (timeout).';
    }
    // status 0 = odpověď vůbec nepřišla – nejčastěji API nepovoluje CORS nebo neexistuje
    if (xhr.status === 0) {
        return 'Požadavek se nepodařilo odeslat. API je nedostupné, nebo nepovoluje CORS. Zkus API z katalogu nebo vlož JSON ručně.';
    }
    // server odpověděl OK, ale odpověď nešlo přečíst jako JSON
    if (xhr.status >= 200 && xhr.status < 300) {
        return 'Odpověď serveru není validní JSON.';
    }
    const description = App.api.HTTP_ERRORS[xhr.status] || 'Server vrátil chybu';
    return `${description} (HTTP ${xhr.status}).`;
};
