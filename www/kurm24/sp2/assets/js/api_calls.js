const API_KEY = '?api_key=4d444e0788e86ad98d5bbb6629ae0898';
const API_URL = 'https://api.themoviedb.org/3';
export const API_IMAGE_URL = 'https://image.tmdb.org/t/p/w780';

export const fetchTopRated = async (page) => {
    const data = await $.getJSON(API_URL + '/movie/top_rated' + API_KEY + `&page=${page}`)
    return data.results
};

export const fetchImages = async (id) => {
    const data = await $.getJSON(API_URL + `/movie/${id}/images` + API_KEY + '&include_image_language=null')
    return data.backdrops
};

