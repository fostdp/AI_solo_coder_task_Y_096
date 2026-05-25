import { create } from 'zustand';
import type { Ingredient, Recipe } from '../types';

interface InventoryStore {
  ingredients: Record<string, Ingredient>;
  recipes: Record<string, Recipe>;
  selectedIngredients: string[];
  setIngredients: (ingredients: Record<string, Ingredient>) => void;
  setRecipes: (recipes: Record<string, Recipe>) => void;
  addSelectedIngredient: (ingredientKey: string) => void;
  removeSelectedIngredient: (index: number) => void;
  clearSelectedIngredients: () => void;
  canAddIngredient: (ingredientKey: string, inventory: Record<string, number>) => boolean;
  getMatchingRecipe: () => (Recipe & { key: string }) | null;
  canCook: () => boolean;
}

export const useInventoryStore = create<InventoryStore>((set, get) => ({
  ingredients: {},
  recipes: {},
  selectedIngredients: [],

  setIngredients: (ingredients) => set({ ingredients }),
  setRecipes: (recipes) => set({ recipes }),

  addSelectedIngredient: (ingredientKey) => {
    const { selectedIngredients } = get();
    set({ selectedIngredients: [...selectedIngredients, ingredientKey] });
  },

  removeSelectedIngredient: (index) => {
    const { selectedIngredients } = get();
    const newIngredients = [...selectedIngredients];
    newIngredients.splice(index, 1);
    set({ selectedIngredients: newIngredients });
  },

  clearSelectedIngredients: () => set({ selectedIngredients: [] }),

  canAddIngredient: (ingredientKey, inventory) => {
    const { selectedIngredients } = get();
    const count = selectedIngredients.filter(i => i === ingredientKey).length;
    return count < (inventory[ingredientKey] || 0);
  },

  getMatchingRecipe: () => {
    const { selectedIngredients, recipes } = get();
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
  },

  canCook: () => {
    return get().getMatchingRecipe() !== null;
  },
}));
