import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Client {
  id: string;
  name: string;
  phone: string;
  eventDate: string;
  address: string;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  clientId: string;
  foodName: string;
  category: string;
  categoryId: string;
  image: string | null;
  createdAt: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  image: string | null;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  image: string | null;
  favorite: boolean;
}

const KEYS = {
  CLIENTS: "caterpro_clients",
  ORDERS: "caterpro_orders",
  CATEGORIES: "caterpro_categories",
  MENU_ITEMS: "caterpro_menu_items",
  INITIALIZED: "caterpro_initialized",
};

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

async function getAll<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveAll<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export const ClientStorage = {
  getAll: (): Promise<Client[]> => getAll<Client>(KEYS.CLIENTS),
  async save(client: Omit<Client, "id" | "createdAt">): Promise<Client> {
    const all = await ClientStorage.getAll();
    const newClient: Client = {
      ...client,
      id: genId(),
      createdAt: new Date().toISOString(),
    };
    await saveAll(KEYS.CLIENTS, [newClient, ...all]);
    return newClient;
  },
  async update(id: string, data: Partial<Client>): Promise<void> {
    const all = await ClientStorage.getAll();
    const updated = all.map((c) => (c.id === id ? { ...c, ...data } : c));
    await saveAll(KEYS.CLIENTS, updated);
  },
  async delete(id: string): Promise<void> {
    const all = await ClientStorage.getAll();
    await saveAll(KEYS.CLIENTS, all.filter((c) => c.id !== id));
  },
  async getById(id: string): Promise<Client | null> {
    const all = await ClientStorage.getAll();
    return all.find((c) => c.id === id) || null;
  },
};

export const OrderStorage = {
  getAll: (): Promise<OrderItem[]> => getAll<OrderItem>(KEYS.ORDERS),
  async getByClientId(clientId: string): Promise<OrderItem[]> {
    const all = await OrderStorage.getAll();
    return all.filter((o) => o.clientId === clientId);
  },
  async saveItems(
    clientId: string,
    items: Omit<OrderItem, "id" | "clientId" | "createdAt">[]
  ): Promise<void> {
    const all = await OrderStorage.getAll();
    const existing = all.filter((o) => o.clientId !== clientId);
    const newItems: OrderItem[] = items.map((item) => ({
      ...item,
      id: genId(),
      clientId,
      createdAt: new Date().toISOString(),
    }));
    await saveAll(KEYS.ORDERS, [...existing, ...newItems]);
  },
  async deleteByClientId(clientId: string): Promise<void> {
    const all = await OrderStorage.getAll();
    await saveAll(KEYS.ORDERS, all.filter((o) => o.clientId !== clientId));
  },
};

export const CategoryStorage = {
  getAll: (): Promise<MenuCategory[]> => getAll<MenuCategory>(KEYS.CATEGORIES),
  async save(
    category: Omit<MenuCategory, "id">
  ): Promise<MenuCategory> {
    const all = await CategoryStorage.getAll();
    const newCat: MenuCategory = { ...category, id: genId() };
    await saveAll(KEYS.CATEGORIES, [...all, newCat]);
    return newCat;
  },
  async update(id: string, data: Partial<MenuCategory>): Promise<void> {
    const all = await CategoryStorage.getAll();
    await saveAll(
      KEYS.CATEGORIES,
      all.map((c) => (c.id === id ? { ...c, ...data } : c))
    );
  },
  async delete(id: string): Promise<void> {
    const all = await CategoryStorage.getAll();
    await saveAll(KEYS.CATEGORIES, all.filter((c) => c.id !== id));
  },
};

export const MenuItemStorage = {
  getAll: (): Promise<MenuItem[]> => getAll<MenuItem>(KEYS.MENU_ITEMS),
  async getByCategoryId(categoryId: string): Promise<MenuItem[]> {
    const all = await MenuItemStorage.getAll();
    return all.filter((m) => m.categoryId === categoryId);
  },
  async save(item: Omit<MenuItem, "id">): Promise<MenuItem> {
    const all = await MenuItemStorage.getAll();
    const newItem: MenuItem = { ...item, id: genId() };
    await saveAll(KEYS.MENU_ITEMS, [...all, newItem]);
    return newItem;
  },
  async update(id: string, data: Partial<MenuItem>): Promise<void> {
    const all = await MenuItemStorage.getAll();
    await saveAll(
      KEYS.MENU_ITEMS,
      all.map((m) => (m.id === id ? { ...m, ...data } : m))
    );
  },
  async delete(id: string): Promise<void> {
    const all = await MenuItemStorage.getAll();
    await saveAll(KEYS.MENU_ITEMS, all.filter((m) => m.id !== id));
  },
  async deleteByCategoryId(categoryId: string): Promise<void> {
    const all = await MenuItemStorage.getAll();
    await saveAll(
      KEYS.MENU_ITEMS,
      all.filter((m) => m.categoryId !== categoryId)
    );
  },
  async toggleFavorite(id: string): Promise<void> {
    const all = await MenuItemStorage.getAll();
    await saveAll(
      KEYS.MENU_ITEMS,
      all.map((m) => (m.id === id ? { ...m, favorite: !m.favorite } : m))
    );
  },
};

const DEFAULT_CATEGORIES: Omit<MenuCategory, "id">[] = [
  { name: "Breakfast", image: null },
  { name: "Welcome Drinks", image: null },
  { name: "Starters", image: null },
  { name: "Main Course", image: null },
  { name: "Roti", image: null },
  { name: "Rice Items", image: null },
  { name: "Ice Cream", image: null },
  { name: "Evening Snacks", image: null },
  { name: "Dinner", image: null },
];

const DEFAULT_ITEMS: { categoryName: string; items: string[] }[] = [
  {
    categoryName: "Breakfast",
    items: ["Idly", "Plain Dosa", "Masala Dosa", "Poori", "Upma"],
  },
  {
    categoryName: "Welcome Drinks",
    items: ["Badam Milk", "Rose Milk", "Lemon Juice"],
  },
  {
    categoryName: "Starters",
    items: ["Paneer Tikka", "Gobi Manchurian", "Veg Cutlet"],
  },
  {
    categoryName: "Main Course",
    items: ["Veg Biryani", "Fried Rice", "Curd Rice"],
  },
  { categoryName: "Roti", items: ["Butter Naan", "Chapati", "Paratha"] },
  {
    categoryName: "Ice Cream",
    items: ["Vanilla", "Chocolate", "Butterscotch"],
  },
  {
    categoryName: "Evening Snacks",
    items: ["Samosa", "Mirchi Bajji", "Cutlet"],
  },
  {
    categoryName: "Dinner",
    items: ["Dosa", "Chapati", "Veg Curry", "Rice"],
  },
];

export async function initializeDefaultData(): Promise<void> {
  const initialized = await AsyncStorage.getItem(KEYS.INITIALIZED);
  if (initialized) return;

  const catIds: Record<string, string> = {};
  for (const cat of DEFAULT_CATEGORIES) {
    const saved = await CategoryStorage.save(cat);
    catIds[saved.name] = saved.id;
  }

  for (const group of DEFAULT_ITEMS) {
    const categoryId = catIds[group.categoryName];
    if (!categoryId) continue;
    for (const itemName of group.items) {
      await MenuItemStorage.save({
        name: itemName,
        categoryId,
        image: null,
        favorite: false,
      });
    }
  }

  await AsyncStorage.setItem(KEYS.INITIALIZED, "true");
}

export { genId };
