/**
 * Generování SQL příkazů CREATE TABLE z analyzovaných tabulek.
 * Pilotní verze umí PostgreSQL, BigQuery a Snowflake budou doplněny.
 */
App.sql = {};

// převod našich typů na SQL typy podle dialektu
App.sql.TYPE_MAP = {
    postgresql: {
        integer: 'BIGINT',
        float: 'DOUBLE PRECISION',
        boolean: 'BOOLEAN',
        date: 'DATE',
        datetime: 'TIMESTAMPTZ',
        string: 'TEXT',
        json: 'JSONB',
        null: 'TEXT',
    },
};

// slova, která mají v SQL speciální význam – jako název sloupce se musí dát do uvozovek
App.sql.RESERVED_WORDS = [
    'all', 'and', 'as', 'by', 'case', 'check', 'column', 'create', 'default', 'desc', 'distinct', 'end', 'from',
    'group', 'having', 'in', 'is', 'join', 'key', 'limit', 'not', 'null', 'offset', 'on', 'or', 'order', 'primary',
    'references', 'select', 'table', 'to', 'union', 'unique', 'user', 'where', 'with',
];

/**
 * Vrátí název sloupce/tabulky pro SQL. Rezervovaná slova a neobvyklé názvy dá do uvozovek: order → "order"
 */
App.sql.formatName = (name) => {
    const isSimpleName = /^[a-z_][a-z0-9_]*$/.test(name);
    if (isSimpleName && !App.sql.RESERVED_WORDS.includes(name)) {
        return name;
    }
    return `"${name}"`;
};

/**
 * Vytvoří příkaz CREATE TABLE pro jednu tabulku.
 */
App.sql.createTableStatement = (table, dialect, allTables) => {
    const typeMap = App.sql.TYPE_MAP[dialect];

    // jeden řádek pro každý sloupec, např. "    first_name TEXT NOT NULL"
    const lines = Object.values(table.columns).map((column) => {
        let line = `    ${App.sql.formatName(column.name)} ${typeMap[column.type]}`;
        if (column.isPrimaryKey) {
            line += ' PRIMARY KEY';
        } else if (column.nullRatio === 0) {
            // sloupec je vyplněný ve všech řádcích
            line += ' NOT NULL';
        }
        return line;
    });

    // podřízená tabulka dostane cizí klíč, pokud má rodičovská tabulka primární klíč
    if (table.parent) {
        const parentTable = allTables.find((item) => item.name === table.parent.table);
        const parentHasPrimaryKey = Object.values(parentTable.columns).some((column) => column.isPrimaryKey);
        if (parentHasPrimaryKey) {
            lines.push(`    FOREIGN KEY (${table.parent.column}) REFERENCES ${table.parent.table} (id)`);
        }
    }

    return `CREATE TABLE ${App.sql.formatName(table.name)} (\n${lines.join(',\n')}\n);`;
};

/**
 * Vytvoří SQL pro všechny tabulky najednou.
 */
App.sql.generateDdl = (tables, dialect) => {
    const statements = tables.map((table) => App.sql.createTableStatement(table, dialect, tables));
    return `-- Vygenerováno v API Schema Lab (${dialect})\n\n${statements.join('\n\n')}`;
};
