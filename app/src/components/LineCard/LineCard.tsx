import React, { useRef, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Alert, TextInput,
} from 'react-native';
import { useIrrigationStore } from '../../store/useIrrigationStore';
import { colors, spacing, radius, typography, shadow } from '../../theme';

interface Props {
  lineId: number;
}

export default function LineCard({ lineId }: Props) {
  const {
    lines, activeLine, turnOn, turnOff,
    setShowTimer, setShowSchedule, selectLine, setLineName,
  } = useIrrigationStore();

  const line = lines[lineId];
  const isActive = line?.active ?? false;
  const isOtherActive = activeLine >= 0 && activeLine !== lineId;

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(line?.name ?? `Línea ${lineId + 1}`);

  const glowAnim  = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Animación cuando se activa
  useEffect(() => {
    if (isActive) {
      Animated.parallel([
        Animated.timing(glowAnim, { toValue: 1, duration: 400, useNativeDriver: false }),
        Animated.spring(scaleAnim, { toValue: 1.02, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(glowAnim, { toValue: 0, duration: 400, useNativeDriver: false }),
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
      ]).start();
    }
  }, [isActive]);

  const borderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, colors.active],
  });
  const bgColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.bgCard, colors.activeLight],
  });

  // Tiempo restante formateado
  const remaining = line?.remainingSeconds ?? 0;
  const formatRemaining = () => {
    if (remaining <= 0) return null;
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const handleToggle = async () => {
    if (isActive) {
      await turnOff(lineId);
    } else if (isOtherActive) {
      Alert.alert(
        'Cambiar línea activa',
        `Se apagará "${lines[activeLine].name}" y se encenderá "${line.name}". ¿Continuar?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Continuar', onPress: () => turnOn(lineId) },
        ]
      );
    } else {
      await turnOn(lineId);
    }
  };

  const handleTimer = () => {
    selectLine(lineId);
    setShowTimer(true);
  };

  const handleSchedule = () => {
    selectLine(lineId);
    setShowSchedule(true);
  };

  const handleNameSave = () => {
    setEditingName(false);
    if (nameInput.trim()) {
      setLineName(lineId, nameInput.trim());
    }
  };

  if (!line) return null;

  return (
    <Animated.View style={[
      styles.card,
      { transform: [{ scale: scaleAnim }] },
      isActive && shadow.active,
    ]}>
      <Animated.View style={[
        styles.cardInner,
        { borderColor, backgroundColor: bgColor }
      ]}>

        {/* Header de la card */}
        <View style={styles.cardHeader}>
          <View style={styles.lineInfo}>
            {/* Número de línea */}
            <View style={[styles.lineNumber, isActive && styles.lineNumberActive]}>
              <Text style={[styles.lineNumberText, isActive && styles.lineNumberTextActive]}>
                {lineId + 1}
              </Text>
            </View>

            {/* Nombre editable */}
            {editingName ? (
              <TextInput
                style={styles.nameInput}
                value={nameInput}
                onChangeText={setNameInput}
                onBlur={handleNameSave}
                onSubmitEditing={handleNameSave}
                autoFocus
                maxLength={20}
              />
            ) : (
              <TouchableOpacity onPress={() => setEditingName(true)}>
                <Text style={styles.lineName}>{line.name}</Text>
                <Text style={styles.editHint}>Toca para renombrar</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Toggle ON/OFF */}
          <TouchableOpacity
            style={[styles.toggle, isActive && styles.toggleActive]}
            onPress={handleToggle}
            activeOpacity={0.8}
          >
            <View style={[styles.toggleKnob, isActive && styles.toggleKnobActive]} />
          </TouchableOpacity>
        </View>

        {/* Estado */}
        <View style={styles.statusRow}>
          {isActive ? (
            <View style={styles.statusActive}>
              <View style={styles.statusDot} />
              <Text style={styles.statusActiveText}>
                {remaining > 0 ? `Regando · ${formatRemaining()} restante` : 'Regando'}
              </Text>
            </View>
          ) : (
            <Text style={styles.statusOff}>
              {isOtherActive ? '⏸ En espera' : '◯ Apagado'}
            </Text>
          )}
        </View>

        {/* Botones de acción */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleTimer} activeOpacity={0.8}>
            <Text style={styles.actionIcon}>⏱</Text>
            <Text style={styles.actionLabel}>Temporizador</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.actionBtn} onPress={handleSchedule} activeOpacity={0.8}>
            <Text style={styles.actionIcon}>📅</Text>
            <Text style={styles.actionLabel}>Horarios</Text>
          </TouchableOpacity>
        </View>

      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
  },
  cardInner: {
    borderRadius: radius.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  lineInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  lineNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgCardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineNumberActive: {
    backgroundColor: colors.active,
    borderColor: colors.active,
  },
  lineNumberText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textSub,
  },
  lineNumberTextActive: {
    color: '#000',
  },
  lineName: {
    ...typography.h3,
    color: colors.text,
  },
  editHint: {
    ...typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  nameInput: {
    ...typography.h3,
    color: colors.text,
    borderBottomWidth: 1,
    borderColor: colors.primary,
    paddingBottom: 2,
    minWidth: 100,
  },
  // Toggle switch
  toggle: {
    width: 52,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bgCardAlt,
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    padding: 3,
  },
  toggleActive: {
    backgroundColor: colors.active,
    borderColor: colors.active,
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.textMuted,
    alignSelf: 'flex-start',
  },
  toggleKnobActive: {
    backgroundColor: '#fff',
    alignSelf: 'flex-end',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 3,
  },
  statusRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  statusActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.active,
  },
  statusActiveText: {
    ...typography.sm,
    color: colors.active,
    fontWeight: '600',
  },
  statusOff: {
    ...typography.sm,
    color: colors.textMuted,
  },
  // Botones de acción
  actions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  actionIcon: {
    fontSize: 16,
  },
  actionLabel: {
    ...typography.sm,
    color: colors.textSub,
    fontWeight: '500',
  },
  divider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
});
