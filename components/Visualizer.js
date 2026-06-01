import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';

// Gerçekçi equalizer animasyonu — her çubuk EQ presetine göre farklı tepki verir
export default function Visualizer({ isPlaying, barCount = 5, color = '#1DB954', height = 32, preset = 'Normal' }) {
  const bars = useRef(
    Array.from({ length: barCount }, () => ({
      anim: new Animated.Value(0.15),
      delay: Math.random() * 300,
      duration: 300 + Math.random() * 400,
    }))
  ).current;

  useEffect(() => {
    if (isPlaying) {
      bars.forEach((bar, idx) => {
        // Preset bazlı çarpan/yükseklik belirle
        let minVal = 0.1;
        let maxVal = 0.9;

        if (preset === 'Bass Boost' && idx < 2) {
          minVal = 0.4;
          maxVal = 1.0; // Bas frekansları (sol taraf) yükselt
        } else if (preset === 'Treble Boost' && idx >= barCount - 2) {
          minVal = 0.4;
          maxVal = 1.0; // Tiz frekansları (sağ taraf) yükselt
        } else if (preset === 'Vocal Boost' && idx === Math.floor(barCount / 2)) {
          minVal = 0.5;
          maxVal = 1.0; // Vokal frekansları (orta taraf) yükselt
        } else if (preset === 'Classical') {
          minVal = 0.2;
          maxVal = 0.6; // Klasik müzik için daha sakin, az hareketli
        }

        const loop = Animated.loop(
          Animated.sequence([
            Animated.timing(bar.anim, {
              toValue: minVal + Math.random() * (maxVal - minVal),
              duration: preset === 'Classical' ? bar.duration * 1.5 : bar.duration,
              delay: bar.delay,
              useNativeDriver: false,
            }),
            Animated.timing(bar.anim, {
              toValue: minVal - 0.05 > 0 ? minVal - 0.05 : 0.05,
              duration: preset === 'Classical' ? bar.duration * 1.2 : bar.duration * 0.8,
              useNativeDriver: false,
            }),
          ])
        );
        loop.start();
        bar._loop = loop;
      });
    } else {
      bars.forEach((bar) => {
        bar._loop?.stop();
        Animated.timing(bar.anim, {
          toValue: 0.15,
          duration: 300,
          useNativeDriver: false,
        }).start();
      });
    }
    return () => bars.forEach((bar) => bar._loop?.stop());
  }, [isPlaying, preset]);

  // EQ presetine göre renk seçimi
  const getPresetColor = () => {
    if (preset === 'Pop') return '#e056fd'; // Canlı pembe/mor
    if (preset === 'Bass Boost') return '#ff3838'; // Ateş kırmızısı baslar
    if (preset === 'Treble Boost') return '#38e54d'; // Canlı yeşil
    if (preset === 'Vocal Boost') return '#38b6ff'; // Mavi
    if (preset === 'Classical') return '#ffb300'; // Kehribar sarısı
    return color;
  };

  const finalColor = getPresetColor();

  return (
    <View style={[styles.container, { height }]}>
      {bars.map((bar, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              backgroundColor: finalColor,
              width: preset === 'Bass Boost' ? 5.5 : 4, // Bas modunda daha dolgun barlar
              height: bar.anim.interpolate({
                inputRange: [0, 1],
                outputRange: [2, height],
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  bar: {
    borderRadius: 2,
  },
});
