/**
 * Ukládání dat v prohlížeči.
 * - localStorage: uživatelské nastavení (poslední URL, zvolený SQL dialekt)
 * - IndexedDB přes knihovnu Dexie.js: historie analyzovaných zdrojů a verze schémat (bude doplněno)
 */
App.storage = {};

App.storage.SETTINGS_KEY = 'apiSchemaLab.settings';

/**
 * Načte nastavení z localStorage. localStorage umí ukládat jen text, proto používáme JSON.parse.
 * Když nastavení ještě neexistuje (nebo je poškozené), vrátí výchozí hodnoty.
 */
App.storage.loadSettings = () => {
    const defaultSettings = { dialect: 'postgresql', lastUrl: '' };
    try {
        const saved = JSON.parse(localStorage.getItem(App.storage.SETTINGS_KEY));
        if (saved) {
            return {
                dialect: saved.dialect || defaultSettings.dialect,
                lastUrl: saved.lastUrl || defaultSettings.lastUrl,
            };
        }
    } catch (err) {
        console.warn('Nastavení se nepodařilo načíst', err);
    }
    return defaultSettings;
};

/**
 * Změní jednu položku nastavení a uloží ho do localStorage jako JSON text.
 */
App.storage.saveSetting = (key, value) => {
    const settings = App.storage.loadSettings();
    settings[key] = value;
    try {
        localStorage.setItem(App.storage.SETTINGS_KEY, JSON.stringify(settings));
    } catch (err) {
        console.warn('Nastavení se nepodařilo uložit', err);
    }
};

/**
 * Databáze IndexedDB (knihovna Dexie.js).
 * Definujeme tabulky (v IndexedDB se jmenují "object stores") a jejich indexy:
 * ++id = automaticky zvyšované id, další názvy = pole, podle kterých budeme vyhledávat.
 */
App.storage.db = new Dexie('apiSchemaLab');
App.storage.db.version(1).stores({
    sources: '++id, url, createdAt',              // analyzované zdroje (historie)
    schemaVersions: '++id, sourceId, createdAt',  // uložené verze schémat pro porovnání (schema drift)
});

// TODO (další verze): saveSource, listSources, deleteSource, saveSchemaVersion
