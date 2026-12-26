/* storage.js – ukládání výsledků do localStorage */

var Store = (function () {

    var KEY_BEST = 'smery.best';
    var KEY_MISTAKES = 'smery.chyby';

    function read(key, fallback) {
        try {
            var value = window.localStorage.getItem(key);
            return value ? JSON.parse(value) : fallback;
        } catch (e) {
            return fallback; // úložiště nemusí být dostupné
        }
    }

    function write(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            // bez úložiště aplikace funguje dál, jen si nic nepamatuje
        }
    }

    // nejlepší výsledek: { score: 8, total: 10 }
    function getBest() {
        return read(KEY_BEST, null);
    }

    // uloží výsledek, pokud je lepší než dosavadní; vrací true, když je nový rekord
    function saveBest(result) {
        var best = getBest();
        var isBetter = !best || (result.score / result.total) > (best.score / best.total);
        if (isBetter) {
            write(KEY_BEST, result);
        }
        return isBetter;
    }

    // počty chyb za všechny hry: { romantismus: 3, realismus: 1 }
    function getMistakes() {
        return read(KEY_MISTAKES, {});
    }

    function addMistake(slug) {
        var mistakes = getMistakes();
        mistakes[slug] = (mistakes[slug] || 0) + 1;
        write(KEY_MISTAKES, mistakes);
    }

    return {
        getBest: getBest,
        saveBest: saveBest,
        getMistakes: getMistakes,
        addMistake: addMistake
    };

})();
