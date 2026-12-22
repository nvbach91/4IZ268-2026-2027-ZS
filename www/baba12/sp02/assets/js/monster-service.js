
const MonsterService = {
    mapPower(cr) {
        if (cr <= 0.5) return 1;
        if (cr <= 3) return 2;
        return 3;
    },

    async loadMonsters() {
        try {
            const requests = CONFIG.monsterIds.map(async (id) => {
                const res = await fetch(`${CONFIG.apiBase}/api/2014/monsters/${id}`);
                if (!res.ok) return null;
                const data = await res.json();
                return {
                    name: data.name,
                    hp: data.hit_points ?? 10,
                    power: this.mapPower(data.challenge_rating ?? 1)
                };
            });

            const loaded = (await Promise.all(requests)).filter(Boolean);
            return loaded.length ? loaded : FALLBACK_MONSTERS;
        } catch {
            return FALLBACK_MONSTERS;
        }
    }
};