/* router.js – přepínání zobrazení podle adresy (#/…), bez načítání nové stránky */

var Router = (function () {

    var renderId = 0; // pořadí posledního vykreslování (kvůli rychlému klikání)

    // "#/romantismus" -> "romantismus", "#/" nebo prázdná adresa -> ""
    function currentRoute() {
        return window.location.hash.replace(/^#\/?/, '');
    }

    function viewFor(route) {
        if (route === '') { return Views.home; }
        if (route === 'kviz') { return Views.kviz; }
        return Views.smer; // zbytek jsou sekce směrů
    }

    function setActiveMenu(route) {
        $('#menu a').removeClass('active')
            .filter('[data-route="' + route + '"]').addClass('active');
    }

    function render() {
        var route = currentRoute();
        var id = ++renderId;

        viewFor(route).render(route)
            .done(function (result) {
                if (id !== renderId) { return; } // mezitím se kliklo jinam

                $('#view').html(result.html);
                document.title = result.title
                    ? result.title + ' | Umělecké směry'
                    : 'Umělecké směry – jak je od sebe rozeznat';
                setActiveMenu(route);
                window.scrollTo(0, 0);

                if (result.after) { result.after(); }
            })
            .fail(function () {
                if (id !== renderId) { return; }

                // podrobnosti o chybě jsou v konzoli (F12)
                console.error('Zobrazení se nepodařilo vykreslit:', arguments);

                var hint = (window.location.protocol === 'file:')
                    ? '<p>Stránka je otevřená přímo ze souboru. Data se načítají přes AJAX, ' +
                      'proto aplikaci spusťte přes webový server (např. Live Server ve VS Code).</p>'
                    : '<p>Zkuste stránku obnovit. Podrobnosti jsou v konzoli prohlížeče (F12).</p>';

                $('#view').html('<main><h1>Něco se pokazilo</h1>' +
                    '<p>Obsah se nepodařilo načíst.</p>' + hint + '</main>');
            });
    }

    return { render: render };

})();