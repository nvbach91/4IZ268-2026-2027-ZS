/* views/kviz.js – kvíz (#/kviz) */

var Views = Views || {};

Views.kviz = (function () {

    var data; // { smery, obrazy }
    var queue; // otázky v náhodném pořadí
    var index; // číslo aktuální otázky
    var score; // počet správných odpovědí
    var stats; // výsledky podle směrů { slug: { ok: 0, total: 0 } }
    var chart; // graf (Chart.js)

    var e = Util.esc;

    /* ---------- vstupní bod ---------- */

    function render() {
        return Api.loadData().then(function (d) {
            data = d;
            var html = '<main><div class="quiz">' +
                '<h1>Poznej směr podle obrazu</h1>' +
                '<div id="quiz"></div>' +
                '</div></main>';
            return { title: 'Kvíz', html: html, after: showSettings };
        });
    }

    /* ---------- 1) nastavení ---------- */

    function showSettings() {
        var total = data.obrazy.length;
        var best = Store.getBest();
        var bestText = best
            ? 'Nejlepší skóre: <strong>' + best.score + ' / ' + best.total + '</strong>'
            : 'Zatím jste kvíz nehráli.';

        var html =
            '<p>Aplikace ukáže obraz a vy vyberete, o jaký směr jde.</p>' +
            '<form id="quiz-form" class="quiz-box">' +
            '<fieldset><legend>Počet otázek</legend>' +
            '<label><input type="radio" name="count" value="5"> 5</label>' +
            '<label><input type="radio" name="count" value="10" checked> 10</label>' +
            '<label><input type="radio" name="count" value="0"> všechny (' + total + ')</label>' +
            '</fieldset>' +
            '<p>' + bestText + '</p>' +
            '<button type="submit" class="btn">Spustit kvíz</button>' +
            '</form>';

        $('#quiz').html(html);

        $('#quiz-form').on('submit', function (event) {
            event.preventDefault();
            var count = parseInt($('input[name="count"]:checked').val(), 10);
            start(count);
        });
    }

    /* ---------- 2) otázky ---------- */

    function start(count) {
        var all = Util.shuffle(data.obrazy);
        queue = (count > 0 && count < all.length) ? all.slice(0, count) : all;
        index = 0;
        score = 0;
        stats = {};
        Object.keys(data.smery).forEach(function (slug) {
            stats[slug] = { ok: 0, total: 0 };
        });
        showQuestion();
    }

    function showQuestion() {
        var o = queue[index];

        var buttons = Object.keys(data.smery).map(function (slug) {
            return '<button type="button" class="answer" data-smer="' + e(slug) + '">' +
                e(data.smery[slug].nazev) + '</button>';
        }).join('');

        var html =
            '<p class="quiz-count">Otázka ' + (index + 1) + ' / ' + queue.length + '</p>' +
            '<img class="quiz-image" src="https://eso.vse.cz/~fola04/sp2/assets/obrazy/' + e(o.soubor) + '" alt="Obraz, jehož směr máte určit">' +
            '<div class="answers">' + buttons + '</div>' +
            '<div id="feedback" class="quiz-box" hidden></div>';

        $('#quiz').html(html);

        $('.answer').on('click', function () {
            answer($(this).data('smer'), o);
        });
    }

    function answer(chosen, o) {
        var correct = (chosen === o.smer);

        stats[o.smer].total++;
        if (correct) {
            score++;
            stats[o.smer].ok++;
        } else {
            Store.addMistake(o.smer);
        }

        $('.answer').prop('disabled', true);
        $('.answer[data-smer="' + o.smer + '"]').addClass('correct');
        if (!correct) {
            $('.answer[data-smer="' + chosen + '"]').addClass('wrong');
        }

        var verdict = correct
            ? 'Správně!'
            : 'Špatně. Správná odpověď je ' + data.smery[o.smer].nazev + '.';
        var isLast = (index === queue.length - 1);

        var html =
            '<p class="feedback-title">' + e(verdict) + '</p>' +
            '<p><strong>' + e(o.nazev) + '</strong> – ' + e(o.autor) + ', ' + e(o.rok) + '</p>' +
            '<p id="popis">Načítám popis z Wikipedie…</p>' +
            '<button type="button" id="next" class="btn">' + (isLast ? 'Zobrazit výsledek' : 'Další →') + '</button>';

        $('#feedback').html(html).prop('hidden', false);

        $('#next').on('click', function () {
            index++;
            if (index < queue.length) {
                showQuestion();
            } else {
                showResult();
            }
        }).trigger('focus');

        loadDescription(o);
    }

    // popis díla z Wikipedie (AJAX); když se nepodaří, kvíz pokračuje bez něj
    function loadDescription(o) {
        Api.wikiSummary(o.wiki)
            .done(function (summary) {
                var $popis = $('#popis');
                if (!$popis.length) { return; } // uživatel mezitím odešel dál
                $popis.text(summary.extract || 'Popis není k dispozici.');
                if (summary.content_urls && summary.content_urls.desktop) {
                    $('<a>', {
                        href: summary.content_urls.desktop.page,
                        target: '_blank',
                        rel: 'noopener',
                        text: ' Celý článek na Wikipedii'
                    }).appendTo($popis);
                }
            })
            .fail(function () {
                $('#popis').text('Popis se nepodařilo načíst.');
            });
    }

    /* ---------- 3) výsledek ---------- */

    function showResult() {
        var total = queue.length;
        var isRecord = Store.saveBest({ score: score, total: total });
        var best = Store.getBest();

        var worst = worstSlug(stats);
        var worstText = worst
            ? 'V této hře jste nejvíc chybovali u směru <a href="#/' + e(worst) + '">' +
              e(data.smery[worst].nazev) + '</a> – přečtěte si jeho sekci.'
            : 'V této hře jste neudělali žádnou chybu.';

        var html =
            '<h2>Výsledek: ' + score + ' / ' + total + '</h2>' +
            (isRecord ? '<p><strong>Nový rekord!</strong></p>' : '') +
            '<p>Nejlepší skóre: ' + best.score + ' / ' + best.total + '</p>' +
            '<h3>Úspěšnost podle směrů</h3>' +
            '<div class="chart-wrap"><canvas id="chart" role="img" aria-label="Graf úspěšnosti podle směrů"></canvas></div>' +
            '<p>' + worstText + '</p>' +
            '<p><button type="button" id="again" class="btn">Hrát znovu</button> ' +
            '<a class="btn btn-light" href="#/">Zpět domů</a></p>';

        $('#quiz').html(html);
        $('#again').on('click', showSettings);

        drawChart();
    }

    // směr s nejvíce chybami v této hře (nebo null, když žádné nebyly)
    function worstSlug(stats) {
        var worst = null;
        var max = 0;
        Object.keys(stats).forEach(function (slug) {
            var errors = stats[slug].total - stats[slug].ok;
            if (errors > max) {
                max = errors;
                worst = slug;
            }
        });
        return worst;
    }

    function drawChart() {
        if (typeof Chart === 'undefined') { return; } // knihovna se nenačetla

        if (chart) { chart.destroy(); }

        var slugs = Object.keys(data.smery);
        var labels = slugs.map(function (slug) { return data.smery[slug].nazev; });
        var values = slugs.map(function (slug) {
            var s = stats[slug];
            return s.total ? Math.round(100 * s.ok / s.total) : 0;
        });

        chart = new Chart($('#chart')[0], {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{ label: 'Úspěšnost (%)', data: values, backgroundColor: '#7a3b2e' }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: 0, max: 100 } },
                plugins: { legend: { display: false } }
            }
        });
    }

    return { render: render };

})();