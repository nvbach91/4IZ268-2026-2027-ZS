/**
 * Analýza JSON dat: zjištění typů sloupců a rozdělení dat do SQL tabulek.
 *
 * Výsledek analýzy je seznam tabulek. Každá tabulka vypadá takto:
 * {
 *     name: 'users',
 *     parent: null,                          // u podřízené tabulky { table: 'users', column: 'users_id' }
 *     columns: { 'address.city': {...} },    // objekt, klíčem je cesta k poli v JSONu
 *     rows: [ { 'id': 1, 'address.city': 'Praha' }, ... ],
 * }
 */
App.schema = {};

// datum ve tvaru 2024-05-30 nebo 1996-5-30
App.schema.DATE_PATTERN = /^\d{4}-\d{1,2}-\d{1,2}$/;
// datum a čas ve tvaru 2024-05-30T14:30 (může následovat cokoliv, např. sekundy a časové pásmo)
App.schema.DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
// kolik ukázkových hodnot si u sloupce pamatujeme
App.schema.MAX_SAMPLES = 3;

/**
 * Vrátí true, pokud je hodnota obyčejný objekt { ... } (ne pole a ne null).
 */
App.schema.isObject = (value) => {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
};

/**
 * Převede název na snake_case, který se používá v SQL.
 * "firstName" → "first_name", "address.city" → "address_city"
 */
App.schema.toSnakeCase = (name) => {
    const result = name
        // před každé velké písmeno, které následuje po malém písmenu, vloží podtržítko: firstName → first_Name
        .replace(/([a-z])([A-Z])/g, '$1_$2')
        // tečky, mezery, pomlčky a jiné znaky nahradí podtržítkem: address.city → address_city
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .toLowerCase();
    return result || 'column';
};

/**
 * Zjistí typ jedné hodnoty.
 * Možné typy: null, boolean, integer, float, date, datetime, string, json (pole hodnot)
 */
App.schema.detectType = (value) => {
    if (value === null || value === undefined) {
        return 'null';
    }
    if (typeof value === 'boolean') {
        return 'boolean';
    }
    if (typeof value === 'number') {
        return Number.isInteger(value) ? 'integer' : 'float';
    }
    if (Array.isArray(value)) {
        // pole jednoduchých hodnot (např. ["a", "b"]) uložíme do jednoho sloupce jako JSON
        return 'json';
    }
    if (App.schema.DATETIME_PATTERN.test(value)) {
        return 'datetime';
    }
    if (App.schema.DATE_PATTERN.test(value)) {
        return 'date';
    }
    return 'string';
};

/**
 * Spojí dosavadní typ sloupce s typem nové hodnoty.
 * Příklad: ve sloupci jsou čísla 1, 2 (integer) a pak přijde 2.5 (float) → sloupec bude float.
 * Pokud se typy nedají spojit (např. integer a string), sloupec bude string.
 */
App.schema.mergeTypes = (currentType, newType) => {
    if (currentType === null || currentType === 'null') {
        return newType;
    }
    if (newType === 'null' || currentType === newType) {
        return currentType;
    }
    const isNumber = (type) => type === 'integer' || type === 'float';
    if (isNumber(currentType) && isNumber(newType)) {
        return 'float';
    }
    const isDate = (type) => type === 'date' || type === 'datetime';
    if (isDate(currentType) && isDate(newType)) {
        return 'datetime';
    }
    return 'string';
};

/**
 * Najde v odpovědi API pole záznamů, které budeme analyzovat.
 * - odpověď je pole [ {...}, {...} ] → záznamy jsou celé pole
 * - odpověď je objekt s jedním polem objektů, např. { users: [...], total: 30 } → záznamy jsou users
 * - jinak je celá odpověď jeden záznam
 */
App.schema.findRecords = (data) => {
    if (Array.isArray(data)) {
        return { records: data.filter(App.schema.isObject), dataPath: '$' };
    }
    if (!App.schema.isObject(data)) {
        throw new Error('Data musí být JSON objekt nebo pole objektů.');
    }

    const arrayKeys = Object.keys(data).filter((key) => {
        const value = data[key];
        return Array.isArray(value) && value.length > 0 && value.every(App.schema.isObject);
    });

    if (arrayKeys.length === 1) {
        const key = arrayKeys[0];
        return { records: data[key], dataPath: `$.${key}[]` };
    }
    return { records: [data], dataPath: '$' };
};

/**
 * Vytvoří prázdnou tabulku.
 */
App.schema.createTable = (name, parent) => {
    return {
        name: name,
        parent: parent,
        columns: {},
        rows: [],
    };
};

/**
 * Vrátí sloupec tabulky podle cesty. Pokud sloupec ještě neexistuje, vytvoří ho.
 */
App.schema.getColumn = (table, path) => {
    if (!table.columns[path]) {
        table.columns[path] = {
            path: path,                              // cesta v JSONu, např. address.city
            name: App.schema.toSnakeCase(path),      // název SQL sloupce, např. address_city
            type: null,
            nonNullCount: 0,                         // kolik řádků má vyplněnou hodnotu
            uniqueValues: {},                        // objekt jako "množina" – klíče jsou unikátní hodnoty
            samples: [],
        };
    }
    return table.columns[path];
};

/**
 * Započítá jednu hodnotu do statistik sloupce (typ, počet vyplněných, unikátní hodnoty, ukázky).
 */
App.schema.trackValue = (column, value) => {
    column.type = App.schema.mergeTypes(column.type, App.schema.detectType(value));

    if (value === null || value === undefined) {
        return;
    }

    column.nonNullCount += 1;

    const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    column.uniqueValues[text] = true;
    if (column.samples.length < App.schema.MAX_SAMPLES && !column.samples.includes(text)) {
        column.samples.push(text);
    }
};

/**
 * Přidá jeden JSON záznam jako řádek do tabulky.
 *
 * - jednoduché hodnoty (text, číslo, ...) → sloupec
 * - vnořený objekt, např. address: { city: 'Praha' } → sloupce s předponou, např. address.city
 * - pole objektů, např. orders: [ {...}, {...} ] → nová podřízená tabulka users_orders,
 *   každý její řádek dostane cizí klíč users_id s id rodičovského záznamu
 *
 * tables     – objekt všech tabulek { users: {...}, users_orders: {...} }
 * table      – tabulka, do které řádek přidáváme
 * record     – JSON objekt (jeden záznam)
 * parentLink – u podřízené tabulky { column: 'users_id', value: 5 }, jinak null
 */
App.schema.addRecord = (tables, table, record, parentLink) => {
    const row = {};

    // řádek podřízené tabulky dostane cizí klíč na rodiče
    if (parentLink) {
        row[parentLink.column] = parentLink.value;
        App.schema.trackValue(App.schema.getColumn(table, parentLink.column), parentLink.value);
    }

    // id tohoto záznamu – použije se jako cizí klíč v podřízených tabulkách;
    // pokud záznam nemá id, použijeme pořadové číslo řádku
    const recordId = record.id !== undefined ? record.id : table.rows.length + 1;

    // Projde všechny klíče objektu. Pro vnořený objekt zavolá sama sebe (rekurze),
    // takže zvládne libovolnou hloubku: address → coordinates → lat.
    // prefix je cesta k aktuálnímu objektu, např. "address" nebo "address.coordinates".
    const processObject = (object, prefix) => {
        Object.keys(object).forEach((key) => {
            const value = object[key];
            const path = prefix ? `${prefix}.${key}` : key;

            // 1) vnořený objekt → projdeme jeho klíče se stejnou funkcí
            if (App.schema.isObject(value)) {
                processObject(value, path);
                return;
            }

            // 2) pole objektů → podřízená tabulka
            if (Array.isArray(value) && value.some(App.schema.isObject)) {
                const childName = `${table.name}_${App.schema.toSnakeCase(path)}`;
                const foreignKey = `${table.name}_id`;
                if (!tables[childName]) {
                    tables[childName] = App.schema.createTable(childName, { table: table.name, column: foreignKey });
                }
                value.filter(App.schema.isObject).forEach((childRecord) => {
                    App.schema.addRecord(tables, tables[childName], childRecord, { column: foreignKey, value: recordId });
                });
                return;
            }

            // 3) jednoduchá hodnota (nebo pole jednoduchých hodnot) → sloupec
            row[path] = value;
            App.schema.trackValue(App.schema.getColumn(table, path), value);
        });
    };

    processObject(record, '');
    table.rows.push(row);
};

/**
 * Hlavní funkce: z JSON dat vytvoří tabulky se statistikami sloupců.
 */
App.schema.analyze = (data, rootName) => {
    const found = App.schema.findRecords(data);
    if (found.records.length === 0) {
        throw new Error('V datech nebyly nalezeny žádné záznamy (objekty).');
    }

    const rootTable = App.schema.createTable(App.schema.toSnakeCase(rootName), null);
    const tables = {};
    tables[rootTable.name] = rootTable;

    found.records.forEach((record) => {
        App.schema.addRecord(tables, rootTable, record, null);
    });

    // Po zpracování všech řádků dopočítáme statistiky každého sloupce.
    // Hodnota, která v řádku chybí, se počítá jako null.
    Object.values(tables).forEach((table) => {
        Object.values(table.columns).forEach((column) => {
            column.type = column.type || 'null';
            column.nullRatio = 1 - column.nonNullCount / table.rows.length;
            column.uniqueCount = Object.keys(column.uniqueValues).length;
            // primární klíč: sloupec id v hlavní tabulce, pokud má každý řádek jinou hodnotu
            column.isPrimaryKey = !table.parent && column.path === 'id' && column.uniqueCount === table.rows.length;
        });
    });

    return {
        dataPath: found.dataPath,
        recordCount: found.records.length,
        tables: Object.values(tables),
    };
};

/**
 * Odhadne název hlavní tabulky.
 * - data byla v poli, např. { users: [...] } → "users"
 * - jinak poslední část URL bez parametrů: https://pokeapi.co/api/v2/pokemon/pikachu → "pikachu"
 */
App.schema.guessTableName = (url, dataPath) => {
    if (dataPath.startsWith('$.')) {
        return dataPath.replace('$.', '').replace('[]', '');
    }
    if (url) {
        const urlWithoutParams = url.split('?')[0];
        // vynecháme prázdné části a čísla (id), např. /pokemon/25 → pokemon
        const parts = urlWithoutParams.split('/').filter((part) => part !== '' && !/^\d+$/.test(part));
        const lastPart = parts[parts.length - 1];
        if (parts.length > 2 && lastPart) {
            return lastPart;
        }
    }
    return 'records';
};
