import React from 'react';
import { StyleSheet, Text, View, Image, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PLAYLIST_INFO, TRACKS } from '../data/songsData';
import SongItem from '../components/SongItem';

export default function PlaylistScreen({ navigation, route, audio }) {
  const { currentTrack, isPlaying, playTrack, togglePlay } = audio;

  const handlePlayPlaylist = () => {
    if (TRACKS.length > 0) {
      if (currentTrack) {
        togglePlay();
      } else {
        playTrack(TRACKS[0]);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Geri Dönüş Üst Barı */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={28} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{PLAYLIST_INFO.title}</Text>
        <View style={{ width: 44 }} />
      </View>

      <FlatList
        data={TRACKS}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SongItem
            item={item}
            isActive={currentTrack?.id === item.id}
            isPlaying={isPlaying}
            isCached={audio.cachedTracks?.[item.id]}
            onPress={() => {
              playTrack(item);
              audio.openPlayer();
            }}
          />
        )}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* Playlist Kapak ve Bilgileri */}
            <View style={styles.playlistDetails}>
              <Image source={{ uri: PLAYLIST_INFO.coverUrl }} style={styles.coverImage} />
              
              <Text style={styles.playlistTitle}>{PLAYLIST_INFO.title}</Text>
              <Text style={styles.playlistDesc}>{PLAYLIST_INFO.description}</Text>
              
              <View style={styles.metaRow}>
                <Ionicons name="musical-notes" size={16} color="#1DB954" style={styles.miniLogo} />
                <Text style={styles.metaText}>Spotify • {PLAYLIST_INFO.followers}</Text>
              </View>
            </View>

            {/* Oynatma Buton Barı */}
            <View style={styles.actionsBar}>
              <View style={styles.actionButtonsLeft}>
                <TouchableOpacity style={styles.actionIconButton}>
                  <Ionicons name="heart-outline" size={26} color="#b3b3b3" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionIconButton}>
                  <Ionicons name="arrow-down-circle-outline" size={26} color="#b3b3b3" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionIconButton}>
                  <Ionicons name="ellipsis-horizontal" size={26} color="#b3b3b3" />
                </TouchableOpacity>
              </View>

              {/* Büyük Yeşil Oynat Butonu */}
              <TouchableOpacity 
                style={styles.playButton} 
                onPress={handlePlayPlaylist}
                activeOpacity={0.8}
              >
                <Ionicons 
                  name={isPlaying && currentTrack ? "pause-sharp" : "play-sharp"} 
                  size={28} 
                  color="#000000" 
                  style={isPlaying && currentTrack ? null : styles.playIconOffset}
                />
              </TouchableOpacity>
            </View>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    height: 50,
    backgroundColor: '#121212',
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: 80, // MiniPlayer için pay bırakıyoruz
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  playlistDetails: {
    alignItems: 'flex-start',
    marginTop: 10,
  },
  coverImage: {
    width: 160,
    height: 160,
    borderRadius: 8,
    alignSelf: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
    marginBottom: 20,
  },
  playlistTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  playlistDesc: {
    color: '#b3b3b3',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  miniLogo: {
    marginRight: 6,
  },
  metaText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    height: 60,
  },
  actionButtonsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  actionIconButton: {
    padding: 4,
  },
  playButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1DB954',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  playIconOffset: {
    marginLeft: 3,
  },
});
