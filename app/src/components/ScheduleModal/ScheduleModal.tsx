import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Modal, Pressable, ScrollView, Switch, Alert,
} from 'react-native';
import { useIrrigationStore } from '../../store/useIrrigationStore';
import { colors, spacing, radius, typography, shadow } from '../../theme';
import { ScheduleSlot, DAY_LABELS } from '../../types';

interface Props { lineId: number }

const EMPTY_SLOT: ScheduleSlot = {
  enabled: true,
  days: 0b1111110, // Lu–Sa por defecto
  hour: 7,
  minute: 0,
  duration: 20,
};

export default function ScheduleModal({ lineId }: Props) {
  const { lines, schedule, loadSchedule, saveSchedule, setShowSchedule } = useIrrigationStore();
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [saving, setSaving] = useState(false);
  const line = lines[lineId];

  useEffect(() => {
    loadSchedule().then(() => {});
  }, []);

  useEffect(() => {
    if (schedule?.lines?.[lineId]) {
      setSlots([...schedule.lines[lineId]]);
    }
  }, [schedule]);

  const addSlot = () => {
    if (slots.length >= 8) {
      Alert.alert('Máximo 8 horarios por línea');
      return;
    }
    setSlots([...slots, { ...EMPTY_SLOT }]);
  };

  const removeSlot = (idx: number) => {
    Alert.alert('Eliminar horario', '¿Seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => {
        setSlots(slots.filter((_, i) => i !== idx));
      }},
    ]);
  };

  const updateSlot = (idx: number, patch: Partial<ScheduleSlot>) => {
    setSlots(slots.map((s, i) => i === idx ? { ...s, ...patch } : s));
  };

  const toggleDay = (idx: number, dayBit: number) => {
    const s = slots[idx];
    updateSlot(idx, { days: s.days ^ dayBit });
  };

  const adjustHour = (idx: number, delta: number) => {
    const s = slots[idx];
    updateSlot(idx, { hour: (s.hour + delta + 24) % 24 });
  };

  const adjustMinute = (idx: number, delta: number) => {
    const s = slots[idx];
    updateSlot(idx, { minute: (s.minute + delta + 60) % 60 });
  };

  const adjustDuration = (idx: number, delta: number) => {
    const s = slots[idx];
    updateSlot(idx, { duration: Math.max(1, Math.min(240, s.duration + delta)) });
  };

  const handleSave = async () => {
    if (!schedule) return;
    setSaving(true);
    try {
      const newSchedule = {
        lines: schedule.lines.map((l, i) => i === lineId ? slots : l),
      };
      await saveSchedule(newSchedule);
    } finally {
      setSaving(false);
    }
  };

  const fmt2 = (n: number) => n.toString().padStart(2, '0');

  return (
    <Modal transparent animationType="slide" onRequestClose={() => setShowSchedule(false)}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>

          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>📅 Horarios</Text>
              <Text style={styles.subtitle}>{line?.name ?? `Línea ${lineId + 1}`}</Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={addSlot}>
              <Text style={styles.addBtnText}>+ Agregar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
          >
            {slots.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>📅</Text>
                <Text style={styles.emptyText}>Sin horarios configurados</Text>
                <Text style={styles.emptyHint}>Tocá "+ Agregar" para crear uno</Text>
              </View>
            )}

            {slots.map((slot, idx) => (
              <View key={idx} style={styles.slotCard}>

                {/* Header del slot */}
                <View style={styles.slotHeader}>
                  <Switch
                    value={slot.enabled}
                    onValueChange={(v) => updateSlot(idx, { enabled: v })}
                    trackColor={{ false: colors.border, true: colors.active }}
                    thumbColor={slot.enabled ? colors.active : colors.textMuted}
                  />
                  <Text style={[styles.slotTitle, !slot.enabled && styles.slotDisabled]}>
                    Horario {idx + 1}
                  </Text>
                  <TouchableOpacity onPress={() => removeSlot(idx)}>
                    <Text style={styles.removeBtn}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Días de la semana */}
                <View style={styles.daysRow}>
                  {DAY_LABELS.map((label, dayIdx) => {
                    const bit = 1 << dayIdx;
                    const active = !!(slot.days & bit);
                    return (
                      <TouchableOpacity
                        key={dayIdx}
                        style={[styles.dayBtn, active && styles.dayBtnActive]}
                        onPress={() => toggleDay(idx, bit)}
                      >
                        <Text style={[styles.dayLabel, active && styles.dayLabelActive]}>
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Hora de inicio */}
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Inicio</Text>
                  <View style={styles.spinnerRow}>
                    <TouchableOpacity onPress={() => adjustHour(idx, -1)} style={styles.spinBtn}>
                      <Text style={styles.spinBtnText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.spinValue}>{fmt2(slot.hour)}:{fmt2(slot.minute)}</Text>
                    <TouchableOpacity onPress={() => adjustHour(idx, 1)} style={styles.spinBtn}>
                      <Text style={styles.spinBtnText}>+</Text>
                    </TouchableOpacity>
                    <Text style={styles.rowSep}>:</Text>
                    <TouchableOpacity onPress={() => adjustMinute(idx, -5)} style={styles.spinBtn}>
                      <Text style={styles.spinBtnText}>−</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => adjustMinute(idx, 5)} style={styles.spinBtn}>
                      <Text style={styles.spinBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Duración */}
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Duración</Text>
                  <View style={styles.spinnerRow}>
                    <TouchableOpacity onPress={() => adjustDuration(idx, -5)} style={styles.spinBtn}>
                      <Text style={styles.spinBtnText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.spinValue}>{slot.duration} min</Text>
                    <TouchableOpacity onPress={() => adjustDuration(idx, 5)} style={styles.spinBtn}>
                      <Text style={styles.spinBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

              </View>
            ))}
          </ScrollView>

          {/* Botones */}
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.btnCancel} onPress={() => setShowSchedule(false)}>
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnSave, saving && styles.btnDisabled]}
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={styles.btnSaveText}>
                {saving ? 'Guardando...' : '✓ Guardar'}
              </Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgModal,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    maxHeight: '90%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginVertical: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  title: {
    ...typography.h2,
    color: colors.text,
  },
  subtitle: {
    ...typography.sm,
    color: colors.textSub,
  },
  addBtn: {
    backgroundColor: colors.primaryGlow,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  addBtnText: {
    ...typography.sm,
    color: colors.primary,
    fontWeight: '600',
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyEmoji: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { ...typography.body, color: colors.textSub },
  emptyHint: { ...typography.sm, color: colors.textMuted, marginTop: spacing.xs },
  slotCard: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  slotTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  slotDisabled: { color: colors.textMuted },
  removeBtn: {
    fontSize: 16,
    color: colors.danger,
    padding: spacing.xs,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  dayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgCardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnActive: {
    backgroundColor: colors.primaryGlow,
    borderColor: colors.primary,
  },
  dayLabel: {
    ...typography.xs,
    color: colors.textMuted,
    fontWeight: '600',
  },
  dayLabelActive: { color: colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  rowLabel: {
    ...typography.sm,
    color: colors.textSub,
    width: 70,
  },
  rowSep: { color: colors.textMuted, marginHorizontal: 4 },
  spinnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  spinBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.bgCardAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  spinBtnText: {
    fontSize: 18,
    color: colors.text,
    lineHeight: 22,
  },
  spinValue: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    minWidth: 70,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  btnCancelText: { ...typography.body, color: colors.textSub },
  btnSave: {
    flex: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.active,
    alignItems: 'center',
    ...shadow.active,
  },
  btnDisabled: { opacity: 0.5 },
  btnSaveText: { ...typography.body, fontWeight: '700', color: '#000' },
});
