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
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { MenuItem } from "@/lib/storage";

function FoodCard({
  item,
  categoryName,
  inCart,
  onAdd,
  onRemove,
  onFavorite,
  delay,
}: {
  item: MenuItem;
  categoryName: string;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onFavorite: () => void;
  delay: number;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.94, {}, () => {
      scale.value = withSpring(1);
    });
    if (inCart) {
      onRemove();
    } else {
      onAdd();
    }
  };

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={animStyle}>
      <Pressable style={styles.foodCard} onPress={handlePress}>
        {item.image ? (
          <Image
            source={{ uri: item.image }}
            style={styles.foodImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.foodImagePlaceholder}>
            <Ionicons name="restaurant" size={36} color={Colors.border} />
          </View>
        )}

        <Pressable
          style={styles.favBtn}
          onPress={onFavorite}
          hitSlop={8}
          onPressIn={() =>
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          }
        >
          <Ionicons
            name={item.favorite ? "heart" : "heart-outline"}
            size={20}
            color={item.favorite ? Colors.danger : Colors.surface}
          />
        </Pressable>

        <View style={styles.foodInfo}>
          <Text style={styles.foodName} numberOfLines={2}>
            {item.name}
          </Text>
          <Pressable
            style={[styles.addBtn, inCart && styles.addBtnActive]}
            onPress={handlePress}
            onPressIn={() =>
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            }
          >
            <Ionicons
              name={inCart ? "checkmark" : "add"}
              size={18}
              color={inCart ? "#fff" : Colors.primary}
            />
            <Text style={[styles.addBtnText, inCart && styles.addBtnTextActive]}>
              {inCart ? "Added" : "Add"}
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function FoodItemsScreen() {
  const insets = useSafeAreaInsets();
  const { categoryId, categoryName } = useLocalSearchParams<{
    categoryId: string;
    categoryName: string;
  }>();
  const {
    menuItems,
    cart,
    addToCart,
    removeFromCart,
    isInCart,
    toggleFavorite,
  } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const items = useMemo(() => {
    const filtered = menuItems.filter((m) => m.categoryId === categoryId);
    return [
      ...filtered.filter((m) => m.favorite),
      ...filtered.filter((m) => !m.favorite),
    ];
  }, [menuItems, categoryId]);

  const numCols = Platform.OS === "web" ? 4 : 2;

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
          <Text style={styles.headerTitle}>{categoryName}</Text>
          <Text style={styles.headerSub}>{items.length} items</Text>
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

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="restaurant-outline" size={64} color={Colors.border} />
          <Text style={styles.emptyText}>No items in this category</Text>
          <Text style={styles.emptySubText}>
            Add items via Manage Menu
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={numCols}
          key={String(numCols)}
          renderItem={({ item, index }) => (
            <View style={styles.colWrapper}>
              <FoodCard
                item={item}
                categoryName={categoryName ?? ""}
                inCart={isInCart(item.id)}
                onAdd={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  addToCart({
                    menuItemId: item.id,
                    foodName: item.name,
                    category: categoryName ?? "",
                    categoryId: categoryId ?? "",
                    image: item.image,
                  });
                }}
                onRemove={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  removeFromCart(item.id);
                }}
                onFavorite={() => toggleFavorite(item.id)}
                delay={index * 50}
              />
            </View>
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad + 100 },
          ]}
          columnWrapperStyle={numCols > 1 ? styles.row : undefined}
          showsVerticalScrollIndicator={false}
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
  foodCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  foodImage: {
    width: "100%",
    height: 140,
  },
  foodImagePlaceholder: {
    width: "100%",
    height: 140,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  favBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  foodInfo: {
    padding: 12,
    gap: 10,
  },
  foodName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    lineHeight: 20,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  addBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  addBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  addBtnTextActive: {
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
