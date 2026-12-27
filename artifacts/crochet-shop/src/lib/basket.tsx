import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Product } from '@workspace/api-client-react';
import { MAX_LINES, MAX_QUANTITY } from '@/lib/shop';

export interface BasketLine {
  productId: number;
  quantity: number;
  /** Remembered so a line still makes sense if the item leaves the shop. */
  name: string;
  priceCents: number;
  imagePath: string | null;
}

interface Basket {
  lines: BasketLine[];
  count: number;
  /** Returns false when the basket has no room for another kind of item. */
  add: (product: Product, quantity: number) => boolean;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productIds: number[]) => void;
  clear: () => void;
}

const STORAGE_KEY = 'shop-basket';
const BasketContext = createContext<Basket | null>(null);

const clamp = (n: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(n)));

function isLine(value: unknown): value is BasketLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    Number.isInteger(line.productId) &&
    Number.isFinite(line.quantity) &&
    typeof line.name === 'string' &&
    Number.isFinite(line.priceCents) &&
    (line.imagePath === null || typeof line.imagePath === 'string')
  );
}

function read(): BasketLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isLine)
      .slice(0, MAX_LINES)
      .map((line) => ({ ...line, quantity: clamp(line.quantity) }));
  } catch {
    return [];
  }
}

export function BasketProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<BasketLine[]>(read);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage can be blocked; the basket still works for this visit.
    }
  }, [lines]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setLines(read());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback(
    (product: Product, quantity: number) => {
      const exists = lines.some((line) => line.productId === product.id);
      if (!exists && lines.length >= MAX_LINES) return false;
      setLines((current) => {
        const found = current.find((line) => line.productId === product.id);
        const next: BasketLine = {
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          imagePath: product.imagePath,
          quantity: clamp((found?.quantity ?? 0) + quantity),
        };
        return found
          ? current.map((line) => (line === found ? next : line))
          : [...current, next];
      });
      return true;
    },
    [lines],
  );

  const setQuantity = useCallback((productId: number, quantity: number) => {
    setLines((current) =>
      current.map((line) =>
        line.productId === productId ? { ...line, quantity: clamp(quantity) } : line,
      ),
    );
  }, []);

  const remove = useCallback((productIds: number[]) => {
    setLines((current) => current.filter((line) => !productIds.includes(line.productId)));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [lines, add, setQuantity, remove, clear],
  );

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket(): Basket {
  const basket = useContext(BasketContext);
  if (!basket) throw new Error('useBasket must be used inside BasketProvider');
  return basket;
}
