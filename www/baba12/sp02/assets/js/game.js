
const Game = {
    state: null,

    init(diff, monsters) {
        const cfg = CONFIG.difficulties[diff] || CONFIG.difficulties[CONFIG.defaultDifficulty];
        this.state = {
            diff,
            monsters,
            cols: cfg.cols,
            rows: cfg.rows,
            hp: cfg.hp,
            score: 0,
            cells: Array.from({ length: cfg.cols * cfg.rows }, () => ({
                open: false,
                flagged: false
            }))
        };
    },

    openCell(index) {
        const cell = this.state?.cells[index];
        if (!cell || cell.flagged) return;
        cell.open = true;
        this.state.score += 10;
    },

    toggleFlag(index) {
        const cell = this.state?.cells[index];
        if (!cell || cell.open) return;
        cell.flagged = !cell.flagged;
    }
};