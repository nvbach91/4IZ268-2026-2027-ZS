const QuizStorage = {
    KEY: 'kviz_pilot_results',

    // Načtení všech uložených výsledků z localStorage
    loadAll: function () {
        try {
            const raw = localStorage.getItem(this.KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            return [];
        }
    },

    // Uložení nového výsledku
    save: function (entry) {
        const results = this.loadAll();
        results.push(entry);
        localStorage.setItem(this.KEY, JSON.stringify(results));
    },

    // Vrátí výsledky (volitelně filtrované podle kategorie) seřazené podle skóre a času
    getFiltered: function (category) {
        let results = this.loadAll();
        if (category) {
            results = results.filter((item) => item.category === category);
        }
        return results.sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            return a.totalTimeSec - b.totalTimeSec;
        });
    },

    // Unikátní kategorie z uložených výsledků pro filtr žebříčku
    getCategories: function () {
        const categories = new Set(this.loadAll().map((item) => item.category));
        return Array.from(categories).sort((a, b) => a.localeCompare(b, 'cs'));
    },

    // Smazání celého žebříčku
    clear: function () {
        localStorage.removeItem(this.KEY);
    }
};