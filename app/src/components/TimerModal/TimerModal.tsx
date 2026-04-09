import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Modal, Pressable,
} from 'react-native';
import { useIrrigationStore } from '../../store/useIrrigationStore';
import { colors, spacing, radius, typography, shadow } from '../../theme';

interface Props { lineId: number }

const PRESETS = [5, 10, 15, 20, 30, 45, 60];

export default function TimerModal({ lineId }: Props) {
  const { lines, startTimer, setShowTimer } = useIrrigationStore();
  const [minutes, setMinutes] = useState(15);
  const [loading, setLoading] = useState(false);
  const line = lines[lineId];

  // Hora de fin estimada
  const endTime = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + minutes);
    return d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  };

  const handleStart = async () => {
    setLoading(true);
    try {
      await startTimer(lineId, minutes);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={() => setShowTimer(false)}>
      <Pressable style={styles.overlay} onPress={() => setShowTimer(false)}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>

          {/* Handle */}
          <View style={styles.handle} />

          <Text style={styles.title}>⏱ Temporizador</Text>
          <Text style={styles.subtitle}>{line?.name ?? `Línea ${lineId + 1}`}</Text>

          {/* Display de tiempo */}
          <View style={styles.timeDisplay}>
            <TouchableOpacity
              style={styles.adjBtn}
              onPress={() => setMinutes(m => Math.max(1, m - 1))}
            >
              <Text style={styles.adjBtnText}>−</Text>
            </TouchableOpacity>

            <View style={styles.timeBox}>
              <Text style={styles.timeValue}>{minutes}</Text>
              <Text style={styles.timeUnit}>min</Text>
            </View>

            <TouchableOpacity
              style={styles.adjBtn}
              onPress={() => setMinutes(m => Math.min(120, m + 1))}
            >
              <Text style={styles.adjBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* Presets */}
          <ScrollRow>
            {PRESETS.map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.preset, minutes === p && styles.presetActive]}
                onPress={() => setMinutes(p)}
              >
                <Text style={[styles.presetText, minutes === p && styles.presetTextActive]}>
                  {p} min
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollRow>

          {/* Hora de fin */}
          <View style={styles.endTimeBox}>
            <Text style={styles.endTimeLabel}>Finalizará a las</Text>
            <Text style={styles.endTimeValue}>{endTime()}</Text>
          </View>

          {/* Botones */}
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.btnCancel}
              onPress={() => setShowTimer(false)}
            >
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnStart, loading && styles.btnDisabled]}
              onPress={handleStart}
              disabled={loading}
            >
              <Text style={styles.btnStartText}>
                {loading ? 'Iniciando...' : '▶ Iniciar'}
              </Text>
            </TouchableOpacity>
          </View>

        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Helper para fila de presets
function ScrollRow({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.presetsRow}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgModal,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSub,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    marginBottom: spacing.lg,
  },
  adjBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjBtnText: {
    fontSize: 28,
    color: colors.text,
    fontWeight: '300',
    lineHeight: 32,
  },
  timeBox: {
    alignItems: 'center',
    minWidth: 100,
  },
  timeValue: {
    ...typography.mono,
    color: colors.primary,
  },
  timeUnit: {
    ...typography.sm,
    color: colors.textSub,
    marginTop: -4,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  preset: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetActive: {
    backgroundColor: colors.primaryGlow,
    borderColor: colors.primary,
  },
  presetText: {
    ...typography.sm,
    color: colors.textSub,
  },
  presetTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  endTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  endTimeLabel: {
    ...typography.sm,
    color: colors.textSub,
  },
  endTimeValue: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  btnCancelText: {
    ...typography.body,
    color: colors.textSub,
  },
  btnStart: {
    flex: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    ...shadow.primary,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnStartText: {
    ...typography.body,
    fontWeight: '700',
    color: '#000',
  },
});
