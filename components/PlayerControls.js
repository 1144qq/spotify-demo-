import React from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function PlayerControls({
  isPlaying,
  shuffleActive,
  repeatActive,
  onPlayPause,
  onNext,
  onPrev,
  onToggleShuffle,
  onToggleRepeat
}) {
  return (
    <View style={styles.container}>
      {/* Karıştır (Shuffle) */}
      <TouchableOpacity onPress={onToggleShuffle} activeOpacity={0.7} style={styles.button}>
        <Ionicons 
          name="shuffle-sharp" 
          size={22} 
          color={shuffleActive ? "#1DB954" : "#b3b3b3"} 
        />
        {shuffleActive && <View style={styles.dotIndicator} />}
      </TouchableOpacity>

      {/* Önceki (Previous) */}
      <TouchableOpacity onPress={onPrev} activeOpacity={0.7} style={styles.button}>
        <Ionicons name="play-skip-back-sharp" size={28} color="#ffffff" />
      </TouchableOpacity>

      {/* Oynat / Durdur (Play/Pause) */}
      <TouchableOpacity onPress={onPlayPause} activeOpacity={0.9} style={styles.playButton}>
        <Ionicons 
          name={isPlaying ? "pause-sharp" : "play-sharp"} 
          size={32} 
          color="#000000" 
          style={isPlaying ? null : styles.playIconOffset}
        />
      </TouchableOpacity>

      {/* Sonraki (Next) */}
      <TouchableOpacity onPress={onNext} activeOpacity={0.7} style={styles.button}>
        <Ionicons name="play-skip-forward-sharp" size={28} color="#ffffff" />
      </TouchableOpacity>

      {/* Tekrarla (Repeat) */}
      <TouchableOpacity onPress={onToggleRepeat} activeOpacity={0.7} style={styles.button}>
        <Ionicons 
          name="repeat-sharp" 
          size={22} 
          color={repeatActive ? "#1DB954" : "#b3b3b3"} 
        />
        {repeatActive && <View style={styles.dotIndicator} />}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 24,
    marginVertical: 18,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    position: 'relative',
  },
  playButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  playIconOffset: {
    marginLeft: 3, // Play üçgenini görsel olarak merkeze hizalamak için ufak kaydırma
  },
  dotIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1DB954',
    position: 'absolute',
    bottom: 2,
  },
});
