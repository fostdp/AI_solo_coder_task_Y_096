import React from 'react';

const RecipeList = ({ recipes, ingredients }) => {
  return (
    <div className="recipes-help">
      <h4>📖 菜谱大全</h4>
      {Object.entries(recipes).map(([key, recipe]) => (
        <div key={key} className="recipe-item">
          <span className="recipe-emoji">{recipe.emoji}</span>
          <span className="recipe-name">{recipe.name}</span>
          <span className="recipe-ingredients">
            {recipe.ingredients.map((ing, i) => (
              <span key={i}>{ingredients[ing]?.emoji}</span>
            ))}
          </span>
          <span className="recipe-price">+{recipe.price}💰</span>
        </div>
      ))}
    </div>
  );
};

export default RecipeList;
