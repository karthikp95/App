import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  interpolate,
  Extrapolation,
  withSpring,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { ClientStorage, OrderStorage } from "@/lib/storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

function FloatingOrb({
  size,
  color,
  top,
  left,
  delay,
}: {
  size: number;
  color: string;
  top: number;
  left: number;
  delay: number;
}) {
  const translateY = useSharedValue(0);
  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-18, { duration: 3200 }),
          withTiming(0, { duration: 3200 })
        ),
        -1,
        false
      )
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  return (
    <Animated.View
      style={[
        styles.orb,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color, top, left },
        style,
      ]}
    />
  );
}

function QuickActionTile({
  icon,
  label,
  onPress,
  color,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color: string;
  delay: number;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={styles.tileFlex}>
      <Animated.View style={animStyle}>
      <Pressable
        style={styles.tile}
        onPressIn={() => {
          scale.value = withSpring(0.93);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        onPress={onPress}
      >
        <View style={[styles.tileIcon, { backgroundColor: color + "22" }]}>
          <Ionicons name={icon} size={26} color={color} />
        </View>
        <Text style={styles.tileLabel}>{label}</Text>
      </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { clients, loading, clearCart, setActiveClient } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1.06, { duration: 1000 }), withTiming(1, { duration: 1000 })),
      -1,
      false
    );
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomPad + 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ───── HERO SECTION ───── */}
        <View style={[styles.hero, { paddingTop: topPad + 8 }]}>
          <LinearGradient
            colors={["#C44D00", "#E8600A", "#FF8A40"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* decorative orbs */}
          <FloatingOrb size={120} color="rgba(255,255,255,0.08)" top={-20} left={-30} delay={0} />
          <FloatingOrb size={80} color="rgba(255,255,255,0.06)" top={60} left={SCREEN_W - 90} delay={600} />
          <FloatingOrb size={160} color="rgba(255,255,255,0.05)" top={80} left={SCREEN_W * 0.3} delay={1200} />

          {/* top row */}
          <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroGreeting}>Good day</Text>
              <Text style={styles.heroAppName}>CaterPro</Text>
            </View>
            <Pressable
              onPress={() => router.push("/manage-menu")}
              style={styles.heroSettingsBtn}
              hitSlop={8}
            >
              <Ionicons name="settings-outline" size={22} color="rgba(255,255,255,0.85)" />
            </Pressable>
          </Animated.View>

          {/* tagline */}
          <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.heroTagline}>
            <Text style={styles.heroTaglineText}>
              Professional Catering{"\n"}Management — Fully Offline
            </Text>
          </Animated.View>

          {/* stats pills */}
          <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.heroPills}>
            <View style={styles.pill}>
              <Ionicons name="people" size={14} color="#fff" />
              <Text style={styles.pillText}>{clients.length} Clients</Text>
            </View>
            <View style={styles.pill}>
              <Ionicons name="restaurant" size={14} color="#fff" />
              <Text style={styles.pillText}>Offline Ready</Text>
            </View>
          </Animated.View>

          {/* BIG CTA */}
          <Animated.View
            entering={FadeInDown.delay(400).springify()}
            style={styles.heroCTAWrapper}
          >
            <Pressable
              style={styles.heroCTA}
              onPress={handleNewOrder}
              onPressIn={() =>
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
              }
            >
              <Animated.View style={[styles.heroCTAIconRing, pulseStyle]}>
                <View style={styles.heroCTAIconInner}>
                  <Ionicons name="add" size={32} color={Colors.primary} />
                </View>
              </Animated.View>
              <View style={styles.heroCTAText}>
                <Text style={styles.heroCTATitle}>New Client Order</Text>
                <Text style={styles.heroCTASub}>
                  Enter details &amp; build menu
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={22} color={Colors.primary} />
            </Pressable>
          </Animated.View>
        </View>

        {/* ───── QUICK ACTIONS GRID ───── */}
        <View style={styles.section}>
          <Animated.Text
            entering={FadeIn.delay(500)}
            style={styles.sectionTitle}
          >
            Quick Actions
          </Animated.Text>

          <View style={styles.tilesRow}>
            <QuickActionTile
              icon="time-outline"
              label="History"
              onPress={() => router.push("/history")}
              color={Colors.info}
              delay={550}
            />
            <QuickActionTile
              icon="search-outline"
              label="Search"
              onPress={() => router.push("/search")}
              color={Colors.success}
              delay={600}
            />
            <QuickActionTile
              icon="restaurant-outline"
              label="Menu"
              onPress={() => router.push("/manage-menu")}
              color="#9C27B0"
              delay={650}
            />
            <QuickActionTile
              icon="cloud-download-outline"
              label="Backup"
              onPress={handleExportBackup}
              color={Colors.textSecondary}
              delay={700}
            />
          </View>
        </View>

        {/* ───── RECENT CLIENTS ───── */}
        {clients.length > 0 && (
          <View style={styles.section}>
            <Animated.View
              entering={FadeInDown.delay(750).springify()}
              style={styles.sectionHeaderRow}
            >
              <Text style={styles.sectionTitle}>Recent Clients</Text>
              <Pressable onPress={() => router.push("/history")} hitSlop={8}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </Animated.View>

            {clients.slice(0, 3).map((client, i) => (
              <Animated.View
                key={client.id}
                entering={FadeInDown.delay(800 + i * 60).springify()}
              >
                <Pressable
                  style={styles.recentClient}
                  onPress={() => router.push("/history")}
                  onPressIn={() =>
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                  }
                >
                  <View style={styles.clientAvatar}>
                    <Text style={styles.clientAvatarText}>
                      {client.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.clientInfo}>
                    <Text style={styles.clientName}>{client.name}</Text>
                    <Text style={styles.clientMeta}>
                      {client.eventDate} · {client.phone}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Colors.textMuted}
                  />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}

        {/* ───── PROMO CARD ───── */}
        <Animated.View
          entering={FadeInDown.delay(900).springify()}
          style={styles.section}
        >
          <View style={styles.promoCard}>
            <LinearGradient
              colors={["#1565C0", "#1E88E5"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.promoContent}>
              <Ionicons name="document-text" size={28} color="rgba(255,255,255,0.9)" />
              <View style={{ flex: 1 }}>
                <Text style={styles.promoTitle}>Generate PDF Summaries</Text>
                <Text style={styles.promoSub}>
                  With or without food images — share instantly
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },

  /* ── HERO ── */
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 0,
    overflow: "hidden",
    minHeight: SCREEN_H * 0.46,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  heroGreeting: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    marginBottom: 2,
  },
  heroAppName: {
    fontSize: 34,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -0.5,
  },
  heroSettingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  heroTagline: {
    marginBottom: 20,
  },
  heroTaglineText: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
    lineHeight: 24,
  },
  heroPills: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  pillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  heroCTAWrapper: {
    marginBottom: -24,
  },
  heroCTA: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  heroCTAIconRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.primary + "18",
    justifyContent: "center",
    alignItems: "center",
  },
  heroCTAIconInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary + "28",
    justifyContent: "center",
    alignItems: "center",
  },
  heroCTAText: {
    flex: 1,
  },
  heroCTATitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 2,
  },
  heroCTASub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  orb: {
    position: "absolute",
  },

  /* ── SECTIONS ── */
  section: {
    paddingHorizontal: 20,
    marginTop: 36,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },

  /* ── QUICK ACTION TILES ── */
  tilesRow: {
    flexDirection: "row",
    gap: 12,
  },
  tileFlex: {
    flex: 1,
  },
  tile: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  tileLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    textAlign: "center",
  },

  /* ── RECENT CLIENTS ── */
  recentClient: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  clientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  clientAvatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  clientMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textMuted,
  },

  /* ── PROMO CARD ── */
  promoCard: {
    borderRadius: 18,
    overflow: "hidden",
    padding: 20,
  },
  promoContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  promoTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    marginBottom: 3,
  },
  promoSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
});
