import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, Image, ScrollView,
  TouchableOpacity, Animated, Modal, FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TRACKS, PODCASTS } from '../data/songsData';
import Visualizer from '../components/Visualizer';

// ── Beğenilen Şarkılar tam sayfa modal ───────────────────────────────────────
function LikedSongsScreen({ visible, onClose, likedTracks, playTrack, openPlayer, currentTrack, isPlaying, audio }) {
  const insets = useSafeAreaInsets();
  const handlePlay = (track) => { playTrack(track); openPlayer(); };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={['#4a0080', '#1a0040', '#121212']} style={{ flex: 1 }}>

        {/* Geri butonu — safe area padding ile her zaman erişilebilir */}
        <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 4 }}>
          <TouchableOpacity
            onPress={onClose}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', padding: 8 }}
          >
            <Ionicons name="chevron-back" size={30} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Geri</Text>
          </TouchableOpacity>
        </View>

        {/* Kapak + bilgi */}
        <View style={{ alignItems: 'center', paddingVertical: 20 }}>
          <LinearGradient colors={['#9b59b6', '#6c3483']} style={styles.likedCover}>
            <Ionicons name="heart" size={60} color="#fff" />
          </LinearGradient>
          <Text style={styles.likedTitle}>Beğenilen Şarkılar</Text>
          <Text style={styles.likedSub}>Berkay · {likedTracks.length} şarkı</Text>
        </View>

        {/* Karışık çal */}
        {likedTracks.length > 0 && (
          <TouchableOpacity
            style={styles.shuffleBtn}
            onPress={() => handlePlay(likedTracks[Math.floor(Math.random() * likedTracks.length)])}
          >
            <Ionicons name="shuffle" size={20} color="#000" />
            <Text style={styles.shuffleBtnText}>Karışık Çal</Text>
          </TouchableOpacity>
        )}

        {/* Şarkı listesi */}
        {likedTracks.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 60 }}>
            <Ionicons name="heart-dislike-outline" size={52} color="#535353" />
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 16 }}>Henüz beğenilen yok</Text>
            <Text style={{ color: '#b3b3b3', fontSize: 14, marginTop: 8, textAlign: 'center' }}>
              Oynatıcıdaki ❤️ butonuna basarak şarkı ekle
            </Text>
          </View>
        ) : (
          <FlatList
            data={likedTracks}
            keyExtractor={(item) => `liked-${item.id}`}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            renderItem={({ item }) => {
              const isActive = currentTrack?.id === item.id;
              return (
                <TouchableOpacity
                  style={[styles.likedItem, isActive && styles.likedItemActive]}
                  onPress={() => handlePlay(item)}
                  onLongPress={() => audio.showActionMenu(item)}
                  activeOpacity={0.7}
                >
                  <Image source={{ uri: item.artwork }} style={styles.likedItemArt} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.likedItemTitle, isActive && { color: '#1DB954' }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {audio.cachedTracks?.[item.id] && (
                        <Ionicons name="arrow-down-circle" size={13} color="#1DB954" style={{ marginRight: 4 }} />
                      )}
                      <Text style={styles.likedItemArtist} numberOfLines={1}>{item.artist}</Text>
                    </View>
                  </View>
                  {isActive
                    ? <Visualizer isPlaying={isPlaying} barCount={4} height={20} color="#1DB954" />
                    : <Ionicons name="heart-sharp" size={18} color="#1DB954" />
                  }
                </TouchableOpacity>
              );
            }}
          />
        )}
      </LinearGradient>
    </Modal>
  );
}

// ── Ana ekran ─────────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation, audio }) {
  const { playHistory, playTrack, openPlayer, likedTracks, currentTrack, isPlaying } = audio;

  const [likedModalOpen, setLikedModalOpen] = useState(false);
  const [activeTag, setActiveTag] = useState('Müzik');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef(null);

  React.useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
  }, []);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Günaydın';
    if (h < 18) return 'İyi günler';
    return 'İyi akşamlar';
  };

  const handleSelectTrack = (track) => { playTrack(track); openPlayer(); };

  const GRID_ITEMS = [
    { id: '1', title: 'Beğenilen Şarkılar', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=300', onPress: () => setLikedModalOpen(true), badge: likedTracks.length },
    { id: '2', title: 'Türkçe & Global Hits', cover: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=300', onPress: () => navigation.navigate('PlaylistDetail') },
    { id: '3', title: 'Son Çalınan', cover: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=300', onPress: () => { if (playHistory.length > 0) handleSelectTrack(playHistory[0]); } },
    { id: '4', title: "Podcast'ler", cover: 'https://images.unsplash.com/photo-1487180142328-054b783fc471?q=80&w=300', onPress: () => scrollRef.current?.scrollToEnd({ animated: true }) },
    { id: '5', title: 'Daily Mix', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=300', onPress: () => handleSelectTrack(TRACKS[Math.floor(Math.random() * TRACKS.length)]) },
    { id: '6', title: 'Keşfet', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=300', onPress: () => handleSelectTrack(TRACKS[Math.floor(Math.random() * TRACKS.length)]) },
  ];

  const activeHistory = playHistory.length > 0 ? playHistory : TRACKS.slice(0, 6);

  return (
    <SafeAreaView style={styles.container}>
      <Animated.ScrollView
        ref={scrollRef}
        style={{ opacity: fadeAnim }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Üst bar */}
        <View style={styles.topRow}>
          <Text style={styles.greeting}>{getGreeting()}, Berkay</Text>
          <View style={styles.topIcons}>
            <TouchableOpacity style={styles.iconBtn}><Ionicons name="notifications-outline" size={24} color="#fff" /></TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn}><Ionicons name="time-outline" size={24} color="#fff" /></TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn}><Ionicons name="settings-outline" size={24} color="#fff" /></TouchableOpacity>
          </View>
        </View>

        {/* Kategori tagleri */}
        <View style={styles.tagRow}>
          {['Müzik', "Podcast'ler", 'Sanatçılar'].map((tag) => (
            <TouchableOpacity key={tag} style={[styles.tagBtn, activeTag === tag && styles.tagBtnActive]} onPress={() => setActiveTag(tag)}>
              <Text style={[styles.tagText, activeTag === tag && styles.tagTextActive]}>{tag}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 6'lı grid */}
        <View style={styles.grid}>
          {GRID_ITEMS.map((item) => (
            <TouchableOpacity key={item.id} style={styles.gridItem} onPress={item.onPress} activeOpacity={0.75}>
              <Image source={{ uri: item.cover }} style={styles.gridCover} />
              <View style={styles.gridTextWrap}>
                <Text style={styles.gridTitle} numberOfLines={2}>{item.title}</Text>
              </View>
              {item.badge != null && item.badge > 0 && (
                <View style={styles.gridBadge}><Text style={styles.gridBadgeText}>{item.badge}</Text></View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Son çalınanlar */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Son Çalınanlar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {activeHistory.map((item, i) => (
              <TouchableOpacity
                key={`hist-${item.id}-${i}`}
                style={styles.card}
                onPress={() => handleSelectTrack(item)}
                onLongPress={() => audio.showActionMenu(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardImgWrap}>
                  <Image source={{ uri: item.artwork }} style={styles.cardImg} />
                  {currentTrack?.id === item.id && (
                    <View style={styles.cardOverlay}>
                      <Visualizer isPlaying={isPlaying} barCount={4} height={20} />
                    </View>
                  )}
                </View>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.cardArtist} numberOfLines={1}>{item.artist}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Popüler şarkılar */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popüler Şarkılar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {TRACKS.map((item) => (
              <TouchableOpacity
                key={`track-${item.id}`}
                style={styles.card}
                onPress={() => handleSelectTrack(item)}
                onLongPress={() => audio.showActionMenu(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardImgWrap}>
                  <Image source={{ uri: item.artwork }} style={styles.cardImg} />
                  {currentTrack?.id === item.id && (
                    <View style={styles.cardOverlay}>
                      <Visualizer isPlaying={isPlaying} barCount={4} height={20} />
                    </View>
                  )}
                </View>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.cardArtist} numberOfLines={1}>{item.artist}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Podcastler */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Popüler Podcast'ler</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {PODCASTS.map((item) => (
              <TouchableOpacity
                key={`pod-${item.id}`}
                style={styles.card}
                onPress={() => handleSelectTrack(item)}
                onLongPress={() => audio.showActionMenu(item)}
                activeOpacity={0.8}
              >
                <Image source={{ uri: item.artwork }} style={[styles.cardImg, { borderRadius: 14 }]} />
                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.cardArtist} numberOfLines={1}>{item.artist}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Animated.ScrollView>

      <LikedSongsScreen
        visible={likedModalOpen}
        onClose={() => setLikedModalOpen(false)}
        likedTracks={likedTracks}
        playTrack={playTrack}
        openPlayer={openPlayer}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        audio={audio}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#121212' },
  scrollContent:  { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 },

  topRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  greeting:      { color: '#fff', fontSize: 20, fontWeight: '700' },
  topIcons:      { flexDirection: 'row', gap: 14 },
  iconBtn:       { padding: 2 },

  tagRow:        { flexDirection: 'row', gap: 8, marginBottom: 20 },
  tagBtn:        { backgroundColor: '#282828', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20 },
  tagBtnActive:  { backgroundColor: '#1DB954' },
  tagText:       { color: '#fff', fontSize: 12, fontWeight: '600' },
  tagTextActive: { color: '#000' },

  grid:          { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 28 },
  gridItem:      { width: '48.5%', height: 56, backgroundColor: '#282828', borderRadius: 6, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  gridCover:     { width: 56, height: 56, backgroundColor: '#333' },
  gridTextWrap:  { flex: 1, paddingHorizontal: 10 },
  gridTitle:     { color: '#fff', fontSize: 11, fontWeight: '700', lineHeight: 14 },
  gridBadge:     { backgroundColor: '#1DB954', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, marginRight: 8 },
  gridBadgeText: { color: '#000', fontSize: 10, fontWeight: '700' },

  section:      { marginBottom: 28 },
  sectionTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 14 },
  carousel:     { gap: 16, paddingRight: 16 },
  card:         { width: 140 },
  cardImgWrap:  { width: 140, height: 140, borderRadius: 10, overflow: 'hidden', marginBottom: 8 },
  cardImg:      { width: 140, height: 140, backgroundColor: '#282828' },
  cardOverlay:  { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  cardTitle:    { color: '#fff', fontSize: 13, fontWeight: '600', marginBottom: 2 },
  cardArtist:   { color: '#b3b3b3', fontSize: 11 },

  // Liked Songs
  likedCover:       { width: 130, height: 130, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 18, elevation: 10 },
  likedTitle:       { color: '#fff', fontSize: 24, fontWeight: '800', marginBottom: 4 },
  likedSub:         { color: '#b3b3b3', fontSize: 14 },
  shuffleBtn:       { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#1DB954', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 32, alignSelf: 'center', marginBottom: 16, marginTop: 4 },
  shuffleBtnText:   { color: '#000', fontSize: 15, fontWeight: '700' },
  likedItem:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderRadius: 8, paddingHorizontal: 4 },
  likedItemActive:  { backgroundColor: 'rgba(29,185,84,0.1)' },
  likedItemArt:     { width: 50, height: 50, borderRadius: 6, backgroundColor: '#282828' },
  likedItemTitle:   { color: '#fff', fontSize: 15, fontWeight: '600' },
  likedItemArtist:  { color: '#b3b3b3', fontSize: 13, marginTop: 2 },
});
