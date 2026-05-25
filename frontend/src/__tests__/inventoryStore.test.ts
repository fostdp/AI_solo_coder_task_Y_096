import { act } from '@testing-library/react';
import { useInventoryStore } from '../stores/inventoryStore';
import type { Ingredient, Recipe } from '../types';

const mockIngredients: Record<string, Ingredient> = {
  rice: { name: '米饭', emoji: '🍚', cost: 5 },
  egg: { name: '鸡蛋', emoji: '🥚', cost: 3 },
  meat: { name: '肉', emoji: '🥩', cost: 15 },
};

const mockRecipes: Record<string, Recipe> = {
  fried_rice: {
    name: '蛋炒饭',
    emoji: '🍳',
    ingredients: ['rice', 'egg'],
    price: 20,
    cookTime: 3000,
  },
};

describe('inventoryStore', () => {
  beforeEach(() => {
    act(() => {
      useInventoryStore.setState({
        ingredients: {},
        recipes: {},
        selectedIngredients: [],
      });
    });
  });

  it('initializes with empty state', () => {
    const state = useInventoryStore.getState();
    expect(state.ingredients).toEqual({});
    expect(state.recipes).toEqual({});
    expect(state.selectedIngredients).toEqual([]);
  });

  it('sets ingredients correctly', () => {
    act(() => {
      useInventoryStore.getState().setIngredients(mockIngredients);
    });
    expect(useInventoryStore.getState().ingredients).toEqual(mockIngredients);
  });

  it('sets recipes correctly', () => {
    act(() => {
      useInventoryStore.getState().setRecipes(mockRecipes);
    });
    expect(useInventoryStore.getState().recipes).toEqual(mockRecipes);
  });

  it('adds selected ingredients', () => {
    act(() => {
      useInventoryStore.getState().addSelectedIngredient('rice');
      useInventoryStore.getState().addSelectedIngredient('egg');
    });
    expect(useInventoryStore.getState().selectedIngredients).toEqual(['rice', 'egg']);
  });

  it('removes selected ingredient by index', () => {
    act(() => {
      useInventoryStore.setState({ selectedIngredients: ['rice', 'egg', 'meat'] });
      useInventoryStore.getState().removeSelectedIngredient(1);
    });
    expect(useInventoryStore.getState().selectedIngredients).toEqual(['rice', 'meat']);
  });

  it('clears selected ingredients', () => {
    act(() => {
      useInventoryStore.setState({ selectedIngredients: ['rice', 'egg'] });
      useInventoryStore.getState().clearSelectedIngredients();
    });
    expect(useInventoryStore.getState().selectedIngredients).toEqual([]);
  });

  it('checks if ingredient can be added based on inventory', () => {
    const inventory = { rice: 2, egg: 1 };
    const state = useInventoryStore.getState();

    expect(state.canAddIngredient('rice', inventory)).toBe(true);

    act(() => {
      state.addSelectedIngredient('rice');
      state.addSelectedIngredient('rice');
    });

    expect(state.canAddIngredient('rice', inventory)).toBe(false);
    expect(state.canAddIngredient('egg', inventory)).toBe(true);
  });

  it('matches recipe when ingredients match', () => {
    act(() => {
      useInventoryStore.getState().setRecipes(mockRecipes);
      useInventoryStore.setState({ selectedIngredients: ['rice', 'egg'] });
    });

    const match = useInventoryStore.getState().getMatchingRecipe();
    expect(match).not.toBeNull();
    expect(match?.key).toBe('fried_rice');
    expect(match?.name).toBe('蛋炒饭');
  });

  it('returns null when no recipe matches', () => {
    act(() => {
      useInventoryStore.getState().setRecipes(mockRecipes);
      useInventoryStore.setState({ selectedIngredients: ['rice', 'meat'] });
    });

    const match = useInventoryStore.getState().getMatchingRecipe();
    expect(match).toBeNull();
  });

  it('returns null when selected ingredients is empty', () => {
    act(() => {
      useInventoryStore.getState().setRecipes(mockRecipes);
    });

    const match = useInventoryStore.getState().getMatchingRecipe();
    expect(match).toBeNull();
  });

  it('checks if can cook', () => {
    act(() => {
      useInventoryStore.getState().setRecipes(mockRecipes);
    });

    expect(useInventoryStore.getState().canCook()).toBe(false);

    act(() => {
      useInventoryStore.setState({ selectedIngredients: ['rice', 'egg'] });
    });

    expect(useInventoryStore.getState().canCook()).toBe(true);
  });
});
