import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { siteConfig } from "../data/siteConfig";
import { trackFunnelEvent } from "../utils/visitorAnalytics.js";

const CART_STORAGE_KEY = "rebikon_cart_v1";
const BUYNOW_STORAGE_KEY = "rebikon_buynow_v1";

const CartContext = createContext(null);

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function toCartItem(product, quantity = 1) {
  return {
    slug: product.slug,
    sku: product.sku || product.slug,
    name: product.name,
    volume: product.volume || "",
    price: Number(product.price),
    originalPrice: Number(product.originalPrice || product.price),
    image: product.listingImage || product.images?.[0] || "",
    quantity: Math.max(1, Math.min(20, Number(quantity) || 1)),
  };
}

export function calculateTotals(items) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mrpTotal = items.reduce(
    (sum, item) => sum + item.originalPrice * item.quantity,
    0,
  );
  const savings = Math.max(0, mrpTotal - subtotal);
  const shippingFee =
    subtotal === 0
      ? 0
      : subtotal >= siteConfig.freeShippingThreshold
        ? 0
        : siteConfig.shippingFee;
  const amountForFreeShipping = Math.max(
    0,
    siteConfig.freeShippingThreshold - subtotal,
  );
  const total = subtotal + shippingFee;

  return {
    itemCount,
    subtotal,
    mrpTotal,
    savings,
    shippingFee,
    amountForFreeShipping,
    total,
  };
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readJson(CART_STORAGE_KEY, []));
  const [buyNowItem, setBuyNowItem] = useState(() =>
    readJson(BUYNOW_STORAGE_KEY, null),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (buyNowItem) {
        window.localStorage.setItem(BUYNOW_STORAGE_KEY, JSON.stringify(buyNowItem));
      } else {
        window.localStorage.removeItem(BUYNOW_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [buyNowItem]);

  function addToCart(product, quantity = 1, openDrawer = true) {
    const incoming = toCartItem(product, quantity);
    setItems((current) => {
      const existing = current.find((item) => item.slug === incoming.slug);
      if (existing) {
        return current.map((item) =>
          item.slug === incoming.slug
            ? { ...item, quantity: Math.min(20, item.quantity + incoming.quantity) }
            : item,
        );
      }
      return [...current, incoming];
    });
    trackFunnelEvent("add_to_cart", {
      productSlug: incoming.slug,
      productName: incoming.name,
      value: incoming.price * incoming.quantity,
    });
    if (openDrawer) setDrawerOpen(true);
  }

  function updateQuantity(slug, quantity) {
    const nextQty = Number(quantity);
    if (nextQty <= 0) {
      removeFromCart(slug);
      return;
    }
    setItems((current) =>
      current.map((item) =>
        item.slug === slug ? { ...item, quantity: Math.min(20, nextQty) } : item,
      ),
    );
  }

  function removeFromCart(slug) {
    setItems((current) => current.filter((item) => item.slug !== slug));
  }

  function clearCart() {
    setItems([]);
  }

  function startBuyNow(product, quantity = 1) {
    const single = toCartItem(product, quantity);
    setBuyNowItem(single);
    setDrawerOpen(false);
    trackFunnelEvent("add_to_cart", {
      productSlug: single.slug,
      productName: single.name,
      value: single.price * single.quantity,
    });
  }

  function clearBuyNow() {
    setBuyNowItem(null);
  }

  const totals = useMemo(() => calculateTotals(items), [items]);

  const value = {
    items,
    totals,
    buyNowItem,
    drawerOpen,
    setDrawerOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    startBuyNow,
    clearBuyNow,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

