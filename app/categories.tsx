import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { MenuCategory } from "@/lib/storage";

const CATEGORY_COLORS = [
  "#E8600A",
  "#1565C0",
  "#2E7D32",
  "#9C27B0",
  "#E65100",
  "#00838F",
  "#6A1B9A",
  "#C62828",
  "#283593",
];

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Breakfast: "sunny-outline",
  "Welcome Drinks": "wine-outline",
  Starters: "flame-outline",
  "Main Course": "restaurant-outline",
  Roti: "layers-outline",
  "Rice Items": "leaf-outline",
  "Ice Cream": "snow-outline",
  "Evening Snacks": "cafe-outline",
  Dinner: "moon-outline",
};

function CategoryCard({
  category,
  index,
  onPress,
}: {
  category: MenuCategory;
  index: number;
  onPress: () => void;
}) {
  const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  const icon = CATEGORY_ICONS[category.name] ?? "restaurant-outline";

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <Pressable
        style={({ pressed }) => [
          styles.categoryCard,
          pressed && styles.categoryCardPressed,
        ]}
        onPress={onPress}
        onPressIn={() =>
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        }
      >
        {category.image ? (
          <Image
            source={{ uri: category.image }}
            style={styles.categoryImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.categoryImagePlaceholder, { backgroundColor: color + "22" }]}>
            <Ionicons name={icon} size={44} color={color} />
          </View>
        )}
        <View style={[styles.categoryLabel, { backgroundColor: color + "EE" }]}>
          <Text style={styles.categoryName}>{category.name}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const { categories, cart, activeClient } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const numCols = useMemo(() => {
    return Platform.OS === "web" ? 4 : 2;
  }, []);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Menu Categories</Text>
          {activeClient && (
            <Text style={styles.headerSub} numberOfLines={1}>
              {activeClient.name}
            </Text>
          )}
        </View>
        <Pressable
          onPress={() => router.push("/cart")}
          style={styles.cartBtn}
          hitSlop={8}
        >
          <Ionicons name="cart-outline" size={26} color={Colors.text} />
          {cart.length > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cart.length}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {categories.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="restaurant-outline" size={64} color={Colors.border} />
          <Text style={styles.emptyText}>No categories found</Text>
          <Text style={styles.emptySubText}>
            Add categories in Manage Menu
          </Text>
        </View>
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          numColumns={numCols}
          key={String(numCols)}
          renderItem={({ item, index }) => (
            <View style={styles.colWrapper}>
              <CategoryCard
                category={item}
                index={index}
                onPress={() =>
                  router.push({
                    pathname: "/food-items",
                    params: { categoryId: item.id, categoryName: item.name },
                  })
                }
              />
            </View>
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad + 100 },
          ]}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={numCols > 1 ? styles.row : undefined}
        />
      )}

      {cart.length > 0 && (
        <Animated.View
          entering={FadeInDown.springify()}
          style={[styles.cartBar, { bottom: bottomPad + 16 }]}
        >
          <Pressable
            style={styles.cartBarBtn}
            onPress={() => router.push("/cart")}
            onPressIn={() =>
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
            }
          >
            <Ionicons name="cart" size={22} color="#fff" />
            <Text style={styles.cartBarText}>
              View Cart ({cart.length} items)
            </Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: "space-between",
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 2,
  },
  cartBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  cartBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  list: {
    padding: 12,
  },
  row: {
    gap: 12,
  },
  colWrapper: {
    flex: 1,
    marginBottom: 12,
  },
  categoryCard: {
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 160,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  categoryCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  categoryImage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  categoryImagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  categoryLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  categoryName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingBottom: 60,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
  },
  emptySubText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  cartBar: {
    position: "absolute",
    left: 20,
    right: 20,
  },
  cartBarBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  cartBarText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
