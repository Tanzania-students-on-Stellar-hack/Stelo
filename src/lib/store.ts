import { create } from "zustand";
import type { DbContact } from "@/lib/supabase";

export interface AppUser {
  email: string;
  phone: string;
  accountId: string;
}

export type { DbContact };

interface AppState {
  isLoggedIn: boolean;
  balance: string;         // XLM balance in TSh (fee reserve display)
  xlmBalance: string;      // raw XLM balance
  usdtestBalance: string;  // USDTEST stablecoin balance
  users: AppUser[];
  walletPublicKey: string | null;
  contacts: DbContact[];

  setIsLoggedIn: (val: boolean) => void;
  setBalance: (val: string) => void;
  setXlmBalance: (val: string) => void;
  setUsdtestBalance: (val: string) => void;
  setUsers: (users: AppUser[]) => void;
  setWalletPublicKey: (key: string | null) => void;
  setContacts: (contacts: DbContact[]) => void;
  addContact: (contact: DbContact) => void;
  updateContact: (id: string, updates: Partial<DbContact>) => void;
  removeContact: (id: string) => void;
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  isLoggedIn: false,
  balance: "0",
  xlmBalance: "0",
  usdtestBalance: "0",
  users: [],
  walletPublicKey: null,
  contacts: [],

  setIsLoggedIn: (val) => set({ isLoggedIn: val }),
  setBalance: (val) => set({ balance: val }),
  setXlmBalance: (val) => set({ xlmBalance: val }),
  setUsdtestBalance: (val) => set({ usdtestBalance: val }),
  setUsers: (users) => set({ users }),
  setWalletPublicKey: (key) => set({ walletPublicKey: key }),
  setContacts: (contacts) => set({ contacts }),
  addContact: (contact) =>
    set((s) => ({ contacts: [...s.contacts, contact] })),
  updateContact: (id, updates) =>
    set((s) => ({
      contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    })),
  removeContact: (id) =>
    set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
  reset: () =>
    set({
      isLoggedIn: false,
      balance: "0",
      users: [],
      walletPublicKey: null,
      contacts: [],
    }),
}));
