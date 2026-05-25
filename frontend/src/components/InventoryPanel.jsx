import React from 'react';
import { useDraggable } from '@dnd-kit/core';

const DraggableIngredient = ({ ingredientKey, ingredient, quantity, cost, coins, onPurchase, isDayActive }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ingredientKey,
    disabled: quantity <= 0 || !isDayActive,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  const isLowStock = quantity <= 3;

  return (
    <div>
      <div
        ref={setNodeRef}
        style={style}
        className={`ingredient-item ${isDragging ? 'dragging' : ''} ${isLowStock ? 'low-stock' : ''}`}
        {...listeners}
        {...attributes}
      >
        <div className="ingredient-info">
          <span className="ingredient-emoji">{ingredient.emoji}</span>
          <span className="ingredient-name">{ingredient.name}</span>
        </div>
        <span className={`ingredient-quantity ${isLowStock ? 'low' : ''}`}>
          {quantity}
        </span>
      </div>
      <button
        className="purchase-btn"
        onClick={() => onPurchase(ingredientKey, 5)}
        disabled={coins < cost * 5}
      >
        进货 (5个/{cost * 5}💰)
      </button>
    </div>
  );
};

const InventoryPanel = ({ inventory, ingredients, coins, onPurchase, isDayActive }) => {
  return (
    <div className="inventory-panel">
      <h3>📦 食材库存</h3>
      <div className="ingredient-list">
        {Object.entries(ingredients).map(([key, ingredient]) => (
          <DraggableIngredient
            key={key}
            ingredientKey={key}
            ingredient={ingredient}
            quantity={inventory[key] || 0}
            cost={ingredient.cost}
            coins={coins}
            onPurchase={onPurchase}
            isDayActive={isDayActive}
          />
        ))}
      </div>
    </div>
  );
};

export default InventoryPanel;
