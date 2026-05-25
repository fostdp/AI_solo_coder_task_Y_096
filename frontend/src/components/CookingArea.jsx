import React, { useState, useEffect } from 'react';
import { useDroppable } from '@dnd-kit/core';

const CookingSlot = ({ index, slot, recipes, ingredients }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (slot && !slot.ready) {
      const interval = setInterval(() => {
        const elapsed = Date.now() - slot.startTime;
        const newProgress = Math.min(100, (elapsed / slot.cookTime) * 100);
        setProgress(newProgress);
      }, 100);
      return () => clearInterval(interval);
    } else if (slot && slot.ready) {
      setProgress(100);
    } else {
      setProgress(0);
    }
  }, [slot]);

  if (!slot) {
    return (
      <div className="cooking-slot">
        <div className="slot-content">
          <p style={{ color: '#999' }}>
            {index === 0 ? '🔥 炉灶 1' : '🔥 炉灶 2'}
          </p>
          <p style={{ color: '#bbb', fontSize: '0.9rem' }}>
            空闲中
          </p>
        </div>
      </div>
    );
  }

  const recipe = recipes[slot.recipeKey];

  return (
    <div
      className={`cooking-slot ${slot.ready ? 'ready' : 'cooking'}`}
    >
      <div className="slot-content">
        <span className="slot-dish">{recipe.emoji}</span>
        <span className="slot-recipe">{recipe.name}</span>
        <div className="progress-bar">
          <div
            className={`progress-fill ${slot.ready ? 'ready' : ''}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        {slot.ready ? (
          <span className="slot-ready-text">✅ 可以上菜了！</span>
        ) : (
          <span style={{ color: '#ffa502', fontSize: '0.9rem' }}>
            🍳 烹饪中... {Math.ceil(progress)}%
          </span>
        )}
      </div>
    </div>
  );
};

const CookingArea = ({ cookingSlots, recipes, ingredients, inventory, isDayActive, selectedIngredients, onCook, onRemoveIngredient, onClearIngredients }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: 'cooking-area',
  });

  const canCook = () => {
    if (selectedIngredients.length === 0) return false;
    const sorted = [...selectedIngredients].sort();
    for (const [key, recipe] of Object.entries(recipes)) {
      const sortedRecipe = [...recipe.ingredients].sort();
      if (sorted.length === sortedRecipe.length &&
          sorted.every((ing, i) => ing === sortedRecipe[i])) {
        return true;
      }
    }
    return false;
  };

  const handleCook = () => {
    if (canCook()) {
      onCook(selectedIngredients);
      onClearIngredients();
    }
  };

  const getMatchingRecipe = () => {
    if (selectedIngredients.length === 0) return null;
    const sorted = [...selectedIngredients].sort();
    for (const [key, recipe] of Object.entries(recipes)) {
      const sortedRecipe = [...recipe.ingredients].sort();
      if (sorted.length === sortedRecipe.length &&
          sorted.every((ing, i) => ing === sortedRecipe[i])) {
        return { key, ...recipe };
      }
    }
    return null;
  };

  const matchingRecipe = getMatchingRecipe();

  return (
    <div className="cooking-area">
      <h3>🍳 烹饪区</h3>

      <div className="cooking-slots">
        {cookingSlots.map((slot, index) => (
          <CookingSlot
            key={index}
            index={index}
            slot={slot}
            recipes={recipes}
            ingredients={ingredients}
          />
        ))}
      </div>

      <div
        ref={setNodeRef}
        className={`selected-ingredients ${isOver ? 'drag-over' : ''}`}
      >
        {selectedIngredients.length === 0 ? (
          <span style={{ color: '#999' }}>将食材拖拽到这里组合菜品...</span>
        ) : (
          selectedIngredients.map((ing, index) => (
            <span key={index} className="selected-ingredient">
              {ingredients[ing]?.emoji} {ingredients[ing]?.name}
              <span
                className="remove-ingredient"
                onClick={() => onRemoveIngredient(index)}
              >
                ×
              </span>
            </span>
          ))
        )}
      </div>

      {matchingRecipe && (
        <div style={{ marginBottom: '15px', padding: '10px', background: '#e8f5e9', borderRadius: '8px' }}>
          <span style={{ fontSize: '1.5rem', marginRight: '10px' }}>{matchingRecipe.emoji}</span>
          <span style={{ fontWeight: 'bold' }}>{matchingRecipe.name}</span>
          <span style={{ marginLeft: '10px', color: '#2ed573', fontWeight: 'bold' }}>
            售价: {matchingRecipe.price}💰
          </span>
        </div>
      )}

      <button
        className="cook-btn"
        onClick={handleCook}
        disabled={!canCook() || !isDayActive}
      >
        {matchingRecipe ? `🔥 开始烹饪 ${matchingRecipe.name}` : '🔥 开始烹饪'}
      </button>
    </div>
  );
};

export default CookingArea;
