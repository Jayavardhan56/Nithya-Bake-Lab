'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CartItem, PromoOffer } from '@/types';
import { useAuthContext } from './AuthProvider';

const CART_KEY = 'nbl_cart_v1';
const OFFER_KEY = 'nbl_offer_v1';

interface CartContextValue {
  cart: CartItem[];
  appliedOffer: PromoOffer | null;
  setAppliedOffer: (offer: PromoOffer | null) => void;
  addItem: (item: Omit<CartItem, 'qty'>) => void;
  updateQty: (id: string, weight: string, delta: number) => void;
  changeItemWeight: (id: string, oldWeight: string, newWeight: string, newPrice: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  discountAmount: number;
  cartTotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuthContext();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [appliedOffer, setAppliedOfferState] = useState<PromoOffer | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate cart only once auth state is known AND user is signed in
  useEffect(() => {
    if (authLoading) return;

    const t = setTimeout(() => {
      if (!user) {
        setCart([]);
        setAppliedOfferState(null);
        try {
          window.localStorage.removeItem(CART_KEY);
          window.localStorage.removeItem(OFFER_KEY);
        } catch {
          // Ignore storage errors
        }
        setHydrated(true);
        return;
      }

      try {
        const savedCart = window.localStorage.getItem(CART_KEY);
        if (savedCart) setCart(JSON.parse(savedCart) as CartItem[]);
        const savedOffer = window.localStorage.getItem(OFFER_KEY);
        if (savedOffer) setAppliedOfferState(JSON.parse(savedOffer) as PromoOffer);
      } catch {
        // Ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => clearTimeout(t);
  }, [user, authLoading]);

  useEffect(() => {
    if (!hydrated || !user) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, hydrated, user]);

  const setAppliedOffer = useCallback((offer: PromoOffer | null) => {
    setAppliedOfferState(offer);
    try {
      if (offer) {
        window.localStorage.setItem(OFFER_KEY, JSON.stringify(offer));
      } else {
        window.localStorage.removeItem(OFFER_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const addItem = useCallback((item: Omit<CartItem, 'qty'>) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id && i.weight === item.weight);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id && i.weight === item.weight ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { ...item, qty: 1 }];
    });
  }, []);

  const updateQty = useCallback((id: string, weight: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id && item.weight === weight
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const changeItemWeight = useCallback(
    (id: string, oldWeight: string, newWeight: string, newPrice: number) => {
      if (oldWeight === newWeight) return;
      setCart((prev) => {
        const current = prev.find((i) => i.id === id && i.weight === oldWeight);
        if (!current) return prev;
        const target = prev.find((i) => i.id === id && i.weight === newWeight);
        if (target) {
          return prev
            .filter((i) => !(i.id === id && i.weight === oldWeight))
            .map((i) =>
              i.id === id && i.weight === newWeight
                ? { ...i, qty: i.qty + current.qty, price: newPrice }
                : i
            );
        }
        return prev.map((i) =>
          i.id === id && i.weight === oldWeight
            ? { ...i, weight: newWeight, price: newPrice }
            : i
        );
      });
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedOfferState(null);
    try {
      window.localStorage.removeItem(CART_KEY);
      window.localStorage.removeItem(OFFER_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const totals = useMemo(() => {
    const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountAmount =
      appliedOffer && cartSubtotal >= appliedOffer.min_order
        ? Math.round((cartSubtotal * appliedOffer.discount_percent) / 100)
        : 0;
    const cartTotal = Math.max(0, cartSubtotal - discountAmount);
    const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
    return { cartCount, cartSubtotal, discountAmount, cartTotal };
  }, [cart, appliedOffer]);

  return (
    <CartContext.Provider
      value={{
        cart,
        appliedOffer,
        setAppliedOffer,
        addItem,
        updateQty,
        changeItemWeight,
        clearCart,
        ...totals,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside <CartProvider>');
  }
  return ctx;
}
