import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Modal, Text, TouchableOpacity, Image, Share, Alert, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

import { TRACKS } from './data/songsData';
import HomeScreen from './screens/HomeScreen';
import PlaylistScreen from './screens/PlaylistScreen';
import SearchScreen from './screens/SearchScreen';
import ProfileScreen from './screens/ProfileScreen';
import PlayerScreen from './screens/PlayerScreen';
import MiniPlayer from './components/MiniPlayer';
import {
  initDB, likeTrack, unlikeTrack, isTrackLiked,
  getLikedTracks, addPlayHistory, getPlayHistory, updateListenTime,
  addHighScore, getHighScores,
} from './services/db';

const Tab = createBottomTabNavigator();
const HomeStack = createStackNavigator();

function HomeStackScreen({ audio }) {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="HomeDashboard">
        {(props) => <HomeScreen {...props} audio={audio} />}
      </HomeStack.Screen>
      <HomeStack.Screen name="PlaylistDetail">
        {(props) => <PlaylistScreen {...props} audio={audio} />}
      </HomeStack.Screen>
    </HomeStack.Navigator>
  );
}

// ─── UTILS ───────────────────────────────────────────────────────────────────

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const fetchT = async (url, opts = {}, ms = 10000) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      ...opts,
      headers: { 'User-Agent': BROWSER_UA, ...(opts.headers || {}) },
      signal: ctrl.signal,
    });
    clearTimeout(t);
    return res;
  } catch (e) {
    clearTimeout(t);
    throw e;
  }
};

// ─── SOUNDCLOUD ENGINE ────────────────────────────────────────────────────────
// SoundCloud: milyonlarca şarkı, tam uzunluk, API key gerektirmez
// Sadece client_id lazım — SoundCloud'un kendi sitesinden runtime'da alınır

let _scClientId = null;

const getSCClientId = async () => {
  if (_scClientId) return _scClientId;

  try {
    console.log('[SC] Fetching client_id from SoundCloud...');
    const homeRes = await fetchT('https://soundcloud.com', {}, 10000);
    const html = await homeRes.text();

    // SoundCloud sayfasındaki JS bundle URL'lerini bul
    const scriptUrls = [];
    const scriptRe = /<script[^>]+src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"[^>]*>/g;
    let m;
    while ((m = scriptRe.exec(html)) !== null) scriptUrls.push(m[1]);

    // Son JS bundle'lardan birinde client_id gizli
    for (const url of scriptUrls.slice(-8)) {
      try {
        const jsRes = await fetchT(url, {}, 6000);
        const js = await jsRes.text();
        // client_id formatı: 32 karakter alfanümerik
        const idMatch = /client_id:"([a-zA-Z0-9]{32})"/.exec(js)
          || /,client_id:"([a-zA-Z0-9]{32})"/.exec(js);
        if (idMatch) {
          _scClientId = idMatch[1];
          console.log('[SC] client_id obtained:', _scClientId.slice(0, 8) + '...');
          return _scClientId;
        }
      } catch (_) {}
    }
  } catch (err) {
    console.log('[SC] clientId fetch failed:', err.message);
  }
  return null;
};

const searchSoundCloud = async (artist, title) => {
  const clientId = await getSCClientId();
  if (!clientId) {
    console.log('[SC] No client_id, skipping SoundCloud');
    return null;
  }

  const query = `${artist} ${title}`;
  console.log('[SC] Searching:', query);

  try {
    const res = await fetchT(
      `https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(query)}&client_id=${clientId}&limit=10`,
      {}, 8000
    );
    if (!res.ok) {
      console.log('[SC] Search HTTP error:', res.status);
      return null;
    }
    const data = await res.json();
    const tracks = data.collection || [];

    for (const track of tracks) {
      if (!track.streamable) continue;
      const transcodings = track.media?.transcodings || [];
      if (!transcodings.length) continue;

      // Progressive (MP3) tercih et, yoksa HLS (m3u8) al
      const progressive = transcodings.find(
        (t) => t.format?.protocol === 'progressive'
      );
      const chosen = progressive || transcodings[0];

      try {
        const streamRes = await fetchT(
          `${chosen.url}?client_id=${clientId}`,
          {}, 6000
        );
        if (!streamRes.ok) continue;
        const streamData = await streamRes.json();
        if (streamData.url) {
          console.log('[SC] SUCCESS — got stream URL for:', track.title);
          return streamData.url;
        }
      } catch (_) {}
    }
  } catch (err) {
    console.log('[SC] Search error:', err.message);
  }
  return null;
};

// ─── INVIDIOUS FALLBACK ────────────────────────────────────────────────────────

const INV_INSTANCES = [
  'https://yewtu.be',
  'https://invidious.privacydev.net',
  'https://invidious.nerdvpn.de',
];

const searchYTId = async (artist, title) => {
  try {
    const q = `${artist} ${title} official audio`;
    const res = await fetchT(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`,
      { headers: { 'User-Agent': BROWSER_UA } }, 6000
    );
    if (!res.ok) return null;
    const html = await res.text();
    const m = /"videoId":"([a-zA-Z0-9_-]{11})"/.exec(html);
    if (m) { console.log('[YT] videoId:', m[1]); return m[1]; }
  } catch (err) {
    console.log('[YT Search] failed:', err.message);
  }
  return null;
};

const invidiousStream = async (videoId) => {
  for (const inst of INV_INSTANCES) {
    try {
      const url = `${inst}/latest_version?id=${videoId}&itag=140&local=true`;
      const res = await fetchT(url, {}, 12000);
      if (res.ok) {
        console.log('[INV] SUCCESS:', inst);
        return res.url;
      }
    } catch (err) {
      console.log('[INV]', inst, 'failed:', err.message);
    }
  }
  return null;
};

// ─── MASTER AUDIO RESOLVER ────────────────────────────────────────────────────
// Sıra: 1. SoundCloud (tam uzunluk)  2. Invidious (YouTube tam)  3. iTunes (30 sn)

const resolveAudioUrl = async (artist, title, fallbackUrl) => {
  // 1. SoundCloud
  const scUrl = await searchSoundCloud(artist, title);
  if (scUrl) return { url: scUrl, source: 'SoundCloud' };

  // 2. Invidious / YouTube
  const videoId = await searchYTId(artist, title);
  if (videoId) {
    const invUrl = await invidiousStream(videoId);
    if (invUrl) return { url: invUrl, source: 'YouTube/Invidious' };
  }

  // 3. iTunes preview (son çare)
  console.log('[Audio] All sources failed → iTunes 30s preview');
  return { url: fallbackUrl, source: 'iTunes Preview' };
};

// ─── LYRICS ───────────────────────────────────────────────────────────────────

const parseLrc = (s) => {
  if (!s) return [];
  const re = /\[(\d+):(\d+)(?:\.(\d+))?\]/;
  return s.split('\n').map((line) => {
    const m = re.exec(line);
    if (!m) return null;
    const ms = (parseInt(m[1]) * 60 + parseInt(m[2])) * 1000
      + parseInt((m[3] || '0').padEnd(3, '0').slice(0, 3));
    const text = line.replace(re, '').trim();
    return text ? { time: ms, text } : null;
  }).filter(Boolean).sort((a, b) => a.time - b.time);
};

const parsePlain = (s) => {
  if (!s) return [];
  return s.split('\n').map((l) => l.trim()).filter(Boolean)
    .map((text, i) => ({ time: i * 4000, text }));
};

const ensureLyrics = (t) => {
  if (t.lyrics?.length) return t;
  t.lyrics = [
    { time: 0,     text: `🎵 ${t.title} — ${t.artist}` },
    { time: 5000,  text: 'Şarkı sözleri bulunamadı.' },
    { time: 10000, text: 'Keyifli dinlemeler 🎧' },
  ];
  return t;
};

// ─── APP ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [sound, setSound]                 = useState(null);
  const [currentTrack, setCurrentTrack]   = useState(null);
  const [isPlaying, setIsPlaying]         = useState(false);
  const [progress, setProgress]           = useState(0);
  const [loadingTrack, setLoadingTrack]   = useState(false);
  const [shuffleActive, setShuffleActive] = useState(false);
  const [repeatActive, setRepeatActive]   = useState(false);
  const [playerVisible, setPlayerVisible] = useState(false);
  const [likedTracks, setLikedTracks]     = useState([]);
  const [playHistory, setPlayHistory]     = useState([]);
  const [trackLiked, setTrackLiked]       = useState(false);

  // Yeni Özelliklerin State'leri
  const [playbackRate, setPlaybackRate]   = useState(1.0);
  const [crossfade, setCrossfade]         = useState(true);
  const [eqPreset, setEqPreset]           = useState('Normal');
  const [radioActive, setRadioActive]     = useState(true);
  const [cachedTracks, setCachedTracks]   = useState({});
  const [sleepTimer, setSleepTimer]       = useState(0);

  const currentRef      = useRef(null);
  const repeatRef       = useRef(false);
  const shuffleRef      = useRef(false);
  const soundRef        = useRef(null);
  const rateRef         = useRef(1.0);
  const lastTimeRef     = useRef(0);
  const radioRef        = useRef(true);
  const sleepIntervalRef = useRef(null);

  useEffect(() => { currentRef.current = currentTrack; }, [currentTrack]);
  useEffect(() => { repeatRef.current  = repeatActive;  }, [repeatActive]);
  useEffect(() => { shuffleRef.current = shuffleActive; }, [shuffleActive]);
  useEffect(() => { soundRef.current   = sound;         }, [sound]);
  useEffect(() => { rateRef.current    = playbackRate;  }, [playbackRate]);
  useEffect(() => { radioRef.current   = radioActive;   }, [radioActive]);

  const checkOfflineTracks = async () => {
    try {
      const files = await FileSystem.readDirectoryAsync(FileSystem.documentDirectory);
      const cacheMap = {};
      files.forEach(file => {
        if (file.startsWith('track_') && file.endsWith('.mp3')) {
          const trackId = file.replace('track_', '').replace('.mp3', '');
          cacheMap[trackId] = true;
        }
      });
      setCachedTracks(cacheMap);
    } catch (err) {
      console.log('[OfflineCache] Read dir error:', err.message);
    }
  };

  useEffect(() => {
    (async () => {
      await initDB();
      setLikedTracks(await getLikedTracks());
      setPlayHistory(await getPlayHistory());
      getSCClientId();
      await checkOfflineTracks();
    })();
    return () => {
      soundRef.current?.unloadAsync();
      if (sleepIntervalRef.current) clearInterval(sleepIntervalRef.current);
    };
  }, []);

  // Hız değiştiğinde aktif sese uygula
  useEffect(() => {
    if (soundRef.current) {
      soundRef.current.setRateAsync(playbackRate, true).catch(() => {});
    }
  }, [playbackRate]);

  const fadeAndStopAudio = async () => {
    if (soundRef.current) {
      try {
        for (let v = 1.0; v >= 0.0; v -= 0.1) {
          await soundRef.current.setStatusAsync({ volume: v });
          await new Promise(r => setTimeout(r, 100));
        }
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
        await soundRef.current.setStatusAsync({ volume: 1.0 });
      } catch (_) {}
    }
  };

  const startSleepTimer = (minutes) => {
    if (sleepIntervalRef.current) {
      clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }

    if (minutes === 0) {
      setSleepTimer(0);
      return;
    }

    setSleepTimer(minutes);

    sleepIntervalRef.current = setInterval(() => {
      setSleepTimer(prev => {
        if (prev <= 1) {
          if (sleepIntervalRef.current) {
            clearInterval(sleepIntervalRef.current);
            sleepIntervalRef.current = null;
          }
          fadeAndStopAudio();
          return 0;
        }
        return prev - 1;
      });
    }, 60000);
  };

  const onStatus = (status) => {
    if (!status.isLoaded) return;
    setProgress(status.positionMillis);
    setIsPlaying(status.isPlaying);
    if (status.durationMillis && currentRef.current) {
      currentRef.current.duration = status.durationMillis;
    }

    // Dinleme süresini veritabanına kaydet (Her 5 saniyede bir)
    const diff = status.positionMillis - lastTimeRef.current;
    if (diff >= 5000 && currentRef.current?.id) {
      updateListenTime(currentRef.current.id, 5000).catch(() => {});
      lastTimeRef.current = status.positionMillis;
    }

    if (status.didJustFinish) {
      lastTimeRef.current = 0;
      if (repeatRef.current) {
        soundRef.current?.replayAsync();
      } else {
        playNext();
      }
    }
  };

  const playTrack = async (track) => {
    // ⏩ Crossfade / Fade Out
    if (soundRef.current) {
      if (crossfade) {
        try {
          // Sesi 500ms içinde yavaşça kıs
          for (let v = 1.0; v >= 0.0; v -= 0.2) {
            await soundRef.current.setStatusAsync({ volume: v });
            await new Promise(r => setTimeout(r, 80));
          }
        } catch (_) {}
      }
      try { await soundRef.current.unloadAsync(); } catch (_) {}
      setSound(null);
    }

    setCurrentTrack({ ...track });
    setIsPlaying(false);
    setProgress(0);
    lastTimeRef.current = 0;
    setLoadingTrack(true);

    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
    });

    let backupUrl = track.url;
    try {
      const res = await fetchT(
        `https://itunes.apple.com/search?term=${encodeURIComponent(track.artist + ' ' + track.title)}&limit=1&media=music`,
        {}, 5000
      );
      const data = await res.json();
      if (data.results?.[0]) {
        const r = data.results[0];
        if (r.artworkUrl100) {
          track.artwork = r.artworkUrl100.replace('100x100bb', '600x600bb');
        }
        if (r.previewUrl) backupUrl = r.previewUrl;
      }
    } catch (_) {}

    if (!track.isPodcast) {
      try {
        const res = await fetchT(
          `https://lrclib.net/api/get?artist_name=${encodeURIComponent(track.artist)}&track_name=${encodeURIComponent(track.title)}`,
          {}, 5000
        );
        if (res.ok) {
          const d = await res.json();
          track.lyrics = d.syncedLyrics ? parseLrc(d.syncedLyrics)
            : d.plainLyrics ? parsePlain(d.plainLyrics) : [];
        } else track.lyrics = [];
      } catch (_) { track.lyrics = []; }
    }
    track = ensureLyrics(track);

    await addPlayHistory(track);
    setPlayHistory(await getPlayHistory());
    if (track.id) setTrackLiked(await isTrackLiked(track.id));
    setCurrentTrack({ ...track });
    currentRef.current = { ...track };

    let finalUrl = track.url;
    let isLocal = false;
    const localUri = FileSystem.documentDirectory + `track_${track.id}.mp3`;

    try {
      const check = await FileSystem.getInfoAsync(localUri);
      if (check.exists) {
        finalUrl = localUri;
        isLocal = true;
        console.log(`[Playback] Loaded from local cache: ${localUri}`);
      }
    } catch (_) {}

    if (!isLocal) {
      if (track.isPodcast) {
        finalUrl = track.url;
      } else {
        const resolved = await resolveAudioUrl(track.artist, track.title, backupUrl);
        finalUrl = resolved.url;
        console.log(`[Playback] Source: ${resolved.source} | URL: ${finalUrl?.slice(0, 60)}`);
      }
    }

    setLoadingTrack(false);
    let successfullyCreated = false;
    let newSoundObj = null;

    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: finalUrl },
        { shouldPlay: true, rate: rateRef.current, shouldCorrectPitch: true },
        onStatus,
      );
      newSoundObj = newSound;
      setSound(newSound);
      setIsPlaying(true);
      successfullyCreated = true;
    } catch (err) {
      console.log('[Playback] createAsync failed:', err.message);
      try {
        const { sound: backup } = await Audio.Sound.createAsync(
          { uri: backupUrl },
          { shouldPlay: true, rate: rateRef.current, shouldCorrectPitch: true },
          onStatus,
        );
        newSoundObj = backup;
        setSound(backup);
        setIsPlaying(true);
        successfullyCreated = true;
      } catch (e2) {
        console.log('[Playback] Backup also failed:', e2.message);
      }
    }

    // Trigger background cache download if played remotely
    if (successfullyCreated && !isLocal && finalUrl && finalUrl.startsWith('http') && track.id) {
      FileSystem.downloadAsync(finalUrl, localUri)
        .then(({ uri }) => {
          console.log(`[OfflineCache] Cached song successfully: ${track.title} -> ${uri}`);
          setCachedTracks(prev => ({ ...prev, [track.id]: true }));
        })
        .catch((err) => {
          console.log(`[OfflineCache] Download failed for: ${track.title}`, err.message);
        });
    }
  };

  const togglePlay = async () => {
    if (!currentRef.current) return;
    if (isPlaying) {
      await soundRef.current?.pauseAsync();
      setIsPlaying(false);
    } else {
      await soundRef.current?.playAsync();
      setIsPlaying(true);
    }
  };

  const seek = async (ms) => {
    setProgress(ms);
    try { await soundRef.current?.setPositionAsync(ms); } catch (_) {}
  };

  const playNext = () => {
    if (!TRACKS.length) return;
    let idx = 0;
    
    // 📻 Song Radio logic - Benzer şarkı öner
    if (radioRef.current && currentRef.current) {
      const artist = currentRef.current.artist;
      const similar = TRACKS.filter(t => t.id !== currentRef.current.id && t.artist.toLowerCase() === artist.toLowerCase());
      if (similar.length > 0) {
        playTrack(similar[Math.floor(Math.random() * similar.length)]);
        return;
      }
    }

    if (shuffleRef.current) {
      idx = Math.floor(Math.random() * TRACKS.length);
    } else if (currentRef.current) {
      const cur = TRACKS.findIndex((t) => t.id === currentRef.current.id);
      idx = (cur + 1) % TRACKS.length;
    }
    playTrack(TRACKS[idx]);
  };

  const playPrev = () => {
    if (!TRACKS.length) return;
    let idx = 0;
    if (currentRef.current) {
      const cur = TRACKS.findIndex((t) => t.id === currentRef.current.id);
      idx = cur <= 0 ? TRACKS.length - 1 : cur - 1;
    }
    playTrack(TRACKS[idx]);
  };

  // Şarkı uzun basış (Long Press) menüsü için
  const [actionTrack, setActionTrack]     = useState(null);
  const [actionVisible, setActionVisible] = useState(false);

  const toggleLike = async () => {
    if (!currentTrack) return;
    if (trackLiked) {
      await unlikeTrack(currentTrack.id);
      setTrackLiked(false);
    } else {
      await likeTrack(currentTrack);
      setTrackLiked(true);
    }
    setLikedTracks(await getLikedTracks());
  };

  const handleActionShare = async (track) => {
    try {
      await Share.share({
        message: `🎵 ${track.title} - ${track.artist}\n\nSpotify Klonu'ndan paylaşıldı 🎧`,
      });
    } catch (_) {}
  };

  const audioState = {
    currentTrack, isPlaying, progress, loadingTrack,
    playTrack, togglePlay, playNext, playPrev, seek,
    shuffleActive, repeatActive,
    toggleShuffle: () => setShuffleActive((s) => !s),
    toggleRepeat:  () => setRepeatActive((r) => !r),
    likedTracks, playHistory,
    currentTrackLiked: trackLiked,
    toggleLike,
    openPlayer: () => setPlayerVisible(true),

    // Yeni özelliklerin state & metodları
    playbackRate, setPlaybackRate,
    crossfade, setCrossfade,
    eqPreset, setEqPreset,
    radioActive, setRadioActive,
    cachedTracks,
    sleepTimer,
    startSleepTimer,
    showActionMenu: (track) => {
      setActionTrack(track);
      setActionVisible(true);
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <Tab.Navigator
            screenOptions={({ route }) => ({
              tabBarIcon: ({ color, size }) => {
                const icons = { Home: 'home', Search: 'search', Profile: 'person' };
                return <Ionicons name={icons[route.name]} size={size} color={color} />;
              },
              tabBarActiveTintColor: '#1DB954',
              tabBarInactiveTintColor: '#b3b3b3',
              tabBarStyle: {
                backgroundColor: '#121212',
                borderTopColor: '#282828',
                height: 60,
                paddingBottom: 8,
              },
              headerShown: false,
            })}
          >
            <Tab.Screen name="Home">
              {(props) => <HomeStackScreen {...props} audio={audioState} />}
            </Tab.Screen>
            <Tab.Screen name="Search">
              {(props) => <SearchScreen {...props} audio={audioState} />}
            </Tab.Screen>
            <Tab.Screen name="Profile">
              {(props) => <ProfileScreen {...props} audio={audioState} />}
            </Tab.Screen>
          </Tab.Navigator>

          <MiniPlayer
            activeTrack={currentTrack}
            isPlaying={isPlaying}
            progress={progress}
            onPlayPause={togglePlay}
            onNext={playNext}
            onPress={() => setPlayerVisible(true)}
          />

          <Modal
            visible={playerVisible}
            animationType="slide"
            presentationStyle="fullScreen"
          >
            <PlayerScreen
              audio={audioState}
              navigation={{ goBack: () => setPlayerVisible(false) }}
            />
          </Modal>

          {/* ── ŞARKI DETAY / LONG PRESS EYLEM MENÜSÜ ── */}
          <Modal
            visible={actionVisible}
            transparent
            animationType="slide"
            onRequestClose={() => setActionVisible(false)}
          >
            <TouchableOpacity
              style={styles.backdrop}
              activeOpacity={1}
              onPress={() => setActionVisible(false)}
            />
            {actionTrack && (
              <View style={styles.actionSheet}>
                <View style={styles.sheetHandle} />
                
                {/* Şarkı Başlığı */}
                <View style={styles.actionHeader}>
                  <Image source={{ uri: actionTrack.artwork }} style={styles.actionArt} />
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={styles.actionTitle} numberOfLines={1}>{actionTrack.title}</Text>
                    <Text style={styles.actionSubtitle} numberOfLines={1}>{actionTrack.artist}</Text>
                  </View>
                </View>

                {/* Eylem Butonları */}
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={async () => {
                    setActionVisible(false);
                    playTrack(actionTrack);
                  }}
                >
                  <Ionicons name="play-circle-outline" size={24} color="#1DB954" />
                  <Text style={styles.actionItemText}>Hemen Çal</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={async () => {
                    setActionVisible(false);
                    const isLiked = likedTracks.some(t => t.id === actionTrack.id);
                    if (isLiked) {
                      await unlikeTrack(actionTrack.id);
                    } else {
                      await likeTrack(actionTrack);
                    }
                    setLikedTracks(await getLikedTracks());
                  }}
                >
                  <Ionicons
                    name={likedTracks.some(t => t.id === actionTrack.id) ? 'heart-sharp' : 'heart-outline'}
                    size={24}
                    color="#1DB954"
                  />
                  <Text style={styles.actionItemText}>
                    {likedTracks.some(t => t.id === actionTrack.id) ? 'Beğenmekten Vazgeç' : 'Beğenilen Şarkılara Ekle'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    setActionVisible(false);
                    handleActionShare(actionTrack);
                  }}
                >
                  <Ionicons name="share-social-outline" size={24} color="#fff" />
                  <Text style={styles.actionItemText}>Şarkıyı Paylaş</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    setActionVisible(false);
                    // Benzer şarkıyı hemen çal
                    const artist = actionTrack.artist;
                    const similar = TRACKS.filter(t => t.id !== actionTrack.id && t.artist.toLowerCase() === artist.toLowerCase());
                    if (similar.length > 0) {
                      playTrack(similar[Math.floor(Math.random() * similar.length)]);
                    } else {
                      Alert.alert('Radyo', `${actionTrack.artist} için benzer başka parça bulunamadı.`);
                    }
                  }}
                >
                  <Ionicons name="radio-outline" size={24} color="#fff" />
                  <Text style={styles.actionItemText}>Şarkı Radyosunu Başlat</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionItem, { borderBottomWidth: 0 }]}
                  onPress={() => setActionVisible(false)}
                >
                  <Ionicons name="close-circle-outline" size={24} color="#ff3838" />
                  <Text style={[styles.actionItemText, { color: '#ff3838' }]}>Kapat</Text>
                </TouchableOpacity>
              </View>
            )}
          </Modal>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  actionSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#181818',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#404040',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#282828',
  },
  actionArt: {
    width: 60,
    height: 60,
    borderRadius: 6,
    backgroundColor: '#282828',
  },
  actionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  actionSubtitle: {
    color: '#b3b3b3',
    fontSize: 14,
    marginTop: 3,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#282828',
    gap: 12,
  },
  actionItemText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});
