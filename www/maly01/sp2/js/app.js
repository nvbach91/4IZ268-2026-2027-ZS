/**
 * API Schema Lab
 *
 * Jeden globální objekt (namespace), pod kterým jsou všechny proměnné a funkce aplikace,
 * abychom nezaplňovali globální objekt window. Každý další soubor přidává svou část:
 * App.catalog, App.api, App.schema, App.sql, App.storage, App.render.
 */
const App = {
    state: {
        result: null,       // poslední výsledek analýzy
        isLoading: false,   // právě probíhá AJAX požadavek
    },
    dom: {},                // vybrané DOM elementy (vybíráme je jen jednou, viz main.js)
};

/**
 * Správný tvar českého slova podle počtu: 1 tabulka, 2–4 tabulky, 5 a více tabulek.
 */
App.pluralize = (count, one, few, many) => {
    if (count === 1) {
        return `${count} ${one}`;
    }
    if (count >= 2 && count <= 4) {
        return `${count} ${few}`;
    }
    return `${count} ${many}`;
};
