import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  TextInput,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { MenuItem } from "@/lib/storage";

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { menuItems, categories, cart, addToCart, removeFromCart, isInCart, toggleFavorite } =
    useApp();

  const [query, setQuery] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name ?? "";

  const results = useMemo(() => {
    if (!query.trim()) {
      return menuItems.filter((m) => m.favorite);
    }
    const q = query.toLowerCase();
    return menuItems.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        getCategoryName(m.categoryId).toLowerCase().includes(q)
    );
  }, [query, menuItems, categories]);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search menu items..."
            placeholderTextColor={Colors.textMuted}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>
        {cart.length > 0 && (
          <Pressable
            onPress={() => router.push("/cart")}
            style={styles.cartBtn}
            hitSlop={8}
          >
            <Ionicons name="cart-outline" size={26} color={Colors.text} />
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cart.length}</Text>
            </View>
          </Pressable>
        )}
      </View>

      {!query.trim() && (
        <View style={styles.sectionHeader}>
          <Ionicons name="heart" size={16} color={Colors.danger} />
          <Text style={styles.sectionHeaderText}>Favorite Items</Text>
        </View>
      )}

      {results.length === 0 ? (
        <View style={styles.emptyState}>
          {query.trim() ? (
            <>
              <Ionicons name="search-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyText}>No results for "{query}"</Text>
            </>
          ) : (
            <>
              <Ionicons name="heart-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyText}>No favorites yet</Text>
              <Text style={styles.emptySubText}>
                Tap the heart icon on any food item to mark it as favorite
              </Text>
            </>
          )}
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
              <SearchResultItem
                item={item}
                categoryName={getCategoryName(item.categoryId)}
                inCart={isInCart(item.id)}
                onAdd={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  addToCart({
                    menuItemId: item.id,
                    foodName: item.name,
                    category: getCategoryName(item.categoryId),
                    categoryId: item.categoryId,
                    image: item.image,
                  });
                }}
                onRemove={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  removeFromCart(item.id);
                }}
                onFavorite={() => toggleFavorite(item.id)}
              />
            </Animated.View>
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}

function SearchResultItem({
  item,
  categoryName,
  inCart,
  onAdd,
  onRemove,
  onFavorite,
}: {
  item: MenuItem;
  categoryName: string;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onFavorite: () => void;
}) {
  return (
    <View style={styles.resultItem}>
      {item.image ? (
        <Image
          source={{ uri: item.image }}
          style={styles.resultImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.resultImagePlaceholder}>
          <Ionicons name="restaurant" size={22} color={Colors.textMuted} />
        </View>
      )}

      <View style={styles.resultInfo}>
        <Text style={styles.resultName}>{item.name}</Text>
        <Text style={styles.resultCategory}>{categoryName}</Text>
      </View>

      <Pressable
        style={styles.favBtn}
        onPress={onFavorite}
        hitSlop={8}
      >
        <Ionicons
          name={item.favorite ? "heart" : "heart-outline"}
          size={20}
          color={item.favorite ? Colors.danger : Colors.textMuted}
        />
      </Pressable>

      <Pressable
        style={[styles.addBtn, inCart && styles.addBtnActive]}
        onPress={inCart ? onRemove : onAdd}
      >
        <Ionicons
          name={inCart ? "checkmark" : "add"}
          size={18}
          color={inCart ? "#fff" : Colors.primary}
        />
      </Pressable>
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    paddingVertical: 0,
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
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionHeaderText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  resultImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
  },
  resultImagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 3,
  },
  resultCategory: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  favBtn: {
    padding: 6,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  addBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingBottom: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
  emptySubText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
