/* app.js – spuštění aplikace */

$(function () {
    $(window).on('hashchange', Router.render); // změna adresy = jiné zobrazení
    Router.render();                           // první vykreslení
});
