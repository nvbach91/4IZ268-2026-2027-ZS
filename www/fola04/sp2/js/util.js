/* util.js – drobné pomocné funkce */

var Util = (function () {

    // ošetření textu před vložením do HTML
    function esc(text) {
        return $('<div>').text(text === undefined || text === null ? '' : text).html();
    }

    // náhodné promíchání pole (Fisher–Yates), původní pole se nemění
    function shuffle(array) {
        var copy = array.slice();
        for (var i = copy.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    return {
        esc: esc,
        shuffle: shuffle
    };

})();
