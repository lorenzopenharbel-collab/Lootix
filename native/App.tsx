import React from "react";
import {
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

const webUrl = "https://lootix-lp-9960.vercel.app";

const features = [
  { icon: "🎒", title: "Cosméticos", subtitle: "Explore skins e itens" },
  { icon: "🗺️", title: "Mapa", subtitle: "Descubra os pontos do jogo" },
  { icon: "🔥", title: "Combos", subtitle: "Monte combinações" },
  { icon: "🏆", title: "Comunidade", subtitle: "Encontre jogadores e criadores" },
];

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#07111f" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topline}>
          <Text style={styles.wordmark}>LOOTIX</Text>
          <View style={styles.livePill}><View style={styles.dot} /><Text style={styles.liveText}>GAMING HUB</Text></View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>SEU UNIVERSO GAMER</Text>
          <Text style={styles.heading}>O próximo nível da sua experiência Fortnite.</Text>
          <Text style={styles.description}>
            Explore, descubra novidades e conecte-se com a comunidade LOOTIX.
          </Text>
          <Pressable style={styles.primaryButton} onPress={() => Linking.openURL(webUrl)}>
            <Text style={styles.primaryButtonText}>ABRIR LOOTIX</Text>
            <Text style={styles.arrow}>↗</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>EXPLORE A LOOTIX</Text>
        <View style={styles.grid}>
          {features.map((feature) => (
            <View key={feature.title} style={styles.card}>
              <Text style={styles.cardIcon}>{feature.icon}</Text>
              <Text style={styles.cardTitle}>{feature.title}</Text>
              <Text style={styles.cardSubtitle}>{feature.subtitle}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>LOOTIX</Text>
          <Text style={styles.footerText}>Feito para quem vive o jogo.</Text>
          <Text style={styles.disclaimer}>Projeto independente de comunidade. Não afiliado à Epic Games.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#07111f" },
  content: { padding: 22, paddingTop: 28, paddingBottom: 40 },
  topline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 34 },
  wordmark: { color: "#d5ff4f", fontSize: 27, fontWeight: "900", letterSpacing: 2 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 7, borderWidth: 1, borderColor: "#314454", borderRadius: 30, paddingHorizontal: 11, paddingVertical: 7 },
  dot: { width: 7, height: 7, borderRadius: 5, backgroundColor: "#caff52" },
  liveText: { color: "#cbd5d2", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  hero: { backgroundColor: "#102438", borderColor: "#284457", borderWidth: 1, borderRadius: 24, padding: 22, marginBottom: 30 },
  eyebrow: { color: "#caff52", fontSize: 11, fontWeight: "900", letterSpacing: 1.7, marginBottom: 12 },
  heading: { color: "#f6f8f1", fontSize: 34, lineHeight: 39, fontWeight: "900", marginBottom: 13 },
  description: { color: "#b8c6c9", fontSize: 15, lineHeight: 23, marginBottom: 22 },
  primaryButton: { backgroundColor: "#caff52", borderRadius: 13, paddingHorizontal: 17, paddingVertical: 15, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  primaryButtonText: { color: "#07111f", fontSize: 13, fontWeight: "900", letterSpacing: 1 },
  arrow: { color: "#07111f", fontSize: 19, fontWeight: "900" },
  sectionLabel: { color: "#eaf0e7", fontSize: 13, fontWeight: "900", letterSpacing: 1.3, marginBottom: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { width: "48%", flexGrow: 1, minHeight: 145, padding: 16, borderRadius: 18, backgroundColor: "#0d1c2b", borderWidth: 1, borderColor: "#23384a" },
  cardIcon: { fontSize: 26, marginBottom: 16 },
  cardTitle: { color: "#f2f5ec", fontSize: 16, fontWeight: "900", marginBottom: 5 },
  cardSubtitle: { color: "#aebdc0", fontSize: 12, lineHeight: 17 },
  footer: { borderTopWidth: 1, borderTopColor: "#26394a", marginTop: 30, paddingTop: 20 },
  footerTitle: { color: "#caff52", fontWeight: "900", fontSize: 15, letterSpacing: 2, marginBottom: 5 },
  footerText: { color: "#dce5de", fontSize: 13, marginBottom: 12 },
  disclaimer: { color: "#71838b", fontSize: 10, lineHeight: 15 },
});
