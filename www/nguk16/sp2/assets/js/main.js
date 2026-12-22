const cockatailList = document.getElementById('cocktail-list');
const favoriteList = document.getElementById('favorite-list');



const fetchCocktails = async () => {
    const resp = await axios.get('https://www.thecocktaildb.com/api/json/v1');
    return resp.data;
};
