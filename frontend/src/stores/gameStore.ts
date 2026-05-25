import { create } from 'zustand';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useInventoryStore } from './inventoryStore';
import { useCustomerStore } from './customerStore';
import type { Player, CookingSlot, DayReport, Notification, WebSocketResponse } from '../types';

let wsInstance: WebSocket | null = null;
let timerInstance: ReturnType<typeof setInterval> | null = null;

interface GameStore {
  player: Player | null;
  cookingSlots: (CookingSlot | null)[];
  isDayActive: boolean;
  dayReport: DayReport | null;
  notification: Notification | null;
  activeId: string | null;
  timeRemaining: number;
  ws: WebSocket | null;
  setPlayer: (player: Player) => void;
  setCookingSlots: (cookingSlots: (CookingSlot | null)[]) => void;
  setIsDayActive: (isDayActive: boolean) => void;
  setDayReport: (dayReport: DayReport | null) => void;
  setActiveId: (activeId: string | null) => void;
  setTimeRemaining: (timeRemaining: number) => void;
  showNotification: (message: string, type?: Notification['type']) => void;
  startDayTimer: (duration: number) => void;
  connectWebSocket: (playerId: string) => void;
  disconnectWebSocket: () => void;
  createPlayer: (name: string) => Promise<void>;
  startDay: () => void;
  endDay: () => void;
  purchase: (ingredient: string, quantity?: number) => void;
  cook: (ingredientsList: string[]) => void;
  serve: (slotIndex: number, customerId: string) => void;
  handleDragStart: (event: DragStartEvent) => void;
  handleDragEnd: (event: DragEndEvent) => void;
  refreshPlayer: () => Promise<void>;
  formatTime: (ms: number) => string;
}

export const useGameStore = create<GameStore>((set, get) => ({
  player: null,
  cookingSlots: [null, null],
  isDayActive: false,
  dayReport: null,
  notification: null,
  activeId: null,
  timeRemaining: 0,
  ws: null,

  setPlayer: (player) => set({ player }),
  setCookingSlots: (cookingSlots) => set({ cookingSlots }),
  setIsDayActive: (isDayActive) => set({ isDayActive }),
  setDayReport: (dayReport) => set({ dayReport }),
  setActiveId: (activeId) => set({ activeId }),
  setTimeRemaining: (timeRemaining) => set({ timeRemaining }),

  showNotification: (message, type = 'success') => {
    set({ notification: { message, type } });
    setTimeout(() => set({ notification: null }), 3000);
  },

  startDayTimer: (duration) => {
    if (timerInstance) {
      clearInterval(timerInstance);
    }

    const startTime = Date.now();
    timerInstance = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, duration - elapsed);
      set({ timeRemaining: remaining });

      if (remaining <= 0 && timerInstance) {
        clearInterval(timerInstance);
      }
    }, 100);
  },

  connectWebSocket: (playerId) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.hostname}:3001`);

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'init', playerId }));
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data) as WebSocketResponse;
      const { showNotification, startDayTimer } = get();

      switch (message.type) {
        case 'init_success':
          set({ player: message.player });
          break;

        case 'day_start':
          set({ isDayActive: true, timeRemaining: message.timeRemaining });
          useInventoryStore.getState().clearSelectedIngredients();
          startDayTimer(message.timeRemaining);
          break;

        case 'game_state':
          useCustomerStore.getState().setCustomers(message.customers || []);
          set({ 
            cookingSlots: message.cookingSlots || [null, null],
            timeRemaining: message.timeRemaining 
          });
          break;

        case 'customer_arrived':
          useCustomerStore.getState().setCustomers(message.customers);
          showNotification(`新顾客 ${message.customer.name} 来了！`);
          break;

        case 'customers_left':
          useCustomerStore.getState().setCustomers(message.customers);
          if (message.customerIds.length > 0) {
            showNotification('有顾客等不及离开了...', 'error');
          }
          break;

        case 'patience_update':
          useCustomerStore.getState().setCustomers([...message.customers]);
          break;

        case 'cooking_started':
          set({ player: message.player, cookingSlots: message.cookingSlots });
          showNotification('开始烹饪！');
          break;

        case 'cooking_done':
          set({ cookingSlots: message.cookingSlots });
          showNotification('菜品做好了！');
          break;

        case 'serve_success':
          set({ 
            player: message.player, 
            cookingSlots: message.cookingSlots 
          });
          useCustomerStore.getState().setCustomers(message.customers);
          showNotification(`上菜成功！+${message.revenue}金币 (利润: +${message.profit})`);
          break;

        case 'purchase_success':
          set({ player: message.player });
          showNotification(`进货成功！花费 ${message.cost} 金币`);
          break;

        case 'day_end':
          set({ 
            isDayActive: false, 
            dayReport: message.report,
            cookingSlots: [null, null]
          });
          useCustomerStore.getState().setCustomers([]);
          if (timerInstance) {
            clearInterval(timerInstance);
          }
          break;

        case 'error':
          showNotification(message.error, 'error');
          break;
      }
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
      get().showNotification('连接服务器失败', 'error');
    };

    wsInstance = ws;
    set({ ws });
  },

  disconnectWebSocket: () => {
    if (wsInstance) {
      wsInstance.close();
      wsInstance = null;
    }
    if (timerInstance) {
      clearInterval(timerInstance);
      timerInstance = null;
    }
  },

  createPlayer: async (name) => {
    try {
      const res = await fetch('/api/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      get().connectWebSocket(data.player.id);
    } catch (err) {
      get().showNotification('创建玩家失败', 'error');
    }
  },

  startDay: () => {
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.send(JSON.stringify({ type: 'start_day' }));
    }
  },

  endDay: () => {
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.send(JSON.stringify({ type: 'end_day' }));
    }
  },

  purchase: (ingredient, quantity = 5) => {
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.send(JSON.stringify({
        type: 'purchase',
        ingredient,
        quantity,
      }));
    }
  },

  cook: (ingredientsList) => {
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.send(JSON.stringify({
        type: 'cook',
        ingredients: ingredientsList,
      }));
    }
  },

  serve: (slotIndex, customerId) => {
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.send(JSON.stringify({
        type: 'serve',
        slotIndex,
        customerId,
      }));
    }
  },

  handleDragStart: (event) => {
    set({ activeId: event.active.id as string });
  },

  handleDragEnd: (event) => {
    const { active, over } = event;
    set({ activeId: null });

    if (over && over.id === 'cooking-area' && active.id) {
      const ingredientKey = active.id as string;
      const state = get();
      const inventoryStore = useInventoryStore.getState();
      
      if (state.isDayActive && (state.player?.inventory?.[ingredientKey] || 0) > 0) {
        const count = inventoryStore.selectedIngredients.filter(i => i === ingredientKey).length;
        if (count < (state.player.inventory[ingredientKey] || 0)) {
          inventoryStore.addSelectedIngredient(ingredientKey);
        }
      }
    }
  },

  refreshPlayer: async () => {
    const { player } = get();
    if (player) {
      const res = await fetch(`/api/player/${player.id}`);
      const data = await res.json();
      set({ player: data.player });
    }
  },

  formatTime: (ms) => {
    const seconds = Math.ceil(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  },
}));
