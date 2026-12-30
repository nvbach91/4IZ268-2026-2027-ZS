export function assembleRecipeCard(recipe, isDrink) {
  var maxIngredients = '';
  var recipeName = '';
  var thumbnailURL= '';
  if (isDrink) {
    maxIngredients = 15;
    recipeName = recipe['strDrink'];
    thumbnailURL = recipe['strDrinkThumb'];
  } else {
    maxIngredients = 20;
    recipeName = recipe['strMeal'];
    thumbnailURL = recipe['strMealThumb'];
  }
  var recipeHTML = `<h2>${recipeName}</h2>`;
  recipeHTML += '<p>Ingredients</p>';
  var ingredientsHTML = '<ul>';
  for (let i = 1; i <= maxIngredients; i++) {
    var ingredient = recipe[`strIngredient${i}`];
    var measure = recipe[`strMeasure${i}`];
    if (!ingredient) {
      break;
    }
    if (!measure) {
      measure = '';
    }
    ingredientsHTML += `<li>${measure} ${ingredient}</li>`;
  }
  ingredientsHTML += '</ul>';
  recipeHTML += `<div class="d-flex flex-row">${ingredientsHTML}`;
  recipeHTML += `<div class="img-container"><img src="${thumbnailURL}" class="card-img flex-fill" alt="Image of a ${recipeName}"></div></div>`;
  recipeHTML += '<p>Instructions</p>';
  recipeHTML += `<p>${recipe['strInstructions']}</p>`;

  return recipeHTML;
}