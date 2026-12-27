import { game } from './game.js';
import { searchMovies } from './api_calls.js';
import { answerInput } from './elements.js';

const suggestTitles = async (request, response) => {
    const movies = await searchMovies(game.selectedLang, request.term);
    const suggestions = [];

    for (const movie of movies) {
        let suggestionLabel = movie.title;

        if (movie.release_date) {
            const year = movie.release_date.slice(0, 4);
            suggestionLabel = movie.title + ' (' + year + ')';
        }

        const suggestion = {
            label: suggestionLabel,
            value: movie.title
        };

        suggestions.push(suggestion);
    }

    const firstEight = suggestions.slice(0, 8);
    response(firstEight);
};
answerInput.autocomplete({
    minLength: 2,
    delay: 300,
    source: suggestTitles,
    position: { my: 'left bottom', at: 'left top', collision:'none' }
});
