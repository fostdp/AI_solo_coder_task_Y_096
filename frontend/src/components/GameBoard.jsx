import React, { useState } from 'react';
import InventoryPanel from './InventoryPanel.jsx';
import CookingArea from './CookingArea.jsx';
import CustomersPanel from './CustomersPanel.jsx';
import RecipeList from './RecipeList.jsx';

const GameBoard = ({
  player,
  customers,
  cookingSlots,
  ingredients,
  recipes,
  isDayActive,
  timeRemaining,
  selectedIngredients,
  onStartDay,
  onEndDay,
  onPurchase,
  onCook,
  onServe,
  onRemoveIngredient,
  onClearIngredients,
  formatTime,
}) => {
  return (
    <div className="game-container">
      <div className="header">
        <h2>🏪 {player.name}的餐厅</h2>
        <div className="stats">
          <div className="stat">
            <span className="stat-value">💰 {player.coins}</span>
            <span className="stat-label">金币</span>
          </div>
          <div className="stat">
            <span className="stat-value">📅 第{player.current_day}天</span>
            <span className="stat-label">当前天数</span>
          </div>
          {isDayActive && (
            <div className="day-timer">
              ⏱️ {formatTime(timeRemaining)}
            </div>
          )}
        </div>
        <div>
          {!isDayActive ? (
            <button className="start-day-btn" onClick={onStartDay}>
              ▶️ 开始新的一天
            </button>
          ) : (
            <button className="end-day-btn" onClick={onEndDay}>
              ⏹️ 结束今天
            </button>
          )}
        </div>
      </div>

      <div className="main-content">
        <InventoryPanel
          inventory={player.inventory}
          ingredients={ingredients}
          coins={player.coins}
          onPurchase={onPurchase}
          isDayActive={isDayActive}
        />

        <div>
          <CookingArea
            cookingSlots={cookingSlots}
            recipes={recipes}
            ingredients={ingredients}
            inventory={player.inventory}
            isDayActive={isDayActive}
            selectedIngredients={selectedIngredients}
            onCook={onCook}
            onRemoveIngredient={onRemoveIngredient}
            onClearIngredients={onClearIngredients}
          />
          <RecipeList recipes={recipes} ingredients={ingredients} />
        </div>

        <CustomersPanel
          customers={customers}
          cookingSlots={cookingSlots}
          recipes={recipes}
          onServe={onServe}
        />
      </div>
    </div>
  );
};

export default GameBoard;
