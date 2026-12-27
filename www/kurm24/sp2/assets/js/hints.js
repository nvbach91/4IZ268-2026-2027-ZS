import { game } from './game.js';
import { fetchCredits, fetchMovie, API_IMAGE_URL } from './api_calls.js';
import { hintDirector, hintCast, hintYear, hintSlogan, hintText } from './elements.js';

export const resetHints = () => {
    game.hintPenalty = 0;
    $('.hint').removeClass('used');

    hintDirector.find('p').text('Režisér');
    hintDirector.find('img').show();
    hintCast.find('div').remove();
    hintCast.find('p').show();
    hintCast.find('img').show();
    hintYear.find('p').text('Rok vydání');
    hintYear.find('img').show();
    hintSlogan.find('p').text('Slogan');
    hintSlogan.find('img').show();
    hintText.find('p').text('Popis');
    hintText.find('img').show();
};

const useHint = (hint) => {
    if (hint.hasClass('used')) {
        return false;
    }
    hint.addClass('used');
    game.hintPenalty += 10;
    return true;
};

const showHint = (hint, text) => {
    hint.find('p').text(text);
    hint.find('img').hide();
};

const showDirector = async () => {
    if (!useHint(hintDirector)) return;
    const credits = await fetchCredits(game.movie.id);

    for (const person of credits.crew) {
        if (person.job === 'Director') {
            showHint(hintDirector, 'Režisér: ' + person.name);
            return;
        }
    }

    showHint(hintDirector, 'Režisér: neznámý');
};

hintDirector.on('click', showDirector);

const showCast = async () => {
    if (!useHint(hintCast)) return;
    const credits = await fetchCredits(game.movie.id);
    const cast = credits.cast.slice(0, 3);
    hintCast.find('p').hide();
    hintCast.find('img').hide();
    for (const person of cast){
        const castMember = $('<div>');
        hintCast.append(castMember);

        const image = $('<img>');
        image.attr('src', API_IMAGE_URL + person.profile_path);
        image.attr('width', 20);

        const text = $('<p>');
        text.text(person.original_name);

        castMember.append(image);
        castMember.append(text);

    }

};

hintCast.on('click', showCast);

const showReleaseYear = () => {
    if (!useHint(hintYear)) return;
    let year = 'neznámý';

    if (game.movie.release_date) {
        year = game.movie.release_date.slice(0, 4);
    }

    showHint(hintYear, 'Rok vydání: ' + year);
};

hintYear.on('click', showReleaseYear);

const showSlogan = async () => {
    if (!useHint(hintSlogan)) return;
    const movie = await fetchMovie(game.selectedLang, game.movie.id);
    let slogan = 'neznámý';

    if (movie.tagline) {
        slogan = movie.tagline;
    }

    showHint(hintSlogan, 'Slogan: ' + slogan);
};

hintSlogan.on('click', showSlogan);

const showDescription = () => {
    if (!useHint(hintText)) return;
    let description = 'neznámý';

    if (game.movie.overview) {
        description = game.movie.overview;
    }

    showHint(hintText, 'Popis: ' + description);
};

hintText.on('click', showDescription);
