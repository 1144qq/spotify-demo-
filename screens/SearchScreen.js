import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, TextInput,
  FlatList, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { TRACKS } from '../data/songsData';
import SongItem from '../components/SongItem';

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

// Kategori filtreleri
const GENRES = ['Hepsi', 'Pop', 'Trap', 'Hip-Hop', 'R&B', 'Rock', 'Electronic'];

export default function SearchScreen({ audio }) {
  const { currentTrack, isPlaying, playTrack, openPlayer } = audio;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(TRACKS);
  const [loading, setLoading] = useState(false);
  const [activeGenre, setActiveGenre] = useState('Hepsi');
  const debounceRef = useRef(null);

  const handleSearch = (text) => {
    setQuery(text);
    clearTimeout(debounceRef.current);

    if (!text.trim()) {
      setResults(TRACKS);
      setLoading(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        // iTunes API: gerçek şarkı meta verisi + kapak
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(text)}&limit=30&media=music`,
          { headers: { 'User-Agent': BROWSER_UA } }
        );
        const data = await res.json();
        if (data.results?.length) {
          const formatted = data.results.map((item) => ({
            id:       String(item.trackId || Math.random()),
            title:    item.trackName    || 'Bilinmeyen Şarkı',
            artist:   item.artistName   || 'Bilinmeyen Sanatçı',
            // url = iTunes 30s preview (SoundCloud yüklenince üzerine yazılır)
            url:      item.previewUrl   || '',
            artwork:  item.artworkUrl100
              ? item.artworkUrl100.replace('100x100bb', '600x600bb')
              : 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
            duration: item.trackTimeMillis || 210000,
            isPodcast: false,
            lyrics:   [],
          }));
          setResults(formatted);
        }
      } catch (err) {
        console.log('[Search] iTunes error:', err.message);
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  const handleSelect = (item) => {
    playTrack(item);
    openPlayer();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Başlık */}
      <View style={styles.header}>
        <Text style={styles.title}>Ara</Text>

        {/* Arama çubuğu */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#535353" />
          <TextInput
            style={styles.searchInput}
            placeholder="Sanatçı, şarkı veya albüm..."
            placeholderTextColor="#535353"
            value={query}
            onChangeText={handleSearch}
            returnKeyType="search"
          />
          {loading ? (
            <ActivityIndicator size="small" color="#1DB954" />
          ) : query ? (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Ionicons name="close-circle" size={20} color="#535353" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Tür filtreleri */}
        {!query && (
          <FlatList
            horizontal
            data={GENRES}
            keyExtractor={(g) => g}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.genreList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.genreChip, activeGenre === item && styles.genreChipActive]}
                onPress={() => setActiveGenre(item)}
              >
                <Text style={[styles.genreText, activeGenre === item && styles.genreTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            )}
          />
        )}
      </View>

      {/* Sonuçlar */}
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SongItem
            item={item}
            isActive={currentTrack?.id === item.id}
            isPlaying={isPlaying}
            isCached={audio.cachedTracks?.[item.id]}
            onPress={() => handleSelect(item)}
            onLongPress={() => audio.showActionMenu(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          query ? (
            <Text style={styles.resultCount}>
              {results.length} sonuç — "{query}"
            </Text>
          ) : (
            <Text style={styles.resultCount}>Popüler Şarkılar</Text>
          )
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={52} color="#535353" />
              <Text style={styles.emptyTitle}>Sonuç bulunamadı</Text>
              <Text style={styles.emptyText}>"{query}" için başka bir şey deneyin</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#121212' },
  header:           { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  title:            { color: '#fff', fontSize: 28, fontWeight: '700', marginBottom: 14 },
  searchBar:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12, height: 46, gap: 10, marginBottom: 12 },
  searchInput:      { flex: 1, color: '#000', fontSize: 15, fontWeight: '500' },
  genreList:        { paddingBottom: 8, gap: 8 },
  genreChip:        { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#282828', borderWidth: 1, borderColor: '#404040' },
  genreChipActive:  { backgroundColor: '#1DB954', borderColor: '#1DB954' },
  genreText:        { color: '#b3b3b3', fontSize: 13, fontWeight: '600' },
  genreTextActive:  { color: '#000' },
  listContent:      { paddingBottom: 110 },
  resultCount:      { color: '#b3b3b3', fontSize: 13, paddingHorizontal: 16, paddingVertical: 8 },
  empty:            { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle:       { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 16 },
  emptyText:        { color: '#b3b3b3', fontSize: 14, marginTop: 6, textAlign: 'center' },
});
