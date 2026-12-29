import { useSyncExternalStore } from "react";

/* The buyer's quote list: parts collected while browsing, sent as one enquiry from /contact.
   Kept in this browser only (localStorage) and shared between open tabs. */

export type QuoteItem = {
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  image?: string | null;
  qty: number;
};

const KEY = "arka-quote-list";
export const MAX_QUOTE_ITEMS = 20;
const MAX_QTY = 9999;
const EMPTY: QuoteItem[] = [];

let items: QuoteItem[] = EMPTY;
let loaded = false;
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.round(n) || 1));

function read(): QuoteItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return EMPTY;
    return raw
      .filter((x) => x && typeof x.slug === "string" && typeof x.name === "string")
      .slice(0, MAX_QUOTE_ITEMS)
      .map((x) => ({
        ...x,
        category: String(x.category ?? ""),
        categorySlug: String(x.categorySlug ?? ""),
        qty: clampQty(Number(x.qty)),
      }));
  } catch {
    return EMPTY;
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  items = read();
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    items = read();
    emit();
  });
}

function save(next: QuoteItem[]) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the list still works until the page is closed.
  }
  emit();
}

export const quoteList = {
  /** Returns false when the list is full. */
  add(item: Omit<QuoteItem, "qty">, qty = 1): boolean {
    load();
    if (items.some((i) => i.slug === item.slug)) return true;
    if (items.length >= MAX_QUOTE_ITEMS) return false;
    save([...items, { ...item, qty: clampQty(qty) }]);
    return true;
  },
  setQty(slug: string, qty: number) {
    save(items.map((i) => (i.slug === slug ? { ...i, qty: clampQty(qty) } : i)));
  },
  remove(slug: string) {
    save(items.filter((i) => i.slug !== slug));
  },
  clear() {
    save([]);
  },
  setOpen(next: boolean) {
    open = next;
    emit();
  },
};

const subscribe = (l: () => void) => {
  load();
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useQuoteList(): QuoteItem[] {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return items;
    },
    () => EMPTY,
  );
}

export function useQuoteListOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
}

/** The list as plain text for the enquiry message. */
export function quoteListText(list: QuoteItem[]) {
  return list
    .map((i, n) => `${n + 1}. ${i.name}${i.category ? ` (${i.category})` : ""}, qty ${i.qty}`)
    .join("\n");
}
