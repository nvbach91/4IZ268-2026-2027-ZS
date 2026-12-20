
const CONFIG = {
    apiBase: "https://www.dnd5eapi.co",
    monsterIds: ["mummy", "scorpion", "crocodile", "skeleton"],
    difficulties: {
        easy: { cols: 8, rows: 6, hp: 7 },
        medium: { cols: 10, rows: 8, hp: 5 },
        hard: { cols: 12, rows: 10, hp: 3 }
    },
    defaultDifficulty: "medium"
};

const FALLBACK_MONSTERS = [
    { name: "Scorpion", power: 1, hp: 1 },
    { name: "Mummy", power: 2, hp: 58 }
];
