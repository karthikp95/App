import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
  Modal,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { Client, OrderItem } from "@/lib/storage";
import { useFocusEffect } from "expo-router";

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { clients, cart, setActiveClient, addToCart, clearCart, deleteClient, getOrdersByClient, refreshClients } =
    useApp();

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedOrders, setSelectedOrders] = useState<OrderItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  useFocusEffect(
    useCallback(() => {
      refreshClients();
    }, [refreshClients])
  );

  const handleViewClient = async (client: Client) => {
    const orders = await getOrdersByClient(client.id);
    setSelectedClient(client);
    setSelectedOrders(orders);
    setModalVisible(true);
  };

  const handleReuseMenu = (client: Client, orders: OrderItem[]) => {
    Alert.alert(
      "Reuse Menu",
      `Load ${orders.length} items from ${client.name}'s order for a new client?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Load Menu",
          onPress: () => {
            clearCart();
            for (const order of orders) {
              addToCart({
                menuItemId: order.id,
                foodName: order.foodName,
                category: order.category,
                categoryId: order.categoryId,
                image: order.image,
              });
            }
            setModalVisible(false);
            router.push("/client-details");
          },
        },
      ]
    );
  };

  const handleDeleteClient = (client: Client) => {
    Alert.alert(
      "Delete Client",
      `Delete ${client.name} and all their order history?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteClient(client.id);
            setModalVisible(false);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Client History</Text>
          <Text style={styles.headerSub}>{clients.length} clients</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {clients.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={72} color={Colors.border} />
          <Text style={styles.emptyText}>No client history yet</Text>
          <Text style={styles.emptySubText}>
            Your saved orders will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
              <Pressable
                style={styles.clientCard}
                onPress={() => handleViewClient(item)}
                onPressIn={() =>
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                }
              >
                <View style={styles.clientAvatar}>
                  <Text style={styles.clientAvatarText}>
                    {item.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.clientInfo}>
                  <Text style={styles.clientName}>{item.name}</Text>
                  <Text style={styles.clientPhone}>{item.phone}</Text>
                  <View style={styles.clientMeta}>
                    <Ionicons name="calendar-outline" size={12} color={Colors.textMuted} />
                    <Text style={styles.clientDate}>{item.eventDate}</Text>
                  </View>
                </View>
                <View style={styles.clientActions}>
                  <Pressable
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteClient(item)}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </Pressable>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                </View>
              </Pressable>
            </Animated.View>
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        {selectedClient && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedClient.name}</Text>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={styles.modalCloseBtn}
                hitSlop={8}
              >
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalScroll}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.clientDetailCard}>
                <DetailRow icon="call-outline" label="Phone" value={selectedClient.phone} />
                <DetailRow icon="calendar-outline" label="Event Date" value={selectedClient.eventDate} />
                <DetailRow icon="location-outline" label="Address" value={selectedClient.address} />
                <DetailRow
                  icon="time-outline"
                  label="Created"
                  value={new Date(selectedClient.createdAt).toLocaleDateString("en-IN")}
                />
              </View>

              <Text style={styles.modalSectionTitle}>
                Ordered Items ({selectedOrders.length})
              </Text>

              {selectedOrders.length === 0 ? (
                <Text style={styles.noOrdersText}>No items recorded for this order.</Text>
              ) : (
                Object.entries(
                  selectedOrders.reduce(
                    (acc, o) => {
                      if (!acc[o.category]) acc[o.category] = [];
                      acc[o.category].push(o);
                      return acc;
                    },
                    {} as Record<string, OrderItem[]>
                  )
                ).map(([cat, items]) => (
                  <View key={cat} style={styles.orderCategoryBlock}>
                    <Text style={styles.orderCategoryName}>{cat}</Text>
                    {items.map((item) => (
                      <View key={item.id} style={styles.orderItem}>
                        <View style={styles.itemDot} />
                        <Text style={styles.orderItemName}>{item.foodName}</Text>
                      </View>
                    ))}
                  </View>
                ))
              )}
            </ScrollView>

            {selectedOrders.length > 0 && (
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.reuseBtn}
                  onPress={() => handleReuseMenu(selectedClient, selectedOrders)}
                  onPressIn={() =>
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
                  }
                >
                  <Ionicons name="copy-outline" size={20} color="#fff" />
                  <Text style={styles.reuseBtnText}>Reuse This Menu</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </Modal>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={16} color={Colors.primary} />
      <Text style={styles.detailLabel}>{label}:</Text>
      <Text style={styles.detailValue}>{value}</Text>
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
  list: {
    padding: 16,
  },
  clientCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  clientAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  clientAvatarText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  clientInfo: {
    flex: 1,
    gap: 3,
  },
  clientName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  clientPhone: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  clientMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  clientDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  clientActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deleteBtn: {
    padding: 6,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingBottom: 60,
  },
  emptyText: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    marginTop: 8,
  },
  emptySubText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingTop: 52,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  modalScroll: {
    padding: 20,
    paddingBottom: 120,
  },
  clientDetailCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    minWidth: 80,
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
  },
  modalSectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  noOrdersText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: 20,
  },
  orderCategoryBlock: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  orderCategoryName: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  orderItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  itemDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  orderItemName: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
  },
  modalActions: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: 36,
  },
  reuseBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  reuseBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
