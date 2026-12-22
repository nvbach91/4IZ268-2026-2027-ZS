const animeForm = document.querySelector('#form');
const searchInput = document.querySelector('#search');
const animeButton = document.querySelector('#anime-button');
const resultsContainer = document.querySelector('#results');

const fetchAnimeData = async (animeName) => {
    const url = `https://kitsu.io/api/edge/anime?filter[text]=${(animeName)}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw response;
    }
    const data = await response.json();
    return data;
};

const runSearch = async () => {
    const result = await fetchAnimeData(searchInput.value.trim());
    resultsContainer.innerHTML = result.data
        .map((item) => `<p>${item.attributes.canonicalTitle}</p>`)
        .join('');
};

animeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    runSearch();
});

animeButton.addEventListener('click', runSearch);