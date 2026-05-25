import { create } from 'zustand';
import type { Customer, CookingSlot } from '../types';

interface CustomerStore {
  customers: Customer[];
  setCustomers: (customers: Customer[]) => void;
  addCustomer: (customer: Customer) => void;
  removeCustomer: (customerId: string) => void;
  removeCustomers: (customerIds: string[]) => void;
  updateCustomerPatience: (customerId: string, patience: number) => void;
  getCustomer: (customerId: string) => Customer | undefined;
  canServeCustomer: (customerId: string, cookingSlots: (CookingSlot | null)[]) => boolean;
}

export const useCustomerStore = create<CustomerStore>((set, get) => ({
  customers: [],

  setCustomers: (customers) => set({ customers }),

  addCustomer: (customer) => {
    const { customers } = get();
    set({ customers: [...customers, customer] });
  },

  removeCustomer: (customerId) => {
    const { customers } = get();
    set({ customers: customers.filter(c => c.id !== customerId) });
  },

  removeCustomers: (customerIds) => {
    const { customers } = get();
    set({ customers: customers.filter(c => !customerIds.includes(c.id)) });
  },

  updateCustomerPatience: (customerId, patience) => {
    const { customers } = get();
    set({
      customers: customers.map(c =>
        c.id === customerId ? { ...c, patience } : c
      )
    });
  },

  getCustomer: (customerId) => {
    const { customers } = get();
    return customers.find(c => c.id === customerId);
  },

  canServeCustomer: (customerId, cookingSlots) => {
    const customer = get().getCustomer(customerId);
    if (!customer) return false;

    const readySlot = cookingSlots.findIndex(
      slot => slot && slot.ready && slot.recipeKey === customer.order
    );
    return readySlot !== -1;
  },
}));
