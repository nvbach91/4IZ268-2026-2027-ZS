/**
 * Katalog ukázkových API. Všechna povolují CORS, takže je lze volat přímo z prohlížeče
 * (u URL zadaných uživatelem to zaručeno není).
 */
App.catalog = [
    {
        id: 'dummyjson-users',
        label: 'DummyJSON – uživatelé',
        url: 'https://dummyjson.com/users?limit=30',
    },
    {
        id: 'open-meteo-prague',
        label: 'Open-Meteo – Praha',
        url: 'https://api.open-meteo.com/v1/forecast?latitude=50.08&longitude=14.42&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Europe%2FPrague',
    },
    {
        id: 'pokeapi-pikachu',
        label: 'PokeAPI – Pikachu',
        url: 'https://pokeapi.co/api/v2/pokemon/pikachu',
    },
    {
        id: 'coingecko-markets',
        label: 'CoinGecko – trhy',
        url: 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&per_page=20',
    },
    {
        id: 'github-repos',
        label: 'GitHub – repozitáře',
        url: 'https://api.github.com/users/nvbach91/repos?per_page=30',
    },
    {
        id: 'jsonplaceholder-users',
        label: 'JSONPlaceholder – uživatelé',
        url: 'https://jsonplaceholder.typicode.com/users',
    },
];
