// Volání TMDB API
import { API_KEY, API_URL, LANGUAGE } from './config.js';

const tmdb = (path, params) => {
    return $.getJSON(API_URL + path, { api_key: API_KEY, language: LANGUAGE, ...params });
};

export const fetchTopRated = async (page) => {
    return await tmdb('/movie/top_rated', { page });
};

export const discoverMovies = async (params) => {
    return await tmdb('/discover/movie', params);
};

export const fetchMovie = async (id) => {
    return await tmdb(`/movie/${id}`);
};

export const fetchCredits = async (id) => {
    return await tmdb(`/movie/${id}/credits`);
};

export const fetchImages = async (id) => {
    // screenshoty nemaj jazyk, potřeba zbavit se language parametru
    return await tmdb(`/movie/${id}/images`, { include_image_language: 'null' });
};

export const searchMovies = async (text) => {
    return await tmdb('/search/movie', { query: text });
};
