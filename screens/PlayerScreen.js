import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, Image, TouchableOpacity,
  ScrollView, Animated, Dimensions, PanResponder,
  Modal, FlatList, Platform, Share, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import PlayerControls from '../components/PlayerControls';
import Visualizer from '../components/Visualizer';
import { TRACKS } from '../data/songsData';
import { getPlaylists, addTrackToPlaylist } from '../services/db';

const { width: W, height: H } = Dimensions.get('window');

const fmt = (ms) => {
  const s = Math.floor((ms || 0) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Renk paleti — her şarkı ID'sine göre belirlenmiş
const COLOR_PALETTE = [
  ['#1a0a2e', '#0d1b4b'],
  ['#1a2a0a', '#0b3320'],
  ['#2a0a0a', '#4b1010'],
  ['#2a1a0a', '#4b2a00'],
  ['#0a1a2a', '#003366'],
  ['#1a0a1a', '#3d0a3d'],
  ['#0a2a2a', '#004444'],
  ['#2a2a0a', '#444400'],
];
const getTrackColors = (id) => {
  if (!id) return COLOR_PALETTE[0];
  const idx = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % COLOR_PALETTE.length;
  return COLOR_PALETTE[idx];
};

const SLEEP_OPTIONS = [
  { label: 'Kapalı', value: 0 },
  { label: '5 dk',   value: 5  },
  { label: '15 dk',  value: 15 },
  { label: '30 dk',  value: 30 },
  { label: '45 dk',  value: 45 },
  { label: '60 dk',  value: 60 },
];

export default function PlayerScreen({ navigation, audio }) {
  const insets = useSafeAreaInsets();
  const {
    currentTrack, isPlaying, progress, loadingTrack,
    togglePlay, playNext, playPrev, seek,
    shuffleActive, repeatActive, toggleShuffle, toggleRepeat, playTrack,
    playbackRate, setPlaybackRate,
    crossfade, setCrossfade,
    eqPreset, setEqPreset,
    radioActive, setRadioActive,
    sleepTimer, startSleepTimer,
  } = audio;

  const [viewMode, setViewMode]         = useState('player');
  const [isSliding, setIsSliding]       = useState(false);
  const [sliderVal, setSliderVal]       = useState(0);
  const [sleepModal, setSleepModal]     = useState(false);
  const [playlists, setPlaylists]       = useState([]);
  const [plModal, setPlModal]           = useState(false);
  const [trackColors, setTrackColors]   = useState(COLOR_PALETTE[0]);
  
  // ── EQ & Ambient Özellikleri ──
  const [eqModal, setEqModal]           = useState(false);
  const [eqBands, setEqBands]           = useState([0, 0, 0, 0, 0]); // 60Hz, 230Hz, 910Hz, 4kHz, 14kHz
  
  const sleepRef    = useRef(null);
  const lyricsRef   = useRef(null);
  const trackIdRef  = useRef(null);

  // Ambient Animasyon Değerleri
  const amb1X = useRef(new Animated.Value(0)).current;
  const amb1Y = useRef(new Animated.Value(0)).current;
  const amb2X = useRef(new Animated.Value(0)).current;
  const amb2Y = useRef(new Animated.Value(0)).current;
  const amb3Scale = useRef(new Animated.Value(1)).current;

  // ── Animasyonlar ──────────────────────────────────────────────────────────
  const translateY  = useRef(new Animated.Value(0)).current;
  const bgOpacity   = useRef(new Animated.Value(1)).current;
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const glowAnim    = useRef(new Animated.Value(0)).current;
  const lyricsAnim  = useRef(new Animated.Value(1)).current;
  const spinAnim    = useRef(new Animated.Value(0)).current;

  // Ambient Drift Döngüsü
  useEffect(() => {
    if (viewMode === 'ambient' && isPlaying) {
      const createDrift = (animX, animY, limitX, limitY, dur) => {
        return Animated.loop(
          Animated.sequence([
            Animated.parallel([
              Animated.timing(animX, { toValue: (Math.random() - 0.5) * limitX, duration: dur, useNativeDriver: true }),
              Animated.timing(animY, { toValue: (Math.random() - 0.5) * limitY, duration: dur, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.timing(animX, { toValue: (Math.random() - 0.5) * limitX, duration: dur, useNativeDriver: true }),
              Animated.timing(animY, { toValue: (Math.random() - 0.5) * limitY, duration: dur, useNativeDriver: true }),
            ]),
          ])
        );
      };

      const loop1 = createDrift(amb1X, amb1Y, W * 0.6, H * 0.4, 8000);
      const loop2 = createDrift(amb2X, amb2Y, W * 0.5, H * 0.5, 11000);
      const loop3 = Animated.loop(
        Animated.sequence([
          Animated.timing(amb3Scale, { toValue: 1.35, duration: 4500, useNativeDriver: true }),
          Animated.timing(amb3Scale, { toValue: 0.75, duration: 4500, useNativeDriver: true }),
        ])
      );

      loop1.start();
      loop2.start();
      loop3.start();

      return () => {
        loop1.stop();
        loop2.stop();
        loop3.stop();
      };
    }
  }, [viewMode, isPlaying]);

  // ── Swipe down to dismiss (sadece player ve queue view'da) ───────────────
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        viewMode === 'player' || viewMode === 'queue'
          ? g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx)
          : false,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) {
          translateY.setValue(g.dy);
          bgOpacity.setValue(Math.max(0.3, 1 - g.dy / H));
        }
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 130 || g.vy > 1.2) {
          Animated.parallel([
            Animated.timing(translateY, { toValue: H, duration: 280, useNativeDriver: true }),
            Animated.timing(bgOpacity,  { toValue: 0, duration: 280, useNativeDriver: true }),
          ]).start(() => navigation.goBack());
        } else {
          Animated.parallel([
            Animated.spring(translateY, { toValue: 0, useNativeDriver: true, bounciness: 4 }),
            Animated.timing(bgOpacity,  { toValue: 1, duration: 200, useNativeDriver: true }),
          ]).start();
        }
      },
    })
  ).current;

  // ── Albüm değişince renk + animasyon resetle ─────────────────────────────
  useEffect(() => {
    if (!currentTrack || currentTrack.id === trackIdRef.current) return;
    trackIdRef.current = currentTrack.id;
    setViewMode('player');
    setTrackColors(getTrackColors(currentTrack.id));
    // Albüm kapağı pop-in
    pulseAnim.setValue(0.92);
    Animated.spring(pulseAnim, { toValue: 1, useNativeDriver: true, bounciness: 6 }).start();
  }, [currentTrack?.id]);

  // ── Paylaş ───────────────────────────────────────────────────────────────
  const handleShare = async () => {
    if (!currentTrack) return;
    try {
      await Share.share({
        message: `🎵 ${currentTrack.title} - ${currentTrack.artist}\n\nSpotify Klonu'ndan paylaşıldı 🎧`,
        title: currentTrack.title,
      });
    } catch (_) {}
  };

  // ── Playlist'e ekle ───────────────────────────────────────────────────────
  const openAddToPlaylist = async () => {
    const pls = await getPlaylists();
    setPlaylists(pls);
    setPlModal(true);
  };

  const handleAddToPlaylist = async (pl) => {
    if (!currentTrack) return;
    await addTrackToPlaylist(pl.id, currentTrack);
    setPlModal(false);
    Alert.alert('✅ Eklendi', `"${currentTrack.title}" → "${pl.name}"`);
  };


  // ── Pulse + glow ─────────────────────────────────────────────────────────
  useEffect(() => {
    let pulseLoop, glowLoop;
    if (isPlaying) {
      pulseLoop = Animated.loop(Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.97, duration: 900, useNativeDriver: true }),
      ]));
      glowLoop = Animated.loop(Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.3, duration: 1200, useNativeDriver: true }),
      ]));
      pulseLoop.start();
      glowLoop.start();
    } else {
      pulseLoop?.stop?.();
      glowLoop?.stop?.();
      Animated.parallel([
        Animated.timing(pulseAnim, { toValue: 1,   duration: 400, useNativeDriver: true }),
        Animated.timing(glowAnim,  { toValue: 0,   duration: 400, useNativeDriver: true }),
      ]).start();
    }
    return () => { pulseLoop?.stop?.(); glowLoop?.stop?.(); };
  }, [isPlaying]);

  // ── Vinyl spin (çalarken albüm döner) ────────────────────────────────────
  useEffect(() => {
    let spinLoop;
    if (isPlaying) {
      spinLoop = Animated.loop(
        Animated.timing(spinAnim, { toValue: 1, duration: 8000, useNativeDriver: true })
      );
      spinLoop.start();
    }
    return () => spinLoop?.stop();
  }, [isPlaying]);

  const spin = spinAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  // ── Slider ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isSliding) setSliderVal(progress);
  }, [progress, isSliding]);

  // ── Sözler senkron (−200ms offset SoundCloud buffer için) ────────────────
  const LYRIC_OFFSET = -200;
  const lyrics = Array.isArray(currentTrack?.lyrics) ? currentTrack.lyrics : [];
  const adjProgress = progress + LYRIC_OFFSET;

  const activeLyricIdx = lyrics.findIndex((l, i) => {
    const next = lyrics[i + 1];
    return adjProgress >= l.time && (!next || adjProgress < next.time);
  });

  // Sözler değişince smooth scroll
  useEffect(() => {
    if ((viewMode === 'lyrics' || viewMode === 'karaoke') && lyricsRef.current && activeLyricIdx >= 0) {
      lyricsRef.current.scrollTo({ y: Math.max(0, activeLyricIdx * 56 - H * 0.35), animated: true });
    }
  }, [activeLyricIdx, viewMode]);

  // Sözler fade animasyonu (her yeni satırda)
  useEffect(() => {
    Animated.sequence([
      Animated.timing(lyricsAnim, { toValue: 0.6, duration: 80, useNativeDriver: true }),
      Animated.timing(lyricsAnim, { toValue: 1,   duration: 200, useNativeDriver: true }),
    ]).start();
  }, [activeLyricIdx]);

  // ── Sleep timer ──────────────────────────────────────────────────────────
  const startSleep = (mins) => {
    startSleepTimer(mins);
  };

  if (!currentTrack) return null;

  const artwork  = currentTrack.artwork || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';
  const duration = currentTrack.duration || 30000;

  return (
    <Animated.View
      style={[styles.container, { transform: [{ translateY }], opacity: bgOpacity }]}
      {...(viewMode === 'player' || viewMode === 'queue' ? panResponder.panHandlers : {})}
    >
      {/* ── Sinematik Arka Plan ── */}
      <Image source={{ uri: artwork }} style={styles.bgArt} blurRadius={Platform.OS === 'ios' ? 60 : 25} />
      {/* Dinamik renk gradient (her şarkıya özel) */}
      <LinearGradient
        colors={[trackColors[0] + 'cc', trackColors[1] + 'ee', '#050505']}
        style={StyleSheet.absoluteFill}
      />

      {/* ── HEADER ── */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {/* Swipe handle */}
        <View style={styles.swipeHandle} />

        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-down-sharp" size={30} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerSub}>ŞU AN ÇALINIYOR</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>{currentTrack.title}</Text>
          </View>

          <TouchableOpacity style={styles.iconBtn} onPress={() => setSleepModal(true)}>
            <Ionicons name="moon-outline" size={22} color={sleepTimer > 0 ? '#1DB954' : '#fff'} />
            {sleepTimer > 0 && (
              <View style={styles.sleepBadge}>
                <Text style={styles.sleepBadgeText}>{sleepTimer}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── PLAYER VIEW ── */}
      {viewMode === 'player' && (
        <View style={styles.playerContent}>
          {/* Glow ring */}
          <Animated.View style={[styles.glowRing, {
            opacity: glowAnim,
            transform: [{ scale: glowAnim.interpolate({ inputRange: [0.3, 1], outputRange: [1, 1.08] }) }],
          }]} />

          {/* Albüm kapağı — vinyl döner */}
          <Animated.View style={[styles.artworkWrap, {
            transform: [{ scale: pulseAnim }, ...(isPlaying ? [{ rotate: spin }] : [])],
          }]}>
            <Image source={{ uri: artwork }} style={styles.artwork} />
            {loadingTrack && (
              <View style={styles.loadingOverlay}>
                <Ionicons name="musical-notes-outline" size={44} color="#1DB954" />
                <Text style={styles.loadingText}>Yükleniyor...</Text>
              </View>
            )}
          </Animated.View>

          {/* Şarkı bilgisi + like + share + playlist + visualizer */}
          <View style={styles.metaRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={styles.songTitle} numberOfLines={1}>{currentTrack.title}</Text>
              <Text style={styles.songArtist} numberOfLines={1}>{currentTrack.artist}</Text>
            </View>
            <View style={styles.rightMeta}>
              {isPlaying && <Visualizer isPlaying barCount={5} height={26} color="#1DB954" preset={eqPreset} />}
              <TouchableOpacity onPress={audio.toggleLike} style={{ marginTop: 6 }}>
                <Ionicons
                  name={audio.currentTrackLiked ? 'heart-sharp' : 'heart-outline'}
                  size={28}
                  color={audio.currentTrackLiked ? '#1DB954' : '#fff'}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={openAddToPlaylist} style={{ marginTop: 6 }}>
                <Ionicons name="add-circle-outline" size={26} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleShare} style={{ marginTop: 6 }}>
                <Ionicons name="share-social-outline" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Slider */}
          <View style={styles.sliderWrap}>
            <Slider
              style={styles.slider}
              value={sliderVal}
              minimumValue={0}
              maximumValue={duration}
              minimumTrackTintColor="#1DB954"
              maximumTrackTintColor="rgba(255,255,255,0.25)"
              thumbTintColor="#fff"
              onValueChange={(v) => { setIsSliding(true); setSliderVal(v); }}
              onSlidingComplete={(v) => { seek(v); setIsSliding(false); }}
            />
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{fmt(sliderVal)}</Text>
              <Text style={styles.timeText}>-{fmt(duration - sliderVal)}</Text>
            </View>
          </View>

          {/* Ekstra Ses Kontrolleri (EQ & Hız) */}
          <View style={styles.extraControlsBar}>
            <TouchableOpacity onPress={() => setEqModal(true)} style={styles.extraControlBtn}>
              <Ionicons name="options-outline" size={18} color={eqPreset !== 'Normal' ? '#1DB954' : '#fff'} />
              <Text style={[styles.extraControlText, eqPreset !== 'Normal' && { color: '#1DB954', fontWeight: '700' }]}>EQ: {eqPreset}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                const rates = [0.75, 1.0, 1.25, 1.5];
                const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
                setPlaybackRate(nextRate);
              }}
              style={styles.extraControlBtn}
            >
              <Ionicons name="speedometer-outline" size={18} color={playbackRate !== 1.0 ? '#1DB954' : '#fff'} />
              <Text style={[styles.extraControlText, playbackRate !== 1.0 && { color: '#1DB954', fontWeight: '700' }]}>{playbackRate}x Hız</Text>
            </TouchableOpacity>
          </View>

          {/* Kontroller */}
          <PlayerControls
            isPlaying={isPlaying}
            shuffleActive={shuffleActive}
            repeatActive={repeatActive}
            onPlayPause={togglePlay}
            onNext={playNext}
            onPrev={playPrev}
            onToggleShuffle={toggleShuffle}
            onToggleRepeat={toggleRepeat}
          />
        </View>
      )}

      {/* ── LYRICS VIEW ── */}
      {viewMode === 'lyrics' && (
        <ScrollView
          ref={lyricsRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.lyricsContent}
          showsVerticalScrollIndicator={false}
        >
          {lyrics.length === 0
            ? <Text style={styles.noLyrics}>Şarkı sözleri bulunamadı.</Text>
            : lyrics.map((line, idx) => {
                const isActive = idx === activeLyricIdx;
                const isPast   = idx < activeLyricIdx;
                return (
                  <Animated.Text
                    key={idx}
                    style={[
                      styles.lyricLine,
                      isPast   && styles.lyricPast,
                      isActive && [styles.lyricActive, { opacity: lyricsAnim }],
                    ]}
                  >
                    {line.text}
                  </Animated.Text>
                );
              })
          }
        </ScrollView>
      )}

      {/* ── KARAOKE VIEW ── */}
      {viewMode === 'karaoke' && (
        <View style={{ flex: 1 }}>
          <ScrollView
            ref={lyricsRef}
            style={{ flex: 1 }}
            contentContainerStyle={styles.karaokeContent}
            showsVerticalScrollIndicator={false}
          >
            {lyrics.length === 0
              ? <Text style={styles.noLyrics}>Şarkı sözleri bulunamadı.</Text>
              : lyrics.map((line, idx) => {
                  const isActive = idx === activeLyricIdx;
                  const isPast   = idx < activeLyricIdx;
                  return (
                    <Animated.Text
                      key={idx}
                      style={[
                        styles.karaokeLine,
                        isPast   && styles.karaokeLinePast,
                        isActive && [styles.karaokeLineActive, { opacity: lyricsAnim }],
                      ]}
                    >
                      {line.text}
                    </Animated.Text>
                  );
                })
            }
          </ScrollView>
          {/* Mini karaoke kontroller */}
          <View style={styles.karaokeCtrls}>
            <TouchableOpacity onPress={playPrev}><Ionicons name="play-skip-back" size={28} color="#fff" /></TouchableOpacity>
            <TouchableOpacity style={styles.karaokePlay} onPress={togglePlay}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity onPress={playNext}><Ionicons name="play-skip-forward" size={28} color="#fff" /></TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── AMBIENT (ORTAM) VIEW ── */}
      {viewMode === 'ambient' && (
        <View style={StyleSheet.absoluteFill}>
          {/* Hareketli ve büyüyüp küçülen renk dalgaları (Ambient Mode) */}
          <Animated.View
            style={[
              styles.ambientBlob,
              {
                backgroundColor: trackColors[0],
                transform: [
                  { translateX: amb1X },
                  { translateY: amb1Y },
                  { scale: amb3Scale.interpolate({ inputRange: [0.75, 1.35], outputRange: [1, 1.6] }) }
                ],
              }
            ]}
          />
          <Animated.View
            style={[
              styles.ambientBlob2,
              {
                backgroundColor: trackColors[1],
                transform: [
                  { translateX: amb2X },
                  { translateY: amb2Y },
                  { scale: amb3Scale }
                ],
              }
            ]}
          />
          <View style={styles.ambientCoverContainer}>
            <Image source={{ uri: artwork }} style={styles.ambientCover} />
            <Text style={styles.ambientTitle} numberOfLines={1}>{currentTrack.title}</Text>
            <Text style={styles.ambientArtist} numberOfLines={1}>{currentTrack.artist}</Text>
            {isPlaying && (
              <View style={{ marginTop: 24 }}>
                <Visualizer isPlaying barCount={7} height={36} color="#fff" preset={eqPreset} />
              </View>
            )}
          </View>
        </View>
      )}

      {/* ── QUEUE VIEW ── */}
      {viewMode === 'queue' && (
        <View style={{ flex: 1 }}>
          <View style={styles.queueHeaderRow}>
            <Text style={styles.queueHeader}>Sıradaki Şarkılar</Text>
            
            {/* Hızlı Ayarlar Switchleri */}
            <View style={styles.queueSettings}>
              <TouchableOpacity
                style={[styles.qSettingBtn, crossfade && styles.qSettingActive]}
                onPress={() => setCrossfade(!crossfade)}
              >
                <Ionicons name="git-compare-outline" size={14} color={crossfade ? '#000' : '#fff'} />
                <Text style={[styles.qSettingText, { color: crossfade ? '#000' : '#fff' }]}>Crossfade</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.qSettingBtn, radioActive && styles.qSettingActive]}
                onPress={() => setRadioActive(!radioActive)}
              >
                <Ionicons name="radio-outline" size={14} color={radioActive ? '#000' : '#fff'} />
                <Text style={[styles.qSettingText, { color: radioActive ? '#000' : '#fff' }]}>Radyo</Text>
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={TRACKS}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 120 }}
            renderItem={({ item }) => {
              const isActive = item.id === currentTrack?.id;
              return (
                <TouchableOpacity
                  style={[styles.queueItem, isActive && styles.queueItemActive]}
                  onPress={() => playTrack(item)}
                  activeOpacity={0.7}
                >
                  <Image source={{ uri: item.artwork }} style={styles.queueArt} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.queueTitle, isActive && { color: '#1DB954' }]} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.queueArtist} numberOfLines={1}>{item.artist}</Text>
                  </View>
                  {isActive && <Visualizer isPlaying={isPlaying} barCount={4} height={20} preset={eqPreset} />}
                </TouchableOpacity>
              );
            }}
            ListFooterComponent={() => {
              // Benzer önerilen şarkılar listesi (Sanatçı bazlı veya rastgele)
              const simTracks = TRACKS.filter(t => t.id !== currentTrack?.id && t.artist.toLowerCase() === currentTrack?.artist?.toLowerCase());
              const suggestions = simTracks.length > 0 ? simTracks : TRACKS.filter(t => t.id !== currentTrack?.id).slice(0, 3);
              
              if (suggestions.length === 0) return null;

              return (
                <View style={{ marginTop: 24, paddingHorizontal: 20 }}>
                  <Text style={styles.suggestionsHeader}>🌟 Benzer Önerilenler (Şarkı Radyosu)</Text>
                  {suggestions.map((item) => (
                    <TouchableOpacity
                      key={'sug-' + item.id}
                      style={[styles.queueItem, { paddingHorizontal: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#222' }]}
                      onPress={() => playTrack(item)}
                    >
                      <Image source={{ uri: item.artwork }} style={[styles.queueArt, { width: 42, height: 42 }]} />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.queueTitle} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.queueArtist} numberOfLines={1}>{item.artist}</Text>
                      </View>
                      <Ionicons name="play-circle-outline" size={24} color="#1DB954" />
                    </TouchableOpacity>
                  ))}
                </View>
              );
            }}
          />
        </View>
      )}

      {/* ── ALT SEKMELEr ── */}
      <View style={[styles.bottomNav, { paddingBottom: insets.bottom + 8 }]}>
        {[
          { mode: 'player',  icon: 'disc-outline',           label: 'Çalar'   },
          { mode: 'lyrics',  icon: 'mic-outline',            label: 'Sözler'  },
          { mode: 'karaoke', icon: 'star-outline',           label: 'Karaoke' },
          { mode: 'ambient', icon: 'color-palette-outline',  label: 'Ortam'   },
          { mode: 'queue',   icon: 'list-outline',           label: 'Sıra'    },
        ].map(({ mode, icon, label }) => (
          <TouchableOpacity key={mode} style={styles.navItem} onPress={() => setViewMode(mode)}>
            <Ionicons name={icon} size={22} color={viewMode === mode ? '#1DB954' : '#666'} />
            <Text style={[styles.navLabel, viewMode === mode && { color: '#1DB954' }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── SLEEP TIMER MODAL ── */}
      <Modal visible={sleepModal} transparent animationType="slide" onRequestClose={() => setSleepModal(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setSleepModal(false)} />
        <View style={[styles.sleepSheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sleepHandle} />
          <Text style={styles.sleepTitle}>⏱ Uyku Zamanlayıcısı</Text>
          {SLEEP_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.sleepRow, sleepTimer === opt.value && styles.sleepRowActive]}
              onPress={() => { startSleep(opt.value); setSleepModal(false); }}
            >
              <Text style={[styles.sleepLabel, sleepTimer === opt.value && { color: '#1DB954' }]}>{opt.label}</Text>
              {sleepTimer === opt.value && <Ionicons name="checkmark-circle" size={20} color="#1DB954" />}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      {/* ── PLAYLİST EKLE MODAL ── */}
      <Modal visible={plModal} transparent animationType="slide" onRequestClose={() => setPlModal(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setPlModal(false)} />
        <View style={[styles.sleepSheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sleepHandle} />
          <Text style={styles.sleepTitle}>📋 Playlist'e Ekle</Text>
          {playlists.length === 0 ? (
            <Text style={{ color: '#b3b3b3', textAlign: 'center', paddingVertical: 20 }}>
              Henüz playlist yok.{'\n'}Kitaplık sekmesinden oluştur.
            </Text>
          ) : (
            playlists.map((pl) => (
              <TouchableOpacity
                key={pl.id}
                style={styles.sleepRow}
                onPress={() => handleAddToPlaylist(pl)}
              >
                <Ionicons name="musical-notes-outline" size={20} color="#1DB954" style={{ marginRight: 10 }} />
                <Text style={styles.sleepLabel}>{pl.name}</Text>
                <Text style={{ color: '#535353', fontSize: 12, marginLeft: 'auto' }}>{pl.tracks?.length || 0} şarkı</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </Modal>

      {/* ── EQUALIZER (EQ) MODAL ── */}
      <Modal visible={eqModal} transparent animationType="slide" onRequestClose={() => setEqModal(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setEqModal(false)} />
        <View style={[styles.sleepSheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sleepHandle} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={styles.sleepTitle}>🎚️ 5-Band Equalizer</Text>
            <TouchableOpacity onPress={() => setEqModal(false)}>
              <Text style={{ color: '#1DB954', fontWeight: '700' }}>Kapat</Text>
            </TouchableOpacity>
          </View>
          
          {/* Preset Seçenekleri (Horizontal Scroll) */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18, maxHeight: 40 }}>
            {['Normal', 'Bass Boost', 'Vocal Boost', 'Treble Boost', 'Pop', 'Classical'].map((pr) => (
              <TouchableOpacity
                key={pr}
                style={[styles.eqPresetTag, eqPreset === pr && styles.eqPresetTagActive]}
                onPress={() => {
                  setEqPreset(pr);
                  let bands = [0, 0, 0, 0, 0];
                  if (pr === 'Bass Boost') bands = [8, 5, 1, 0, -2];
                  else if (pr === 'Vocal Boost') bands = [-2, 1, 6, 4, 1];
                  else if (pr === 'Treble Boost') bands = [-3, -1, 1, 5, 8];
                  else if (pr === 'Pop') bands = [3, 4, 2, 2, 3];
                  else if (pr === 'Classical') bands = [4, 2, 0, 2, 4];
                  setEqBands(bands);
                }}
              >
                <Text style={[styles.eqPresetText, eqPreset === pr && { color: '#000', fontWeight: '700' }]}>{pr}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* 5 Band Sürgüsü */}
          {[
            { label: '60 Hz (Bas)', index: 0 },
            { label: '230 Hz (Alt Orta)', index: 1 },
            { label: '910 Hz (Orta)', index: 2 },
            { label: '4 kHz (Üst Orta)', index: 3 },
            { label: '14 kHz (Tiz)', index: 4 },
          ].map((band) => (
            <View key={band.index} style={styles.eqBandRow}>
              <Text style={styles.eqBandLabel}>{band.label}</Text>
              <Slider
                style={{ flex: 1, marginHorizontal: 8 }}
                minimumValue={-12}
                maximumValue={12}
                value={eqBands[band.index]}
                minimumTrackTintColor="#1DB954"
                maximumTrackTintColor="#333"
                thumbTintColor="#fff"
                onValueChange={(val) => {
                  const newBands = [...eqBands];
                  newBands[band.index] = val;
                  setEqBands(newBands);
                  setEqPreset('Özel');
                }}
              />
              <Text style={styles.eqBandVal}>{Math.round(eqBands[band.index]) > 0 ? `+${Math.round(eqBands[band.index])}` : Math.round(eqBands[band.index])} dB</Text>
            </View>
          ))}
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#0a0a0a' },
  bgArt:          { position: 'absolute', width: '100%', height: '100%', opacity: 0.45 },

  swipeHandle:    { width: 36, height: 4, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  header:         { paddingHorizontal: 16, paddingBottom: 4 },
  headerRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerCenter:   { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  headerSub:      { color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  headerTitle:    { color: '#fff', fontSize: 14, fontWeight: '700', marginTop: 2 },
  iconBtn:        { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  sleepBadge:     { position: 'absolute', top: 4, right: 4, backgroundColor: '#1DB954', borderRadius: 8, paddingHorizontal: 4 },
  sleepBadgeText: { color: '#000', fontSize: 9, fontWeight: '700' },

  // Player
  playerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  glowRing: {
    position: 'absolute',
    width: W - 48,
    height: W - 48,
    borderRadius: (W - 48) / 2,
    borderWidth: 2,
    borderColor: 'rgba(29,185,84,0.4)',
    backgroundColor: 'transparent',
  },
  artworkWrap: {
    width: W - 72, height: W - 72, borderRadius: (W - 72) / 2,
    marginBottom: 32,
    shadowColor: '#000', shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.9, shadowRadius: 24, elevation: 16,
  },
  artwork:       { width: '100%', height: '100%', borderRadius: (W - 72) / 2 },
  loadingOverlay:{ ...StyleSheet.absoluteFillObject, borderRadius: (W - 72) / 2, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  loadingText:   { color: '#1DB954', fontSize: 13, fontWeight: '600', marginTop: 8 },

  metaRow:    { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: 20 },
  rightMeta:  { alignItems: 'center', gap: 6 },
  songTitle:  { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 4, letterSpacing: -0.3 },
  songArtist: { color: 'rgba(255,255,255,0.6)', fontSize: 15 },

  sliderWrap: { width: '100%' },
  slider:     { width: '100%', height: 40 },
  timeRow:    { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: -8 },
  timeText:   { color: 'rgba(255,255,255,0.5)', fontSize: 12 },

  // Extra Session controls
  extraControlsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
    marginVertical: 10,
    paddingHorizontal: 12,
  },
  extraControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 6,
  },
  extraControlText: {
    color: '#e0e0e0',
    fontSize: 12,
    fontWeight: '600',
  },

  // Ambient Mode
  ambientBlob: {
    position: 'absolute',
    width: W * 0.95,
    height: W * 0.95,
    borderRadius: (W * 0.95) / 2,
    opacity: 0.22,
    top: H * 0.12,
    left: W * 0.02,
  },
  ambientBlob2: {
    position: 'absolute',
    width: W * 0.85,
    height: W * 0.85,
    borderRadius: (W * 0.85) / 2,
    opacity: 0.18,
    bottom: H * 0.18,
    right: W * 0.05,
  },
  ambientCoverContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  ambientCover: {
    width: W * 0.68,
    height: W * 0.68,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
  },
  ambientTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 28,
    textAlign: 'center',
  },
  ambientArtist: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 16,
    marginTop: 6,
    textAlign: 'center',
  },

  // Lyrics
  lyricsContent:      { paddingHorizontal: 28, paddingTop: 32, paddingBottom: 60 },
  lyricLine:          { color: 'rgba(255,255,255,0.28)', fontSize: 19, fontWeight: '700', lineHeight: 32, marginVertical: 10 },
  lyricPast:          { color: 'rgba(255,255,255,0.15)' },
  lyricActive:        { color: '#fff', fontSize: 22, lineHeight: 36 },
  noLyrics:           { color: '#666', fontSize: 16, textAlign: 'center', marginTop: 80 },

  // Karaoke
  karaokeContent:     { paddingHorizontal: 24, paddingTop: 40, paddingBottom: 120, alignItems: 'center' },
  karaokeLine:        { color: 'rgba(255,255,255,0.18)', fontSize: 27, fontWeight: '800', textAlign: 'center', lineHeight: 46, marginVertical: 7 },
  karaokeLinePast:    { color: 'rgba(255,255,255,0.1)' },
  karaokeLineActive:  {
    color: '#1DB954', fontSize: 36,
    textShadowColor: 'rgba(29,185,84,0.7)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
  karaokeCtrls:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36, paddingVertical: 18, backgroundColor: 'rgba(0,0,0,0.7)' },
  karaokePlay:   { backgroundColor: '#1DB954', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },

  // Queue
  queueHeaderRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  queueHeader:     { color: '#fff', fontSize: 18, fontWeight: '700' },
  queueSettings:   { flexDirection: 'row', gap: 8 },
  qSettingBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.08)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16 },
  qSettingActive:  { backgroundColor: '#1DB954' },
  qSettingText:    { color: '#fff', fontSize: 10, fontWeight: '700' },
  queueItem:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  queueItemActive: { backgroundColor: 'rgba(29,185,84,0.08)' },
  queueArt:        { width: 50, height: 50, borderRadius: 6, backgroundColor: '#282828' },
  queueTitle:      { color: '#fff', fontSize: 15, fontWeight: '600' },
  queueArtist:     { color: '#b3b3b3', fontSize: 13, marginTop: 2 },
  suggestionsHeader: { color: '#b3b3b3', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 12, marginBottom: 8 },

  // Bottom nav
  bottomNav: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.6)' },
  navItem:   { flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  navLabel:  { color: '#666', fontSize: 11, marginTop: 3, fontWeight: '600' },

  // Sleep modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sleepSheet:    { backgroundColor: '#161616', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 16 },
  sleepTitle:    { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 16 },
  sleepRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#282828' },
  sleepRowActive:{ backgroundColor: 'rgba(29,185,84,0.1)', borderRadius: 8, paddingHorizontal: 8 },
  sleepLabel:    { color: '#fff', fontSize: 16, fontWeight: '500' },

  // EQ Modal specific styles
  eqPresetTag: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    marginRight: 8,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eqPresetTagActive: {
    backgroundColor: '#1DB954',
  },
  eqPresetText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  eqBandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
    paddingHorizontal: 4,
  },
  eqBandLabel: {
    color: '#b3b3b3',
    fontSize: 12,
    width: 90,
    fontWeight: '600',
  },
  eqBandVal: {
    color: '#fff',
    fontSize: 12,
    width: 45,
    textAlign: 'right',
    fontWeight: 'bold',
  },
});
