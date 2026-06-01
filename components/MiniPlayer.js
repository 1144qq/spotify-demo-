import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function MiniPlayer({ activeTrack, isPlaying, progress, onPlayPause, onNext, onPress }) {
  const insets = useSafeAreaInsets();

  if (!activeTrack) return null;

  // Yüzdesel ilerleme oranı
  const progressPercent = activeTrack.duration > 0 ? (progress / activeTrack.duration) * 100 : 0;
  
  // TabBar yüksekliği 60, güvenli alan alt boşluğunu da ekleyerek konumlandırıyoruz
  const bottomPosition = 60 + insets.bottom;

  return (
    <TouchableOpacity 
      style={[styles.container, { bottom: bottomPosition }]} 
      onPress={onPress} 
      activeOpacity={0.9}
    >
      {/* Mini İlerleme Barı (Üst Sınır) */}
      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
      </View>

      <View style={styles.content}>
        <Image source={{ uri: activeTrack.artwork }} style={styles.artwork} />
        
        <View style={styles.textContainer}>
          <Text style={styles.title} numberOfLines={1}>{activeTrack.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{activeTrack.artist}</Text>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity onPress={onPlayPause} style={styles.controlButton} activeOpacity={0.7}>
            <Ionicons 
              name={isPlaying ? "pause-sharp" : "play-sharp"} 
              size={24} 
              color="#ffffff" 
            />
          </TouchableOpacity>
          
          <TouchableOpacity onPress={onNext} style={styles.controlButton} activeOpacity={0.7}>
            <Ionicons name="play-forward-sharp" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 8,
    right: 8,
    backgroundColor: '#282828',
    borderRadius: 8,
    height: 60,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 999,
  },
  progressBg: {
    height: 2.5,
    backgroundColor: '#535353',
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1DB954',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: '100%',
  },
  artwork: {
    width: 38,
    height: 38,
    borderRadius: 4,
    marginRight: 12,
    backgroundColor: '#333333',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '600',
    marginBottom: 2,
  },
  artist: {
    color: '#b3b3b3',
    fontSize: 11,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlButton: {
    paddingHorizontal: 8,
  },
});
