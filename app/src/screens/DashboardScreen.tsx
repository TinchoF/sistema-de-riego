import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Animated, StatusBar,
} from 'react-native';
import { useIrrigationStore } from '../store/useIrrigationStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { colors, spacing, radius, typography } from '../theme';
import LineCard from '../components/LineCard/LineCard';
import TimerModal from '../components/TimerModal/TimerModal';
import ScheduleModal from '../components/ScheduleModal/ScheduleModal';

interface Props {
  onDisconnect: () => void;
}

export default function DashboardScreen({ onDisconnect }: Props) {
  const { lines, activeLine, isConnected, deviceIp, disconnect,
          showTimer, showSchedule, selectedLine } = useIrrigationStore();
  useWebSocket();

  const dotAnim = useRef(new Animated.Value(0.5)).current;

  // Punto animado de conexión
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(dotAnim, { toValue: 1,   duration: 1000, useNativeDriver: true }),
        Animated.timing(dotAnim, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleDisconnect = () => {
    disconnect();
    onDisconnect();
  };

  // Formatear tiempo restante
  const activeLineData = activeLine >= 0 ? lines[activeLine] : null;
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>💧 Mi Riego</Text>
          <View style={styles.statusRow}>
            <Animated.View style={[
              styles.dot,
              { opacity: dotAnim, backgroundColor: isConnected ? colors.active : colors.danger }
            ]} />
            <Text style={styles.statusText}>
              {isConnected ? `Conectado · ${deviceIp}` : 'Sin conexión'}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleDisconnect} style={styles.disconnectBtn}>
          <Text style={styles.disconnectText}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Banner de línea activa */}
      {activeLineData && activeLineData.active && (
        <View style={styles.activeBanner}>
          <Text style={styles.activeBannerText}>
            💧 {activeLineData.name} regando
            {activeLineData.remainingSeconds > 0
              ? ` · ${formatTime(activeLineData.remainingSeconds)}`
              : ''}
          </Text>
        </View>
      )}

      {/* Cards de líneas */}
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {lines.map((line) => (
          <LineCard key={line.id} lineId={line.id} />
        ))}

        <Text style={styles.footer}>
          Solo una línea puede estar activa a la vez.
        </Text>
      </ScrollView>

      {/* Modales */}
      {showTimer && selectedLine !== null && (
        <TimerModal lineId={selectedLine} />
      )}
      {showSchedule && selectedLine !== null && (
        <ScheduleModal lineId={selectedLine} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: 56,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    ...typography.xs,
    color: colors.textSub,
  },
  disconnectBtn: {
    padding: spacing.sm,
  },
  disconnectText: {
    fontSize: 22,
  },
  activeBanner: {
    backgroundColor: colors.activeLight,
    borderBottomWidth: 1,
    borderColor: `${colors.active}40`,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  activeBannerText: {
    ...typography.sm,
    color: colors.active,
    fontWeight: '600',
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  footer: {
    ...typography.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
