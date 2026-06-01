import React, { useRef } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SongItem({ item, isActive, isPlaying, isCached, onPress, onLongPress }) {
  const scaleValue = useRef(new Animated.Value(1)).current;

  // Parmağını bastığında hafifçe küçülme animasyonu
  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.96,
      tension: 150,
      friction: 12,
      useNativeDriver: true,
    }).start();
  };

  // Parmağını çektiğinde eski boyutuna esneyerek dönme animasyonu
  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      tension: 150,
      friction: 12,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableOpacity 
      onPress={onPress} 
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.9}
    >
      <Animated.View style={[styles.container, { transform: [{ scale: scaleValue }] }]}>
        <Image source={{ uri: item.artwork }} style={styles.artwork} />
        
        <View style={styles.detailsContainer}>
          <Text style={[styles.title, isActive && styles.activeTitle]} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isCached && (
              <Ionicons name="arrow-down-circle" size={13} color="#1DB954" style={{ marginRight: 4 }} />
            )}
            <Text style={styles.artist} numberOfLines={1}>
              {item.artist}
            </Text>
          </View>
        </View>
        
        {isActive && isPlaying ? (
          <Ionicons name="volume-high" size={20} color="#1DB954" style={styles.statusIcon} />
        ) : isActive ? (
          <Ionicons name="volume-medium" size={20} color="#1DB954" style={styles.statusIcon} />
        ) : (
          <Ionicons name="ellipsis-horizontal" size={20} color="#b3b3b3" style={styles.statusIcon} />
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#121212',
  },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: 4,
    marginRight: 14,
    backgroundColor: '#282828',
  },
  detailsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 4,
  },
  activeTitle: {
    color: '#1DB954',
    fontWeight: '600',
  },
  artist: {
    color: '#b3b3b3',
    fontSize: 13,
  },
  statusIcon: {
    marginLeft: 12,
  },
});
