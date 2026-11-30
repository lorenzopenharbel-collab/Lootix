import React, { useMemo, useState } from "react";
import {
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  Alert,
  Text,
  View,
} from "react-native";

const webUrl = "https://lootix-lp-9960.vercel.app";

const features = [
  { icon: "🗺️", title: "Mapa", subtitle: "Explore os locais do jogo", path: "/mapa", tag: "EXPLORAR", category: "Explorar" },
  { icon: "🛍️", title: "Loja", subtitle: "Acesse a área da loja", path: "/loja", tag: "DESCOBRIR", category: "Explorar" },
  { icon: "🎒", title: "Cosméticos", subtitle: "Veja skins e itens", path: "/cosmeticos", tag: "COLECIONAR", category: "Explorar" },
  { icon: "⚡", title: "LOOTIX LIVE", subtitle: "Acompanhe novidades e alertas", path: "/live", tag: "AO VIVO", category: "Explorar" },
  { icon: "🔥", title: "Combos", subtitle: "Crie combinações de itens", path: "/combo-community", tag: "CRIAR", category: "Comunidade" },
  { icon: "🏆", title: "Ranking", subtitle: "Veja a comunidade competir", path: "/ranking", tag: "COMPETIR", category: "Comunidade" },
  { icon: "🧑‍🤝‍🧑", title: "Clãs", subtitle: "Encontre sua equipe", path: "/clans", tag: "CONECTAR", category: "Comunidade" },
  { icon: "📰", title: "Notícias", subtitle: "Fique por dentro", path: "/noticias", tag: "ATUALIZAR", category: "Explorar" },
  { icon: "📅", title: "Eventos", subtitle: "Veja a agenda da comunidade", path: "/eventos", tag: "PARTICIPAR", category: "Comunidade" },
  { icon: "👥", title: "Amigos", subtitle: "Encontre sua galera", path: "/amigos", tag: "SOCIAL", category: "Comunidade" },
  { icon: "✨", title: "Descobrir", subtitle: "Explore conteúdos da comunidade", path: "/discover", tag: "EXPLORAR", category: "Comunidade" },
  { icon: "🎯", title: "Conquistas", subtitle: "Acompanhe seus objetivos", path: "/conquistas", tag: "EVOLUIR", category: "Jogador" },
  { icon: "📨", title: "Mensagens", subtitle: "Converse com a comunidade", path: "/mensagens", tag: "CONVERSAR", category: "Comunidade" },
  { icon: "🎒", title: "Minha coleção", subtitle: "Organize seus cosméticos", path: "/minha-colecao", tag: "MEU LOCKER", category: "Jogador" },
  { icon: "📈", title: "Meu progresso", subtitle: "Acompanhe sua evolução", path: "/progresso", tag: "EVOLUIR", category: "Jogador" },
  { icon: "🔔", title: "Radar de novidades", subtitle: "Veja os últimos destaques", path: "/novidades", tag: "NOVIDADES", category: "Explorar" },
];

async function openFeature(path: string) {
  try {
    const destination = `${webUrl}${path}`;
    const supported = await Linking.canOpenURL(destination);
    if (!supported) {
      Alert.alert("Não foi possível abrir", "Verifique sua conexão e tente novamente.");
      return;
    }
    await Linking.openURL(destination);
  } catch (error) {
    console.warn("Não foi possível abrir a área da LOOTIX:", error);
    Alert.alert("Erro ao abrir a LOOTIX", "Tente novamente quando sua conexão estiver estável.");
  }
}

export default function App() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tudo");
  const categories = ["Tudo", "Explorar", "Comunidade", "Jogador"];
  const filteredFeatures = useMemo(
    () => features.filter((feature) => {
      const matchesQuery = `${feature.title} ${feature.subtitle}`.toLowerCase().includes(query.trim().toLowerCase());
      const matchesCategory = selectedCategory === "Tudo" || feature.category === selectedCategory;
      return matchesQuery && matchesCategory;
    }),
    [query, selectedCategory],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#07111f" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topline}>
          <View>
            <Text style={styles.wordmark}>LOOTIX</Text>
            <Text style={styles.tagline}>FORTNITE COMMUNITY HUB</Text>
          </View>
          <View style={styles.livePill}>
            <View style={styles.dot} />
            <Text style={styles.liveText}>GAMING HUB</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>SEU UNIVERSO GAMER</Text>
          <Text style={styles.heading}>O próximo nível da sua experiência Fortnite.</Text>
          <Text style={styles.description}>
            Explore ferramentas, descubra novidades e conecte-se com a comunidade LOOTIX.
          </Text>
          <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => openFeature("/")}>
            <Text style={styles.primaryButtonText}>ENTRAR NA LOOTIX</Text>
            <Text style={styles.arrow}>↗</Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionLabel}>EXPLORE A LOOTIX</Text>
          <Text style={styles.sectionHint}>Toque em uma área para abrir</Text>
        </View>
        <TextInput
          accessibilityLabel="Buscar áreas da LOOTIX"
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar mapa, loja, clãs..."
          placeholderTextColor="#82949b"
          returnKeyType="search"
          style={styles.searchInput}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map((category) => (
            <Pressable
              key={category}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedCategory === category }}
              onPress={() => setSelectedCategory(category)}
              style={[styles.categoryChip, selectedCategory === category && styles.categoryChipActive]}
            >
              <Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextActive]}>{category}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.grid}>
          {filteredFeatures.map((feature) => (
            <Pressable
              key={feature.path}
              accessibilityRole="button"
              accessibilityLabel={`${feature.title}. ${feature.subtitle}`}
              onPress={() => openFeature(feature.path)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <View style={styles.cardTop}>
                <Text style={styles.cardIcon}>{feature.icon}</Text>
                <Text style={styles.cardTag}>{feature.tag}</Text>
              </View>
              <Text style={styles.cardTitle}>{feature.title}</Text>
              <Text style={styles.cardSubtitle}>{feature.subtitle}</Text>
              <Text style={styles.cardLink}>ABRIR ÁREA ↗</Text>
            </Pressable>
          ))}
          {filteredFeatures.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Nenhuma área encontrada</Text>
              <Text style={styles.emptyText}>Tente buscar por outro nome.</Text>
            </View>
          )}
        </View>

        <View style={styles.quickAccess}>
          <Text style={styles.quickTitle}>A PLATAFORMA COMPLETA</Text>
          <Text style={styles.quickText}>
            Este app é um ponto de entrada para a plataforma LOOTIX. As áreas e os recursos são abertos pela versão web.
          </Text>
          <Pressable accessibilityRole="button" onPress={() => openFeature("/perfil")} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>ABRIR MEU PERFIL ↗</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>LOOTIX</Text>
          <Text style={styles.footerText}>Feito para quem vive o jogo.</Text>
          <Text style={styles.disclaimer}>
            Projeto independente de comunidade. Não afiliado, patrocinado ou endossado pela Epic Games.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#07111f" },
  content: { padding: 20, paddingTop: 26, paddingBottom: 44 },
  topline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  wordmark: { color: "#d5ff4f", fontSize: 29, fontWeight: "900", letterSpacing: 2 },
  tagline: { color: "#80949b", fontSize: 8, fontWeight: "800", letterSpacing: 1.8, marginTop: 3 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 7, borderWidth: 1, borderColor: "#314454", borderRadius: 30, paddingHorizontal: 11, paddingVertical: 8 },
  dot: { width: 7, height: 7, borderRadius: 5, backgroundColor: "#caff52" },
  liveText: { color: "#cbd5d2", fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  hero: { backgroundColor: "#102438", borderColor: "#36546a", borderWidth: 1, borderRadius: 23, padding: 22, marginBottom: 28 },
  eyebrow: { color: "#caff52", fontSize: 10, fontWeight: "900", letterSpacing: 1.7, marginBottom: 12 },
  heading: { color: "#f6f8f1", fontSize: 33, lineHeight: 39, fontWeight: "900", marginBottom: 13 },
  description: { color: "#b8c6c9", fontSize: 14, lineHeight: 22, marginBottom: 22 },
  primaryButton: { backgroundColor: "#caff52", borderRadius: 13, paddingHorizontal: 17, paddingVertical: 15, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  primaryButtonText: { color: "#07111f", fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  arrow: { color: "#07111f", fontSize: 19, fontWeight: "900" },
  sectionHeading: { marginBottom: 13 },
  sectionLabel: { color: "#eaf0e7", fontSize: 13, fontWeight: "900", letterSpacing: 1.3 },
  sectionHint: { color: "#84969e", fontSize: 10, marginTop: 5 },
  searchInput: { backgroundColor: "#0d1c2b", borderWidth: 1, borderColor: "#365064", borderRadius: 13, color: "#f2f5ec", paddingHorizontal: 15, paddingVertical: 13, fontSize: 13, marginBottom: 10 },
  categoryRow: { gap: 8, paddingBottom: 14 },
  categoryChip: { borderWidth: 1, borderColor: "#365064", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: "#0d1c2b" },
  categoryChipActive: { backgroundColor: "#caff52", borderColor: "#caff52" },
  categoryText: { color: "#b8c6c9", fontSize: 10, fontWeight: "800" },
  categoryTextActive: { color: "#07111f" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 11 },
  emptyState: { width: "100%", borderWidth: 1, borderColor: "#365064", borderRadius: 14, padding: 18 },
  emptyTitle: { color: "#f2f5ec", fontSize: 14, fontWeight: "900", marginBottom: 5 },
  emptyText: { color: "#aebdc0", fontSize: 11 },
  card: { width: "48%", flexGrow: 1, minHeight: 158, padding: 14, borderRadius: 17, backgroundColor: "#0d1c2b", borderWidth: 1, borderColor: "#294256" },
  cardPressed: { opacity: 0.72, borderColor: "#caff52", transform: [{ scale: 0.98 }] },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  cardIcon: { fontSize: 25 },
  cardTag: { color: "#caff52", fontSize: 7, fontWeight: "900", letterSpacing: 0.8 },
  cardTitle: { color: "#f2f5ec", fontSize: 15, fontWeight: "900", marginBottom: 5 },
  cardSubtitle: { color: "#aebdc0", fontSize: 10, lineHeight: 15, minHeight: 30 },
  cardLink: { color: "#caff52", fontSize: 8, fontWeight: "900", letterSpacing: 0.7, marginTop: 12 },
  quickAccess: { marginTop: 22, padding: 18, borderRadius: 17, backgroundColor: "#12251f", borderWidth: 1, borderColor: "#49643a" },
  quickTitle: { color: "#caff52", fontSize: 10, fontWeight: "900", letterSpacing: 1.2, marginBottom: 8 },
  quickText: { color: "#c2d0c7", fontSize: 11, lineHeight: 17, marginBottom: 14 },
  secondaryButton: { alignSelf: "flex-start", borderWidth: 1, borderColor: "#caff52", borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10 },
  secondaryButtonText: { color: "#d8ff9a", fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  footer: { borderTopWidth: 1, borderTopColor: "#26394a", marginTop: 28, paddingTop: 19 },
  footerTitle: { color: "#caff52", fontWeight: "900", fontSize: 15, letterSpacing: 2, marginBottom: 5 },
  footerText: { color: "#dce5de", fontSize: 12, marginBottom: 12 },
  disclaimer: { color: "#71838b", fontSize: 9, lineHeight: 14 },
});
