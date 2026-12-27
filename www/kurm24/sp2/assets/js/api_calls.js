const API_KEY = '4d444e0788e86ad98d5bbb6629ae0898';
const API_URL = 'https://api.themoviedb.org/3';
export const API_IMAGE_URL = 'https://image.tmdb.org/t/p/w780';


export const fetchTopRated = async (language, page = 1) => {
    const data = await $.getJSON(`${API_URL}/movie/top_rated`, {
        api_key: API_KEY,
        language: language,
        page: page
    });
    return data;
};

export const fetchImages = async (id) => {
    const data = await $.getJSON(`${API_URL}/movie/${id}/images`, {
        api_key: API_KEY,
        include_image_language: 'null'
    });
    return data.backdrops;
};

export const fetchFiltered = async (language, dateFrom, dateTo, genre, page) => {
    const data = await $.getJSON(`${API_URL}/discover/movie`, {
        api_key: API_KEY,
        language: language,
        with_genres: genre,
        'primary_release_date.gte': dateFrom,
        'primary_release_date.lte': dateTo,
        page: page
    });
    return data;
};

export const searchMovies = async (language, query) => {
    const data = await $.getJSON(`${API_URL}/search/movie`, {
        api_key: API_KEY,
        language: language,
        query: query
    });
    return data.results;
};

export const fetchMovie = async (language, id) => {
    const data = await $.getJSON(`${API_URL}/movie/${id}`, {
        api_key: API_KEY,
        language: language
    });
    return data;
};

export const fetchCredits = async (id) => {
    const data = await $.getJSON(`${API_URL}/movie/${id}/credits`, {
        api_key: API_KEY
    });
    return data;
};