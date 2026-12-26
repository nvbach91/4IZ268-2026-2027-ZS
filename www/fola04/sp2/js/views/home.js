/* views/home.js – úvodní zobrazení (#/) */

var Views = Views || {};

Views.home = {

    render: function () {
        return Api.loadData().then(function (data) {

            var tiles = Object.keys(data.smery).map(function (slug) {
                var s = data.smery[slug];
                return '<div class="movement-card">' +
                    '<img src="assets/images/' + Util.esc(slug) + '.jpg" alt="">' +
                    '<div class="card-text">' +
                    '<h3><a href="#/' + Util.esc(slug) + '">' + Util.esc(s.nazev) + '</a></h3>' +
                    '</div></div>';
            }).join('');

            var html =
                '<div class="page-title">' +
                '<h1>Jak rozeznat umělecké směry</h1>' +
                '<p>Romantismus, impresionismus, klasicismus a realismus v malířství</p>' +
                '</div>' +
                '<main>' +
                '<section class="welcome">' +
                '<p>Vítejte na stránkách, které vám pomohou rozpoznat vybrané umělecké směry, ' +
                'jež lze na první pohled snadno zaměnit. Prozkoumejte jednotlivé směry ' +
                'a naučte se identifikovat jejich charakteristické rysy.</p>' +
                '</section>' +
                '<section class="movements-section">' +
                '<h2>Vyberte si směr</h2>' +
                '<div class="movements">' + tiles + '</div>' +
                '</section>' +
                '<section class="tips">' +
                '<h2>Rychlý tip, jak poznat obraz</h2>' +
                '<p>Podívejte se na obraz a zkuste odpovědět, co vás zaujme nejdřív:</p>' +
                '<ul>' +
                '<li><strong>klidná, symetrická skladba, antické postavy a hladký povrch</strong> – pravděpodobně <a href="#/klasicismus">klasicismus</a></li>' +
                '<li><strong>divoká příroda, silné emoce a výrazné světlo a tma</strong> – pravděpodobně <a href="#/romantismus">romantismus</a></li>' +
                '<li><strong>obyčejní lidé při práci, tlumené barvy a nic přikrášleného</strong> – pravděpodobně <a href="#/realismus">realismus</a></li>' +
                '<li><strong>viditelné tahy štětce, světlo a rozpité obrysy</strong> – pravděpodobně <a href="#/impresionismus">impresionismus</a></li>' +
                '</ul>' +
                '<p><a class="btn" href="#/kviz">Vyzkoušet kvíz</a></p>' +
                '</section>' +
                '</main>';

            return { title: '', html: html };
        });
    }

};
