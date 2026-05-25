import React, { useEffect, useCallback } from 'react';
import { DndContext, DragOverlay, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import StartScreen from './components/StartScreen';
import GameBoard from './components/GameBoard';
import DayEndModal from './components/DayEndModal';
import Notification from './components/Notification';
import { useGameStore } from './stores/gameStore';
import { useInventoryStore } from './stores/inventoryStore';
import { useCustomerStore } from './stores/customerStore';
import type { Ingredient } from './types';

const App: React.FC = () => {
  const player = useGameStore(state => state.player);
  const cookingSlots = useGameStore(state => state.cookingSlots);
  const isDayActive = useGameStore(state => state.isDayActive);
  const dayReport = useGameStore(state => state.dayReport);
  const notification = useGameStore(state => state.notification);
  const activeId = useGameStore(state => state.activeId);
  const timeRemaining = useGameStore(state => state.timeRemaining);

  const ingredients = useInventoryStore(state => state.ingredients);
  const recipes = useInventoryStore(state => state.recipes);
  const selectedIngredients = useInventoryStore(state => state.selectedIngredients);
  const setIngredients = useInventoryStore(state => state.setIngredients);
  const setRecipes = useInventoryStore(state => state.setRecipes);
  const removeSelectedIngredient = useInventoryStore(state => state.removeSelectedIngredient);
  const clearSelectedIngredients = useInventoryStore(state => state.clearSelectedIngredients);

  const customers = useCustomerStore(state => state.customers);

  const handleDragStart = useGameStore(state => state.handleDragStart);
  const handleDragEnd = useGameStore(state => state.handleDragEnd);
  const createPlayer = useGameStore(state => state.createPlayer);
  const startDay = useGameStore(state => state.startDay);
  const endDay = useGameStore(state => state.endDay);
  const purchase = useGameStore(state => state.purchase);
  const cook = useGameStore(state => state.cook);
  const serve = useGameStore(state => state.serve);
  const refreshPlayer = useGameStore(state => state.refreshPlayer);
  const formatTime = useGameStore(state => state.formatTime);
  const setDayReport = useGameStore(state => state.setDayReport);
  const disconnectWebSocket = useGameStore(state => state.disconnectWebSocket);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    fetch('/api/ingredients')
      .then(res => res.json())
      .then(data => setIngredients(data.ingredients));

    fetch('/api/recipes')
      .then(res => res.json())
      .then(data => setRecipes(data.recipes));

    return () => {
      disconnectWebSocket();
    };
  }, [setIngredients, setRecipes, disconnectWebSocket]);

  const handleCook = useCallback(() => {
    if (selectedIngredients.length > 0) {
      cook(selectedIngredients);
      clearSelectedIngredients();
    }
  }, [selectedIngredients, cook, clearSelectedIngredients]);

  const handleCloseDayReport = useCallback(async () => {
    setDayReport(null);
    await refreshPlayer();
  }, [setDayReport, refreshPlayer]);

  if (!player) {
    return (
      <div className="app">
        <StartScreen onCreatePlayer={createPlayer} />
        {notification && <Notification message={notification.message} type={notification.type} />}
      </div>
    );
  }

  const activeIngredient = activeId ? ingredients[activeId] : null;

  return (
    <div className="app">
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <GameBoard
          player={player}
          customers={customers}
          cookingSlots={cookingSlots}
          ingredients={ingredients}
          recipes={recipes}
          isDayActive={isDayActive}
          timeRemaining={timeRemaining}
          activeId={activeId}
          selectedIngredients={selectedIngredients}
          onStartDay={startDay}
          onEndDay={endDay}
          onPurchase={purchase}
          onCook={handleCook}
          onServe={serve}
          onRemoveIngredient={removeSelectedIngredient}
          onClearIngredients={clearSelectedIngredients}
          formatTime={formatTime}
        />
        <DragOverlay>
          {activeId && activeIngredient && (
            <div className="drag-overlay">
              <span className="ingredient-emoji">{(activeIngredient as Ingredient).emoji}</span>
              <span>{(activeIngredient as Ingredient).name}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {dayReport && (
        <DayEndModal
          report={dayReport}
          onClose={handleCloseDayReport}
        />
      )}

      {notification && (
        <Notification message={notification.message} type={notification.type} />
      )}
    </div>
  );
};

export default App;
