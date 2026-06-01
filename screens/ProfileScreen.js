import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, Image, FlatList,
  TouchableOpacity, ScrollView, Animated, Modal,
  TextInput, Alert, Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Visualizer from '../components/Visualizer';
import {
  getTopTracks, getTopArtists, getTotalListenTime,
  createPlaylist, deletePlaylist, getPlaylists,
  addTrackToPlaylist, removeTrackFromPlaylist,
} from '../services/db';

const fmt = (ms) => {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h} sa ${m} dk`;
  return `${m} dk`;
};

// ── Playlist Detay Modal ──────────────────────────────────────────────────────
function PlaylistDetailModal({ playlist, visible, onClose, playTrack, openPlayer, onDeleteTrack, audio }) {
  if (!playlist) return null;
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={['#1a2a1a', '#121212']} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <TouchableOpacity onPress={onClose} style={{ marginRight: 12 }}>
              <Ionicons name="chevron-back" size={30} color="#fff" />
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', flex: 1 }} numberOfLines={1}>
              {playlist.name}
            </Text>
          </View>

          {/* Kapak */}
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
            {playlist.cover
              ? <Image source={{ uri: playlist.cover }} style={styles.plCover} />
              : <LinearGradient colors={['#1DB954', '#0a7a35']} style={[styles.plCover, { justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons name="musical-notes" size={52} color="#fff" />
                </LinearGradient>
            }
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 14 }}>{playlist.name}</Text>
            <Text style={{ color: '#b3b3b3', fontSize: 14, marginTop: 4 }}>{playlist.tracks?.length || 0} şarkı</Text>
          </View>

          <FlatList
            data={playlist.tracks || []}
            keyExtractor={(item) => `plt-${item.id}`}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingTop: 40 }}>
                <Ionicons name="musical-note-outline" size={48} color="#535353" />
                <Text style={{ color: '#b3b3b3', marginTop: 12 }}>Henüz şarkı eklenmedi</Text>
              </View>
            }
            renderItem={({ item }) => {
              const trackObj = { id: item.track_id, title: item.title, artist: item.artist, url: item.url, artwork: item.artwork, duration: item.duration };
              return (
                <TouchableOpacity
                  style={styles.plTrackRow}
                  onPress={() => { playTrack(trackObj); openPlayer(); }}
                  onLongPress={() => audio.showActionMenu(trackObj)}
                  activeOpacity={0.7}
                >
                  <Image source={{ uri: item.artwork }} style={styles.plTrackArt} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }} numberOfLines={1}>{item.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {audio.cachedTracks?.[item.track_id] && (
                        <Ionicons name="arrow-down-circle" size={13} color="#1DB954" style={{ marginRight: 4 }} />
                      )}
                      <Text style={{ color: '#b3b3b3', fontSize: 12 }} numberOfLines={1}>{item.artist}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => onDeleteTrack(item.track_id)} style={{ padding: 8 }}>
                    <Ionicons name="remove-circle-outline" size={22} color="#e74c3c" />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

// ── Ana Profile Ekranı ────────────────────────────────────────────────────────
export default function ProfileScreen({ audio }) {
  const { playTrack, playHistory, likedTracks, openPlayer, currentTrack, isPlaying } = audio;

  const [activeTab, setActiveTab]       = useState('library'); // 'library' | 'stats' | 'playlists'
  const [topTracks, setTopTracks]       = useState([]);
  const [topArtists, setTopArtists]     = useState([]);
  const [totalTime, setTotalTime]       = useState(0);
  const [playlists, setPlaylists]       = useState([]);
  const [newPlName, setNewPlName]       = useState('');
  const [showNewPl, setShowNewPl]       = useState(false);
  const [selectedPl, setSelectedPl]     = useState(null);
  const [plDetailVisible, setPlDetailVisible] = useState(false);
  const [wrappedVisible, setWrappedVisible]   = useState(false);
  const [wrappedSlide, setWrappedSlide]       = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadStats();
    loadPlaylists();
  }, []);

  const loadStats = async () => {
    const [tracks, artists, time] = await Promise.all([
      getTopTracks(5), getTopArtists(5), getTotalListenTime(),
    ]);
    setTopTracks(tracks);
    setTopArtists(artists);
    setTotalTime(time);
  };

  const loadPlaylists = async () => {
    setPlaylists(await getPlaylists());
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    Animated.spring(slideAnim, { toValue: tab === 'library' ? 0 : tab === 'stats' ? 1 : 2, useNativeDriver: false, bounciness: 0 }).start();
  };

  const handleCreatePlaylist = async () => {
    if (!newPlName.trim()) return;
    await createPlaylist(newPlName.trim());
    setNewPlName('');
    setShowNewPl(false);
    loadPlaylists();
  };

  const handleDeletePlaylist = (id, name) => {
    Alert.alert('Playlist Sil', `"${name}" listesini silmek istiyor musun?`, [
      { text: 'İptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => { await deletePlaylist(id); loadPlaylists(); } },
    ]);
  };

  const handleShare = async (track) => {
    try {
      await Share.share({
        message: `🎵 ${track.title} - ${track.artist} şarkısını duymuş muydun?\n\nSpotify Klonu uygulamasından paylaşıldı 🎧`,
        title: track.title,
      });
    } catch (_) {}
  };

  const TABS = [
    { key: 'library',   label: 'Kitaplık',    icon: 'library-outline'    },
    { key: 'stats',     label: 'İstatistik',  icon: 'bar-chart-outline'  },
    { key: 'playlists', label: 'Listelerim',  icon: 'list-outline'       },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* ── HEADER ── */}
      <View style={styles.header}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={{ fontSize: 28 }}>👨‍💻</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.profileName}>Berkay</Text>
            <Text style={styles.profileSub}>Premium Üye</Text>
          </View>
          <TouchableOpacity onPress={() => currentTrack && handleShare(currentTrack)} style={styles.shareBtn}>
            <Ionicons name="share-social-outline" size={22} color="#1DB954" />
          </TouchableOpacity>
        </View>

        {/* Hızlı istatistikler */}
        <View style={styles.quickStats}>
          {[
            { val: likedTracks.length, label: 'Beğenilen' },
            { val: playHistory.length, label: 'Dinlenen'  },
            { val: playlists.length,   label: 'Playlist'  },
          ].map(({ val, label }) => (
            <View key={label} style={styles.statBox}>
              <Text style={styles.statNum}>{val}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>

        {/* Şu an çalınan mini */}
        {currentTrack && (
          <View style={styles.nowPlayingBar}>
            <Image source={{ uri: currentTrack.artwork }} style={styles.nowPlayingArt} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.nowPlayingTitle} numberOfLines={1}>{currentTrack.title}</Text>
              <Text style={styles.nowPlayingArtist} numberOfLines={1}>{currentTrack.artist}</Text>
            </View>
            {isPlaying && <Visualizer isPlaying barCount={4} height={18} color="#1DB954" />}
          </View>
        )}

        {/* Sekme butonları */}
        <View style={styles.tabRow}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
              onPress={() => switchTab(tab.key)}
            >
              <Ionicons name={tab.icon} size={14} color={activeTab === tab.key ? '#000' : '#b3b3b3'} />
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── KİTAPLIK SEKMESİ ── */}
      {activeTab === 'library' && (
        <FlatList
          data={likedTracks}
          keyExtractor={(item) => `lib-${item.id}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <Text style={styles.sectionTitle}>
              ❤️ Beğenilen Şarkılar ({likedTracks.length})
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="heart-dislike-outline" size={48} color="#535353" />
              <Text style={styles.emptyText}>Henüz beğenilen şarkı yok</Text>
              <Text style={styles.emptySub}>Oynatıcıdaki ❤️ butonuna bas</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.trackRow}
              onPress={() => { playTrack(item); openPlayer(); }}
              onLongPress={() => audio.showActionMenu(item)}
              activeOpacity={0.7}
            >
              <Image source={{ uri: item.artwork }} style={styles.trackArt} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.trackTitle, currentTrack?.id === item.id && { color: '#1DB954' }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {audio.cachedTracks?.[item.id] && (
                    <Ionicons name="arrow-down-circle" size={13} color="#1DB954" style={{ marginRight: 4 }} />
                  )}
                  <Text style={styles.trackArtist} numberOfLines={1}>{item.artist}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleShare(item)} style={{ padding: 8 }}>
                <Ionicons name="share-social-outline" size={18} color="#b3b3b3" />
              </TouchableOpacity>
              <Ionicons name="heart-sharp" size={18} color="#1DB954" style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          )}
        />
      )}

      {/* ── İSTATİSTİK SEKMESİ ── */}
      {activeTab === 'stats' && (
        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {/* Spotify Wrapped Card */}
          <TouchableOpacity
            style={styles.wrappedCTA}
            onPress={() => { setWrappedSlide(0); setWrappedVisible(true); }}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#8e2de2', '#4a00e0']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.wrappedGradient}
            >
              <View style={styles.wrappedCTABody}>
                <Text style={styles.wrappedCTAEmoji}>🎬</Text>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.wrappedCTATitle}>Spotify Özetin Hazır!</Text>
                  <Text style={styles.wrappedCTASub}>2026 dinleme serüvenini keşfet</Text>
                </View>
                <Ionicons name="chevron-forward-circle" size={28} color="#fff" />
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Toplam dinleme */}
          <LinearGradient colors={['#1DB954', '#0a7a35']} style={styles.totalTimeCard}>
            <Ionicons name="time-outline" size={28} color="#fff" />
            <Text style={styles.totalTimeLabel}>Toplam Dinleme Süresi</Text>
            <Text style={styles.totalTimeValue}>{fmt(totalTime) || '0 dk'}</Text>
          </LinearGradient>

          {/* En çok dinlenen şarkılar */}
          <Text style={styles.sectionTitle}>🔥 En Çok Dinlenenler</Text>
          {topTracks.length === 0
            ? <Text style={styles.emptySub}>Henüz yeterli veri yok, müzik dinle!</Text>
            : topTracks.map((t, i) => (
              <View key={t.track_id} style={styles.statRow}>
                <Text style={styles.statRank}>#{i + 1}</Text>
                {t.artwork
                  ? <Image source={{ uri: t.artwork }} style={styles.statArt} />
                  : <View style={[styles.statArt, { backgroundColor: '#282828', justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="musical-note" size={20} color="#535353" />
                    </View>
                }
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.trackTitle} numberOfLines={1}>{t.title}</Text>
                  <Text style={styles.trackArtist} numberOfLines={1}>{t.artist}</Text>
                </View>
                <View style={styles.playCountBadge}>
                  <Text style={styles.playCountText}>{t.play_count}x</Text>
                </View>
              </View>
            ))
          }

          {/* En çok dinlenen sanatçılar */}
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>🎤 En Sevilen Sanatçılar</Text>
          {topArtists.length === 0
            ? <Text style={styles.emptySub}>Henüz yeterli veri yok</Text>
            : topArtists.map((a, i) => (
              <View key={a.artist} style={styles.statRow}>
                <Text style={styles.statRank}>#{i + 1}</Text>
                <View style={[styles.statArt, { backgroundColor: '#282828', justifyContent: 'center', alignItems: 'center', borderRadius: 22 }]}>
                  <Text style={{ fontSize: 20 }}>🎤</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.trackTitle} numberOfLines={1}>{a.artist}</Text>
                  <Text style={styles.trackArtist}>{a.total_plays} çalma</Text>
                </View>
              </View>
            ))
          }
        </ScrollView>
      )}

      {/* ── PLAYLİST SEKMESİ ── */}
      {activeTab === 'playlists' && (
        <View style={{ flex: 1 }}>
          {/* Yeni playlist oluştur */}
          {showNewPl ? (
            <View style={styles.newPlRow}>
              <TextInput
                style={styles.newPlInput}
                placeholder="Playlist adı..."
                placeholderTextColor="#535353"
                value={newPlName}
                onChangeText={setNewPlName}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleCreatePlaylist}
              />
              <TouchableOpacity style={styles.newPlConfirm} onPress={handleCreatePlaylist}>
                <Ionicons name="checkmark" size={22} color="#000" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowNewPl(false)} style={{ padding: 8 }}>
                <Ionicons name="close" size={22} color="#b3b3b3" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.newPlBtn} onPress={() => setShowNewPl(true)}>
              <Ionicons name="add-circle" size={22} color="#1DB954" />
              <Text style={styles.newPlBtnText}>Yeni Playlist Oluştur</Text>
            </TouchableOpacity>
          )}

          <FlatList
            data={playlists}
            keyExtractor={(item) => `pl-${item.id}`}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="list-outline" size={48} color="#535353" />
                <Text style={styles.emptyText}>Henüz playlist yok</Text>
                <Text style={styles.emptySub}>Yukarıdaki butona basarak oluştur</Text>
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.plRow}
                onPress={() => { setSelectedPl(item); setPlDetailVisible(true); }}
                activeOpacity={0.75}
              >
                {item.cover
                  ? <Image source={{ uri: item.cover }} style={styles.plArt} />
                  : <LinearGradient colors={['#1DB954', '#0a7a35']} style={[styles.plArt, { justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="musical-notes" size={22} color="#fff" />
                    </LinearGradient>
                }
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.trackTitle} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.trackArtist}>{item.tracks?.length || 0} şarkı</Text>
                </View>
                <TouchableOpacity onPress={() => handleDeletePlaylist(item.id, item.name)} style={{ padding: 8 }}>
                  <Ionicons name="trash-outline" size={20} color="#535353" />
                </TouchableOpacity>
                <Ionicons name="chevron-forward" size={18} color="#535353" />
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* Playlist detay modal */}
      <PlaylistDetailModal
        playlist={selectedPl}
        visible={plDetailVisible}
        onClose={() => { setPlDetailVisible(false); setSelectedPl(null); loadPlaylists(); }}
        playTrack={playTrack}
        openPlayer={openPlayer}
        audio={audio}
        onDeleteTrack={async (trackId) => {
          if (selectedPl) {
            await removeTrackFromPlaylist(selectedPl.id, trackId);
            const updated = await getPlaylists();
            setPlaylists(updated);
            setSelectedPl(updated.find(p => p.id === selectedPl.id) || null);
          }
        }}
      />

      {/* ── SPOTIFY WRAPPED (ÖZET) MODAL ── */}
      <Modal visible={wrappedVisible} animationType="slide" transparent={false} onRequestClose={() => setWrappedVisible(false)}>
        <LinearGradient
          colors={
            wrappedSlide === 0 ? ['#fc4a1a', '#f7b733'] :
            wrappedSlide === 1 ? ['#833ab4', '#fd1d1d', '#fcb045'] :
            ['#00c6ff', '#0072ff']
          }
          style={{ flex: 1, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 40 }}
        >
          {/* Üst İlerleme Çubukları */}
          <View style={styles.wrappedIndicatorWrap}>
            {[0, 1, 2].map((s) => (
              <View
                key={'ind-' + s}
                style={[
                  styles.wrappedIndicatorBar,
                  s === wrappedSlide && styles.wrappedIndicatorBarActive,
                  s < wrappedSlide && { backgroundColor: '#fff' }
                ]}
              />
            ))}
          </View>

          {/* Kapat Butonu */}
          <TouchableOpacity style={styles.wrappedCloseBtn} onPress={() => setWrappedVisible(false)}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>

          {/* Slayt İçerikleri */}
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            {wrappedSlide === 0 && (
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.wrappedTextHero}>🎸</Text>
                <Text style={styles.wrappedTextTitle}>2026'da Müzikle Dolup Taştın!</Text>
                <Text style={styles.wrappedTextHighlight}>{fmt(totalTime) || '0 dk'}</Text>
                <Text style={styles.wrappedTextSub}>
                  Kulakların adeta bayram etti! Toplam bu kadar süre boyunca ritme ayak uydurdun. Müziksiz bir anın bile geçmedi!
                </Text>
              </View>
            )}

            {wrappedSlide === 1 && (
              <View style={{ alignItems: 'center', width: '100%' }}>
                <Text style={styles.wrappedTextTitle}>Bu Sene Dilinden Hiç Düşmedi:</Text>
                {topTracks.length > 0 ? (
                  <View style={{ alignItems: 'center', marginTop: 32 }}>
                    <Image source={{ uri: topTracks[0].artwork }} style={styles.wrappedArt} />
                    <Text style={styles.wrappedSongTitle} numberOfLines={1}>{topTracks[0].title}</Text>
                    <Text style={styles.wrappedSongArtist} numberOfLines={1}>{topTracks[0].artist}</Text>
                    <Text style={styles.wrappedPlayCount}>Tam {topTracks[0].play_count} kez dinledin!</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center', marginTop: 30 }}>
                    <Ionicons name="musical-notes-outline" size={80} color="#fff" />
                    <Text style={[styles.wrappedTextSub, { color: '#fff' }]}>Henüz favori şarkın belirlenmedi.</Text>
                  </View>
                )}
              </View>
            )}

            {wrappedSlide === 2 && (
              <View style={{ alignItems: 'center', width: '100%' }}>
                <Text style={styles.wrappedTextTitle}>Kalbinin Ritmini En Çok O Belirledi:</Text>
                {topArtists.length > 0 ? (
                  <View style={{ alignItems: 'center', marginTop: 32 }}>
                    <View style={styles.wrappedArtistAvatar}>
                      <Text style={{ fontSize: 60 }}>🎤</Text>
                    </View>
                    <Text style={styles.wrappedArtistName}>{topArtists[0].artist}</Text>
                    <Text style={styles.wrappedPlayCount}>Toplam {topArtists[0].total_plays} kez onun sesini duydun.</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center', marginTop: 30 }}>
                    <Ionicons name="person-outline" size={80} color="#fff" />
                    <Text style={[styles.wrappedTextSub, { color: '#fff' }]}>Henüz favori sanatçın belirlenmedi.</Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Alt Kontroller */}
          <View style={styles.wrappedFooterRow}>
            {wrappedSlide > 0 ? (
              <TouchableOpacity style={styles.wrappedNavBtn} onPress={() => setWrappedSlide(s => s - 1)}>
                <Ionicons name="chevron-back" size={20} color="#fff" />
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', marginLeft: 4 }}>Geri</Text>
              </TouchableOpacity>
            ) : (
              <View style={{ width: 80 }} />
            )}

            <TouchableOpacity
              style={styles.wrappedShareBtn}
              onPress={() => {
                const favSong = topTracks[0] ? `"${topTracks[0].title}" - ${topTracks[0].artist}` : 'Henüz yok';
                const favArtist = topArtists[0] ? topArtists[0].artist : 'Henüz yok';
                Share.share({
                  message: `🎬 2026 Spotify Klonu Özetim!\n\n🎧 Toplam Dinleme: ${fmt(totalTime)}\n🔥 En Çok Çalınan: ${favSong}\n🎤 En Çok Dinlenen Sanatçı: ${favArtist}\n\nSen de kendi özetini keşfet! 🎧✨`,
                });
              }}
            >
              <Ionicons name="share-social" size={20} color="#000" />
              <Text style={{ color: '#000', fontSize: 13, fontWeight: '800', marginLeft: 6 }}>Paylaş</Text>
            </TouchableOpacity>

            {wrappedSlide < 2 ? (
              <TouchableOpacity style={styles.wrappedNavBtn} onPress={() => setWrappedSlide(s => s + 1)}>
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', marginRight: 4 }}>İleri</Text>
                <Ionicons name="chevron-forward" size={20} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.wrappedNavBtn, { backgroundColor: '#fff' }]} onPress={() => setWrappedVisible(false)}>
                <Text style={{ color: '#000', fontSize: 13, fontWeight: '700' }}>Kapat</Text>
              </TouchableOpacity>
            )}
          </View>
        </LinearGradient>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#121212' },
  header:           { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },

  profileRow:       { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatar:           { width: 54, height: 54, borderRadius: 27, backgroundColor: '#1DB954', justifyContent: 'center', alignItems: 'center' },
  profileName:      { color: '#fff', fontSize: 20, fontWeight: '700' },
  profileSub:       { color: '#1DB954', fontSize: 12, fontWeight: '600', marginTop: 2 },
  shareBtn:         { padding: 8, backgroundColor: 'rgba(29,185,84,0.15)', borderRadius: 20 },

  quickStats:       { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#1a1a1a', borderRadius: 14, paddingVertical: 14, marginBottom: 14 },
  statBox:          { alignItems: 'center' },
  statNum:          { color: '#fff', fontSize: 20, fontWeight: '700' },
  statLabel:        { color: '#b3b3b3', fontSize: 11, marginTop: 2 },

  nowPlayingBar:    { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a1a', borderRadius: 12, padding: 10, marginBottom: 14, borderWidth: 1, borderColor: '#1DB95440' },
  nowPlayingArt:    { width: 42, height: 42, borderRadius: 6, backgroundColor: '#282828' },
  nowPlayingTitle:  { color: '#fff', fontSize: 13, fontWeight: '600' },
  nowPlayingArtist: { color: '#b3b3b3', fontSize: 11, marginTop: 1 },

  tabRow:           { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tabBtn:           { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: '#282828', paddingVertical: 8, borderRadius: 20 },
  tabBtnActive:     { backgroundColor: '#1DB954' },
  tabText:          { color: '#b3b3b3', fontSize: 12, fontWeight: '600' },
  tabTextActive:    { color: '#000' },

  listContent:      { paddingHorizontal: 16, paddingBottom: 110 },
  sectionTitle:     { color: '#fff', fontSize: 17, fontWeight: '700', marginBottom: 12, marginTop: 8 },

  trackRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#1e1e1e' },
  trackArt:         { width: 48, height: 48, borderRadius: 6, backgroundColor: '#282828' },
  trackTitle:       { color: '#fff', fontSize: 14, fontWeight: '600' },
  trackArtist:      { color: '#b3b3b3', fontSize: 12, marginTop: 2 },

  empty:            { alignItems: 'center', paddingTop: 60 },
  emptyText:        { color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 14 },
  emptySub:         { color: '#b3b3b3', fontSize: 13, marginTop: 6, textAlign: 'center' },

  // Stats
  totalTimeCard:    { borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 24, gap: 6 },
  totalTimeLabel:   { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '600' },
  totalTimeValue:   { color: '#fff', fontSize: 32, fontWeight: '800' },
  statRow:          { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#1e1e1e' },
  statRank:         { color: '#1DB954', fontSize: 16, fontWeight: '800', width: 30 },
  statArt:          { width: 44, height: 44, borderRadius: 6, backgroundColor: '#282828' },
  playCountBadge:   { backgroundColor: '#1DB95420', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  playCountText:    { color: '#1DB954', fontSize: 12, fontWeight: '700' },

  // Playlist
  newPlBtn:         { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginVertical: 12, backgroundColor: '#1a1a1a', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1DB95440' },
  newPlBtnText:     { color: '#1DB954', fontSize: 15, fontWeight: '700' },
  newPlRow:         { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 12, gap: 8 },
  newPlInput:       { flex: 1, backgroundColor: '#282828', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, color: '#fff', fontSize: 15 },
  newPlConfirm:     { backgroundColor: '#1DB954', borderRadius: 10, padding: 10 },
  plRow:            { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#1e1e1e' },
  plArt:            { width: 52, height: 52, borderRadius: 8, backgroundColor: '#282828' },

  // Playlist detail
  plCover:          { width: 140, height: 140, borderRadius: 10, backgroundColor: '#282828' },
  plTrackRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#1e1e1e' },
  plTrackArt:       { width: 46, height: 46, borderRadius: 6, backgroundColor: '#282828' },

  // Wrapped Styles
  wrappedCTA: {
    marginVertical: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#8e2de2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  wrappedGradient: {
    padding: 16,
  },
  wrappedCTABody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrappedCTAEmoji: {
    fontSize: 34,
  },
  wrappedCTATitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  wrappedCTASub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },

  // Wrapped Modal inside styles
  wrappedIndicatorWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
    gap: 6,
  },
  wrappedIndicatorBar: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
  },
  wrappedIndicatorBarActive: {
    backgroundColor: '#fff',
  },
  wrappedCloseBtn: {
    alignSelf: 'flex-end',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    marginBottom: 20,
  },
  wrappedTextHero: {
    fontSize: 72,
    marginBottom: 16,
  },
  wrappedTextTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 34,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  wrappedTextHighlight: {
    color: '#fff',
    fontSize: 48,
    fontWeight: '900',
    marginVertical: 24,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
  wrappedTextSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 12,
  },

  // Slide 1 - Most Played Song
  wrappedArt: {
    width: 200,
    height: 200,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  wrappedSongTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  wrappedSongArtist: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center',
  },
  wrappedPlayCount: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 20,
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
  },

  // Slide 2 - Top Artist
  wrappedArtistAvatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  wrappedArtistName: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
  },

  // Modal Footer
  wrappedFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginTop: 'auto',
  },
  wrappedNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
  },
  wrappedShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
});
