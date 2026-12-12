import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  slug: string;
  name: string;
  price: number;
  image: string | null;
  size?: string;
  color?: string;
  qty: number;
};

type CartState = {
  items: CartItem[];
  add: (item: CartItem) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

function keyOf(item: Pick<CartItem, "slug" | "size" | "color">): string {
  return `${item.slug}__${item.size ?? ""}__${item.color ?? ""}`;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((state) => {
          const key = keyOf(item);
          const existing = state.items.find((i) => keyOf(i) === key);
          if (existing) {
            return {
              items: state.items.map((i) =>
                keyOf(i) === key ? { ...i, qty: i.qty + item.qty } : i
              ),
            };
          }
          return { items: [...state.items, item] };
        }),
      setQty: (key, qty) =>
        set((state) => ({
          items:
            qty <= 0
              ? state.items.filter((i) => keyOf(i) !== key)
              : state.items.map((i) => (keyOf(i) === key ? { ...i, qty } : i)),
        })),
      remove: (key) =>
        set((state) => ({ items: state.items.filter((i) => keyOf(i) !== key) })),
      clear: () => set({ items: [] }),
    }),
    { name: "noor-cart" }
  )
);

export function cartKey(item: Pick<CartItem, "slug" | "size" | "color">): string {
  return keyOf(item);
}
