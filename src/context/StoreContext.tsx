import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { CartItem, Category, Product, SiteSettings, Testimonial, User } from '../types';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, phone: string, password: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQty: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;

  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;

  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: number) => boolean;

  recentlyViewed: Product[];
  recordViewed: (product: Product) => void;

  categories: Category[];
  settings: SiteSettings;
  testimonials: Testimonial[];
  refreshSiteData: () => Promise<void>;
  applySettingsLocally: (next: SiteSettings) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'sitaraam_cart';
const WISHLIST_KEY = 'sitaraam_wishlist';
const RECENT_KEY = 'sitaraam_recent';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<Product[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({
    announcement_text: 'Celebrate Every Tradition with SITARAAM DESIGNER SAREES',
    announcement_enabled: 'true',
    logo_url: '/images/logo-transparent.svg',
    hero_heading: 'Elegance Woven in Tradition',
    hero_subheading:
      'Discover the timeless beauty of Indian sarees, where every weave tells a story of heritage, grace and craftsmanship.',
    hero_image: '/images/hero-saree.jpg',
    about_heading: 'Where Tradition Meets Timeless Elegance',
    about_description:
      'At SITARAAM DESIGNER SAREES, we celebrate the beauty of Indian traditions through carefully selected sarees that reflect elegance, culture and craftsmanship. Every collection brings together timeless designs and the charm of traditional Indian fashion.',
    about_image: '/images/boutique-story.jpg',
    contact_address: 'KORAMENUGUNTA, TIRUPATI, ANDHRA PRADESH',
    contact_phone: '+91 92999 50265',
    contact_email: 'sitaraamgroups23.co.in@gmail.com',
    whatsapp_number: '+91 86396 76529',
    instagram_url: 'https://instagram.com',
    facebook_url: 'https://facebook.com',
    youtube_url: 'https://youtube.com',
    cod_enabled: 'true',
    free_shipping_threshold: '2999',
    delivery_charge: '149',
  });
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  const refreshSiteData = useCallback(async () => {
    try {
      const [catRes, siteRes] = await Promise.all([
        apiFetch<{ categories: Category[] }>('/api/categories', { cache: 'no-store' }),
        apiFetch<{ settings: SiteSettings; testimonials: Testimonial[] }>('/api/site', { cache: 'no-store' }),
      ]);
      setCategories(catRes.categories);
      setSettings((prev) => ({ ...prev, ...siteRes.settings }));
      setTestimonials(siteRes.testimonials);
    } catch {
      // keep defaults if offline
    }
  }, []);

  const applySettingsLocally = useCallback((next: SiteSettings) => {
    setSettings((prev) => ({ ...prev, ...next }));
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshSiteData();
  }, [refreshUser, refreshSiteData]);

  // Sync cart, wishlist, and auth across browser tabs (e.g. UPI payment tab)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) {
        try {
          setCart(JSON.parse(e.newValue || '[]'));
        } catch {
          setCart([]);
        }
      } else if (e.key === WISHLIST_KEY) {
        try {
          setWishlist(JSON.parse(e.newValue || '[]'));
        } catch {
          setWishlist([]);
        }
      } else if (e.key === 'sitaraam_token') {
        refreshUser();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshUser]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (name: string, email: string, phone: string, password: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const addToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(product.stock || 99, i.quantity + quantity) }
            : i
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock || 99, quantity) }];
    });
    setIsCartOpen(true);
  };

  const updateCartQty = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, quantity: Math.min(i.product.stock || 99, quantity) } : i
      )
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev];
    });
  };

  const isWishlisted = (productId: number) => wishlist.some((p) => p.id === productId);

  const recordViewed = useCallback((product: Product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 8);
    });
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
        refreshUser,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        quickViewProduct,
        setQuickViewProduct,
        wishlist,
        toggleWishlist,
        isWishlisted,
        recentlyViewed,
        recordViewed,
        categories,
        settings,
        testimonials,
        refreshSiteData,
        applySettingsLocally,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
