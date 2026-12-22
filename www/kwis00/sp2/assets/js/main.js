import { loadDrinkCard, loadMealCard } from "./network.js";

$(document).ready(function () {

  $('#random-recipes').click(function () {
    try {
      const randMeal = $.getJSON(`https://www.themealdb.com/api/json/v1/1/random.php`, function (data) {
        var randMealId = data['meals'][0]['idMeal'];
        loadMealCard(randMealId);

      });

      const randDrink = $.getJSON(`https://www.thecocktaildb.com/api/json/v1/1/random.php`, function(data) {
        console.log(data['drinks']);
        var randDrinkId = data['drinks'][0]['idDrink'];
        loadDrinkCard(randDrinkId);
      });

      $('#recipes-container').css({'display' : 'flex'});

    } catch (err) {
      console.log(err);
    }
  });
});