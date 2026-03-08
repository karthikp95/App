import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { ClientStorage, OrderStorage } from "@/lib/storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function ActionCard({
  icon,
  label,
  subtitle,
  onPress,
  color,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle: string;
  onPress: () => void;
  color: string;
  delay: number;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).springify()}
      style={[styles.cardWrapper, animStyle]}
    >
      <Pressable
        style={styles.card}
        onPressIn={() => {
          scale.value = withSpring(0.96);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        onPress={onPress}
      >
        <View style={[styles.cardIcon, { backgroundColor: color + "22" }]}>
          <Ionicons name={icon} size={32} color={color} />
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardLabel}>{label}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { clients, loading, clearCart, setActiveClient } = useApp();

  const handleNewOrder = () => {
    clearCart();
    setActiveClient(null);
    router.push("/client-details");
  };

  const handleExportBackup = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const allClients = await ClientStorage.getAll();
      const allOrders = await OrderStorage.getAll();
      let csv = "Client ID,Client Name,Phone,Event Date,Address,Created At\n";
      for (const c of allClients) {
        csv += `"${c.id}","${c.name}","${c.phone}","${c.eventDate}","${c.address}","${c.createdAt}"\n`;
      }
      csv += "\nOrder ID,Client ID,Food Name,Category,Created At\n";
      for (const o of allOrders) {
        csv += `"${o.id}","${o.clientId}","${o.foodName}","${o.category}","${o.createdAt}"\n`;
      }
      const path = FileSystem.documentDirectory + "catering_backup.csv";
      await FileSystem.writeAsStringAsync(path, csv);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, {
          mimeType: "text/csv",
          dialogTitle: "Export Backup",
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const topPad =
    Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: Colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInUp.delay(50).springify()} style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back</Text>
            <Text style={styles.appName}>CaterPro</Text>
          </View>
          <View style={styles.statsBadge}>
            <Ionicons name="people" size={16} color={Colors.primary} />
            <Text style={styles.statsText}>{clients.length} clients</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.heroBanner}>
          <View style={styles.heroBannerContent}>
            <Text style={styles.heroTitle}>Catering Made{"\n"}Professional</Text>
            <Text style={styles.heroSub}>
              Manage menus, record orders &{"\n"}generate PDF summaries offline
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <Ionicons name="restaurant" size={64} color={Colors.primary + "44"} />
          </View>
        </Animated.View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <ActionCard
          icon="add-circle"
          label="New Client Order"
          subtitle="Enter client details & select menu"
          onPress={handleNewOrder}
          color={Colors.primary}
          delay={150}
        />
        <ActionCard
          icon="time"
          label="Client History"
          subtitle="View & reuse previous orders"
          onPress={() => router.push("/history")}
          color={Colors.info}
          delay={200}
        />
        <ActionCard
          icon="search"
          label="Quick Search"
          subtitle="Find menu items instantly"
          onPress={() => router.push("/search")}
          color={Colors.success}
          delay={250}
        />
        <ActionCard
          icon="restaurant-outline"
          label="Manage Menu"
          subtitle="Add, edit & organize menu items"
          onPress={() => router.push("/manage-menu")}
          color="#9C27B0"
          delay={300}
        />
        <ActionCard
          icon="cloud-download"
          label="Export Backup"
          subtitle="Save all data as CSV file"
          onPress={handleExportBackup}
          color={Colors.textSecondary}
          delay={350}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
    paddingTop: 12,
  },
  greeting: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
    marginBottom: 2,
  },
  appName: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  statsBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  statsText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.primary,
  },
  heroBanner: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  heroBannerContent: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    lineHeight: 30,
    marginBottom: 8,
  },
  heroSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  heroIcon: {
    marginLeft: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 12,
  },
  cardWrapper: {
    marginBottom: 10,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  cardText: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
});
