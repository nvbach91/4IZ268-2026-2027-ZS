import { getPopularMovies } from "./api.js";

const movieContainer = document.querySelector( "#movie-cont" );

const data = await getPopularMovies();

data.forEach(element => {
    console.log( element.original_title );
});