/* views/smer.js – výuková sekce jednoho směru (#/romantismus, …) */

var Views = Views || {};

Views.smer = {

    render: function (slug) {
        return Api.loadData().then(function (data) {

            var s = data.smery[slug];
            if (!s) {
                return {
                    title: 'Sekce nenalezena',
                    html: '<main><h1>Sekce nenalezena</h1>' +
                        '<p>Takovou sekci nemáme. <a href="#/">Zpět na úvod</a>.</p></main>'
                };
            }

            var works = data.obrazy.filter(function (o) {
                return o.smer === slug;
            });

            return { title: s.nazev, html: Views.smer.template(slug, s, works) };
        });
    },

    template: function (slug, s, works) {
        var e = Util.esc;

        var paragraphs = s.uvod.map(function (p) {
            return '<p>' + e(p) + '</p>';
        }).join('');

        var facts = s.fakta.map(function (f) {
            var value = f.route
                ? '<a href="#/' + e(f.route) + '">' + e(f.text) + '</a>'
                : e(f.text);
            return '<li><strong>' + e(f.popisek) + ':</strong> ' + value + '</li>';
        }).join('');

        var characteristics = s.znaky.map(function (z) {
            var items = z.body.map(function (b) {
                return '<li>' + e(b) + '</li>';
            }).join('');
            return '<div class="characteristic-item"><h3>' + e(z.nadpis) + '</h3><ul>' + items + '</ul></div>';
        }).join('');

        var gallery = works.map(function (w) {
            return '<figure class="gallery-item">' +
                '<a href="https://en.wikipedia.org/wiki/' + e(w.wiki) + '" target="_blank" rel="noopener">' +
                '<img src="https://eso.vse.cz/~fola04/sp2/assets/images/obrazy/' + e(w.soubor) + '.jpg" alt="">' + e(w.alt) + '">' +
                '</a>' +
                '<figcaption>' +
                '<p class="work-title">' + e(w.nazev) + '</p>' +
                '<p class="work-author">' + e(w.autor) + ', ' + e(w.rok) + '</p>' +
                '<p class="work-note">Znaky: ' + e(w.znaky) + '</p>' +
                '</figcaption></figure>';
        }).join('');

        return '<div class="header-image">' +
            '<img src="https://eso.vse.cz/~fola04/sp2/assets/images/' + e(slug) + '.jpg" alt="">' +
            '<div class="overlay"><h1>' + e(s.nazev) + '</h1><p>' + e(s.obdobi) + '</p></div>' +
            '</div>' +
            '<main>' +
            '<div class="intro">' +
            '<section class="introduction">' + paragraphs +
            '<blockquote class="quote"><p>„' + e(s.citat.text) + '“</p>' +
            '<p class="quote-author">' + e(s.citat.autor) + '</p></blockquote>' +
            '</section>' +
            '<aside class="facts"><h2>Ve zkratce</h2><ul>' + facts + '</ul></aside>' +
            '</div>' +
            '<section class="characteristics"><h2>' + e(s.znaky_nadpis) + '</h2>' +
            '<div class="characteristics-grid">' + characteristics + '</div></section>' +
            '<section class="gallery"><h2>Příklady děl</h2>' +
            '<div class="gallery-grid">' + gallery + '</div></section>' +
            '</main>';
    }

};