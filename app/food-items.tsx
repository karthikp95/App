import React, { useMemo, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Image,
  ScrollView,
  TextInput,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { MenuItem, MenuCategory } from "@/lib/storage";

const CATEGORY_COLORS = [
  "#E8600A", "#1565C0", "#2E7D32", "#9C27B0",
  "#E65100", "#00838F", "#6A1B9A", "#C62828", "#283593",
];

function FoodCard({
  item,
  inCart,
  onAdd,
  onRemove,
  onFavorite,
  delay,
}: {
  item: MenuItem;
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
    Haptics.impactAsync(
      inCart
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Medium
    );
    if (inCart) onRemove();
    else onAdd();
  };

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={styles.cardWrapper}>
      <Animated.View style={animStyle}>
      <Pressable style={styles.foodCard} onPress={handlePress}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.foodImage} resizeMode="cover" />
        ) : (
          <View style={styles.foodImagePlaceholder}>
            <Ionicons name="restaurant" size={36} color={Colors.border} />
          </View>
        )}

        <Pressable
          style={styles.favBtn}
          onPress={onFavorite}
          hitSlop={8}
          onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        >
          <Ionicons
            name={item.favorite ? "heart" : "heart-outline"}
            size={20}
            color={item.favorite ? Colors.danger : "rgba(255,255,255,0.9)"}
          />
        </Pressable>

        <View style={styles.foodInfo}>
          <Text style={styles.foodName} numberOfLines={2}>
            {item.name}
          </Text>
          <Pressable
            style={[styles.addBtn, inCart && styles.addBtnActive]}
            onPress={handlePress}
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
    </Animated.View>
  );
}

function CategoryTab({
  category,
  isActive,
  hasItems,
  color,
  onPress,
}: {
  category: MenuCategory;
  isActive: boolean;
  hasItems: boolean;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.catTab, isActive && { ...styles.catTabActive, borderColor: color, backgroundColor: color }]}
      onPress={onPress}
      onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
    >
      <Text
        style={[styles.catTabText, isActive && styles.catTabTextActive]}
        numberOfLines={1}
      >
        {category.name}
      </Text>
      {hasItems && (
        <View style={[styles.catTabDot, isActive && styles.catTabDotActive]} />
      )}
    </Pressable>
  );
}

function MemberCountBar({
  categoryId,
  categoryName,
  count,
  onCountChange,
}: {
  categoryId: string;
  categoryName: string;
  count: number;
  onCountChange: (n: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState(String(count));

  const handleConfirm = () => {
    const parsed = parseInt(inputVal, 10);
    if (!isNaN(parsed) && parsed >= 0) onCountChange(parsed);
    else setInputVal(String(count));
    setEditing(false);
  };

  return (
    <View style={styles.memberBar}>
      <View style={styles.memberBarLeft}>
        <Ionicons name="people" size={18} color={Colors.primary} />
        <View>
          <Text style={styles.memberBarLabel}>Members for</Text>
          <Text style={styles.memberBarCat}>{categoryName}</Text>
        </View>
      </View>

      <View style={styles.memberCountRow}>
        <Pressable
          style={styles.memberBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onCountChange(count - 1);
          }}
          hitSlop={8}
        >
          <Ionicons name="remove" size={18} color={Colors.primary} />
        </Pressable>

        {editing ? (
          <TextInput
            style={styles.memberInput}
            value={inputVal}
            onChangeText={setInputVal}
            keyboardType="number-pad"
            onBlur={handleConfirm}
            onSubmitEditing={handleConfirm}
            autoFocus
            selectTextOnFocus
          />
        ) : (
          <Pressable onPress={() => { setInputVal(String(count)); setEditing(true); }}>
            <Text style={styles.memberCount}>{count}</Text>
          </Pressable>
        )}

        <Pressable
          style={styles.memberBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onCountChange(count + 1);
          }}
          hitSlop={8}
        >
          <Ionicons name="add" size={18} color={Colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

export default function FoodItemsScreen() {
  const insets = useSafeAreaInsets();
  const { categoryId: initCatId, categoryName: initCatName } =
    useLocalSearchParams<{ categoryId: string; categoryName: string }>();

  const {
    categories,
    menuItems,
    cart,
    memberCounts,
    addToCart,
    removeFromCart,
    isInCart,
    toggleFavorite,
    setMemberCount,
  } = useApp();

  const [activeCatId, setActiveCatId] = useState(initCatId ?? "");
  const catTabsRef = useRef<ScrollView>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const numCols = Platform.OS === "web" ? 4 : 2;

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeCatId),
    [categories, activeCatId]
  );

  const items = useMemo(() => {
    const filtered = menuItems.filter((m) => m.categoryId === activeCatId);
    return [
      ...filtered.filter((m) => m.favorite),
      ...filtered.filter((m) => !m.favorite),
    ];
  }, [menuItems, activeCatId]);

  const currentMemberCount = memberCounts[activeCatId] ?? 0;

  const cartItemsForCurrentCat = useMemo(
    () => cart.filter((c) => c.categoryId === activeCatId).length,
    [cart, activeCatId]
  );

  const switchCategory = useCallback(
    (catId: string, idx: number) => {
      setActiveCatId(catId);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      catTabsRef.current?.scrollTo({ x: Math.max(0, idx * 110 - 40), animated: true });
    },
    []
  );

  const catItemCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ci of cart) {
      map[ci.categoryId] = (map[ci.categoryId] ?? 0) + 1;
    }
    return map;
  }, [cart]);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeCategory?.name ?? "Menu"}
          </Text>
          <Text style={styles.headerSub}>
            {items.length} items
            {cartItemsForCurrentCat > 0 ? ` · ${cartItemsForCurrentCat} selected` : ""}
          </Text>
        </View>
        <Pressable onPress={() => router.push("/cart")} style={styles.cartBtn} hitSlop={8}>
          <Ionicons name="cart-outline" size={26} color={Colors.text} />
          {cart.length > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cart.length}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* ── Category Tabs ── */}
      <View style={styles.tabsContainer}>
        <ScrollView
          ref={catTabsRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
          keyboardShouldPersistTaps="handled"
        >
          {categories.map((cat, idx) => (
            <CategoryTab
              key={cat.id}
              category={cat}
              isActive={cat.id === activeCatId}
              hasItems={!!(catItemCounts[cat.id])}
              color={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
              onPress={() => switchCategory(cat.id, idx)}
            />
          ))}
        </ScrollView>
      </View>

      {/* ── Member Count Bar ── */}
      {activeCategory && (
        <MemberCountBar
          categoryId={activeCatId}
          categoryName={activeCategory.name}
          count={currentMemberCount}
          onCountChange={(n) => setMemberCount(activeCatId, n)}
        />
      )}

      {/* ── Food Grid ── */}
      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="restaurant-outline" size={64} color={Colors.border} />
          <Text style={styles.emptyText}>No items in this category</Text>
          <Text style={styles.emptySubText}>Add items via Manage Menu</Text>
        </View>
      ) : (
        <FlatList
          key={`${activeCatId}-${numCols}`}
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={numCols}
          renderItem={({ item, index }) => (
            <View style={styles.colWrapper}>
              <FoodCard
                item={item}
                inCart={isInCart(item.id)}
                onAdd={() =>
                  addToCart({
                    menuItemId: item.id,
                    foodName: item.name,
                    category: activeCategory?.name ?? "",
                    categoryId: activeCatId,
                    image: item.image,
                  })
                }
                onRemove={() => removeFromCart(item.id)}
                onFavorite={() => toggleFavorite(item.id)}
                delay={index * 40}
              />
            </View>
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad + 110 },
          ]}
          columnWrapperStyle={numCols > 1 ? styles.row : undefined}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* ── Bottom Cart Bar ── */}
      {cart.length > 0 && (
        <Animated.View
          entering={FadeInDown.springify()}
          style={[styles.cartBar, { bottom: bottomPad + 16 }]}
        >
          <Pressable
            style={styles.cartBarLeft}
            onPress={() => router.push("/cart")}
            onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
          >
            <Ionicons name="cart" size={20} color="#fff" />
            <Text style={styles.cartBarText}>{cart.length} items selected</Text>
          </Pressable>
          <Pressable
            style={styles.cartBarRight}
            onPress={() => router.push("/summary")}
            onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
          >
            <Text style={styles.cartBarRightText}>Summary</Text>
            <Ionicons name="arrow-forward" size={18} color={Colors.primary} />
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

  /* header */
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
  backBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 1,
  },
  cartBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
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

  /* category tabs */
  tabsContainer: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    flexDirection: "row",
  },
  catTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  catTabActive: {
    borderWidth: 1.5,
  },
  catTabText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  catTabTextActive: {
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  catTabDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  catTabDotActive: {
    backgroundColor: "#fff",
  },

  /* member count bar */
  memberBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surfaceAlt,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  memberBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  memberBarLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    lineHeight: 15,
  },
  memberBarCat: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    lineHeight: 18,
  },
  memberCountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  memberBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },
  memberCount: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    minWidth: 42,
    textAlign: "center",
  },
  memberInput: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    minWidth: 42,
    textAlign: "center",
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
    paddingVertical: 0,
  },

  /* food grid */
  list: { padding: 12 },
  row: { gap: 12 },
  colWrapper: {
    flex: 1,
    marginBottom: 12,
  },
  cardWrapper: { flex: 1 },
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
  foodImage: { width: "100%", height: 140 },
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
  foodInfo: { padding: 12, gap: 10 },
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
  addBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  addBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  addBtnTextActive: { color: "#fff" },

  /* empty */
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

  /* cart bar */
  cartBar: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  cartBarLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    paddingLeft: 16,
  },
  cartBarText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  cartBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    marginVertical: 0,
  },
  cartBarRightText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
});
