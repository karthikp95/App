import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from "react";
import {
  Client,
  OrderItem,
  MenuCategory,
  MenuItem,
  ClientStorage,
  OrderStorage,
  CategoryStorage,
  MenuItemStorage,
  initializeDefaultData,
} from "@/lib/storage";

export interface CartItem {
  menuItemId: string;
  foodName: string;
  category: string;
  categoryId: string;
  image: string | null;
}

interface AppContextValue {
  clients: Client[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  cart: CartItem[];
  memberCounts: Record<string, number>;
  activeClient: Client | null;
  loading: boolean;

  setActiveClient: (client: Client | null) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (menuItemId: string) => void;
  clearCart: () => void;
  isInCart: (menuItemId: string) => boolean;
  setMemberCount: (categoryId: string, count: number) => void;

  refreshClients: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshMenuItems: () => Promise<void>;

  saveClient: (data: Omit<Client, "id" | "createdAt">) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;

  saveOrder: (clientId: string) => Promise<void>;
  getOrdersByClient: (clientId: string) => Promise<OrderItem[]>;

  saveCategory: (data: Omit<MenuCategory, "id">) => Promise<MenuCategory>;
  updateCategory: (id: string, data: Partial<MenuCategory>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  saveMenuItem: (data: Omit<MenuItem, "id">) => Promise<MenuItem>;
  updateMenuItem: (id: string, data: Partial<MenuItem>) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [activeClient, setActiveClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);

  const init = useCallback(async () => {
    await initializeDefaultData();
    const [c, cats, items] = await Promise.all([
      ClientStorage.getAll(),
      CategoryStorage.getAll(),
      MenuItemStorage.getAll(),
    ]);
    setClients(c);
    setCategories(cats);
    setMenuItems(items);
    setLoading(false);
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  const refreshClients = useCallback(async () => {
    setClients(await ClientStorage.getAll());
  }, []);

  const refreshCategories = useCallback(async () => {
    setCategories(await CategoryStorage.getAll());
  }, []);

  const refreshMenuItems = useCallback(async () => {
    setMenuItems(await MenuItemStorage.getAll());
  }, []);

  const saveClient = useCallback(
    async (data: Omit<Client, "id" | "createdAt">) => {
      const client = await ClientStorage.save(data);
      await refreshClients();
      return client;
    },
    [refreshClients]
  );

  const deleteClient = useCallback(
    async (id: string) => {
      await ClientStorage.delete(id);
      await OrderStorage.deleteByClientId(id);
      await refreshClients();
    },
    [refreshClients]
  );

  const saveOrder = useCallback(
    async (clientId: string) => {
      const items = cart.map((item) => ({
        foodName: item.foodName,
        category: item.category,
        categoryId: item.categoryId,
        image: item.image,
      }));
      await OrderStorage.saveItems(clientId, items);
    },
    [cart]
  );

  const getOrdersByClient = useCallback(async (clientId: string) => {
    return OrderStorage.getByClientId(clientId);
  }, []);

  const saveCategory = useCallback(
    async (data: Omit<MenuCategory, "id">) => {
      const cat = await CategoryStorage.save(data);
      await refreshCategories();
      return cat;
    },
    [refreshCategories]
  );

  const updateCategory = useCallback(
    async (id: string, data: Partial<MenuCategory>) => {
      await CategoryStorage.update(id, data);
      await refreshCategories();
    },
    [refreshCategories]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      await CategoryStorage.delete(id);
      await MenuItemStorage.deleteByCategoryId(id);
      await refreshCategories();
      await refreshMenuItems();
    },
    [refreshCategories, refreshMenuItems]
  );

  const saveMenuItem = useCallback(
    async (data: Omit<MenuItem, "id">) => {
      const item = await MenuItemStorage.save(data);
      await refreshMenuItems();
      return item;
    },
    [refreshMenuItems]
  );

  const updateMenuItem = useCallback(
    async (id: string, data: Partial<MenuItem>) => {
      await MenuItemStorage.update(id, data);
      await refreshMenuItems();
    },
    [refreshMenuItems]
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      await MenuItemStorage.delete(id);
      await refreshMenuItems();
    },
    [refreshMenuItems]
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      await MenuItemStorage.toggleFavorite(id);
      await refreshMenuItems();
    },
    [refreshMenuItems]
  );

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      if (prev.find((c) => c.menuItemId === item.menuItemId)) return prev;
      return [...prev, item];
    });
  }, []);

  const removeFromCart = useCallback((menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setMemberCounts({});
  }, []);

  const isInCart = useCallback(
    (menuItemId: string) => cart.some((c) => c.menuItemId === menuItemId),
    [cart]
  );

  const setMemberCount = useCallback((categoryId: string, count: number) => {
    setMemberCounts((prev) => ({ ...prev, [categoryId]: Math.max(0, count) }));
  }, []);

  const value = useMemo(
    () => ({
      clients,
      categories,
      menuItems,
      cart,
      memberCounts,
      activeClient,
      loading,
      setActiveClient,
      addToCart,
      removeFromCart,
      clearCart,
      isInCart,
      setMemberCount,
      refreshClients,
      refreshCategories,
      refreshMenuItems,
      saveClient,
      deleteClient,
      saveOrder,
      getOrdersByClient,
      saveCategory,
      updateCategory,
      deleteCategory,
      saveMenuItem,
      updateMenuItem,
      deleteMenuItem,
      toggleFavorite,
    }),
    [
      clients,
      categories,
      menuItems,
      cart,
      memberCounts,
      activeClient,
      loading,
      addToCart,
      removeFromCart,
      clearCart,
      isInCart,
      setMemberCount,
      refreshClients,
      refreshCategories,
      refreshMenuItems,
      saveClient,
      deleteClient,
      saveOrder,
      getOrdersByClient,
      saveCategory,
      updateCategory,
      deleteCategory,
      saveMenuItem,
      updateMenuItem,
      deleteMenuItem,
      toggleFavorite,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
