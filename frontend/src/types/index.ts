export interface Player {
  id: string;
  name: string;
  coins: number;
  current_day: number;
  inventory: Record<string, number>;
}

export interface Customer {
  id: string;
  name: string;
  order: string;
  patience: number;
  maxPatience: number;
  arrivedAt: number;
}

export interface CookingSlot {
  recipeKey: string;
  startTime: number;
  cookTime: number;
  ready: boolean;
  recipeName: string;
  emoji: string;
}

export interface Recipe {
  name: string;
  emoji: string;
  ingredients: string[];
  price: number;
  cookTime: number;
}

export interface Ingredient {
  name: string;
  emoji: string;
  cost: number;
}

export interface DayReport {
  day: number;
  revenue: number;
  cost: number;
  profit: number;
  customers_served: number;
  customers_lost: number;
}

export interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
}

export type WebSocketMessage =
  | { type: 'init'; playerId: string }
  | { type: 'start_day' }
  | { type: 'end_day' }
  | { type: 'purchase'; ingredient: string; quantity: number }
  | { type: 'cook'; ingredients: string[] }
  | { type: 'serve'; slotIndex: number; customerId: string }
  | { type: 'ping' };

export type WebSocketResponse =
  | { type: 'init_success'; player: Player }
  | { type: 'day_start'; day: number; timeRemaining: number }
  | { type: 'day_end'; report: DayReport }
  | { type: 'game_state'; customers: Customer[]; cookingSlots: CookingSlot[]; timeRemaining: number }
  | { type: 'customer_arrived'; customer: Customer; customers: Customer[] }
  | { type: 'customers_left'; customerIds: string[]; customers: Customer[] }
  | { type: 'patience_update'; customers: Customer[] }
  | { type: 'cooking_started'; player: Player; cookingSlots: CookingSlot[]; recipe: string }
  | { type: 'cooking_done'; cookingSlots: CookingSlot[] }
  | { type: 'serve_success'; player: Player; customers: Customer[]; cookingSlots: CookingSlot[]; revenue: number; profit: number }
  | { type: 'purchase_success'; player: Player; cost: number }
  | { type: 'error'; error: string };
