// Použítí localStorage
export const loadHistory = () => {
    return JSON.parse(localStorage.getItem('history')) || [];
};

export const saveGame = (gameResult) => {
    const history = loadHistory();
    history.push(gameResult);
    localStorage.setItem('history', JSON.stringify(history));
};

export const getBestScore = () => {
    return Number(localStorage.getItem('bestScore')) || 0;
};

export const saveBestScore = (score) => {
    if (score > getBestScore()) {
        localStorage.setItem('bestScore', score);
    }
};
