/* api.js – veškerá komunikace přes AJAX */

var Api = (function () {

    var cache = {};

    // načte JSON ze souboru (GET), výsledek si pamatuje
function loadJSON(url) {
    if (!cache[url]) {
        cache[url] = $.getJSON(url)
            .fail(function (jqXHR, textStatus, errorThrown) {
                console.error('Chyba při načítání:', url);
                console.error('HTTP status:', jqXHR.status);
                console.error('Typ chyby:', textStatus);
                console.error('Podrobnosti:', errorThrown);
                console.error('Odpověď serveru:', jqXHR.responseText);
            });
    }
    return cache[url];
    }

    // načte data o směrech a dílech najednou
    function loadData() {
        return $.when(
            loadJSON('data/smery.json'),
            loadJSON('data/obrazy.json')
        ).then(function (smery, obrazy) {
            return { smery: smery[0], obrazy: obrazy[0] };
        });
    }

    // Wikipedia REST API – shrnutí článku o díle (GET)
    function wikiSummary(title) {
        var url = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title);
        return $.ajax({
            url: url,
            method: 'GET',
            dataType: 'json'
        });
    }

    return {
        loadJSON: loadJSON,
        loadData: loadData,
        wikiSummary: wikiSummary
    };

})();
