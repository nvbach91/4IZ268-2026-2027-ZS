import { assembleRecipeCard } from "./elements.js";

export function loadMealCard(mealId) {
  // GET FULL MEAL CARD
  $.getJSON(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${mealId}`, function (data) {
    try {
      var meal = data['meals'][0];
      $("#meal-container").html(assembleRecipeCard(meal, false));
    } catch (err) {
      console.log(err);
    }

  }).fail(function (err) {
    console.log("Couldn't fetch meal from the API", err);
  });
}

export function loadDrinkCard(drinkId) {
  // GET FULL DRINK CARD
  $.getJSON(`https://www.thecocktaildb.com/api/json/v1/1/lookup.php?i=${drinkId}`, function (data) {
    try {
      var drink = data['drinks'][0];
      $("#drink-container").html(assembleRecipeCard(drink, true));
    } catch (err) {
      console.log(err);
    }

  }).fail(function (err) {
    console.log('Could not fetch drink from the API', err);
  });
}