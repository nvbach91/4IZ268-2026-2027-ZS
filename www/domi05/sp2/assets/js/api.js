import { TMDB_API_READ_ACCESS_TOKEN } from "./config.js";


const TMDB_BASE_URL = "https://api.themoviedb.org/3";

const options = {
        method: "GET",
        headers: {
            accept: "application/json",
            Authorization: `Bearer ${TMDB_API_READ_ACCESS_TOKEN}`
    }
}

export async function getPopularMovies() {
    const response = await fetch( `${TMDB_BASE_URL}/movie/popular`, options );
    const data = await response.json();
    return data.results;
}